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
  ...({ 'skill-3': '3', 'skill-4': '4', 'skill-5': '5' } as const),
};
type Button = keyof typeof KEYS;
const WAY_KEYS = { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD' } as const;
const NEAR = 18;

/** Free ways over the map, checked by hand against the solids. */
export const TO_PELLA = [[602, 566]] as const;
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

  static async start(page: Page, touch: boolean): Promise<TestPlayer> {
    await page.goto('/#debug');
    await page.getByRole('button', { name: 'Play' }).click();
    await expect(page.getByRole('meter', { name: 'HP' })).toBeVisible();
    return new TestPlayer(page, touch, await page.context().newCDPSession(page));
  }

  async status() {
    const data = await this.page
      .getByTestId('debug')
      .evaluate((element) => ({ ...(element as HTMLElement).dataset }));
    const [dx = 999, dy = 999] = (data.nearest ?? '').split(' ').map(Number);
    const [sprites = 0, motes = 0] = (data.effects ?? '').split('+').map(Number);
    return {
      ...{ x: Number(data.x), y: Number(data.y), facing: data.facing, state: data.state },
      ...{ nearest: { dx, dy }, sprites, motes, sound: data.sound ?? '' },
      ...{ layers: data.layers ?? '', auras: data.auras ?? '' },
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
      const area = await this.page.locator('.stick-area').boundingBox();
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

  /** Walks from place to place. */
  async walk(way: readonly (readonly [number, number])[]) {
    for (const [x, y] of way) {
      const end = Date.now() + 25_000; // slow computers play in slow motion
      for (;;) {
        const at = await this.status();
        if (Math.hypot(x - at.x, y - at.y) < NEAR) break;
        if (Date.now() > end) throw new Error(`Stuck at ${at.x}, ${at.y} on the way to ${x}, ${y}`);
        await this.lean(...this.towards(x - at.x, y - at.y));
        await this.page.waitForTimeout(40);
      }
    }
    await this.stand();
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
    const box = await this.page.locator(`button.act.${button}`).boundingBox();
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

  async talk() {
    if (this.touch) await this.page.locator('button.act.interact').tap();
    else {
      await expect(this.page.locator('.prompt')).toBeVisible();
      await this.page.keyboard.press('e');
    }
  }

  /** Goes to the nearest monster and hits it until one is defeated. */
  async fight(withSkill = false) {
    const before = await this.defeated();
    const end = Date.now() + 40_000;
    while ((await this.defeated()) === before) {
      if (Date.now() > end) throw new Error('No monster was defeated');
      if ((await this.hp()) === 0) throw new Error('The hero was defeated');
      const { nearest } = await this.status();
      const far = Math.hypot(nearest.dx, nearest.dy);
      await this.lean(nearest.dx, nearest.dy);
      if (withSkill && far < 75) await this.tap('skill-1');
      if (far < 50) await this.tap('attack');
      await this.page.waitForTimeout(40);
    }
    await this.lean(0, 0);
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
