// Every layer that can lie on the rig, and how it is drawn. Which layer lies over which is decided by
// the table in packages/content/src/gear/rig.ts, not here.
import { body } from './figure.mjs';
import {
  bannerPlate,
  cometRobe,
  dawnRaiment,
  duskCoat,
  emberScale,
  emberVest,
  eveningGarb,
  fernJerkin,
  lanternRobe,
  lilyHabit,
  moonGown,
  squireTunic,
  swallowCoat,
  templeGi,
  thicketCoat,
  tidewardenPlate,
  vigilRobe,
  wellwaterRobe,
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
  bannerCloak,
  beadString,
  cometCirclet,
  dawnDiadem,
  dawnMantle,
  emberCloak,
  emberHorns,
  eveningCowl,
  fangBand,
  foxHood,
  moonHood,
  moonShawl,
  rippleHat,
  seaCape,
  stargazerHat,
  swallowTails,
  tideHelm,
  tidewardenCloak,
  vigilVeil,
} from './gear/head-back.mjs';
import {
  acornSling,
  dawnMirror,
  dipperStaff,
  dawnquill,
  echoDirk,
  emberfang,
  emberWard,
  featherQuiver,
  harborBlade,
  lanternCrozier,
  leftFang,
  lilyStaff,
  littleMoon,
  moonDisc,
  moonsickle,
  oathcleaver,
  orreryStaff,
  pocketGrimoire,
  reedSaber,
  rightFang,
  riverWraps,
  sparkRod,
  sunBuckler,
  tidebreaker,
  tideShield,
  wellStaff,
  whisperDirk,
  willowBow,
} from './gear/held.mjs';
import { cloverCharm } from './gear/charms.mjs';
import { face, faces, hairOf, hairs } from './looks.mjs';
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
  // What each Calling begins with
  ...{ 'lily-staff': lilyStaff, 'lily-habit': lilyHabit },
  ...{ 'willow-bow': willowBow, 'feather-quiver': featherQuiver, 'fern-jerkin': fernJerkin },
  ...{ 'spark-rod': sparkRod, 'pocket-grimoire': pocketGrimoire, 'dusk-coat': duskCoat },
  ...{ 'reed-saber': reedSaber, 'swallow-coat': swallowCoat, 'swallow-tails': swallowTails },
  ...{ oathcleaver, 'banner-plate': bannerPlate, 'banner-cloak': bannerCloak },
  ...{ 'right-fang': rightFang, 'left-fang': leftFang, 'ember-vest': emberVest },
  ...{ 'fang-band': fangBand, 'evening-cowl': eveningCowl, 'evening-garb': eveningGarb },
  ...{ 'whisper-dirk': whisperDirk, 'echo-dirk': echoDirk },
  ...{ 'river-wraps': riverWraps, 'temple-gi': templeGi, 'bead-string': beadString },
  ...{ 'orrery-staff': orreryStaff, 'little-moon': littleMoon, 'comet-robe': cometRobe },
  ...{ 'comet-circlet': cometCirclet, 'lantern-crozier': lanternCrozier },
  ...{ 'vigil-robe': vigilRobe, 'vigil-veil': vigilVeil },
  ...{ 'dipper-staff': dipperStaff, 'wellwater-robe': wellwaterRobe, 'ripple-hat': rippleHat },
  ...{ 'acorn-sling': acornSling, 'thicket-coat': thicketCoat, 'fox-hood': foxHood },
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

/** What each kind of gear lies on. Only this hides parts of it: other gear is laid over it later. */
const ON_THE_HEAD = new Set([
  ...['tide-helm', 'stargazer-hat', 'dawn-diadem', 'ember-horns', 'moon-hood'],
  ...['fang-band', 'evening-cowl', 'comet-circlet', 'vigil-veil'],
  ...['ripple-hat', 'fox-hood'],
]);

/** The figure without a head. */
export const drawBody = (...at) => drawLayer(body, null, ...at).base;
export const faceIds = Object.keys(faces);
export const drawFace = (id, ...at) => drawLayer(faces[id], null, ...at).base;
export const hairNames = Object.keys(hairs);
/** Hair on a head → { front, back? } */
export const drawHair = (name, pressed, ...at) => drawLayer(face, hairOf(name, pressed), ...at);

/** One piece of gear → { front?, back? } */
export const drawGear = (id, direction, pose) =>
  drawLayer(ON_THE_HEAD.has(id) ? face : body, gear[id], direction, pose);

export const gearIds = Object.keys(gear);
