import { squire } from './classes/squire';
import { props } from './maps/props';
import { sunhavenPort } from './maps/sunhaven-port';
import { gear, gearSets, startGear } from './gear/items';
import { heroRig } from './gear/rig';
import { puddlePuff } from './monsters/puddle-puff';
import { harborGuide } from './npcs/harbor-guide';

export * from './assets/manifests';
export * from './assets/sounds';
export { gear, gearSets, harborGuide, heroRig, props, puddlePuff, squire, sunhavenPort };

/** Everything the first world needs. */
export const startContent = {
  ...{ map: sunhavenPort, props, hero: squire, monsters: [puddlePuff] },
  ...{ gear, startGear },
};
export const npcs = [harborGuide];
