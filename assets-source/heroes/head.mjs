import { rgb } from '../render/paint.mjs';
import { local } from '../render/skeleton.mjs';
import { eyePaint, skin } from './materials.mjs';

const FACES = {
  // brows, near eye, far eye, cheeks, mouth. Turned a little to the right
  calm: [
    '..bbb....bbb..',
    '..............',
    '.lllll..llll..',
    'lldwdd..dwdll.',
    '.ddwdi..dwdi..',
    '.dddii..ddii..',
    '.diiii..diii..',
    '.iIIwi..iIwi..',
    '..III....II...',
    'ppp..MMMM..ppp',
    '.....MrrM.....',
    '......MM......',
  ],
  fierce: [
    '.bbb......bb..',
    '...bb..bb.....',
    '.lllll..llll..',
    'lldwdd..dwdll.',
    '.ddwdi..dwdi..',
    '.dddii..ddii..',
    '.diiii..diii..',
    '.iIIwi..iIwi..',
    '..III....II...',
    'ppp........ppp',
    '.....MMMM.....',
    '..............',
  ],
  shout: [
    '.bbb......bb..',
    '...bb..bb.....',
    '.lllll..llll..',
    'lldwdd..dwdll.',
    '.ddwdi..dwdi..',
    '.dddii..ddii..',
    '.diiii..diii..',
    '.iIIwi..iIwi..',
    '..III....II...',
    'ppp.MMMMMM.ppp',
    '....MrrrrM....',
    '.....MMMM.....',
  ],
  closed: [
    '..............',
    '..bbb....bbb..',
    '..............',
    '..............',
    '..lll....lll..',
    '.ll.ll..ll.ll.',
    '.l...l..l...l.',
    '..............',
    '..............',
    'ppp..MMMM..ppp',
    '.....MrrM.....',
    '......MM......',
  ],
  faint: [
    '..............',
    '...bb....bb...',
    '..............',
    '..............',
    '..............',
    '..............',
    '.l...l..l...l.',
    '..lll....lll..',
    '..............',
    'ppp........ppp',
    '......MM......',
    '..............',
  ],
  hurt: [
    '....bb..bb....',
    '..bb......bb..',
    '..............',
    '.ll........ll.',
    '...ll....ll...',
    '.....l..l.....',
    '...ll....ll...',
    '.ll........ll.',
    '..............',
    'ppp..MMMM..ppp',
    '.....MrrM.....',
    '..............',
  ],
};

/** Neck, face and ear. Returns a function from head coordinates to the picture. */
export function drawFace(painter, bones, { eyes, brow, expression = 'fierce' }) {
  const angle = bones.headAngle;
  const at = local(bones.head, angle);
  painter.limb(at(0, 1.4), at(0, -1), 1.3, 1.3, skin);
  const skull = painter.oval(at(0.4, -7.2), 6.9, 6.3, angle, skin, {
    flat: 0.7,
    light: () => 0.08,
  });
  const jaw = painter.shape(
    [at(-4, -5.4), at(6.8, -6.2), at(6.6, -3), at(4.6, -0.6), at(1.4, 0), at(-2.6, -1.6)],
    skin,
    { bevel: 2.4, shadow: false, light: (x) => (x < bones.head[0] - 1 ? -0.06 : 0.1) },
  );
  const [iris, light] = eyePaint(eyes);
  const key = {
    b: rgb(brow),
    l: rgb('#23131f'),
    d: rgb('#33203c'),
    p: rgb('#f7a196'),
    w: rgb('#fffaf6'),
    i: iris,
    I: light,
    r: rgb('#f2707c'),
    M: rgb('#7a2638'),
  };
  const [x, y] = at(-1.9, -7.6);
  painter.stamp(FACES[expression], Math.round(x), Math.round(y), key, { onlyOver: [skull, jaw] });
  return at;
}
