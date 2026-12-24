/** Choices of this player on this device. Nothing here changes the rules of the game. */
export type Action =
  | 'left'
  | 'right'
  | 'down'
  | 'jump'
  | 'attack'
  | 'skill-1'
  | 'skill-2'
  | 'interact'
  | 'item-1'
  | 'item-2'
  | 'bag'
  | 'journal';
export type VolumeName = 'master' | 'music' | 'ambience' | 'sfx';
/** auto = the game lowers it by itself on a slow device. */
export const EFFECTS_QUALITIES = ['auto', 'low', 'medium', 'high'] as const;
export type EffectsQuality = (typeof EFFECTS_QUALITIES)[number];

export interface Settings {
  /** The class that was played last. */
  classId: string;
  /** 0 to 100 */
  volumes: Record<VolumeName, number>;
  effects: EffectsQuality;
  shake: boolean;
  flashes: boolean;
  /** Calmer camera, no blinking, no moving decoration. */
  reducedMotion: boolean;
  /** Size of the touch buttons in percent. */
  buttonSize: number;
  /** Key positions, so any keyboard layout works. */
  keys: Record<Action, readonly string[]>;
}

export const BUTTON_SIZE = { min: 80, max: 130 } as const;

/** Desktop defaults from GAME_DESIGN.md section 6. */
export const DEFAULT_KEYS: Settings['keys'] = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  down: ['KeyS', 'ArrowDown'],
  jump: ['Space'],
  attack: ['KeyJ'],
  'skill-1': ['Digit1', 'KeyK'],
  'skill-2': ['Digit2', 'KeyL'],
  interact: ['KeyE'],
  'item-1': ['Digit3'],
  'item-2': ['Digit4'],
  bag: ['KeyI'],
  journal: ['KeyQ'],
};
/** For a new action whose default key the player has already given to something else. */
const SPARE_KEYS = ['KeyF', 'KeyR', 'KeyT', 'KeyG', 'KeyH', 'KeyB', 'KeyN', 'KeyM'];
export const ACTIONS = Object.keys(DEFAULT_KEYS) as Action[];

export function defaultSettings(prefersReducedMotion: boolean): Settings {
  return {
    classId: 'warrior',
    volumes: { master: 80, music: 60, ambience: 60, sfx: 80 },
    effects: 'auto',
    shake: !prefersReducedMotion,
    flashes: !prefersReducedMotion,
    reducedMotion: prefersReducedMotion,
    buttonSize: 100,
    keys: DEFAULT_KEYS,
  };
}

/** Takes over what is valid in a saved text. Anything odd or missing keeps its default. */
export function readSettings(saved: string | null, defaults: Settings): Settings {
  const data = record(parse(saved));
  const volumes = record(data.volumes);
  const { min, max } = BUTTON_SIZE;
  return {
    classId:
      typeof data.classId === 'string' && /^[a-z-]{2,30}$/.test(data.classId)
        ? data.classId
        : defaults.classId,
    volumes: {
      master: whole(volumes.master, 0, 100, defaults.volumes.master),
      music: whole(volumes.music, 0, 100, defaults.volumes.music),
      ambience: whole(volumes.ambience, 0, 100, defaults.volumes.ambience),
      sfx: whole(volumes.sfx, 0, 100, defaults.volumes.sfx),
    },
    effects: EFFECTS_QUALITIES.find((quality) => quality === data.effects) ?? defaults.effects,
    shake: typeof data.shake === 'boolean' ? data.shake : defaults.shake,
    flashes: typeof data.flashes === 'boolean' ? data.flashes : defaults.flashes,
    reducedMotion:
      typeof data.reducedMotion === 'boolean' ? data.reducedMotion : defaults.reducedMotion,
    buttonSize: whole(data.buttonSize, min, max, defaults.buttonSize),
    keys: readKeys(data.keys) ?? defaults.keys,
  };
}

/** Gives an action another key. An action that had this key gets the old one, so none is lost. */
export function changeKey(
  keys: Settings['keys'],
  action: Action,
  slot: number,
  code: string,
): Settings['keys'] {
  const old = keys[action][slot];
  if (old === undefined || old === code) return keys;
  const swapped = ACTIONS.map((name) => [
    name,
    keys[name].map((key) => (key === code ? old : key === old ? code : key)),
  ]);
  return Object.fromEntries(swapped) as Settings['keys'];
}

function parse(text: string | null): unknown {
  try {
    return JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}

function whole(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.round(Math.min(max, Math.max(min, value)));
}

/**
 * All keys or none: a half-valid list could leave an action without a key. Actions that did not
 * exist when the keys were saved get a free one.
 */
function readKeys(value: unknown): Settings['keys'] | null {
  const saved = record(value);
  if (!ACTIONS.some((action) => action in saved)) return null;
  const taken = new Set(Object.values(saved).flat());
  const spare = SPARE_KEYS.filter((code) => !taken.has(code));
  for (const action of ACTIONS) {
    if (action in saved) continue;
    saved[action] = DEFAULT_KEYS[action].map((code) => (taken.has(code) ? spare.shift() : code));
  }
  const used = new Set<string>();
  for (const action of ACTIONS) {
    const codes = saved[action];
    if (!Array.isArray(codes) || codes.length !== DEFAULT_KEYS[action].length) return null;
    for (const code of codes) {
      if (typeof code !== 'string' || !/^\w{2,20}$/.test(code) || used.has(code)) return null;
      used.add(code);
    }
  }
  return Object.fromEntries(ACTIONS.map((action) => [action, saved[action]])) as Settings['keys'];
}
