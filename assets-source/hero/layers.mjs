// Every layer that can lie on the rig, and how it is drawn. Which layer lies over which is decided by
// the table in packages/content/src/gear/rig.ts, not here.
import { material } from '../render/paint.mjs';
import { body, hair, head } from './figure.mjs';
import {
  dawnRaiment,
  emberScale,
  lanternRobe,
  moonGown,
  squireTunic,
  tidewardenPlate,
} from './gear/body.mjs';
import {
  dawnBoots,
  dawnGloves,
  emberClaws,
  emberTreads,
  moonGloves,
  moonSlippers,
  tideGauntlets,
  tideGreaves,
  travelBoots,
  travelGloves,
} from './gear/hands-feet.mjs';
import {
  dawnDiadem,
  dawnMantle,
  emberCloak,
  emberHorns,
  moonHood,
  moonShawl,
  seaCape,
  stargazerHat,
  tideHelm,
  tidewardenCloak,
} from './gear/head-back.mjs';
import {
  dawnMirror,
  dawnquill,
  emberfang,
  emberWard,
  harborBlade,
  moonDisc,
  moonsickle,
  sunBuckler,
  tidebreaker,
  tideShield,
  wellStaff,
} from './gear/held.mjs';
import { cloverCharm } from './gear/charms.mjs';
import { drawLayer } from './rig.mjs';

export const gear = {
  ...{ 'harbor-blade': harborBlade, tidebreaker, 'well-staff': wellStaff },
  ...{ 'sun-buckler': sunBuckler, 'tide-shield': tideShield },
  ...{ 'tide-helm': tideHelm, 'stargazer-hat': stargazerHat },
  ...{ 'squire-tunic': squireTunic, 'tidewarden-plate': tidewardenPlate },
  ...{ 'travel-gloves': travelGloves, 'tide-gauntlets': tideGauntlets },
  ...{ 'travel-boots': travelBoots, 'tide-greaves': tideGreaves },
  ...{ 'sea-cape': seaCape, 'tidewarden-cloak': tidewardenCloak },
  'lantern-robe': lanternRobe,
  'clover-charm': cloverCharm,
  // Dawnfeather
  ...{ dawnquill, 'dawn-mirror': dawnMirror, 'dawn-diadem': dawnDiadem },
  ...{ 'dawn-raiment': dawnRaiment, 'dawn-gloves': dawnGloves, 'dawn-boots': dawnBoots },
  'dawn-mantle': dawnMantle,
  // Emberwyrm
  ...{ emberfang, 'ember-ward': emberWard, 'ember-horns': emberHorns },
  ...{ 'ember-scale': emberScale, 'ember-claws': emberClaws, 'ember-treads': emberTreads },
  'ember-cloak': emberCloak,
  // Moonwhisper
  ...{ moonsickle, 'moon-disc': moonDisc, 'moon-hood': moonHood },
  ...{ 'moon-gown': moonGown, 'moon-gloves': moonGloves, 'moon-slippers': moonSlippers },
  'moon-shawl': moonShawl,
};

const honey = material('4e2722 7e4530 b8733e e3a354 f9d081 ffefb8', { shine: 0.2, ambient: 0.3 });

/** The Squire: honey-coloured hair that the sea wind has blown to one side. */
const windblown = {
  colour: honey,
  open: 1.36,
  fringe: (a) => 0.3 - 0.24 * Math.abs(Math.sin(a * 2.9 + 0.9)) + 0.12 * Math.cos(a * 2),
  tufts: [
    // The crown, blown to one side
    [[3, 8.6, -1], [-5.4, 16.6, 1], 4, true],
    [[4.6, 8.6, -2], [3.4, 15.6, -5], 3.4, true],
    [[-4, 7.6, -1], [-12.6, 11.6, -1], 3.6, true],
    [[6, 6.4, -4], [12.6, 9.6, -7], 3.4, true],
    // The fringe
    [[1.5, 8.4, 8.4], [-5.2, 1.4, 11.4], 2.8],
    [[2.6, 8.4, 8.4], [3.4, 2, 11.6], 2.5],
    [[6, 7.4, 5.4], [9.6, 1.6, 6.4], 2.4],
    [[-6, 7.4, 5], [-10.2, 1, 5.6], 2.4],
    // The sides
    [[-9, 3, -1.4], [-12.8, -7.6, -0.6], 3],
    [[9, 3, -1.4], [12.8, -7.6, -0.6], 3],
    [[-9, 4, -4], [-15.6, -1.6, -5], 3.4],
    [[9, 4, -4], [15.6, -1.6, -5], 3.4],
    // The neck
    [[-6.4, 0, -7], [-10, -10, -9.4], 3.8],
    [[6.4, 0, -7], [10, -10, -9.4], 3.8],
    [[-1.6, 1, -9], [-3.6, -12, -11], 4.2],
    [[2.6, 1, -9], [4.4, -11.4, -11], 4.2],
  ],
};
const face = head({ eyes: '#2f9fb4', brow: '#8f5434' });
/** What each kind of gear lies on. Only this hides parts of it: other gear is laid over it later. */
const ON_THE_HEAD = new Set([
  ...['tide-helm', 'stargazer-hat', 'dawn-diadem', 'ember-horns', 'moon-hood'],
]);

/** The figure itself, in one atlas: sprite → draw(direction, pose). */
export const figureLayers = {
  body: (...at) => drawLayer(body, null, ...at).base,
  'face-calm': (...at) => drawLayer(face, null, ...at).base,
  'hair-windblown': (...at) => drawLayer(face, hair(windblown), ...at).front,
  'hair-windblown-pressed': (...at) => drawLayer(face, hair(windblown, true), ...at).front,
};

/** One piece of gear → { front?, back? } */
export const drawGear = (id, direction, pose) =>
  drawLayer(ON_THE_HEAD.has(id) ? face : body, gear[id], direction, pose);

export const gearIds = Object.keys(gear);
