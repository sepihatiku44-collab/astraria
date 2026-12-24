import type { AssetManifest } from '@astraria/shared';
import { animation, still } from './define';

const TOP_LEFT = { x: 0, y: 0 };
const tile = (id: string) => still(id, 16, 16, TOP_LEFT);

export const sunleafMeadowAssets: AssetManifest = {
  id: 'sunleaf-meadow',
  version: 1,
  license: {
    status: 'original',
    author: 'Astraria project',
    source: 'assets-source/sunleaf-meadow.px.js',
  },
  sprites: [
    still('sky', 32, 512, TOP_LEFT),
    still('hills-far', 480, 130, TOP_LEFT),
    still('hills-near', 480, 120, TOP_LEFT),
    still('island-a', 124, 112),
    still('island-b', 86, 74),
    still('cloud-a', 92, 34),
    still('cloud-b', 60, 24),
    still('oak', 128, 148),
    still('mushroom-big', 48, 46),
    still('mushroom-small', 24, 22),
    still('crystal', 36, 36),
    still('bush', 40, 22),
    still('fence', 48, 20),
    still('flowers', 24, 11),
    animation('grass', 16, 8, 4, 4),
    animation('butterfly', 9, 8, 4, 10),
    ...['top', 'fill'].flatMap((part) => [0, 1, 2].map((n) => tile(`ground-${part}-${n}`))),
    tile('ground-deep'),
    tile('ground-edge-left'),
    tile('ground-edge-right'),
    tile('ground-corner-left'),
    tile('ground-corner-right'),
    tile('platform-left'),
    tile('platform-mid'),
    tile('platform-right'),
  ],
};
