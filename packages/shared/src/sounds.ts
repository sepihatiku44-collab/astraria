import { z } from 'zod';
import { contentIdSchema, versionSchema } from './ids';
import { licenseSchema } from './assets';

/** One sound file. The volume makes all sounds fit together; the player's settings come on top. */
export const soundAssetSchema = z
  .strictObject({
    id: contentIdSchema,
    /** Each category has its own volume in the settings. */
    category: z.enum(['music', 'ambience', 'sfx']),
    volume: z.number().positive().max(1),
    /**
     * null = plays once. Otherwise the part that repeats, in seconds. The file goes on a little
     * before and after it, because browsers cut the start of an MP3 in different ways.
     */
    loop: z
      .strictObject({ start: z.number().min(0), end: z.number().positive() })
      .refine(({ start, end }) => end > start, 'the end must be after the start')
      .nullable(),
  })
  .refine(({ category, loop }) => (category === 'sfx') === (loop === null), {
    message: 'music and ambience must loop, effects must not',
    path: ['loop'],
  });

export const soundManifestSchema = z.strictObject({
  id: contentIdSchema,
  version: versionSchema,
  license: licenseSchema,
  sounds: z.array(soundAssetSchema).min(1),
});

export type SoundAsset = z.infer<typeof soundAssetSchema>;
export type SoundManifest = z.infer<typeof soundManifestSchema>;
