import type { CSSProperties } from 'react';
import atlas from '../assets/actors.json';
import url from '../assets/actors.png';

interface Props {
  /** Frame name in the atlas, for example "portrait". */
  frame: keyof typeof atlas.frames;
  /** Screen pixels per art pixel. */
  scale: number;
}

/** One picture from the same atlas that the game draws with. */
export function PixelPicture({ frame, scale }: Props) {
  const { x, y, w, h } = atlas.frames[frame].frame;
  const { size } = atlas.meta;
  const style: CSSProperties = {
    width: w * scale,
    height: h * scale,
    backgroundImage: `url(${url})`,
    backgroundPosition: `${-x * scale}px ${-y * scale}px`,
    backgroundSize: `${size.w * scale}px ${size.h * scale}px`,
  };
  return <span className="picture" style={style} aria-hidden="true" />;
}
