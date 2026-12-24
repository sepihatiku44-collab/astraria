import type { AssetManifest } from '@astraria/shared';
import { animation } from './define';

const hero = (id: string) => animation(id, 114, 90, 4, 5, { x: 0.5, y: 85 / 90 });

/** Heroes of later phases. They stand on the title screen and cannot be played yet. */
export const heroAssets: AssetManifest = {
  id: 'heroes',
  version: 1,
  license: {
    status: 'original',
    author: 'Astraria project',
    source: 'assets-source/heroes.px.js',
  },
  sprites: [hero('arcanist'), hero('blade-dancer'), hero('ranger'), hero('bloom-priest')],
};
