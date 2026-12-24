import { z } from 'zod';
import { contentIdSchema, versionSchema } from './ids';

/** Every asset says who made it and where its source is. See docs/asset-pipeline.md. */
export const licenseSchema = z.strictObject({
  status: z.enum(['original', 'licensed']),
  author: z.string().min(1),
  /** Where the editable source is. */
  source: z.string().min(1),
  /** Placeholders work in the game but are not final art. */
  stage: z.enum(['placeholder', 'final']),
});

export const spriteAssetSchema = z
  .strictObject({
    id: contentIdSchema,
    /** How many frames, named "<id>_0", "<id>_1" and so on in the atlas. */
    frames: z.int().min(1),
    /** Frames per second. null for a still picture. */
    frameRate: z.number().positive().nullable(),
    /** 0..1 inside the picture. This point is put where the thing stands. */
    pivot: z.strictObject({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }),
  })
  .refine(({ frames, frameRate }) => frames === 1 || frameRate !== null, {
    message: 'an animation needs a frameRate',
    path: ['frameRate'],
  });

export const assetManifestSchema = z.strictObject({
  id: contentIdSchema,
  version: versionSchema,
  license: licenseSchema,
  sprites: z.array(spriteAssetSchema).min(1),
});

export type SpriteAsset = z.infer<typeof spriteAssetSchema>;
export type AssetManifest = z.infer<typeof assetManifestSchema>;
