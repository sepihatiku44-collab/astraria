// Vanguard, Mossling, combat effects and HUD pictures. Original art drawn as code.
// The Vanguard follows the owner's character sheet. Build it with claude-pxl, see README.md.
pal({
  k: "#1d1b3a",                                              // outline
  h: "#30242b", H: "#4b383d", l: "#705655", L: "#9a7f79",    // hair
  5: "#b9b4c6", 6: "#f4f2f8",                                // white streak
  S: "#dc9a80", s: "#ffe0c8", i: "#1f50c0", I: "#64b0ff",    // skin, eyes
  a: "#1b2f74", A: "#2e56b7", B: "#4c7fe4", C: "#92c2ff",    // cape, scarf, tabard
  g: "#94641c", G: "#e2ae38", y: "#ffe88c",                  // gold trim
  v: "#262a40", V: "#434a66",                                // black cloth
  d: "#46291c", D: "#7a4c30", e: "#b47c5c",                  // leather
  1: "#5a6480", 2: "#9aa2b8", 3: "#d8dce8", 4: "#ffffff",    // steel
  7: "#1c5cd8", 8: "#3cb0ff", 9: "#a4ecff",                  // blue sword light
  o: "#f08038", O: "#ffc060", Y: "#fff4b0",                  // golden light
  r: "#8c2444", q: "#ff8474", w: "#f0ecf8",                  // mouth, numbers
  m: "#38501c", M: "#6c8c28", n: "#a4bc3c", N: "#dce474",    // moss (yellower than the meadow)
  c: "#c08860", f: "#f8dcb0",                                // Mossling face
  t: "#982c50", T: "#e8586c", u: "#ffa89c",                  // mushroom cap
  x: "#c8b48c", X: "#efe4c4",                                // dust
})
const R = Math.round
const rad = (d) => (d * Math.PI) / 180

// ------------------------------------------------------------------ Vanguard
sprite("_head", `
  .........H.......H........
  ....H....HH.....HH........
  ....HH...HlHHHHHHlH.......
  .....HHHHHllllllHllHHH....
  ..H...HllllllLL666HllHH...
  ..HHHHHlllLLlll6666HlllHH.
  ...HHllllLLlll66665HllllHH
  HH..HlllLLlll66665HlllllHH
  .HHHHlllllll66665HllHlllHH
  ..HHllllll66665HHlllHllHH.
  ...HHll6666655HlllHHslHHHH
  .HHHll55555HHllHHllHssHlHH
  HHHllHHHHllHHsHHllsssHlHH.
  .hHHlHsHHHHsssHHssssshHHH.
  ...hHHsSsHkkkksssskkkhHHh.
  ..hhHSSsss4ki4sssski4sHh..
  .hhhhSSsss4iI4sssiI4shh...
  ....hhSssssIIsssssIIssh...
  .....h.ssssssssssssssS....
  ........SsssssssSsssS.....
  ..........SSssssssSS......`)
const eyes = (c) => { c.rect(10, 14, 4, 4, "s"); c.rect(17, 14, 4, 4, "s") }
sprite("_head_yell", { base: "_head" }, (c) => { c.rect(14, 18, 4, 2, "r"); c.hline(15, 19, 2, "q") })
sprite("_head_hurt", { base: "_head" }, (c) => {
  eyes(c)
  c.line(10, 14, 13, 15, "k"); c.line(12, 16, 10, 17, "k"); c.line(20, 14, 17, 15, "k"); c.line(18, 16, 20, 17, "k"); c.rect(14, 19, 3, 1, "r")
})
sprite("_head_shut", { base: "_head" }, (c) => { eyes(c); c.hline(10, 16, 4, "k"); c.hline(17, 16, 3, "k") })

// The sword from the hand at (x, y), pointing at angle a (0 = forward, -90 = up)
const sword = (c, x, y, a) => {
  const u = [Math.cos(rad(a)), Math.sin(rad(a))], n = [-u[1], u[0]]
  const at = (f, s) => [R(x + u[0] * f + n[0] * s), R(y + u[1] * f + n[1] * s)]
  const poly = (pts, key) => c.poly(pts.flatMap(([f, s]) => at(f, s)), key)
  c.line(...at(-5, 0), ...at(3, 0), "V", 2)
  c.rect(...at(-6, 0).map((v) => v - 1), 3, 3, "G")
  poly([[5, -2], [9, -3], [30, -2], [38, 0], [30, 3], [9, 4], [5, 3]], "3")
  poly([[5, 1], [37, 1], [30, 3], [9, 4], [5, 3]], "2")
  c.line(...at(8, 0), ...at(30, 0), "8", 1)
  c.line(...at(8, 1), ...at(18, 1), "7", 1)
  c.line(...at(9, -2), ...at(30, -2), "4", 1); c.line(...at(30, -1), ...at(37, 0), "4", 1)
  c.line(...at(4, -4), ...at(4, 5), "G", 2)
  c.px(...at(4, -5), "y"); c.px(...at(4, -4), "y"); c.px(...at(4, 0), "I")
}

// Kite shield, middle at (x, y)
sprite("_shield", `
  ......3......
  ...33yGy33...
  .334GAyAG432.
  334GAAyAAG432
  34BAAGyGAAA32
  34BAGGyGGAA32
  34GGyyyyyGG22
  34AGAAyAAGa22
  34BAAAyAAAa2.
  .34BAAyAAa22.
  .34BAAyAAa22.
  ..34BGyGa22..
  ...34AyA22...
  ....34y22....
  .....3G2.....
  ......2......`)

const CX = 64, FEET = 84
const warrior = (c, p) => {
  const X = CX + (p.x ?? 0), Y = FEET + (p.y ?? 0), L = p.lean ?? 0, hip = Y - 11 + (p.crouch ?? 0)
  const chest = hip - 11, hand = p.hand ?? [-8, 0], angle = p.angle ?? 160
  const hx = X + hand[0] + L, hy = hip + hand[1]
  const off = p.off ?? [8, -2], ox = X + off[0] + L, oy = hip + off[1]
  // cape: hangs from both shoulders, ends in a gold hem with the lily
  const [fx, fy] = p.cape ?? [0, 0]
  const e0 = [X - 19 + L + fx, hip + 7 + fy], e1 = [X - 5 + L + R(fx * 0.7), hip + 10 + R(fy * 0.6)]
  const mid = [X - 13 + L + R(fx / 2), hip - 5 + R(fy / 2)]
  c.poly([X - 6 + L, chest, X + 3 + L, chest, X + 1 + L, hip, e1[0], e1[1], e0[0], e0[1], mid[0], mid[1]], "A")
  c.line(X - 6 + L, chest + 1, mid[0] + 1, mid[1], "B", 2); c.line(mid[0] + 1, mid[1], e0[0] + 2, e0[1] - 3, "B", 1)
  c.line(X - 2 + L, chest + 4, e1[0] - 3, e1[1] - 4, "a", 3)
  c.line(e0[0], e0[1] - 1, e1[0], e1[1] - 1, "G", 2); c.line(e0[0], e0[1] - 1, mid[0], mid[1] + 1, "G", 1)
  const lily = [R((e0[0] + e1[0]) / 2), R((e0[1] + e1[1]) / 2) - 5]
  c.vline(lily[0], lily[1] - 1, 4, "y"); c.hline(lily[0] - 1, lily[1] + 1, 3, "G")
  if (p.shield === "back") c.stamp("_shield", ox - 6, oy - 8)
  if (!p.swordFront) sword(c, hx, hy, angle)
  // far arm
  c.line(X + 3 + L, chest + 4, ox, oy, "v", 4); c.rect(ox - 2, oy - 2, 4, 4, "1")
  const leg = ([footX, footY = 0, knee = 1], far) => {
    const hx0 = X + (far ? -3 : 3), x = X + footX, y = Y + footY - 1
    const kx = R((hx0 + x) / 2) + knee, ky = R((hip + y) / 2) - 1
    c.line(hx0, hip + 1, kx, ky, far ? "v" : "V", 5)
    c.line(kx, ky + 1, x, y - 3, far ? "1" : "2", 5)
    if (!far) c.line(kx + 1, ky + 1, x + 1, y - 3, "3", 2)
    c.rect(kx - 2, ky - 1, 5, 3, far ? "g" : "G"); if (!far) c.hline(kx - 1, ky - 1, 3, "y")
    c.rect(x - 2, y - 2, 7, 3, far ? "1" : "2"); c.rect(x + 3, y - 1, 3, 2, far ? "g" : "G")
    if (!far) c.hline(x - 1, y - 2, 4, "3")
  }
  leg(p.far ?? [-5], true)
  leg(p.near ?? [4], false)
  // skirt plates with the blue tabard between them
  const sway = p.sway ?? 0
  c.poly([X - 6 + L, hip - 4, X + 7 + L, hip - 4, X + 9, hip + 3, X - 8, hip + 3], "2")
  c.poly([X - 5 + L, hip - 4, X + 1 + L, hip - 4, X, hip + 3, X - 6, hip + 3], "3")
  c.hline(X - 8, hip + 3, 17, "G")
  c.poly([X + 1 + L, hip - 3, X + 6 + L, hip - 3, X + 7 + sway, hip + 6, X + 4 + sway, hip + 8, X + 1 + sway, hip + 6], "A")
  c.line(X + 1 + L, hip - 2, X + 1 + sway, hip + 5, "G", 1); c.line(X + 6 + L, hip - 2, X + 6 + sway, hip + 5, "G", 1)
  c.px(X + 4 + sway, hip + 4, "y"); c.px(X + 3 + sway, hip + 6, "G"); c.px(X + 4 + sway, hip + 6, "G")
  // chest plate and emblem
  c.poly([X - 6 + L, chest, X + 7 + L, chest, X + 7 + L, hip - 4, X - 5 + L, hip - 4], "3")
  c.poly([X + 4 + L, chest, X + 7 + L, chest, X + 7 + L, hip - 4, X + 3 + L, hip - 4], "2")
  c.line(X - 5 + L, chest + 1, X - 5 + L, hip - 5, "2", 1); c.hline(X - 3 + L, chest + 6, 9, "1")
  c.px(X + 2 + L, chest + 3, "y"); c.hline(X + L, chest + 4, 5, "G"); c.hline(X + 1 + L, chest + 5, 3, "G"); c.px(X + 2 + L, chest + 6, "G")
  c.rect(X - 6 + L, hip - 4, 13, 2, "D"); c.rect(X + 2 + L, hip - 5, 3, 3, "y"); c.px(X + 3 + L, hip - 4, "D"); c.rect(X - 5 + L, hip - 3, 3, 3, "d")
  const arm = () => {
    const sx = X - 4 + L, sy = chest + 4, mx = R((sx + hx) / 2), my = R((sy + hy) / 2)
    c.line(sx, sy, hx, hy, "V", 4); c.line(mx, my, hx, hy, "3", 4); c.line(mx, my + 1, hx, hy + 1, "2", 2)
    c.rect(mx - 1, my - 1, 3, 3, "G"); c.rect(hx - 2, hy - 2, 4, 4, "v"); c.px(hx - 1, hy - 1, "V")
  }
  const overhead = hand[1] <= -12 && hand[0] < 8 // then the arm goes behind the head
  if (overhead) arm()
  const nod = p.nod ?? [0, 0]
  if (p.swordFront) sword(c, hx, hy, angle)
  // far shoulder, scarf, head
  c.ellipse(X + 6 + L, chest + 2, 3, 3, "2"); c.hline(X + 4 + L, chest + 4, 5, "G")
  c.rect(X - 5 + L, chest - 2, 12, 4, "A"); c.hline(X - 3 + L, chest + 1, 9, "B"); c.hline(X - 3 + L, chest + 2, 7, "a")
  c.stamp(p.face ?? "_head", X - 13 + L + nod[0], chest - 21 + nod[1])
  if (p.shield !== "back" && p.shield !== false) c.stamp("_shield", ox - 6, oy - 7)
  if (!overhead) arm()
  // near shoulder plate
  c.ellipse(X - 5 + L, chest + 3, 5, 4, "3"); c.ellipse(X - 4 + L, chest + 4, 3, 2, "2"); c.hline(X - 8 + L, chest, 5, "4"); c.line(X - 10 + L, chest + 5, X - 1 + L, chest + 6, "G", 2); c.hline(X - 8 + L, chest + 5, 4, "y")
}

const run = [
  // near foot, far foot, height: contact, down, pass, up, and the same with the feet swapped
  [[9, -1, 0], [-9, -4, 1], 0], [[6, 0, 1], [-8, -7, 2], 1], [[0, 0, 2], [-2, -7, 4], 0], [[-5, 0, 1], [6, -6, 4], -2],
  [[-9, -4, 1], [9, -1, 0], 0], [[-8, -7, 2], [6, 0, 1], 1], [[-2, -7, 4], [0, 0, 2], 0], [[6, -6, 4], [-5, 0, 1], -2],
]
const back = { shield: "back" }
const swing = { ...back, swordFront: 1, face: "_head_yell" }
const clips = {
  idle: [0, 1, 1, 0].map((b, i) => ({ nod: [0, b], hand: [-7, -1 + b], angle: 158 - b, off: [9, -3 + b], cape: [[-2, -2], [-3, -3], [-4, -3], [-3, -2]][i] })),
  run: run.map(([near, far, y], i) => ({ near, far, y, lean: 4, hand: [-10, -1 + (i % 4 === 3 ? 1 : 0)], angle: 162 + [0, 3, 5, 2][i % 4], off: [9 + [0, 1, 1, 0][i % 4], -5 + [0, 1, 0, -1][i % 4]], cape: [[-10, -14], [-11, -17], [-10, -19], [-11, -16]][i % 4], nod: [1, i % 4 === 1 ? 1 : 0], sway: -3 })),
  jump: [{ near: [5, -7, 3], far: [-5, -1, 1], hand: [-8, -3], angle: 142, off: [10, -7], cape: [-1, 4], nod: [0, -1], y: -2 }],
  apex: [{ near: [5, -5, 3], far: [-6, -3, 1], hand: [-9, -5], angle: 160, off: [10, -6], cape: [-5, -5], y: -2 }],
  fall: [{ near: [5, -1, 2], far: [-6, -5, 1], hand: [-10, -9], angle: -164, off: [10, -8], cape: [-5, -20], nod: [0, 1], y: -2, sway: -1 }],
  land: [{ near: [7, 0, 2], far: [-7, 0, 0], crouch: 4, hand: [-9, -3], angle: 176, lean: 2, off: [9, -3], cape: [-3, -6], nod: [1, 1] }],
  "slash-1": [
    { ...back, lean: -2, hand: [-6, -16], angle: -150, near: [6], far: [-6], face: "_head_yell", off: [8, -6], shield: true, cape: [2, 0] },
    { ...swing, lean: 5, hand: [9, -11], angle: -42, near: [11, 0, 0], far: [-9, 0, 1], off: [-8, -4], cape: [-8, -8] },
    { ...swing, lean: 5, hand: [11, -5], angle: 22, near: [11, 0, 0], far: [-9, 0, 1], off: [-9, -5], cape: [-10, -11] },
    { ...swing, lean: 5, hand: [10, -3], angle: 38, near: [11, 0, 0], far: [-9, 0, 1], face: "_head", off: [-8, -4], cape: [-7, -6] },
    { ...swing, lean: 3, hand: [9, -3], angle: 40, near: [9, 0, 0], far: [-7, 0, 1], face: "_head", off: [-7, -3], cape: [-3, -2] },
  ],
  "slash-2": [
    { ...swing, lean: 3, hand: [2, 0], angle: 150, near: [9], far: [-7], crouch: 2, off: [-8, -5], cape: [-2, 0] },
    { ...swing, lean: 5, hand: [11, -4], angle: 24, near: [11, 0, 0], far: [-9, 0, 1], off: [-9, -3], cape: [-8, -5] },
    { ...swing, lean: 3, hand: [11, -11], angle: -44, near: [11, 0, 0], far: [-8, 0, 1], off: [-9, -5], cape: [-5, 0] },
    { ...back, lean: 1, hand: [7, -17], angle: -76, near: [10, 0, 0], far: [-7, 0, 1], off: [-8, -5], cape: [0, 1] },
    { ...back, lean: 0, hand: [4, -17], angle: -104, near: [8, 0, 0], far: [-6, 0, 1], off: [-7, -4], cape: [0, 0] },
  ],
  "slash-3": [
    { ...back, lean: -2, hand: [0, -22], angle: -108, near: [5, 0], far: [-5, 0], y: -1, face: "_head_yell", off: [-9, -8], cape: [1, 0] },
    { ...back, lean: -3, hand: [-2, -24], angle: -132, near: [4, -4, 2], far: [-5, -2], y: -5, face: "_head_yell", off: [-9, -10], cape: [1, 4] },
    { ...swing, lean: 6, hand: [12, -12], angle: -28, near: [12, 0, 0], far: [-10, 0, 1], off: [-9, -9], cape: [-9, -14] },
    { ...swing, lean: 7, hand: [12, -2], angle: 26, near: [13, 0, 0], far: [-11, 0, 1], crouch: 3, off: [-10, -6], cape: [-11, -17] },
    { ...swing, lean: 6, hand: [11, -2], angle: 28, near: [13, 0, 0], far: [-10, 0, 1], crouch: 4, face: "_head", off: [-9, -5], cape: [-7, -9] },
    { ...swing, lean: 4, hand: [10, -2], angle: 32, near: [11, 0, 0], far: [-8, 0, 1], crouch: 2, face: "_head", off: [-8, -4], cape: [-3, -3] },
  ],
  cleave: [
    // the sword is raised and gathers light, then two turns, then a blow to the ground
    { ...back, lean: -1, hand: [2, -21], angle: -86, near: [6], far: [-7], crouch: 2, off: [-9, -7], cape: [-2, -4], face: "_head_shut" },
    { ...back, lean: -1, hand: [2, -24], angle: -90, near: [6], far: [-7], crouch: 1, off: [-10, -9], cape: [-4, -12], face: "_head_yell" },
    { ...swing, lean: 5, hand: [12, -8], angle: 4, near: [11, 0, 0], far: [-10, 0, 1], crouch: 2, off: [-10, -8], cape: [-11, -13] },
    { ...back, lean: -3, hand: [-11, -8], angle: 180, near: [9], far: [-9], crouch: 2, face: "_head_yell", off: [11, -9], shield: true, cape: [14, -10] },
    { ...swing, lean: 4, hand: [12, -9], angle: -4, near: [11, 0, 0], far: [-10, 0, 1], crouch: 2, off: [-10, -8], cape: [-12, -14] },
    { ...back, lean: -3, hand: [0, -25], angle: -118, near: [4, -5, 2], far: [-5, -3], y: -8, face: "_head_yell", off: [-9, -10], cape: [2, 4] },
    { ...swing, lean: 7, hand: [12, -1], angle: 24, near: [13, 0, 0], far: [-11, 0, 1], crouch: 4, off: [-10, -6], cape: [-11, -18] },
    { ...swing, lean: 5, hand: [11, -2], angle: 28, near: [12, 0, 0], far: [-9, 0, 1], crouch: 3, face: "_head", off: [-9, -5], cape: [-5, -6] },
  ],
  hurt: [
    { lean: -6, hand: [-8, -6], angle: -170, near: [7, 0], far: [-2, -1], off: [11, -10], face: "_head_hurt", nod: [-1, 1], cape: [6, -3] },
    { lean: -4, hand: [-8, -4], angle: 176, near: [6, 0], far: [-3, 0], off: [10, -7], face: "_head_hurt", nod: [0, 1], cape: [3, 0] },
  ],
  // down on one knee, holding on to the sword
  defeated: [
    { lean: -4, hand: [-8, -3], angle: 170, near: [6], far: [-4], off: [10, -7], face: "_head_hurt", cape: [4, 0] },
    { ...back, crouch: 3, lean: 2, hand: [12, -14], angle: 80, near: [7, 0, 2], far: [-6, 0, -1], face: "_head_hurt", swordFront: 1, off: [-9, -3], nod: [1, 1] },
    { ...back, crouch: 6, lean: 4, hand: [13, -19], angle: 88, near: [6, 0, 3], far: [-9, 0, -2], face: "_head_shut", swordFront: 1, off: [-10, -5], nod: [2, 3], cape: [0, -5] },
    { ...back, crouch: 6, lean: 4, hand: [13, -19], angle: 88, near: [6, 0, 3], far: [-9, 0, -2], face: "_head_shut", swordFront: 1, off: [-10, -5], nod: [3, 5], cape: [0, -5] },
  ],
}
for (const [name, poses] of Object.entries(clips)) poses.forEach((p, i) => {
  const id = `warrior_${name.replaceAll("-", "_")}`
  sprite(poses.length === 1 ? id : `${id}_${i}`, { w: 128, h: 88, outline: "k" }, (c) => warrior(c, p))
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
// A glowing sword trail around (cx, cy) from angle a0 to a1, thickest near a1.
// keys go from the inner to the outer edge.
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
  for (let n = 0; n < count; n++) { const a = rad(a0 + (a1 - a0) * g()), d = r + g() * 9, s = g() > 0.6 ? 2 : 1; c.rect(R(cx + Math.cos(a) * d), R(cy + Math.sin(a) * d * squash), s, s, "894"[Math.floor(g() * 3)]) }
}
const slashes = {
  "slash_1": [[-95, -20, 20], [-95, 45, 16], [-30, 60, 30], [25, 66, 44]],
  "slash_2": [[80, 20, 20], [80, -55, 16], [20, -80, 30], [-35, -90, 44]],
  "slash_3": [[-150, -40, 22], [-150, 50, 14], [-70, 66, 26], [5, 70, 46]],
}
for (const [name, frames] of Object.entries(slashes)) frames.forEach(([a0, a1, inner], i) => {
  const r = name === "slash_3" ? 60 : 51, way = Math.sign(a1 - a0)
  sprite(`${name}_${i}`, { w: 136, h: 128 }, (c) => {
    if (i > 0) trail(c, 66, 64, r + 1, r + 4, a0 + way * 30, a1 - way * 14, "88", 0.86) // a second, thin line outside
    trail(c, 66, 64, inner, r, a0, a1, i < 3 ? "77888999444" : "78", 0.86)
    if (i === 1) for (const [d, w] of [[10, 34], [17, 26], [25, 18]]) trail(c, 66, 64, r - d - 1, r - d, a0 + way * w, a1 - way * w, "7", 0.86)
    sparks(c, 66, 64, r, a0, a1, 6 + i * 3, 0.86, i + 1)
  })
})
// Cleave: three turns of blue light. It gets wider with every turn.
;[[190, 350, 60, 74], [200, 480, 44, 80], [330, 640, 46, 84], [520, 830, 46, 88], [700, 1010, 44, 92], [880, 1190, 46, 96], [1060, 1330, 56, 98], [1200, 1400, 78, 100]].forEach(([a0, a1, inner, r], i) => {
  sprite(`cleave_${i}`, { w: 216, h: 88 }, (c) => {
    trail(c, 108, 44, r + 2, r + 5, a0 + 60, a1 - 20, "88", 0.36)
    trail(c, 108, 44, inner, r, a0, a1, i < 7 ? "77788899444" : "788", 0.36)
    if (i > 0 && i < 7) trail(c, 108, 40, inner - 16, inner - 8, a0 + 120, a1 - 10, "789", 0.36)
    sparks(c, 108, 42, r - 4, a0, a1, 10 + i * 2, 0.4, i + 5)
  })
})
// The last blow: a pillar of light, a ring on the ground and splinters. The ground is at y = 132.
const splinter = (c, x, y, a, from, to, width, keys) => {
  const u = [Math.cos(rad(a)), Math.sin(rad(a))], n = [-u[1] * width, u[0] * width], m = from + (to - from) * 0.35
  const p = (f, s) => [x + u[0] * f + n[0] * s, y + u[1] * f + n[1] * s]
  c.poly([...p(from, 0), ...p(m, 1), ...p(to, 0), ...p(m, -1)], keys[0])
  if (width > 1.5) c.poly([...p(from + 3, 0), ...p(m, 0.5), ...p(to - 5, 0), ...p(m, -0.5)], keys[1])
}
for (let i = 0; i < 9; i++) sprite(`burst_${i}`, { w: 232, h: 152 }, (c) => {
  const cx = 116, y = 132, g = c.rng(11)
  // ring
  const ring = [18, 48, 74, 90, 100, 106, 110, 0, 0][i], thick = [14, 20, 18, 12, 7, 4, 2, 0, 0][i]
  if (ring) for (let py = y - 34; py < 152; py++) for (let px = 0; px < 232; px++) {
    const r = Math.hypot(px - cx, (py - y) / 0.2)
    if (r < ring && r > ring - thick) c.px(px, py, r > ring - thick * 0.3 ? "4" : r > ring - thick * 0.6 ? "9" : i > 4 ? "7" : "8")
  }
  // pillar
  const w = [5, 13, 17, 14, 9, 5, 2, 0, 0][i], top = [70, 8, 0, 0, 4, 14, 34, 0, 0][i]
  if (w) for (let py = top; py < y; py++) {
    const k = w + 5 * Math.max(0, (py - y + 26) / 26) ** 2 + (py % 7 < 2 ? 1 : 0), fade = py < top + 14 ? (py - top) / 14 : 1
    for (let d = -R(k * fade); d <= R(k * fade); d++) { const q = Math.abs(d) / (k + 0.1); c.px(cx + d, py, q < 0.42 ? "4" : q < 0.68 ? "9" : q < 0.88 ? "8" : "7") }
  }
  // splinters fly up and out
  const reach = [26, 62, 84, 96, 102, 106, 0, 0, 0][i], start = [4, 12, 30, 52, 72, 88, 0, 0, 0][i], fat = [3, 5, 5, 4, 3, 2, 0, 0, 0][i]
  if (reach) for (const [a, k] of [[-14, 1], [-34, 0.8], [-52, 1.05], [-70, 0.75], [-110, 0.75], [-128, 1.05], [-146, 0.8], [-166, 1]]) splinter(c, cx, y - 2, a, start * k, reach * k, fat, i < 4 ? "84" : "79")
  // glowing dust
  for (let n = 0; n < 46; n++) {
    const a = rad(-180 * g()), speed = 30 + 85 * g(), t = i / 8, px = cx + Math.cos(a) * speed * Math.sqrt(t) * 1.15, py = y + Math.sin(a) * speed * Math.sqrt(t) + 26 * t * t, size = i < 6 && g() > 0.55 ? 2 : 1
    if (i > 0 && (i < 7 || n % 2) && py < 150) c.rect(R(px), R(py), size, size, "948O"[n % 4])
  }
})
// Casting: a turning circle on the ground, rising light, and the crest of the Vanguard
for (let i = 0; i < 6; i++) sprite(`circle_${i}`, { w: 136, h: 40 }, (c) => {
  const at = (r, a) => [R(68 + Math.cos(rad(a)) * r), R(20 + Math.sin(rad(a)) * r * 0.28)]
  c.ellipse(68, 20, 66, 18, "o", true); c.ellipse(68, 20, 64, 17, "Y", true); c.ellipse(68, 20, 50, 13, "O", true); c.ellipse(68, 20, 24, 6, "Y", true)
  for (let n = 0; n < 8; n++) c.line(...at(50, n * 45 + i * 7.5), ...at(50, (n + 3) * 45 + i * 7.5), "O", 1)
  for (let n = 0; n < 16; n++) { const [x, y] = at(57, n * 22.5 - i * 3.75); if (n % 2) c.rect(x - 1, y, 3, 1, "4"); else { c.rect(x - 1, y - 1, 2, 3, "Y") } }
})
for (let i = 0; i < 6; i++) sprite(`rays_${i}`, { w: 96, h: 112 }, (c) => {
  const g = c.rng(3)
  for (let n = 0; n < 13; n++) {
    const a = g() * 360, x = R(48 + Math.cos(rad(a)) * 40), y = R(100 + Math.sin(rad(a)) * 9), life = (i / 6 + g()) % 1, height = 24 + 62 * g(), w = 1 + Math.floor(g() * 3)
    const low = y - R(life * height * 0.9), high = Math.max(0, low - R(height * (1 - life) * 0.8))
    for (let py = high; py < low; py++) c.rect(x, py, w, 1, py - high < (low - high) * 0.3 ? "o" : py - high < (low - high) * 0.6 ? "O" : "Y")
  }
})
sprite("_crest", { w: 58, h: 66 }, (c) => {
  const kite = (k, key) => c.poly([29, 33 - 32 * k, 29 + 14 * k, 33 - 24 * k, 29 + 27 * k, 33 - 22 * k, 29 + 25 * k, 33 + 4 * k, 29 + 13 * k, 33 + 22 * k, 29, 33 + 32 * k, 29 - 13 * k, 33 + 22 * k, 29 - 25 * k, 33 + 4 * k, 29 - 27 * k, 33 - 22 * k, 29 - 14 * k, 33 - 24 * k], key)
  kite(1, "O"); kite(0.93, "Y"); kite(0.86, "O"); kite(0.8, "_")
  // sword shaped cross with two wings
  c.poly([29, 8, 32, 14, 31, 50, 29, 58, 27, 50, 26, 14], "Y"); c.vline(28, 14, 38, "4"); c.vline(29, 14, 38, "4")
  c.poly([26, 24, 14, 18, 11, 25, 17, 31, 26, 30], "O"); c.poly([32, 24, 44, 18, 47, 25, 41, 31, 32, 30], "O")
  c.line(26, 26, 15, 21, "Y", 2); c.line(32, 26, 43, 21, "Y", 2)
})
for (let i = 0; i < 5; i++) sprite(`crest_${i}`, { w: 58, h: 66 }, (c) => {
  c.stamp("_crest", 0, 0)
  const cut = [0.3, 0.75, 1, 1, 0.45][i]
  if (i === 1 || i === 2) for (let y = 0; y < 66; y++) for (let x = 0; x < 58; x++) { const d = x + y - (i === 1 ? 44 : 78); if (d > 0 && d < 9 && c.is(x, y, "*")) c.px(x, y, "4") }
  for (let y = 0; y < 66; y++) for (let x = 0; x < 58; x++) if (cut < 1 && ((x * 7 + y * 13 + ((x ^ y) & 3) * 5) % 20) / 20 >= cut) c.px(x, y, "_")
})
for (const [name, keys] of [["mote_gold", "4YO"], ["mote_blue", "498"]]) for (let i = 0; i < 3; i++) sprite(`${name}_${i}`, { w: 5, h: 5 }, (c) => {
  if (i === 0) { c.hline(0, 2, 5, keys[1]); c.vline(2, 0, 5, keys[1]); c.rect(1, 1, 3, 3, keys[0]) }
  if (i === 1) { c.hline(1, 2, 3, keys[1]); c.vline(2, 1, 3, keys[1]); c.px(2, 2, keys[0]) }
  if (i === 2) c.px(2, 2, keys[2])
})
for (let i = 0; i < 4; i++) sprite(`impact_${i}`, { w: 40, h: 40 }, (c) => {
  const long = [9, 17, 19, 0][i], short = [5, 9, 6, 0][i], core = [6, 5, 0, 0][i]
  for (let n = 0; n < 8; n++) {
    const a = rad(n * 45 + 12), len = n % 2 ? short : long, from = [0, 3, 11, 0][i]
    if (len > from) c.line(R(20 + Math.cos(a) * from), R(20 + Math.sin(a) * from), R(20 + Math.cos(a) * len), R(20 + Math.sin(a) * len), i < 2 ? "9" : "8", i === 1 && n % 2 === 0 ? 2 : 1)
  }
  if (core) c.circ(20, 20, core, i ? "4" : "9")
  if (i > 1) for (let n = 0; n < 8; n++) { const a = rad(n * 45 + 30), d = i === 2 ? 15 : 18; c.rect(R(20 + Math.cos(a) * d), R(20 + Math.sin(a) * d), i === 2 ? 2 : 1, i === 2 ? 2 : 1, n % 2 ? "O" : "8") }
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
  c.rect(0, 0, 34, 34, "a"); c.dither(0, 16, 34, 18, "a", "A", 0.5)
  c.poly([2, 34, 6, 28, 28, 28, 32, 34], "3"); c.rect(9, 27, 16, 4, "A"); c.hline(10, 27, 14, "B")
  c.ellipse(6, 32, 6, 4, "2"); c.hline(1, 33, 11, "G"); c.ellipse(29, 32, 5, 4, "2"); c.hline(25, 33, 9, "G"); c.rect(15, 31, 5, 3, "y")
  c.stamp("_bust", 3, 5)
})
sprite("_bust", { w: 26, h: 22, outline: "k" }, (c) => { c.stamp("_head", 0, 0) })
sprite("icon_attack", { w: 26, h: 26, outline: "k" }, (c) => { sword(c, 6, 20, -45); })
sprite("icon_cleave", { w: 26, h: 26 }, (c) => {
  trail(c, 13, 13, 5, 13, 150, 440, "788994", 0.72)
  c.stamp("_small_sword", 3, 3)
})
sprite("_small_sword", { w: 20, h: 20, outline: "k" }, (c) => { c.line(3, 17, 6, 14, "D", 2); c.line(7, 13, 17, 3, "2", 3); c.line(8, 11, 17, 2, "4", 1); c.line(4, 10, 10, 16, "G", 2) })
sprite("icon_jump", { w: 26, h: 26, outline: "k" }, (c) => {
  c.poly([13, 2, 23, 12, 17, 12, 17, 17, 9, 17, 9, 12, 3, 12], "Y"); c.hline(9, 16, 8, "O"); c.rect(9, 20, 8, 2, "O")
})

sheet("actors", ["warrior_*", "mossling_*", "slash_*", "cleave_*", "burst_*", "circle_*", "rays_*", "crest_*", "mote_*", "impact_*", "dust_*", "notice", "danger", "digit_*", "portrait", "icon_*"], { pad: 1 })
