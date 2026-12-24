// Small things that hang on the hero.
import { material } from '../../render/paint.mjs';
import { gold, leather } from '../materials.mjs';

const leaf = material('14603a 2c9448 5ccc58 a8f07c e8ffc0', { shine: 0.5, ambient: 0.42 });

/** A clover with four leaves, set in gold, on a cord around the neck. */
export function cloverCharm(rig) {
  const { chest, neck } = rig.joints;
  const middle = [chest[0], chest[1] - 1.4, chest[2] + 6.6];
  rig.add(
    middle,
    () => {
      if (rig.fy < -0.2) return;
      for (const side of [-1, 1])
        rig.limb([neck[0] + side * 4.4, neck[1] + 0.6, neck[2] + 2.6], middle, 0.6, 0.6, leather, {
          shadow: false,
        });
      const [x, y] = rig.at(middle);
      for (const [dx, dy] of [
        [-1.9, -1.7],
        [1.9, -1.7],
        [-1.9, 1.9],
        [1.9, 1.9],
      ])
        rig.painter.oval([x + dx, y + dy], 2.1, 2.1, 0, leaf, { shadow: false });
      rig.painter.oval([x, y], 1, 1, 0, gold, { shadow: false });
    },
    { extra: 14 },
  );
}
