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

type Button = 'left' | 'right' | 'down' | 'jump' | 'attack' | 'cleave';

const KEYS: Record<Button, string> = {
  left: 'ArrowLeft',
  right: 'd',
  down: 's',
  jump: 'Space',
  attack: 'j',
  cleave: '1',
};
const DRAG = { left: [-45, 0], right: [45, 0], down: [0, 48] } as const;

/** Plays the game like a person: with keys on a computer, with fingers on a phone. */
export class TestPlayer {
  private readonly fingers = new Map<Button, { x: number; y: number; id: number }>();

  private constructor(
    readonly page: Page,
    private readonly touch: boolean,
    private readonly session: CDPSession,
  ) {}

  static async start(page: Page, touch: boolean): Promise<TestPlayer> {
    await page.goto('/#debug');
    await page.getByRole('button', { name: 'Play' }).click();
    await expect(page.getByTestId('debug')).toBeVisible();
    return new TestPlayer(page, touch, await page.context().newCDPSession(page));
  }

  async status() {
    const { x, y, state } = await this.page
      .getByTestId('debug')
      .evaluate((element) => ({ ...(element as HTMLElement).dataset }));
    return { x: Number(x), y: Number(y), state };
  }

  async meter(name: 'HP' | 'MP') {
    return Number(await this.page.getByRole('meter', { name }).getAttribute('aria-valuenow'));
  }

  async defeated() {
    return Number(await this.page.locator('.count').innerText());
  }

  async press(button: Button) {
    if (!this.touch) return this.page.keyboard.down(KEYS[button]);
    const id = [...'left right down jump attack cleave'.split(' ')].indexOf(button);
    if (button === 'left' || button === 'right' || button === 'down') {
      const height = this.page.viewportSize()?.height ?? 0;
      const start = { x: 130, y: height - 110, id };
      const [dx, dy] = DRAG[button];
      await this.send('touchStart', [...this.fingers.values(), start]);
      const end = { x: start.x + dx, y: start.y + dy, id };
      this.fingers.set(button, end);
      return this.send('touchMove', [...this.fingers.values()]);
    }
    const name = { jump: 'Jump', attack: 'Attack', cleave: 'Cleave' }[button];
    const box = await this.page.getByRole('button', { name }).boundingBox();
    if (!box) throw new Error(`No button "${name}"`);
    this.fingers.set(button, { x: box.x + box.width / 2, y: box.y + box.height / 2, id });
    return this.send('touchStart', [...this.fingers.values()]);
  }

  async release(button: Button) {
    if (!this.touch) return this.page.keyboard.up(KEYS[button]);
    this.fingers.delete(button);
    return this.send('touchEnd', [...this.fingers.values()]);
  }

  async tap(button: Button, holdMs = 40) {
    await this.press(button);
    await this.page.waitForTimeout(holdMs);
    await this.release(button);
  }

  /** Holds a direction until the player has passed x. */
  async runTo(x: number) {
    const right = (await this.status()).x < x;
    const direction = right ? 'right' : 'left';
    await this.press(direction);
    await expect
      .poll(async () => (right ? 1 : -1) * ((await this.status()).x - x), {
        intervals: [50],
        // The game runs in slow motion on a slow computer: 5 seconds is too short for a long way
        timeout: 15_000,
      })
      .toBeGreaterThan(-20);
    await this.release(direction);
  }

  private send(type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) {
    return this.session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: touchPoints as { x: number; y: number }[],
    });
  }
}
