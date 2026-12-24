import { z } from 'zod';
import { SKILLS_PER_CLASS } from './combat';
import { contentIdSchema } from './ids';

/** Raise this when a message changes in a way older clients cannot understand. */
export const PROTOCOL_VERSION = 1;

/**
 * Messages a client may send. They describe what the player WANTS to do.
 * Every object is strict: a message that also carries a position, damage or currency is rejected,
 * because only the server decides those.
 */
const seq = z.int().min(0).max(Number.MAX_SAFE_INTEGER);
/** A joystick may point anywhere, but never further than its edge. */
const axis = z.number().min(-1).max(1);

export const clientMessageSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('input.move'), seq, x: axis, y: axis }),
  z.strictObject({ type: z.literal('input.attack'), seq }),
  z.strictObject({
    type: z.literal('input.skill'),
    seq,
    slot: z.int().min(1).max(SKILLS_PER_CLASS),
  }),
  z.strictObject({ type: z.literal('input.dash'), seq }),
  z.strictObject({ type: z.literal('interaction.request'), seq, targetId: contentIdSchema }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;

/** Returns null for anything that is not a valid message. Never throws. */
export function parseClientMessage(raw: unknown): ClientMessage | null {
  const result = clientMessageSchema.safeParse(raw);
  return result.success ? result.data : null;
}
