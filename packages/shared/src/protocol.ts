import { z } from 'zod';
import { SKILLS_PER_CLASS } from './combat';
import { gearSlotSchema } from './gear';
import { contentIdSchema } from './ids';

/** Raise this when a message changes in a way older clients cannot understand. */
export const PROTOCOL_VERSION = 7;

/** The server tells what has changed after this many steps of 1/60 second. */
export const STEPS_PER_TICK = 3;
/** A slow browser can send more steps at once, but never more than this. */
export const MAX_STEPS_PER_MESSAGE = 12;
export const MAX_CHAT_LETTERS = 120;
/** How long somebody stays in the world after their connection is lost. */
export const RECONNECT_SECONDS = 20;

/** A joystick may point anywhere, but never further than its edge. */
const axis = z.number().min(-1).max(1);
export const BUTTONS = { attack: 1, dash: 2 } as const;

/** Where an attack is meant to go, seen from the hero, in logical pixels. */
const aim = z.int().min(-500).max(500);

/**
 * Where to, which buttons, the skill (0 = none), and the aim (0, 0 = straight ahead): one step of 1/60
 * second.
 */
const stepSchema = z.tuple([
  axis,
  axis,
  z.int().min(0).max(3),
  z.int().min(0).max(SKILLS_PER_CLASS),
  aim,
  aim,
]);
export type InputStep = z.infer<typeof stepSchema>;

export const REPORT_REASONS = ['rude', 'spam', 'cheating', 'other'] as const;

/**
 * Messages a client may send. They describe what the player WANTS to do.
 * Every object is strict: a message that also carries a position, damage or currency is rejected,
 * because only the server decides those.
 */
export const clientMessages = {
  input: z.strictObject({
    /** The number of the first step. The next one is seq + 1. */
    seq: z.int().min(0).max(Number.MAX_SAFE_INTEGER),
    steps: z.array(stepSchema).min(1).max(MAX_STEPS_PER_MESSAGE),
    /** Something from the bag. */
    use: contentIdSchema.optional(),
    respawn: z.literal(true).optional(),
  }),
  quest: z.strictObject({ action: z.enum(['accept', 'complete']), questId: contentIdSchema }),
  wear: z.strictObject({ gearId: contentIdSchema }),
  /** Gear that makes stronger. show = its look goes on as well. */
  arm: z.strictObject({ gearId: contentIdSchema, show: z.boolean() }),
  disarm: z.strictObject({ slot: gearSlotSchema }),
  'take-off': z.strictObject({ slot: gearSlotSchema }),
  chat: z.strictObject({ text: z.string().trim().min(1).max(MAX_CHAT_LETTERS) }),
  block: z.strictObject({ playerId: z.uuid(), blocked: z.boolean() }),
  report: z.strictObject({ playerId: z.uuid(), reason: z.enum(REPORT_REASONS) }),
} as const;
export type ClientMessageType = keyof typeof clientMessages;
export type ClientMessage<T extends ClientMessageType> = z.infer<(typeof clientMessages)[T]>;
export const CLIENT_MESSAGE_TYPES = Object.keys(clientMessages) as ClientMessageType[];

/** Returns null for anything that is not a valid message. Never throws. */
export function parseClientMessage<T extends ClientMessageType>(
  type: T,
  raw: unknown,
): ClientMessage<T> | null {
  const result = clientMessages[type].safeParse(raw);
  return result.success ? (result.data as ClientMessage<T>) : null;
}

/** What somebody said on the map where they are. */
export interface ChatLine {
  playerId: string;
  name: string;
  text: string;
}
/** Short answers of the server. The page has a sentence for each. */
export type NoticeCode = 'chat-too-fast' | 'chat-muted' | 'reported' | 'blocked' | 'unblocked';

/** Why the server ends a visit. Colyseus uses the numbers below 4100 itself. */
export const CLOSE = { replaced: 4100, tooManyMessages: 4101, restarting: 4102 } as const;

/** What a player tells the server to come in. */
export const joinOptionsSchema = z.object({
  protocol: z.literal(PROTOCOL_VERSION),
  characterId: z.uuid(),
});
export const ROOM_NAME = 'realm';
