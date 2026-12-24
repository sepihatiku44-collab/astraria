import { squire } from './classes/squire';
import { props } from './maps/props';
import { sunhavenPort } from './maps/sunhaven-port';
import { puddlePuff } from './monsters/puddle-puff';
import { harborGuide } from './npcs/harbor-guide';

export * from './assets/manifests';
export * from './assets/sounds';
export { harborGuide, props, puddlePuff, squire, sunhavenPort };

/** Everything the first world needs. */
export const startContent = { map: sunhavenPort, props, hero: squire, monsters: [puddlePuff] };
export const npcs = [harborGuide];
