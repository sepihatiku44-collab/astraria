import { importTiledMap } from '@astraria/shared';
import map from './sunleaf-meadow.json';
import tileset from './sunleaf-meadow.tileset.json';

/**
 * Level 1 to 10 field. From the quiet start on the left to the crystal clearing on the right.
 * Change it in the Tiled editor: open sunleaf-meadow.json.
 */
export const sunleafMeadow = importTiledMap(map, tileset);
