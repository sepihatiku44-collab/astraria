/** x, y, w, h in the atlas, x, y of this part in the full picture, w, h of the full picture. */
type Place = number[];

/** The short format that scripts/save-atlas.mjs writes. */
export interface ShortAtlas {
  size: number[];
  frames: Record<string, Place>;
}

/** The format that Phaser reads. */
export function expandAtlas({ size: [width = 0, height = 0], frames }: ShortAtlas) {
  return {
    frames: Object.fromEntries(
      Object.entries(frames).map(([name, place]) => {
        const [x = 0, y = 0, w = 0, h = 0, left = 0, top = 0, fullW = 0, fullH = 0] = place;
        const frame = {
          frame: { x, y, w, h },
          rotated: false,
          trimmed: w !== fullW || h !== fullH,
          spriteSourceSize: { x: left, y: top, w, h },
          sourceSize: { w: fullW, h: fullH },
        };
        return [name, frame];
      }),
    ),
    meta: { size: { w: width, h: height }, scale: '1' },
  };
}
