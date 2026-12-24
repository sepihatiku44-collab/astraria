import { rgb } from '../render/paint.mjs';
import { local } from '../render/skeleton.mjs';
import { skin } from './materials.mjs';

const FACES = {
  // near eye, nose, far eye. Looks to the right and a little to us
  calm: ['.bbb.bb', '.......', '.lll.ll', '.wii.wi', '.wII.wI', '.......', '.......', '....mm.'],
  fierce: ['.bb....', '..bb.bb', '.lll.ll', '.wii.wi', '.wII.wI', '.......', '.......', '....mm.'],
  shout: ['.bb....', '..bb.bb', '.lll.ll', '.wii.wi', '.wII.wI', '.......', '....mm.', '....MM.'],
  closed: ['.bbb.bb', '.......', '.......', '.l.l.ll', '.ll..l.', '.......', '.......', '....mm.'],
  hurt: ['..bb.b.', '.b....b', '.l...l.', '..ll.ll', '.l...l.', '.......', '....mm.', '....MM.'],
};

/** Neck, face and ear. Returns a function from head coordinates to the picture. */
export function drawFace(painter, bones, { eyes, brow, expression = 'fierce' }) {
  const angle = bones.headAngle;
  const at = local(bones.head, angle);
  painter.limb(bones.neck, at(0, -1), 2.1, 2.1, skin);
  const skull = painter.oval(at(0.4, -7.2), 5.9, 6.3, angle, skin, { shadow: true, flat: 0.8 });
  const jaw = painter.shape(
    [at(-3.4, -5.4), at(6, -6.4), at(5.7, -2.6), at(3.4, 0), at(1.4, -0.2), at(-2.6, -2.8)],
    skin,
    { bevel: 2.4, shadow: false, light: (x) => (x < bones.head[0] - 1 ? -0.14 : 0.03) },
  );
  const [r, g, b] = rgb(eyes);
  const key = {
    b: rgb(brow),
    l: rgb('#23131f'),
    w: rgb('#fffaf6'),
    i: [r * 0.55, g * 0.55, b * 0.62],
    I: [r, g, b],
    m: rgb('#8e4038'),
    M: rgb('#5b1c28'),
  };
  const [x, y] = at(-1.4, -9.4);
  painter.stamp(FACES[expression], Math.round(x), Math.round(y), key, { onlyOver: [skull, jaw] });
  return at;
}
