import { z } from 'zod';
import { contentIdSchema, versionSchema } from './ids';

/** GAME_DESIGN.md section 3: every picture has a stable ID, size, pivot and a known source. */
export const spriteAssetSchema = z
  .strictObject({
    id: contentIdSchema,
    width: z.int().positive(),
    height: z.int().positive(),
    /** Frame names inside the atlas, in playing order. One frame = a still picture. */
    frames: z.array(z.string().min(1)).min(1),
    /** Frames per second. null for a still picture. */
    frameRate: z.number().positive().nullable(),
    /** 0..1 inside the picture. (0.5, 1) = middle of the feet. */
    pivot: z.strictObject({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }),
    /**
     * Named boxes inside the picture. Combat does not read them yet: Phase 1 hitboxes are in
     * packages/content/src/combat, and Phase 2 joins the two.
     */
    hitboxes: z.record(
      contentIdSchema,
      z.strictObject({
        x: z.int(),
        y: z.int(),
        width: z.int().positive(),
        height: z.int().positive(),
      }),
    ),
  })
  .refine((asset) => asset.frames.length === 1 || asset.frameRate !== null, {
    message: 'an animation needs a frameRate',
    path: ['frameRate'],
  });

export const assetManifestSchema = z.strictObject({
  id: contentIdSchema,
  version: versionSchema,
  license: z.strictObject({
    status: z.enum(['original', 'licensed']),
    author: z.string().min(1),
    /** Where the editable source is. */
    source: z.string().min(1),
  }),
  sprites: z.array(spriteAssetSchema).min(1),
});

export type SpriteAsset = z.infer<typeof spriteAssetSchema>;
export type AssetManifest = z.infer<typeof assetManifestSchema>;
