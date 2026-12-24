import type { VfxCue, VfxDefinition } from '@astraria/shared';

type Kind = VfxCue['kind'];
type Cue<K extends Kind> = Extract<VfxCue, { kind: K }>;
type Options<K extends Kind> = Partial<Omit<Cue<K>, 'kind' | 'spriteIds'>>;

const moment = { on: 'start', strikes: null, delayMs: 0, extra: false } as const;
const place = {
  place: 'user',
  offset: { x: 0, y: 0 },
  spread: { x: 0, y: 0 },
  onGround: false,
  follow: false,
  repeat: { times: 1, everyMs: 0 },
} as const;

/** Every effect is a list of cues. These helpers fill in what is usual, so a skill stays short. */
const list = (ids: string | string[]) => (typeof ids === 'string' ? [ids] : ids);

/** An animation. Light that plays once in front of the fighters, unless the options say more. */
export const sprite = (ids: string | string[], options: Options<'sprite'>): VfxCue => ({
  kind: 'sprite',
  ...moment,
  ...place,
  spriteIds: list(ids),
  layer: 'front',
  blend: 'add',
  scale: 1,
  alpha: 1,
  holdMs: null,
  fadeInMs: 0,
  fadeOutMs: 0,
  velocity: { x: 0, y: 0 },
  ...options,
});

export const particles = (
  ids: string | string[],
  pattern: Cue<'particles'>['pattern'],
  amount: number,
  options: Options<'particles'>,
): VfxCue => ({
  kind: 'particles',
  ...moment,
  ...place,
  spriteIds: list(ids),
  pattern,
  amount,
  speed: [60, 180],
  lifeMs: [300, 600],
  gravity: 0,
  ...options,
});

export const flash = (color: number, alpha: number, options: Options<'flash'>): VfxCue => ({
  ...{ kind: 'flash', ...moment, color, alpha, forMs: 160 },
  ...options,
});
export const dim = (color: number, alpha: number, options: Options<'dim'>): VfxCue => ({
  ...{ kind: 'dim', ...moment, color, alpha, forMs: 800 },
  ...options,
});
export const shake = (size: number, forMs: number, options: Options<'shake'>): VfxCue => ({
  ...{ kind: 'shake', ...moment, size, forMs },
  ...options,
});
export const ghosts = (
  color: number,
  times: number,
  everyMs: number,
  options: Options<'ghosts'>,
): VfxCue => ({ kind: 'ghosts', ...moment, color, repeat: { times, everyMs }, ...options });
export const vanish = (forMs: number, options: Options<'vanish'>): VfxCue => ({
  ...{ kind: 'vanish', ...moment, forMs },
  ...options,
});
export const sound = (sfxId: string, volume: number, options: Options<'sound'>): VfxCue => ({
  ...{ kind: 'sound', ...moment, sfxId, volume },
  ...options,
});

/** What someone looks like who gathers strength: a circle on the ground, an aura, lights. */
export function casting(
  { circle, aura, light, mote }: Record<'circle' | 'aura' | 'light' | 'mote', string>,
  forMs: number,
): VfxCue[] {
  const steps = (everyMs: number) => ({ times: Math.floor(forMs / everyMs), everyMs });
  return [
    sprite(circle, {
      layer: 'ground',
      holdMs: forMs,
      fadeInMs: 160,
      fadeOutMs: 240,
      onGround: true,
    }),
    sprite(light, {
      layer: 'ground',
      holdMs: forMs,
      fadeInMs: 300,
      fadeOutMs: 260,
      follow: true,
      offset: { x: 0, y: -28 },
    }),
    sprite(aura, { layer: 'back', holdMs: forMs, fadeInMs: 120, fadeOutMs: 140, follow: true }),
    particles(mote, 'gather', 2, {
      repeat: steps(45),
      follow: true,
      offset: { x: 0, y: -44 },
      speed: [150, 260],
      lifeMs: [260, 420],
    }),
    particles(mote, 'rise', 1, {
      repeat: steps(60),
      follow: true,
      spread: { x: 40, y: 4 },
      speed: [40, 110],
      lifeMs: [500, 900],
      extra: true,
    }),
  ];
}

export const defineVfx = (
  id: string,
  cues: VfxCue[],
  projectile: VfxDefinition['projectile'] = null,
): VfxDefinition => ({ id, projectile, cues });
