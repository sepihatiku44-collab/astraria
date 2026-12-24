import type { CSSProperties } from 'react';
import atlas from '../assets/atlases/icons.json';
import url from '../assets/atlases/icons.png';

interface Props {
  /** Portrait, icon or cut-in, for example "portrait-mage". See scripts/build-icons.mjs. */
  id: string;
  /** Screen pixels per art pixel. */
  scale: number;
  className?: string;
}

const frames: Record<string, number[] | undefined> = atlas.frames;

/** One picture for menus and buttons. */
export function PixelPicture({ id, scale, className = '' }: Props) {
  const [x = 0, y = 0, w = 0, h = 0] = frames[id] ?? [];
  const [atlasW = 0, atlasH = 0] = atlas.size;
  const style: CSSProperties = {
    width: w * scale,
    height: h * scale,
    backgroundImage: `url(${url})`,
    backgroundPosition: `${-x * scale}px ${-y * scale}px`,
    backgroundSize: `${atlasW * scale}px ${atlasH * scale}px`,
  };
  return <span className={`picture ${className}`} style={style} aria-hidden="true" />;
}
