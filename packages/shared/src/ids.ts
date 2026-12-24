import { z } from 'zod';

/** Stable content ID, for example "sunleaf-meadow". IDs are saved to databases: never rename one. */
export const contentIdSchema = z
  .string()
  .max(64)
  .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, 'use lower-case-with-dashes');

export const versionSchema = z.int().min(1);
