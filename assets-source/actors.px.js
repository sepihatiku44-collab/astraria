// Warrior, Mossling, combat effects and HUD icons. Original art drawn as code.
// Build it with claude-pxl, see README.md in this folder.
pal({
  k: "#1d1b3a",                                              // outline
  h: "#8c5444", H: "#d49450", l: "#f4cc7c", L: "#fff0b8",    // hair
  S: "#d4846c", s: "#ffd2ac", i: "#2c5cb0",                  // skin, eyes
  a: "#22306c", A: "#3454a4", B: "#5488dc", C: "#a0d0f8",    // coat and shoulder plate
  g: "#a06428", G: "#ecac3c", y: "#ffe88c",                  // gold trim
  r: "#8c2444", R: "#d4405c", q: "#ff8474",                  // half cape
  v: "#746c94", V: "#b0a8cc", w: "#f0ecf8",                  // trousers, white
  d: "#4c3040", D: "#80504c", e: "#b47c5c",                  // boots, wood
  1: "#48587c", 2: "#8ca4c4", 3: "#d0e4f0", 4: "#ffffff",    // steel
  o: "#f08038", O: "#ffc060", Y: "#fff4b0",                  // amber energy
  m: "#38501c", M: "#6c8c28", n: "#a4bc3c", N: "#dce474",    // moss (yellower than the meadow)
  c: "#c08860", f: "#f8dcb0",                                // Mossling face
  t: "#982c50", T: "#e8586c", u: "#ffa89c",                  // mushroom cap
  x: "#c8b48c", X: "#efe4c4",                                // dust
})
const R = Math.round
const rad = (d) => (d * Math.PI) / 180

// ------------------------------------------------------------------ Warrior
sprite("_head", `
  ..........H.......
  ......HH.HlHH.....
  ....HHllHllllHH...
  ..HHlllLLlllllHHH.
  ...HllLLLllllllHH.
  .HHlLLLlllllllllH.
  HHllLLllllllllllHH
  ..HlLlllllllllllH.
  .HHllllllHllHlllHH
  HHhllllHHlHHslHHH.
  ..hHllHHsHssssHsH.
  .hhHlHhssssssssss.
  hh.HHHSkkssskksss.
  ..hhHSSikssiiksss.
  ...hhSsikssiiksss.
  ....hSsssssssssS..
  .....SSsssssssS...
  .......SSSSSS.....`)
sprite("_head_yell", { base: "_head" }, (c) => { c.hline(7, 11, 3, "h"); c.hline(12, 11, 2, "h"); c.rect(9, 15, 4, 1, "r"); c.hline(10, 16, 2, "r") })
sprite("_head_hurt", { base: "_head" }, (c) => { c.rect(7, 12, 9, 3, "s"); c.line(7, 12, 8, 13, "k"); c.line(8, 13, 7, 14, "k"); c.line(13, 12, 12, 13, "k"); c.line(12, 13, 13, 14, "k"); c.hline(9, 16, 3, "r") })
sprite("_head_shut", { base: "_head" }, (c) => { c.rect(7, 12, 9, 3, "s"); c.hline(7, 14, 2, "k"); c.hline(11, 14, 3, "k") })

// A greatsword from the hand at (x, y), pointing at angle a (0 = forward, -90 = up)
const sword = (c, x, y, a) => {
  const u = [Math.cos(rad(a)), Math.sin(rad(a))], n = [-u[1], u[0]]
  const at = (f, s) => [R(x + u[0] * f + n[0] * s), R(y + u[1] * f + n[1] * s)]
  const poly = (pts, key) => c.poly(pts.flatMap(([f, s]) => at(f, s)), key)
  c.line(...at(-6, 0), ...at(3, 0), "D", 2)
  c.rect(...at(-7, 0).map((v) => v - 1), 3, 3, "G")
  poly([[4, -3], [34, -3], [40, 0], [34, 3], [4, 3]], "2")
  poly([[4, 0], [36, 0], [34, 3], [4, 3]], "1")
  c.line(...at(5, -3), ...at(34, -3), "3", 1)
  c.line(...at(34, -2), ...at(39, 0), "4", 1)
  c.line(...at(6, 0), ...at(27, 0), "O", 1)
  c.line(...at(4, -5), ...at(4, 5), "G", 2)
  c.px(...at(4, -5), "y")
}

const CX = 64, FEET = 68
const warrior = (c, p) => {
  const X = CX + (p.x ?? 0), Y = FEET + (p.y ?? 0), L = p.lean ?? 0, hip = Y - 12 + (p.crouch ?? 0)
  const chest = hip - 11, hand = p.hand ?? [6, -4], angle = p.angle ?? -128
  const hx = X + hand[0] + L, hy = hip + hand[1]
  // half cape
  const cape = p.cape ?? [0, 0]
  const capeEnd = [X - 11 + L + cape[0], hip + 3 + cape[1]]
  c.poly([X - 5 + L, chest, X - 1 + L, chest + 1, X - 4 + L, hip, capeEnd[0] + 5, capeEnd[1] + 3, capeEnd[0], capeEnd[1], X - 9 + L + R(cape[0] / 2), hip - 5 + R(cape[1] / 2)], "R")
  c.line(X - 5 + L, chest + 1, X - 9 + L + R(cape[0] / 2), hip - 5 + R(cape[1] / 2), "q", 1)
  c.line(X - 9 + L + R(cape[0] / 2), hip - 5 + R(cape[1] / 2), capeEnd[0], capeEnd[1], "q", 1)
  c.line(X - 3 + L, chest + 3, capeEnd[0] + 5, capeEnd[1] + 2, "r", 2)
  if (!p.swordFront) sword(c, hx, hy, angle)
  // far arm
  const off = p.off ?? [-5, -2]
  if (p.offFar !== false) { c.line(X - 3 + L, chest + 3, X + off[0] + L, hip + off[1], "a", 4); c.rect(X + off[0] + L - 1, hip + off[1] - 1, 3, 3, "S") }
  const leg = ([fx, fy = 0, knee = 1], far) => {
    const hx0 = X + (far ? -3 : 2), x = X + fx, y = Y + fy - 1
    const kx = R((hx0 + x) / 2) + knee, ky = R((hip + y) / 2) - 1
    c.line(hx0, hip + 1, kx, ky, far ? "v" : "V", 5); c.line(kx, ky, x, y - 4, far ? "v" : "V", 4)
    if (!far) c.line(hx0 + 1, hip + 1, kx + 1, ky, "w", 1)
    c.rect(x - 2, y - 5, 5, 5, far ? "d" : "D"); c.rect(x - 2, y - 1, 7, 2, far ? "d" : "D")
    if (!far) { c.hline(x - 2, y - 5, 5, "G"); c.vline(x + 1, y - 4, 3, "e") }
  }
  leg(p.far ?? [-4], true)
  leg(p.near ?? [3], false)
  // coat with split tails
  c.poly([X - 6 + L, chest, X + 5 + L, chest, X + 6 + L, hip - 4, X + 7, hip + 3, X - 7, hip + 3, X - 6 + L, hip - 4], "A")
  c.poly([X - 6 + L, chest, X - 2 + L, chest, X - 3, hip + 3, X - 7, hip + 3, X - 6 + L, hip - 4], "a")
  c.line(X + 3 + L, chest + 1, X + 3, hip + 2, "G", 1); c.line(X + 5 + L, chest + 2, X + 6, hip + 1, "B", 1)
  c.hline(X - 7, hip + 3, 15, "G"); c.rect(X - 6 + R(L / 2), hip - 3, 12, 2, "D"); c.rect(X + 1 + R(L / 2), hip - 3, 3, 2, "y")
  const arm = () => {
    c.line(X + 1 + L, chest + 4, hx, hy, "A", 4); c.line(X + 1 + L, chest + 3, hx, hy - 1, "B", 1)
    c.rect(hx - 2, hy - 2, 4, 4, "D"); c.px(hx - 1, hy - 1, "e")
  }
  const overhead = hand[1] <= -12 && hand[0] < 8 // then the arm goes behind the head
  if (overhead) arm()
  const nod = p.nod ?? [0, 0]
  c.stamp(p.face ?? "_head", X - 10 + L + nod[0], chest - 17 + nod[1])
  c.hline(X - 5 + L, chest, 10, "R"); c.hline(X - 4 + L, chest + 1, 8, "r")
  if (p.swordFront) sword(c, hx, hy, angle)
  if (!overhead) arm()
  // shoulder plate
  c.ellipse(X + L, chest + 3, 4, 3, "B"); c.hline(X - 2 + L, chest + 1, 4, "C"); c.hline(X - 3 + L, chest + 5, 7, "G")
}

const run = [
  // near foot, far foot, height: contact, down, pass, up, and the same with the feet swapped
  [[9, -1, 0], [-9, -4, 1], 0], [[6, 0, 1], [-8, -7, 2], 1], [[0, 0, 2], [-2, -7, 4], 0], [[-5, 0, 1], [6, -6, 4], -2],
  [[-9, -4, 1], [9, -1, 0], 0], [[-8, -7, 2], [6, 0, 1], 1], [[-2, -7, 4], [0, 0, 2], 0], [[6, -6, 4], [-5, 0, 1], -2],
]
const clips = {
  idle: [0, 1, 1, 0].map((b, i) => ({ nod: [0, b], hand: [6, -4 + b], angle: -128, cape: [[0, 0], [0, 1], [-1, 1], [-1, 0]][i], off: [-5, -2 + b] })),
  run: run.map(([near, far, y], i) => ({ near, far, y, lean: 4, hand: [-5, -4 + (i % 4 === 3 ? 1 : 0)], angle: 172 + [0, 3, 5, 3][i % 4], off: [[8, -6], [6, -5], [1, -3], [-3, -4], [-5, -4], [-2, -3], [3, -4], [7, -6]][i], cape: [[-6, -6], [-7, -8], [-6, -9], [-7, -7]][i % 4], nod: [1, i % 4 === 1 ? 1 : 0] })),
  jump: [{ near: [5, -7, 3], far: [-5, -1, 1], hand: [4, -3], angle: 158, off: [-7, -9], cape: [-1, 5], nod: [0, -1], y: -2 }],
  apex: [{ near: [5, -5, 3], far: [-6, -3, 1], hand: [5, -5], angle: 165, off: [-8, -9], cape: [-3, -2], y: -2 }],
  fall: [{ near: [5, -1, 2], far: [-6, -5, 1], hand: [6, -9], angle: -160, off: [-9, -12], cape: [-3, -13], nod: [0, 1], y: -2 }],
  land: [{ near: [7, 0, 2], far: [-7, 0, 0], crouch: 4, hand: [6, -3], angle: -150, lean: 2, off: [-6, 0], cape: [-1, -3], nod: [1, 1] }],
  "slash-1": [
    { lean: -2, hand: [-4, -15], angle: -150, near: [6], far: [-6], face: "_head_yell", off: [6, -8], cape: [2, 0] },
    { lean: 5, hand: [9, -11], angle: -42, near: [11, 0, 0], far: [-9, 0, 1], face: "_head_yell", swordFront: 1, off: [-7, -4], cape: [-5, -4] },
    { lean: 5, hand: [10, -5], angle: 22, near: [11, 0, 0], far: [-9, 0, 1], face: "_head_yell", swordFront: 1, off: [-7, -5], cape: [-6, -6] },
    { lean: 5, hand: [9, -3], angle: 42, near: [11, 0, 0], far: [-9, 0, 1], swordFront: 1, off: [-6, -4], cape: [-4, -3] },
    { lean: 3, hand: [8, -3], angle: 48, near: [9, 0, 0], far: [-7, 0, 1], swordFront: 1, cape: [-2, -1] },
  ],
  "slash-2": [
    { lean: 3, hand: [3, 1], angle: 118, near: [9], far: [-7], face: "_head_yell", crouch: 2, off: [7, -7], cape: [-1, 1], swordFront: 1 },
    { lean: 5, hand: [10, -4], angle: 24, near: [11, 0, 0], far: [-9, 0, 1], face: "_head_yell", swordFront: 1, off: [-7, -3], cape: [-4, -2] },
    { lean: 3, hand: [9, -12], angle: -46, near: [11, 0, 0], far: [-8, 0, 1], face: "_head_yell", swordFront: 1, off: [-8, -5], cape: [-2, 2] },
    { lean: 1, hand: [6, -16], angle: -84, near: [10, 0, 0], far: [-7, 0, 1], off: [-7, -5], cape: [1, 3] },
    { lean: 0, hand: [4, -15], angle: -104, near: [8, 0, 0], far: [-6, 0, 1], off: [-6, -4], cape: [1, 1] },
  ],
  "slash-3": [
    { lean: -2, hand: [1, -19], angle: -108, near: [5, 0], far: [-5, 0], y: -1, face: "_head_yell", off: [3, -17], cape: [2, 2] },
    { lean: -3, hand: [-1, -21], angle: -128, near: [4, -4, 2], far: [-5, -2], y: -5, face: "_head_yell", off: [2, -19], cape: [2, 6] },
    { lean: 6, hand: [11, -13], angle: -28, near: [12, 0, 0], far: [-10, 0, 1], face: "_head_yell", swordFront: 1, off: [7, -10], cape: [-6, -9] },
    { lean: 7, hand: [11, -2], angle: 38, near: [13, 0, 0], far: [-11, 0, 1], crouch: 3, face: "_head_yell", swordFront: 1, off: [8, -3], cape: [-7, -11] },
    { lean: 6, hand: [10, -1], angle: 44, near: [13, 0, 0], far: [-10, 0, 1], crouch: 4, swordFront: 1, off: [7, -2], cape: [-4, -5] },
    { lean: 4, hand: [9, -1], angle: 48, near: [11, 0, 0], far: [-8, 0, 1], crouch: 2, swordFront: 1, cape: [-2, -1] },
  ],
  cleave: [
    { lean: -3, hand: [-7, -8], angle: 172, near: [7], far: [-7], crouch: 2, off: [5, -9], cape: [2, 0] },
    { lean: -4, hand: [-9, -9], angle: 164, near: [8], far: [-8], crouch: 4, off: [6, -9], face: "_head_yell", cape: [3, 1] },
    { lean: 5, hand: [11, -8], angle: 8, near: [11, 0, 0], far: [-10, 0, 1], crouch: 2, face: "_head_yell", swordFront: 1, off: [-8, -8], cape: [-7, -8] },
    { lean: -3, hand: [-9, -7], angle: 178, near: [9], far: [-9], crouch: 2, face: "_head_yell", off: [8, -8], cape: [9, -8] },
    { lean: 4, hand: [11, -8], angle: 0, near: [11, 0, 0], far: [-10, 0, 1], crouch: 2, face: "_head_yell", swordFront: 1, off: [-8, -7], cape: [-8, -9] },
    { lean: 3, hand: [9, -5], angle: 26, near: [10, 0, 0], far: [-9, 0, 1], crouch: 3, swordFront: 1, off: [-6, -4], cape: [-4, -4] },
    { lean: 1, hand: [7, -4], angle: 10, near: [7], far: [-6], crouch: 1, swordFront: 1, cape: [-1, -1] },
  ],
  hurt: [
    { lean: -6, hand: [6, 0], angle: 40, near: [7, 0], far: [-2, -1], off: [7, -11], face: "_head_hurt", nod: [-1, 1], cape: [5, -2] },
    { lean: -4, hand: [6, -1], angle: 34, near: [6, 0], far: [-3, 0], off: [6, -9], face: "_head_hurt", nod: [0, 1], cape: [3, 0] },
  ],
  // down on one knee, holding on to the sword
  defeated: [
    { lean: -4, hand: [6, -2], angle: 40, near: [6], far: [-4], off: [5, -9], face: "_head_hurt", cape: [4, 0] },
    { crouch: 3, lean: 2, hand: [10, -8], angle: 84, near: [7, 0, 2], far: [-6, 0, -1], face: "_head_hurt", swordFront: 1, off: [7, -5], nod: [1, 1] },
    { crouch: 6, lean: 4, hand: [11, -13], angle: 90, near: [6, 0, 3], far: [-9, 0, -2], face: "_head_shut", swordFront: 1, off: [9, -11], nod: [2, 3], cape: [0, -3] },
    { crouch: 6, lean: 4, hand: [11, -13], angle: 90, near: [6, 0, 3], far: [-9, 0, -2], face: "_head_shut", swordFront: 1, off: [9, -11], nod: [3, 5], cape: [0, -3] },
  ],
}
for (const [name, poses] of Object.entries(clips)) poses.forEach((p, i) => {
  const id = `warrior_${name.replaceAll("-", "_")}`
  sprite(poses.length === 1 ? id : `${id}_${i}`, { w: 128, h: 72, outline: "k" }, (c) => warrior(c, p))
})

// ------------------------------------------------------------------ Mossling
const mossling = (c, p) => {
  const X = 32 + (p.x ?? 0), Y = 44 + (p.y ?? 0), L = p.lean ?? 0
  const w = 12 + (p.wide ?? 0), top = Y - 21 + (p.squash ?? 0), mid = R((top + Y) / 2)
  const [near, far] = p.feet ?? [[4, 0], [-6, 0]]
  c.rect(X + far[0] - 2, Y - 3 - far[1], 5, 3, "D"); c.rect(X + near[0] - 2, Y - 3 - near[1], 6, 3, "e")
  // shaggy body
  for (let i = -w; i <= w; i++) {
    const k = Math.sqrt(1 - (i / (w + 0.6)) ** 2), y0 = R(mid - (mid - top) * k), tuft = [2, 0, 1, 3, 1][(i + 50) % 5]
    const x = X + i + R(L * k), wide = L ? 2 : 1, end = R(Y - 5 + tuft * 0.7)
    c.rect(x, y0, wide, end - y0, "M")
    if (i > w - 5 || i < -w + 2) c.rect(x, mid, wide, end - mid, "m")
    c.rect(x, end - 1, wide, 2, "m")
  }
  for (const [x, y] of [[-8, 5], [-4, 2], [-9, 10], [-5, 7], [1, 1], [-7, 14], [6, 3]]) c.rect(X + x + L, top + y, 3, 2, "n")
  for (const [x, y] of [[-7, 4], [-3, 1], [-8, 9]]) c.hline(X + x + L, top + y, 2, "N")
  // face
  const fx = X + 4 + L + (p.look ?? 0), fy = mid + 1
  c.ellipse(fx, fy, 7, 5, "f"); c.hline(fx - 5, fy + 4, 10, "c"); c.hline(fx - 3, fy + 5, 7, "c")
  const face = p.face ?? "calm"
  if (face === "hurt") for (const x of [fx - 3, fx + 3]) { c.px(x - 1, fy - 2, "k"); c.px(x, fy - 1, "k"); c.px(x - 1, fy, "k"); c.px(x + 1, fy - 2, "k"); c.px(x + 1, fy, "k") }
  else if (face === "shut") { c.hline(fx - 4, fy, 3, "k"); c.hline(fx + 2, fy, 3, "k") }
  else {
    const tall = face === "wide" ? 5 : 4
    for (const x of [fx - 4, fx + 2]) { c.rect(x, fy - 2, 2, tall, "k"); c.px(x, fy - 2, "4") }
    if (face === "angry") { c.line(fx - 6, fy - 5, fx - 2, fy - 3, "m", 2); c.line(fx + 6, fy - 5, fx + 2, fy - 3, "m", 2) }
  }
  c.px(fx - 6, fy + 2, "u"); c.px(fx + 5, fy + 2, "u")
  if (p.mouth) { c.rect(fx - 1, fy + 2, 3, 2, "r") } else c.hline(fx - 1, fy + 3, 2, "c")
  // a mushroom grows on its head
  const [mx, my] = [X - 3 + L + (p.cap?.[0] ?? 0), top - 1 + (p.cap?.[1] ?? 0)]
  c.rect(mx - 1, my - 2, 4, 5, "f"); c.vline(mx + 2, my - 2, 4, "c")
  c.ellipse(mx + 1, my - 4, 7, 4, "T"); c.rect(mx - 6, my - 3, 15, 5, "_"); c.hline(mx - 6, my - 3, 15, "t"); c.rect(mx - 1, my - 2, 4, 4, "f")
  c.hline(mx - 3, my - 7, 5, "u"); c.rect(mx - 4, my - 6, 2, 2, "w"); c.rect(mx + 3, my - 7, 2, 2, "w"); c.px(mx + 6, my - 5, "w")
}
const mossClips = {
  idle: [{}, { squash: 1, wide: 1 }, { squash: 1, wide: 1, face: "shut" }, {}],
  walk: [
    { feet: [[6, 0], [-7, 1]], y: 0 }, { feet: [[3, 0], [-4, 3]], y: -1, cap: [0, 1] }, { feet: [[-1, 0], [0, 2]], y: 0 },
    { feet: [[-3, 1], [4, 0]], y: 0 }, { feet: [[0, 3], [1, 0]], y: -1, cap: [0, 1] }, { feet: [[4, 2], [-4, 0]], y: 0 },
  ],
  detect: [{ y: -4, squash: -2, wide: -1, face: "wide", mouth: 1, cap: [0, -3], feet: [[3, -1], [-5, -1]] }, { squash: 1, wide: 1, face: "angry" }],
  windup: [{ lean: -3, squash: 3, wide: 2, face: "angry", cap: [-1, 1] }, { lean: -6, squash: 5, wide: 3, face: "angry", mouth: 1, cap: [-2, 1] }],
  attack: [{ lean: 6, x: 4, squash: -1, wide: 1, y: -3, face: "angry", mouth: 1, cap: [2, 1], feet: [[0, -1], [-9, 0]] }, { lean: 5, x: 4, squash: 1, wide: 2, y: -1, face: "angry", mouth: 1, cap: [1, 0], feet: [[3, 0], [-9, 0]] }],
  recover: [{ lean: 2, squash: 5, wide: 3, face: "hurt", cap: [2, 1] }, { lean: 0, squash: 4, wide: 2, face: "shut", cap: [-1, 1] }],
  hurt: [{ lean: -5, x: -2, squash: 1, face: "hurt", mouth: 1, cap: [-3, -2], feet: [[5, 1], [-4, 0]] }, { lean: -3, x: -1, squash: 2, wide: 1, face: "hurt", cap: [-1, 0] }],
}
for (const [name, poses] of Object.entries(mossClips)) poses.forEach((p, i) => {
  sprite(`mossling_${name}_${i}`, { w: 64, h: 48, outline: "k" }, (c) => mossling(c, p))
})
for (let i = 0; i < 4; i++) sprite(`mossling_defeated_${i}`, { w: 64, h: 48, outline: "k" }, (c) => {
  if (i === 0) return mossling(c, { lean: -6, x: -3, y: -3, squash: 2, face: "hurt", mouth: 1, cap: [-4, -6], feet: [[6, 2], [-2, 1]] })
  // it falls apart into leaves, and the mushroom drops
  const spread = [0, 9, 15, 19][i], drop = [0, 6, 16, 26][i]
  for (let n = 0; n < 11; n++) {
    const a = rad(-170 + n * 16), x = R(29 + Math.cos(a) * (spread + (n % 3) * 3)), y = R(30 + Math.sin(a) * spread + drop * 0.55)
    if (y < 43) c.ellipse(x, y, 3 - (i > 2 ? 2 : 1) + (n % 2), 1 + (n % 2 && i < 3 ? 1 : 0), "nMN"[n % 3])
  }
  if (i < 3) { const y = [0, 26, 39][i]; c.ellipse(28, y, 7, 4, "T"); c.hline(21, y + 2, 15, "t"); c.rect(20, y + 3, 17, 3, "_"); c.rect(26, y + 3, 4, 3, "f"); c.rect(24, y - 2, 2, 2, "w"); c.rect(31, y - 3, 2, 2, "w") }
})

// ------------------------------------------------------------------ Effects
// A glowing sword trail around (cx, cy) from angle a0 to a1, thickest near a1
const trail = (c, cx, cy, r0, r1, a0, a1, keys, squash = 1) => {
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) / squash, r = Math.hypot(dx, dy)
    const span = a1 - a0
    let t = ((Math.atan2(dy, dx) * 180) / Math.PI - a0) / span
    const turn = 360 / Math.abs(span)
    while (t < 0) t += turn
    while (t > 1) t -= turn
    if (t < 0 || t > 1) continue
    const inner = r1 - (r1 - r0) * Math.min(1, t * 1.25) * (t > 0.8 ? 1 - (t - 0.8) * 3 : 1)
    if (r > r1 || r < inner) continue
    c.px(x, y, keys[Math.min(keys.length - 1, Math.floor(((r - inner) / (r1 - inner + 0.01)) * keys.length))])
  }
}
const sparks = (c, cx, cy, r, a0, a1, count, squash, seed) => {
  const g = c.rng(seed)
  for (let n = 0; n < count; n++) { const a = rad(a0 + (a1 - a0) * g()), d = r + g() * 7, s = g() > 0.6 ? 2 : 1; c.rect(R(cx + Math.cos(a) * d), R(cy + Math.sin(a) * d * squash), s, s, g() > 0.5 ? "O" : "Y") }
}
const slashes = {
  "slash_1": [[-80, -20, 18], [-80, 40, 18], [-20, 55, 30], [25, 60, 40]],
  "slash_2": [[70, 20, 18], [70, -50, 18], [10, -75, 30], [-40, -85, 40]],
  "slash_3": [[-130, -40, 20], [-130, 45, 18], [-60, 62, 26], [10, 66, 42]],
}
for (const [name, frames] of Object.entries(slashes)) frames.forEach(([a0, a1, inner], i) => {
  const r = name === "slash_3" ? 54 : 47
  sprite(`${name}_${i}`, { w: 112, h: 112 }, (c) => {
    trail(c, 56, 56, inner, r, a0, a1, i < 3 ? "oOYY44" : "oO", 0.86)
    sparks(c, 56, 56, r, a0, a1, 4 + i * 2, 0.86, i + 1)
  })
})
;[[200, 340, 26], [180, 420, 20], [330, 610, 24], [540, 700, 40], [640, 730, 54]].forEach(([a0, a1, inner], i) => {
  sprite(`cleave_${i}`, { w: 160, h: 64 }, (c) => {
    trail(c, 80, 32, inner + 10, 72, a0, a1, i < 4 ? "ooOOYY44" : "oO", 0.36)
    sparks(c, 80, 30, 66, a0, a1, 6 + i * 2, 0.4, i + 5)
  })
})
for (let i = 0; i < 4; i++) sprite(`impact_${i}`, { w: 40, h: 40 }, (c) => {
  const long = [9, 17, 19, 0][i], short = [5, 9, 6, 0][i], core = [6, 5, 0, 0][i]
  for (let n = 0; n < 8; n++) {
    const a = rad(n * 45 + 12), len = n % 2 ? short : long, from = [0, 3, 11, 0][i]
    if (len > from) c.line(R(20 + Math.cos(a) * from), R(20 + Math.sin(a) * from), R(20 + Math.cos(a) * len), R(20 + Math.sin(a) * len), i < 2 ? "Y" : "O", i === 1 && n % 2 === 0 ? 2 : 1)
  }
  if (core) c.circ(20, 20, core, i ? "4" : "Y")
  if (i > 1) for (let n = 0; n < 8; n++) { const a = rad(n * 45 + 30), d = i === 2 ? 15 : 18; c.rect(R(20 + Math.cos(a) * d), R(20 + Math.sin(a) * d), i === 2 ? 2 : 1, i === 2 ? 2 : 1, "O") }
})
for (let i = 0; i < 4; i++) sprite(`dust_${i}`, { w: 32, h: 14 }, (c) => {
  for (const [side, n] of [[-1, 0], [1, 1]]) {
    const x = 16 + side * (4 + i * 3), r = [3, 4, 3, 1][i]
    c.circ(x, 12 - r - (i > 1 ? 1 : 0), r, "X"); if (r > 1) { c.circ(x + side * 4, 12 - r + 1, r - 1, "x"); c.circ(x, 11 - r, r - 1, "X") }
  }
  c.rect(0, 13, 32, 1, "_")
})
sprite("notice", { outline: "k" }, `
  yyy
  yyy
  yYy
  yYy
  .y.
  ...
  yYy
  .y.`)
// Danger has its own shape, not only its own colour
sprite("danger", { outline: "k" }, `
  .....T.....
  ....TTT....
  ....TwT....
  ...TTwTT...
  ...TTwTT...
  ..TTTwTTT..
  ..TTTTTTT..
  .TTTTwTTTT.
  TTTTTTTTTTT
  ttttttttttt`)

// ------------------------------------------------------------------ Damage numbers
const digits = [
  ".www.\nww.ww\nww.ww\nww.ww\nww.ww\nww.ww\n.www.", "..ww.\n.www.\nwwww.\n..ww.\n..ww.\n..ww.\nwwwww".replace("wwww.", "..ww."), "wwww.\n...ww\n...ww\n.www.\nww...\nww...\nwwwww",
  "wwww.\n...ww\n...ww\n.www.\n...ww\n...ww\nwwww.", "ww.ww\nww.ww\nww.ww\nwwwww\n...ww\n...ww\n...ww", "wwwww\nww...\nww...\nwwww.\n...ww\n...ww\nwwww.",
  ".www.\nww...\nww...\nwwww.\nww.ww\nww.ww\n.www.", "wwwww\n...ww\n...ww\n..ww.\n..ww.\n.ww..\n.ww..", ".www.\nww.ww\nww.ww\n.www.\nww.ww\nww.ww\n.www.", ".www.\nww.ww\nww.ww\n.wwww\n...ww\n...ww\n.www.",
]
digits.forEach((grid, n) => {
  sprite(`digit_${n}`, { outline: "k" }, grid)
  sprite(`digit_critical_${n}`, { base: `digit_${n}`, swap: { w: "O" } })
  sprite(`digit_hurt_${n}`, { base: `digit_${n}`, swap: { w: "q" } })
})

// ------------------------------------------------------------------ HUD pictures
sprite("portrait", { w: 34, h: 34 }, (c) => {
  c.rect(0, 0, 34, 34, "a"); c.dither(0, 18, 34, 16, "a", "A", 0.5)
  c.poly([3, 34, 7, 26, 27, 26, 31, 34], "A"); c.ellipse(9, 30, 6, 4, "B"); c.hline(8, 26, 18, "R"); c.hline(8, 27, 18, "r"); c.stamp("_bust", 6, 6)
})
sprite("_bust", { w: 18, h: 18, outline: "k" }, (c) => { c.stamp("_head", 0, 0) })
sprite("icon_attack", { w: 26, h: 26, outline: "k" }, (c) => { sword(c, 6, 20, -45); })
sprite("icon_cleave", { w: 26, h: 26 }, (c) => {
  trail(c, 13, 13, 5, 13, 150, 440, "oOOYY4", 0.72)
  c.stamp("_small_sword", 3, 3)
})
sprite("_small_sword", { w: 20, h: 20, outline: "k" }, (c) => { c.line(3, 17, 6, 14, "D", 2); c.line(7, 13, 17, 3, "2", 3); c.line(8, 11, 17, 2, "4", 1); c.line(4, 10, 10, 16, "G", 2) })
sprite("icon_jump", { w: 26, h: 26, outline: "k" }, (c) => {
  c.poly([13, 2, 23, 12, 17, 12, 17, 17, 9, 17, 9, 12, 3, 12], "Y"); c.hline(9, 16, 8, "O"); c.rect(9, 20, 8, 2, "O")
})

sheet("actors", ["warrior_*", "mossling_*", "slash_*", "cleave_*", "impact_*", "dust_*", "notice", "danger", "digit_*", "portrait", "icon_*"], { pad: 1 })
