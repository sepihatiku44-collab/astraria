import { squire } from './classes/squire';
import { props } from './maps/props';
import { sunhavenPort } from './maps/sunhaven-port';
import { items } from './items/items';
import { levels } from './progress/levels';
import { quests } from './story/quests';
import { clovermeadow } from './maps/clovermeadow';
import { gear, gearSets, startGear } from './gear/items';
import { heroRig } from './gear/rig';
import { puddlePuff } from './monsters/puddle-puff';
import { mossbackBoar } from './monsters/mossback-boar';
import { harborGuide } from './npcs/harbor-guide';

export * from './assets/manifests';
export * from './assets/sounds';
export * from './looks';
export { blockedNames, blockedWords } from './story/blocked-names';
export { gear, gearSets, harborGuide, heroRig, props, items, puddlePuff, quests, squire };

/** Everything the first world needs. */
export const startContent = {
  ...{ maps: [sunhavenPort, clovermeadow], props, hero: squire },
  ...{ monsters: [puddlePuff, mossbackBoar], gear, startGear, items, quests, levels },
};
export const npcs = [harborGuide];
