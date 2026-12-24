import type { RigDefinition } from '@aetheria/shared';

/**
 * The figure of all heroes. The drawings are in assets-source/hero, and its clips.mjs has the same
 * clips. A test compares both with the finished pictures.
 */
export const heroRig: RigDefinition = {
  id: 'hero',
  layers: [
    'cape-back',
    'weapon-back',
    'offhand-back',
    'charm-back',
    'boots-back',
    'gloves-back',
    'clothes-back',
    'costume-back',
    'head-back',
    'hair-back',
    'body',
    'boots',
    'clothes',
    'costume',
    'gloves',
    'cape',
    'charm',
    'face',
    'hair',
    'headgear',
    'offhand',
    'weapon',
  ],
  slots: {
    weapon: { front: 'weapon', back: 'weapon-back' },
    offhand: { front: 'offhand', back: 'offhand-back' },
    head: { front: 'headgear', back: 'head-back' },
    body: { front: 'clothes', back: 'clothes-back' },
    gloves: { front: 'gloves', back: 'gloves-back' },
    boots: { front: 'boots', back: 'boots-back' },
    'accessory-1': { front: 'cape', back: 'cape-back' },
    'accessory-2': { front: 'charm', back: 'charm-back' },
    costume: { front: 'costume', back: 'costume-back' },
  },
  clips: {
    idle: { frames: 8, frameRate: 6 },
    walk: { frames: 8, frameRate: 13 },
    swing: { frames: 6, frameRate: null },
    crescent: { frames: 10, frameRate: null },
    brace: { frames: 6, frameRate: null },
    bash: { frames: 6, frameRate: null },
    rally: { frames: 6, frameRate: null },
    nova: { frames: 9, frameRate: null },
    dash: { frames: 3, frameRate: null },
    hurt: { frames: 1, frameRate: null },
    defeated: { frames: 4, frameRate: null },
  },
  pivot: { x: 64 / 128, y: 92 / 116 },
};
