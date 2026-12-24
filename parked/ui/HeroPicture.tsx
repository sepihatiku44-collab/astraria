import type { Appearance } from '@aetheria/shared';
import { useEffect, useRef } from 'react';
import atlas from '../assets/atlases/icons.json';
import iconsUrl from '../assets/atlases/icons.png';
import { loadImage, loadMarks, paint } from '../game/looks';
import { PixelPicture } from './PixelPicture';

interface Props {
  /** For example "portrait-mage". */
  id: string;
  classId: string;
  /** null = the colours of the character sheet. */
  look: Appearance | null;
  scale: number;
}
const frames: Record<string, number[] | undefined> = atlas.frames;

/** A portrait or cut-in in the colours that the player chose. */
export function HeroPicture({ id, classId, look, scale }: Props) {
  const plain = !look || Object.values(look).every((colour) => colour === 'original');
  if (plain) return <PixelPicture id={id} scale={scale} />;
  return <Painted id={id} classId={classId} look={look} scale={scale} />;
}

function Painted({ id, classId, look, scale }: Props & { look: Appearance }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [x = 0, y = 0, width = 0, height = 0] = frames[id] ?? [];
  const { hair, skin, eyes, outfit } = look;
  useEffect(() => {
    let current = true;
    Promise.all([loadImage(iconsUrl), loadMarks('icons')])
      .then(([icons, marks]) => {
        const context = canvas.current?.getContext('2d');
        if (!current || !context) return;
        const place = [x, y, width, height] as const;
        context.clearRect(0, 0, width, height);
        context.drawImage(paint(icons, marks, place, classId, { hair, skin, eyes, outfit }), 0, 0);
      })
      .catch((error: unknown) => console.warn(error));
    return () => {
      current = false;
    };
  }, [x, y, width, height, classId, hair, skin, eyes, outfit]);
  return (
    <canvas
      ref={canvas}
      className="picture"
      width={width}
      height={height}
      style={{ width: width * scale, height: height * scale }}
      aria-hidden="true"
    />
  );
}
