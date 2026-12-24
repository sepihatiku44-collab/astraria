import type { PropDefinition } from '@aetheria/shared';

/** A solid with its middle at x 0 that ends at the front edge of the thing. */
const block = (id: string, width: number, height: number, front = 2): PropDefinition => ({
  id,
  solids: [{ x: -width / 2, y: front - height, width, height }],
});
const free = (id: string): PropDefinition => ({ id, solids: [] });

/** What can stand on a map. The pictures have the same IDs: assets-source/world/props.mjs. */
export const props: readonly PropDefinition[] = [
  block('cottage-coral', 104, 54),
  block('cottage-teal', 104, 54),
  block('lumen-well', 66, 38, 14),
  block('tree-round', 16, 10),
  block('tree-blossom', 16, 10),
  block('palm', 12, 8),
  block('bush', 26, 12),
  block('crate', 24, 14),
  block('barrel', 18, 12),
  block('lamp', 8, 6),
  block('stall', 62, 26),
  block('signpost', 10, 6),
  block('fence', 32, 6),
  block('rock', 30, 16),
  block('boat', 84, 30, 10),
  block('bollard', 10, 7),
  {
    id: 'garden-gate',
    solids: [{ x: -14, y: -66, width: 28, height: 72 }],
  },
  block('windmill', 70, 40),
  block('hay-bale', 34, 16),
  block('old-stone', 26, 12),
  free('clover-patch'),
  free('flowers-sun'),
  free('flowers-sea'),
  free('grass-tuft'),
];
