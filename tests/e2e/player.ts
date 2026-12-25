import { expect, type CDPSession, type Page } from '@playwright/test';

/** Fails the test on any page error or failed download. */
export function watchForErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('requestfailed', (request) => errors.push(`${request.url()} failed`));
  return errors;
}

const KEYS = {
  ...({ attack: 'Space', dash: 'ShiftLeft', 'skill-1': '1', 'skill-2': '2' } as const),
  ...({ 'skill-3': '3', 'skill-4': '4', 'skill-5': '5', item: 'q' } as const),
};
type Button = keyof typeof KEYS;
const WAY_KEYS = { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD' } as const;
const NEAR = 18;

/** Free ways over the map, checked by hand against the solids. */
export const TO_PELLA = [[602, 566]] as const;
export const PELLA_TO_GARDEN = [
  [670, 560],
  [700, 448],
  [1060, 440],
  [1136, 345],
] as const;
export const GARDEN_TO_PELLA = [
  [1136, 345],
  [1060, 440],
  [700, 448],
  [670, 560],
  [602, 566],
] as const;
/** In the field: along the path, to the boars south of it. */
export const TO_BOARS = [
  [420, 590],
  [560, 700],
] as const;
export const TO_GARDEN = [
  [590, 575],
  [670, 560],
  [700, 448],
  [1060, 440],
  [1136, 345],
] as const;

/** Plays the game like a person: with keys on a computer, with fingers on a phone. */
export class TestPlayer {
  private readonly fingers = new Map<string, { x: number; y: number; id: number }>();
  private readonly held = new Set<string>();

  private constructor(
    readonly page: Page,
    private readonly touch: boolean,
    private readonly session: CDPSession,
  ) {}

  static async start(page: Page, touch: boolean, calling = 'Squire'): Promise<TestPlayer> {
    await page.goto('/#debug');
    await page.getByRole('button', { name: 'Play' }).click();
    await page.getByRole('radio', { name: calling }).click();
    await page.getByRole('button', { name: `Start as ${calling}` }).click();
    await expect(page.getByRole('meter', { name: 'HP' })).toBeVisible();
    return new TestPlayer(page, touch, await page.context().newCDPSession(page));
  }

  /** kind = look only for this monster. */
  async status(kind = '') {
    const data = await this.page
      .getByTestId('debug')
      .evaluate((element) => ({ ...(element as HTMLElement).dataset }));
    const [nearest = { dx: 999, dy: 999 }] = (data.nearest ?? '')
      .split(',')
      .filter((way) => way !== '' && way.startsWith(kind))
      .map((way) => way.split(' '))
      .map(([, dx, dy]) => ({ dx: Number(dx), dy: Number(dy) }))
      .sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy));
    const [dropX, dropY] = (data.drop ?? '').split(' ').map(Number);
    const drop = data.drop && dropX !== undefined && dropY !== undefined;
    const [sprites = 0, motes = 0] = (data.effects ?? '').split('+').map(Number);
    return {
      ...{ x: Number(data.x), y: Number(data.y), facing: data.facing, state: data.state },
      ...{ nearest, sprites, motes, sound: data.sound ?? '' },
      drop: drop ? ([dropX, dropY] as const) : null,
      ...{ map: data.map ?? '', layers: data.layers ?? '', auras: data.auras ?? '' },
      helpers: data.helpers ?? '',
    };
  }

  async hp() {
    return Number(await this.page.getByRole('meter', { name: 'HP' }).getAttribute('aria-valuenow'));
  }

  async defeated() {
    return Number(await this.page.locator('.count').innerText());
  }

  /** Holds the stick or the keys that way. Nothing = stands still. */
  async lean(dx: number, dy: number) {
    const length = Math.hypot(dx, dy);
    const [x, y] = length === 0 ? [0, 0] : [dx / length, dy / length];
    if (this.touch) {
      const area = await this.page.locator('.stick-area').boundingBox({ timeout: 5000 });
      if (!area) return;
      const start = { x: area.x + 80, y: area.y + area.height - 90, id: 1 };
      if (length === 0) {
        return this.lift('stick');
      }
      if (!this.fingers.has('stick')) {
        this.fingers.set('stick', start);
        await this.send('touchStart');
      }
      this.fingers.set('stick', { x: start.x + x * 45, y: start.y + y * 45, id: 1 });
      await this.send('touchMove');
      return;
    }
    const wanted = new Set<string>();
    if (x > 0.38) wanted.add(WAY_KEYS.right);
    if (x < -0.38) wanted.add(WAY_KEYS.left);
    if (y > 0.38) wanted.add(WAY_KEYS.down);
    if (y < -0.38) wanted.add(WAY_KEYS.up);
    for (const key of [...this.held].filter((held) => !wanted.has(held))) {
      this.held.delete(key);
      await this.page.keyboard.up(key);
    }
    for (const key of [...wanted].filter((next) => !this.held.has(next))) {
      this.held.add(key);
      await this.page.keyboard.down(key);
    }
  }

  /** Walks from place to place, and steps aside when a fence or a lamp is in the way. */
  async walk(way: readonly (readonly [number, number])[]) {
    for (const [x, y] of way) {
      const end = Date.now() + 25_000; // slow computers play in slow motion
      const around = this.detour();
      for (;;) {
        const at = await this.status();
        if (Math.hypot(x - at.x, y - at.y) < NEAR) break;
        if (Date.now() > end) throw new Error(`Stuck at ${at.x}, ${at.y} on the way to ${x}, ${y}`);
        if (await around(at, x - at.x, y - at.y)) continue;
        await this.lean(...this.towards(x - at.x, y - at.y));
        await this.page.waitForTimeout(40);
      }
    }
    await this.stand();
  }

  /** Steps aside when the hero has not moved for a moment. true = it did, so look again. */
  private detour() {
    let moved = { x: NaN, y: NaN, since: Date.now() };
    let aside = 1;
    return async (at: { x: number; y: number }, dx: number, dy: number) => {
      const same = Math.hypot(at.x - moved.x, at.y - moved.y) < 4;
      if (!same) moved = { x: at.x, y: at.y, since: Date.now() };
      if (Date.now() - moved.since < 700) return false;
      // To one side, then further to the other
      const side = Math.sign(aside);
      await this.lean(
        ...((Math.abs(dy) > Math.abs(dx) ? [side, 0] : [0, side]) as [number, number]),
      );
      await this.page.waitForTimeout(Math.abs(aside) * 400);
      aside = -side * (Math.abs(aside) + 1);
      moved = { x: NaN, y: NaN, since: Date.now() };
      return true;
    };
  }

  /** Keys only know eight ways. Small sideways steps go first, or a hero who went too far gets stuck. */
  private towards(dx: number, dy: number): [number, number] {
    if (this.touch) return [dx, dy];
    return [Math.abs(dx) > 10 ? Math.sign(dx) : 0, Math.abs(dy) > 10 ? Math.sign(dy) : 0];
  }

  /** Lets go and waits until the hero really stands. */
  async stand() {
    await this.lean(0, 0);
    let last = '';
    await expect
      .poll(async () => {
        const { x, y, state } = await this.status();
        const same = last === `${x},${y}` && state !== 'walk';
        last = `${x},${y}`;
        return same;
      })
      .toBe(true);
  }

  async press(button: Button) {
    if (!this.touch) return this.page.keyboard.down(KEYS[button]);
    const box = await this.page.locator(`button.act.${button}`).boundingBox({ timeout: 5000 });
    if (!box) throw new Error(`No button "${button}"`);
    const id = Object.keys(KEYS).indexOf(button) + 2;
    this.fingers.set(button, { x: box.x + box.width / 2, y: box.y + box.height / 2, id });
    await this.send('touchStart');
  }

  async release(button: Button) {
    if (!this.touch) return this.page.keyboard.up(KEYS[button]);
    await this.lift(button);
  }

  async tap(button: Button) {
    await this.press(button);
    await this.page.waitForTimeout(40);
    await this.release(button);
  }

  /** Reads to the end and presses the last button. */
  async read(answer: string) {
    const box = this.page.locator('.dialogue');
    await expect(box).toBeVisible();
    const skip = box.getByRole('button', { name: 'Skip' });
    if (await skip.isVisible()) await skip.click();
    await box.getByRole('button', { name: answer }).click();
    await expect(box).toBeHidden();
  }

  async talk() {
    if (this.touch) await this.page.locator('button.act.interact').tap();
    else {
      await expect(this.page.locator('.prompt')).toBeVisible();
      await this.page.keyboard.press('e');
    }
  }

  private async hasTea() {
    if (this.touch) return this.page.locator('button.act.item').isVisible();
    return !(await this.page.locator('.slots').innerText()).includes('Clover Tea 0');
  }

  /** Does what anybody would: uses what is stronger, and gets up again after a defeat. */
  async getReady() {
    const again = this.page.getByRole('button', { name: 'Get up again' });
    if (await again.isVisible()) {
      await again.click();
      await expect(again).toBeHidden();
    }
    const gear = this.page.getByRole('button', { name: 'Gear' });
    if ((await gear.getAttribute('data-news')) !== 'true') return;
    await gear.click();
    await this.page.getByRole('button', { name: 'Use the strongest' }).click();
    await this.page.getByRole('button', { name: 'Done' }).click();
  }

  /** Drinks Clover Tea, if there is any. */
  async drink() {
    // A monster may hit in the same moment, so compare with the lowest
    let lowest = await this.hp();
    await expect
      .poll(
        async () => {
          const hp = await this.hp();
          if (hp > lowest) return true;
          lowest = hp;
          if (!(await this.hasTea())) return true;
          await this.sip();
          return false;
        },
        { timeout: 15_000 },
      )
      .toBe(true);
  }

  /** Reaches for the tea in a fight. It may be empty or not ready yet. */
  private async sip() {
    const cup = this.page.locator('button.act.item');
    if (!this.touch || (await cup.isVisible())) await this.tap('item');
  }

  /** Goes to the nearest monster and hits it until one is defeated. */
  async fight(withSkill = false, kind = '') {
    const before = await this.defeated();
    // Boars charge past, and whoever loses one must begin again: it goes home and heals
    const end = Date.now() + 110_000;
    let around = this.detour();
    while ((await this.defeated()) === before) {
      if (Date.now() > end) throw new Error('No monster was defeated');
      const hp = await this.hp();
      if (hp === 0) throw new Error('The hero was defeated');
      if (hp < 75) await this.sip();
      const { nearest, x, y } = await this.status(kind);
      const far = Math.hypot(nearest.dx, nearest.dy);
      // Close to a monster it is right to stand still
      if (far < 75) around = this.detour();
      else if (await around({ x, y }, nearest.dx, nearest.dy)) continue;
      await this.lean(nearest.dx, nearest.dy);
      if (withSkill && far < 75) {
        await this.tap('skill-3'); // A shield, then the strongest that is ready
        await this.tap('skill-5');
        await this.tap('skill-1');
      }
      if (far < 50) await this.tap('attack');
      await this.page.waitForTimeout(40);
    }
    await this.lean(0, 0);
  }

  /** Walks over what lies on the ground close by. The way back to safety is more important. */
  async collect() {
    for (let i = 0; i < 4; i++) {
      const at = await this.status();
      if (!at.drop || Math.hypot(...at.drop) > 110) return;
      await this.walk([[at.x + at.drop[0], at.y + at.drop[1]]]);
      await this.page.waitForTimeout(150);
    }
  }

  /** The browser wants to know which finger goes up. The others stay down. */
  private async lift(name: string) {
    const finger = this.fingers.get(name);
    if (!finger) return;
    this.fingers.delete(name);
    await this.session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [finger],
    });
  }

  private send(type: 'touchStart' | 'touchMove') {
    return this.session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: [...this.fingers.values()],
    });
  }
}
