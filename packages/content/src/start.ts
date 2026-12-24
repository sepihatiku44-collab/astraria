import { archer } from './classes/archer';
import { assassin } from './classes/assassin';
import { mage } from './classes/mage';
import { priest } from './classes/priest';
import { warrior } from './classes/warrior';
import { hitboxes } from './combat/hitboxes';
import { mossling } from './enemies/mossling';
import { sunleafMeadow } from './maps/sunleaf-meadow';
import { piercingArrow, spiritFalcon } from './skills/archer';
import { petalWaltz, twinFang } from './skills/assassin';
import { fallingStar, frostRing } from './skills/mage';
import { lotusSanctuary, radiantPulse } from './skills/priest';
import { cleave, stormfall } from './skills/warrior';

/** In the order of the title screen. */
export const classes = [mage, assassin, warrior, archer, priest] as const;

export const skills = [
  ...[cleave, stormfall],
  ...[frostRing, fallingStar],
  ...[twinFang, petalWaltz],
  ...[piercingArrow, spiritFalcon],
  ...[radiantPulse, lotusSanctuary],
];

/** Everything the playable area is made of. Another map, class or enemy is exchanged here. */
export const startContent = {
  map: sunleafMeadow,
  playerClass: warrior,
  skills,
  hitboxes,
  enemies: [mossling],
};
