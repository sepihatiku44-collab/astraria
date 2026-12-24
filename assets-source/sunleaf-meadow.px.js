// Sunleaf Meadow at golden hour: scenery and 16 x 16 terrain tiles.
// Original art drawn as code. Build it with claude-pxl, see README.md in this folder.
pal({
  k: "#1d1b3a",                                                        // darkest line
  1: "#1f3f78", 2: "#2f62a0", 3: "#4a8cc0", 4: "#7cb8d4", 5: "#b4d8d4", 6: "#f0dcb4", 7: "#fcc890", 8: "#f8a878", // sky, top to horizon
  w: "#fff6e0", W: "#fbdcc0", V: "#d8b0b8",                            // clouds
  a: "#5c7cac", b: "#7c9cc0", c: "#a4bccc",                            // far haze
  d: "#1e4a50", D: "#2c6a5c", g: "#3f8c54", G: "#6cb44c", l: "#a8d858", L: "#e4f088", // leaves and grass
  e: "#3c2440", E: "#5c3848", r: "#84504c", R: "#b07858", q: "#d8a878", // earth and wood
  s: "#4c4868", S: "#6c6c8c", t: "#9494ac", T: "#c4c4cc",              // stone
  m: "#7c2c5c", M: "#c44c6c", n: "#f07c74", N: "#ffc09c",              // mushroom caps
  y: "#ffe070", Y: "#fff8c0", o: "#f0a040",                            // light
  p: "#3088a0", P: "#58ccc8", u: "#b8fce0",                            // crystal
})
ramps("dDgGlL", "keErRq", "sStT", "mMnN", "abc", "VWw", "pPu")
const R = Math.round

// ------------------------------------------------------------------ sky and far layers
sprite("sky", { w: 32, h: 512 }, (c) => {
  // the horizon sits at y = 430: the camera always shows the bottom of the world
  c.rect(0, 0, 32, 512, "8"); c.grad(0, 0, 32, 440, "1112233445677", "v", 0.45)
})
const cloud = (name, w, h, puffs) => sprite(name, { w, h }, (c) => {
  for (const [x, y, r] of puffs) c.circ(x, y, r, "V")
  for (const [x, y, r] of puffs) c.circ(x + 1, y - 2, r - 1, "W")
  for (const [x, y, r] of puffs) c.circ(x + 2, y - 4, Math.max(1, r - 4), "w")
  c.rect(0, h - 4, w, 4, "_"); c.hline(8, h - 5, w - 18, "V")
})
cloud("cloud_a", 92, 34, [[16, 24, 9], [32, 18, 13], [52, 15, 14], [70, 21, 11], [80, 26, 7]])
cloud("cloud_b", 60, 24, [[12, 17, 7], [27, 13, 10], [43, 16, 8]])

const island = (name, w, h, tower) => sprite(name, { w, h }, (c) => {
  const X = w / 2, top = tower ? 46 : 26, g = c.rng(w)
  // rock hanging under the grass
  const step = 5
  for (let i = 0; i < w; i += step) {
    const k = 1 - Math.abs(i + step / 2 - X) / X, d = R(k * (h - top) * (0.8 + 0.2 * Math.sin(i * 1.3)) + g() * 5 * k)
    if (d < 2) continue
    const lit = i < X ? "b" : "a", hi = i < X ? "c" : "b"
    c.rect(i, top, step, d, lit); c.rect(i + 1, top + d, step - 2, 2, lit); c.vline(i, top + 3, R(d * 0.7), hi); c.hline(i, top + R(d * 0.45), step, hi)
    if (d > 14) c.hline(i + 1, top + R(d * 0.75), step - 2, "a")
  }
  c.rect(3, top - 2, w - 6, 4, "D"); c.hline(3, top - 3, w - 6, "g"); c.hline(6, top - 4, w - 14, "G")
  for (let i = 5; i < w - 6; i += 5) c.vline(i, top + 2, 2 + (i % 3), "D")
  if (tower) {
    c.rect(X - 6, 14, 12, top - 16, "t"); c.rect(X + 2, 14, 4, top - 16, "S"); c.poly([X - 9, 15, X, 0, X + 9, 15], "M"); c.poly([X + 1, 2, X + 9, 15, X + 3, 15], "m"); c.hline(X - 8, 14, 16, "m")
    c.rect(X - 3, 20, 3, 5, "y"); c.rect(X - 3, 32, 3, 5, "y"); c.rect(X + 10, top - 14, 12, 11, "T"); c.poly([X + 8, top - 13, X + 16, top - 20, X + 24, top - 13], "M"); c.rect(X + 14, top - 9, 3, 4, "y")
  }
  for (const [x, r] of tower ? [[14, 7], [24, 5], [w - 12, 6]] : [[16, 8], [28, 6], [w - 20, 9]]) { c.vline(x, top - r - 2, r, "E"); c.circ(x, top - r - 3, r, "D"); c.circ(x - 1, top - r - 5, r - 2, "g"); c.circ(x - 2, top - r - 6, Math.max(1, r - 5), "G") }
  c.vline(X - 14, top + 2, h - top - 18, "5"); c.vline(X - 13, top + 2, h - top - 26, "w") // thin waterfall
})
island("island_a", 124, 112, true); island("island_b", 86, 74, false)

// Repeats sideways: every wave has a whole number of cycles in the width
const hills = (name, h, waves, cols, trees) => sprite(name, { w: 480, h }, (c) => {
  const top = (x) => R(waves.reduce((y, [n, amp, ph]) => y + Math.sin((x / 480) * Math.PI * 2 * n + ph) * amp, h * 0.36))
  for (let x = 0; x < 480; x++) { const y = top(x); c.vline(x, y, h - y, cols[1]); c.vline(x, y, 2, cols[2]); if ((x + y) % 2) c.px(x, y + 2, cols[2]) }
  c.dither(0, R(h * 0.62), 480, R(h * 0.2), ".", cols[0], 0.5); c.rect(0, R(h * 0.82), 480, h, cols[0])
  trees?.(c, top)
})
hills("hills_far", 130, [[2, 14, 0.4], [5, 6, 2], [9, 2, 1]], "abc")
hills("hills_near", 120, [[3, 11, 1], [4, 7, 3.2], [11, 2, 0]], "dDg", (c, top) => {
  const g = c.rng(11)
  for (let i = 0; i < 34; i++) {
    const x = R((i + 0.5) * 14.1), r = R(5 + g() * 6), y = top(x) - r + 3
    for (const o of [-480, 0, 480]) { c.circ(x + o, y + 2, r, "d"); c.circ(x + o, y, r - 1, "D"); c.circ(x + o - 1, y - 2, Math.max(1, r - 4), "g") }
  }
})

// ------------------------------------------------------------------ scenery in front
sprite("oak", { w: 128, h: 148 }, (c) => {
  c.poly([50, 148, 57, 126, 54, 92, 62, 90, 67, 104, 74, 88, 81, 91, 72, 118, 74, 134, 84, 148], "r")
  c.poly([50, 148, 57, 126, 54, 92, 58, 92, 62, 124, 60, 148], "E"); c.line(42, 147, 56, 136, "E", 4); c.line(90, 147, 76, 137, "r", 4)
  c.line(68, 140, 67, 112, "R"); c.line(69, 112, 77, 92, "R"); c.line(56, 96, 36, 74, "E", 5); c.line(74, 96, 98, 74, "r", 5)
  const clouds = [[26, 72, 22], [102, 72, 21], [64, 76, 24], [38, 46, 27], [88, 46, 27], [63, 28, 26]]
  for (const [x, y, r] of clouds) {
    c.circ(x, y, r, "d")
    c.clip([x, y, r], () => { c.circ(x - 1, y - 2, r - 1, "D"); c.circ(x - 3, y - 6, r - 5, "g"); c.circ(x - 5, y - 10, r - 11, "G") })
  }
  const g = c.rng(4) // leaf clusters, lit from the upper left
  for (let i = 0; i < 210; i++) { const [x0, y0, r] = clouds[i % 6], a = g() * 6.3, d = Math.sqrt(g()) * r, x = R(x0 + Math.cos(a) * d), y = R(y0 + Math.sin(a) * d), lit = x - x0 + (y - y0) * 1.4 < -4
    c.hline(x, y, 3, lit ? "l" : "D"); c.px(x + 1, y - 1, lit ? "L" : "g") }
  for (const [x, y] of [[34, 88], [92, 86], [70, 94]]) { c.vline(x, y, 9, "e"); c.rect(x - 2, y + 9, 5, 6, "o"); c.rect(x - 1, y + 10, 3, 4, "Y"); c.hline(x - 2, y + 8, 5, "E") } // lanterns
}, glow("Y", { r: 9, strength: 0.4, color: "#ffc060" }))

const cap = (name, w, h, r) => sprite(name, { w, h, outline: "k" }, (c) => {
  const X = R(w / 2), y = R(r * 0.95)
  c.poly([X - 3, h, X - 2, y, X + 3, y, X + 4, h], "W"); c.rect(X + 1, y, 2, h - y, "V")
  c.clip([0, 0, w, y + 1], () => { c.ellipse(X, y, r, y, "M"); c.ellipse(X - 2, y - 2, r - 4, y - 4, "n"); c.recolor({ M: "m" }, [X + R(r * 0.5), 0, r, h]) })
  c.hline(X - r + 1, y + 1, r * 2 - 1, "m"); for (let x = X - r + 3; x < X + r - 2; x += 3) c.vline(x, y + 1, 2, "V")
  for (const [dx, dy, q] of [[-0.45, 0.45, 2], [0.1, 0.72, 2], [0.5, 0.35, 1]]) c.circ(R(X + dx * r), R(y - dy * r * 0.9), q, "Y")
})
cap("mushroom_big", 46, 44, 21); cap("mushroom_small", 22, 20, 10)
sprite("crystal", { w: 34, h: 34, outline: "k" }, (c) => {
  for (const [x, t, w, lean] of [[8, 14, 5, -4], [25, 11, 5, 4], [17, 1, 7, 0]]) { c.poly([x - w, 32, x - w + lean, t + 8, x + lean, t, x + w + lean, t + 8, x + w, 32], "P"); c.poly([x, 32, x + lean, t, x + w + lean, t + 8, x + w, 32], "p"); c.line(x - w + 2 + lean, t + 9, x - w + 2, 30, "u") }
  c.rect(1, 30, 32, 4, "S"); c.hline(2, 30, 30, "t")
}, glow("u", { r: 5, strength: 0.4, color: "#90fff0" }))
sprite("bush", { w: 40, h: 22 }, (c) => {
  for (const [x, y, r] of [[9, 14, 8], [30, 14, 8], [20, 11, 10]]) { c.circ(x, y, r, "d"); c.circ(x - 1, y - 1, r - 1, "D"); c.circ(x - 2, y - 3, r - 4, "g"); c.circ(x - 3, y - 5, Math.max(1, r - 7), "l") }
  c.rect(0, 20, 40, 2, "d"); for (const [x, y] of [[8, 13], [22, 15], [31, 10], [17, 7]]) { c.rect(x, y, 2, 2, "N"); c.px(x, y, "Y") }
})
sprite("fence", { w: 48, h: 20 }, (c) => { for (const x of [4, 22, 40]) { c.rect(x, 2, 5, 18, "r"); c.vline(x, 2, 18, "R"); c.vline(x + 4, 2, 18, "E"); c.hline(x, 1, 5, "q") } for (const y of [6, 13]) { c.rect(0, y, 48, 3, "r"); c.hline(0, y, 48, "q"); c.hline(0, y + 2, 48, "E") } })
sprite("flowers", { w: 24, h: 11 }, (c) => { for (const [x, h, k] of [[2, 7, "n"], [7, 9, "y"], [12, 6, "N"], [17, 8, "n"], [21, 6, "y"]]) { c.vline(x, 11 - h, h, "g"); c.rect(x - 1, 10 - h, 3, 2, k); c.px(x, 10 - h, "Y"); c.px(x + 1, 9, "G") } })
for (let i = 0; i < 4; i++) sprite(`grass_${i}`, { w: 16, h: 8 }, (c) => { const s = [0, 1, 1, 0][i]; for (const [x, h] of [[1, 4], [4, 7], [7, 5], [10, 7], [13, 4]]) { c.line(x, 7, x + (h > 5 ? s : 0), 8 - h, h > 5 ? "G" : "g"); c.px(x + (h > 5 ? s : 0), 8 - h, "l") } })
for (let i = 0; i < 4; i++) sprite(`butterfly_${i}`, { w: 9, h: 8 }, (c) => { const s = [4, 3, 1, 3][i]; c.poly([4, 4, 4 - s, 0, 4 - s, 5], "n"); c.poly([5, 4, 5 + s, 0, 5 + s, 5], "N"); c.vline(4, 2, 5, "k") })

// ------------------------------------------------------------------ terrain, 16 x 16
const soil = (c, seed) => { const g = c.rng(seed); c.rect(0, 0, 16, 16, "E"); for (let i = 0; i < 3; i++) { const x = R(g() * 11), y = R(2 + i * 5 + g() * 2), w = 2 + R(g() * 3); c.rect(x, y, w, 2, "r"); if (i === 1) c.hline(x, y, w, "R"); c.hline(x + 1, y + 2, w, "e") } }
const turf = (c) => { c.rect(0, 0, 16, 5, "g"); c.hline(0, 0, 16, "L"); c.hline(0, 1, 16, "l"); c.hline(0, 2, 16, "G"); for (const [x, l] of [[0, 3], [1, 2], [3, 4], [4, 5], [5, 2], [7, 3], [8, 2], [10, 5], [11, 4], [12, 1], [14, 3], [15, 2]]) { c.vline(x, 4, l, "g"); c.px(x, 4 + l, "D") } }
for (let i = 0; i < 3; i++) sprite(`ground_top_${i}`, { w: 16, h: 16 }, (c) => { soil(c, 5 + i * 3); turf(c) })
for (let i = 0; i < 3; i++) sprite(`ground_fill_${i}`, { w: 16, h: 16 }, (c) => { soil(c, 20 + i * 7); if (i === 2) { c.circ(9, 8, 4, "s"); c.circ(8, 7, 3, "S"); c.hline(6, 5, 3, "t") } })
sprite("ground_deep", { w: 16, h: 16 }, (c) => { c.rect(0, 0, 16, 16, "e"); c.dither(0, 0, 16, 8, ".", "E", 0.3); c.rect(4, 11, 3, 1, "E"); c.rect(11, 6, 2, 1, "E") })
const plank = (c) => { c.rect(0, 3, 16, 7, "r"); c.hline(0, 3, 16, "q"); c.hline(0, 6, 16, "E"); c.hline(0, 9, 16, "E"); c.hline(0, 4, 16, "R"); c.hline(0, 1, 16, "l"); c.hline(0, 2, 16, "G"); for (const x of [2, 3, 9, 13]) c.vline(x, 2, 3, "g") }
sprite("platform_left", { w: 16, h: 16 }, (c) => { plank(c); c.vline(0, 1, 9, "_"); c.rect(5, 10, 3, 4, "E"); c.vline(5, 10, 4, "r"); c.px(1, 3, "R") })
sprite("platform_mid", { w: 16, h: 16 }, (c) => { plank(c); c.vline(11, 4, 5, "E") })
sprite("platform_right", { w: 16, h: 16 }, (c) => { plank(c); c.vline(15, 1, 9, "_"); c.rect(8, 10, 3, 4, "E"); c.vline(8, 10, 4, "r") })

// Laid over the ground tiles where a step has an open side
sprite("ground_edge_left", { w: 16, h: 16 }, (c) => {
  c.vline(0, 0, 16, "k"); c.vline(1, 0, 16, "e"); c.dither(2, 0, 2, 16, "_", "e", 0.5)
  for (const [y, w] of [[2, 3], [9, 4], [13, 2]]) { c.rect(1, y, w, 2, "r"); c.hline(1, y + 2, w, "e") }
})
sprite("ground_edge_right", { w: 16, h: 16 }, (c) => c.stamp("ground_edge_left", 0, 0, { flip: "x" }))
sprite("ground_corner_left", { w: 16, h: 16 }, (c) => {
  c.vline(0, 6, 10, "k"); c.vline(1, 6, 10, "e")
  c.vline(0, 0, 9, "d"); c.vline(1, 1, 9, "D"); c.vline(2, 2, 6, "g"); c.px(1, 0, "l"); c.px(0, 0, "G"); c.px(2, 8, "D"); c.px(0, 9, "d")
})
sprite("ground_corner_right", { w: 16, h: 16 }, (c) => c.stamp("ground_corner_left", 0, 0, { flip: "x" }))

sheet("sunleaf-meadow", ["sky", "hills_far", "hills_near", "island_*", "cloud_*", "oak", "mushroom_*", "crystal", "bush", "fence", "flowers", "grass_*", "butterfly_*", "ground_*", "platform_*"], { cols: 6, pad: 2 })
