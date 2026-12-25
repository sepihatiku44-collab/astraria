import { acolyte } from './classes/acolyte';
import { apprentice } from './classes/apprentice';
import { banneret } from './classes/banneret';
import { beastfriend } from './classes/beastfriend';
import { dawnkeeper } from './classes/dawnkeeper';
import { duskblade } from './classes/duskblade';
import { scout } from './classes/scout';
import { squire } from './classes/squire';
import { starsage } from './classes/starsage';
import { stillfist } from './classes/stillfist';
import { swiftblade } from './classes/swiftblade';
import { twinfang } from './classes/twinfang';
import { wellcaller } from './classes/wellcaller';
import { props } from './maps/props';
import { sunhavenPort } from './maps/sunhaven-port';
import { items } from './items/items';
import { levels } from './progress/levels';
import { quests } from './story/quests';
import { clovermeadow } from './maps/clovermeadow';
import { gear, gearSets } from './gear/items';
import { grades } from './gear/strength';
import { heroRig } from './gear/rig';
import { puddlePuff } from './monsters/puddle-puff';
import { mossbackBoar } from './monsters/mossback-boar';
import { harborGuide } from './npcs/harbor-guide';

export * from './assets/manifests';
export * from './assets/sounds';
export * from './looks';
export { blockedNames, blockedWords } from './story/blocked-names';
export { gear, gearSets, grades, harborGuide, heroRig, props, items, puddlePuff, quests, squire };

/** Everything the first world needs. */
export const startContent = {
  ...{ maps: [sunhavenPort, clovermeadow], props },
  heroes: [
    ...[squire, acolyte, scout, apprentice],
    ...[swiftblade, banneret, twinfang, duskblade],
    ...[stillfist, starsage, dawnkeeper],
    ...[wellcaller, beastfriend],
  ],
  ...{ monsters: [puddlePuff, mossbackBoar], gear, grades, items, quests, levels },
};
export const npcs = [harborGuide];
