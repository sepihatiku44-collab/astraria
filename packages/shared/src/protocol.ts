import { z } from 'zod';
import { contentIdSchema } from './ids';

/** Raise this when a message changes in a way older clients cannot understand. */
export const PROTOCOL_VERSION = 1;

/**
 * Messages a client may send. They describe what the player WANTS to do.
 * Every object is strict: a message that also carries a position, damage or currency is rejected,
 * because only the server decides those.
 */
const seq = z.int().min(0).max(Number.MAX_SAFE_INTEGER);
const axis = z.union([z.literal(-1), z.literal(0), z.literal(1)]);

export const clientMessageSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('input.move'), seq, x: axis, y: axis }),
  z.strictObject({ type: z.literal('input.jump'), seq, pressed: z.boolean() }),
  z.strictObject({ type: z.literal('input.attack'), seq }),
  z.strictObject({ type: z.literal('input.skill'), seq, slot: z.int().min(1).max(6) }),
  z.strictObject({
    type: z.literal('input.dodge'),
    seq,
    direction: z.union([z.literal(-1), z.literal(1)]),
  }),
  z.strictObject({ type: z.literal('interaction.request'), seq, targetId: contentIdSchema }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;

/** Returns null for anything that is not a valid message. Never throws. */
export function parseClientMessage(raw: unknown): ClientMessage | null {
  const result = clientMessageSchema.safeParse(raw);
  return result.success ? result.data : null;
}
