// Mossling, warnings and damage numbers. Original art drawn as code.
// Build it with claude-pxl, see README.md. The heroes and the effects of the skills are not here:
// they come from "npm run heroes" and "npm run vfx".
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
  sprite(`digit_heal_${n}`, { base: `digit_${n}`, swap: { w: "N" } })
})
sprite("digit_heal_plus", { outline: "k" }, ".....\n..N..\n..N..\nNNNNN\n..N..\n..N..\n.....")

sheet("actors", ["mossling_*", "dust_*", "notice", "danger", "digit_*"], { pad: 1 })
