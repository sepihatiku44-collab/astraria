include("palette.px.js")
// Night scenery. Light comes from the moon (top) and from warm lanterns.

sprite("_petal_d", "tT\nT."); sprite("_petal_m", ".u\nuT"); sprite("_petal_l", "Uu\nu.")
sprite("tree", { w: 108, h: 128 }, (c) => {
  // trunk with one big fork and roots
  c.poly([47, 128, 50, 96, 46, 74, 53, 72, 57, 88, 64, 70, 70, 73, 62, 96, 64, 128], "D")
  c.poly([47, 128, 50, 96, 46, 74, 49, 74, 54, 96, 53, 128], "d")
  c.line(42, 127, 49, 119, "d", 3); c.line(69, 127, 62, 118, "D", 3); c.line(59, 122, 58, 98, "b", 1); c.line(62, 92, 66, 78, "b", 1)
  c.line(48, 80, 30, 62, "d", 3); c.line(64, 80, 84, 62, "D", 3)
  // blossom clouds, back to front
  const clouds = [[26, 58, 20], [84, 58, 19], [54, 62, 20], [38, 38, 24], [72, 40, 24], [54, 24, 21]]
  for (const [x, y, r] of clouds) {
    c.circ(x, y, r, "T")
    c.clip([x, y, r], () => { c.circ(x + 2, y + 9, r, "t"); c.circ(x + 1, y - 2, r - 2, "T"); c.circ(x - 1, y - 6, r - 6, "u") })
    c.scatter("_petal_l", x - r, y - r, r * 2, r, 26, { on: "u", clip: true, rflip: "xy", seed: x })
    c.scatter("_petal_m", x - r, y - r, r * 2, r * 2, 34, { on: "T", clip: true, rflip: "xy", seed: y })
    c.scatter("_petal_d", x - r, y, r * 2, r, 26, { on: "T", clip: true, rflip: "xy", seed: r })
    c.scatter("_petal_m", x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4, 26, { on: ".", rflip: "xy", seed: x + y })
  }
  for (const [x, y] of [[12, 92], [30, 104], [80, 96], [96, 110], [38, 117], [88, 121]]) { c.px(x, y, "U"); c.px(x + 1, y, "u") }
})

sprite("lantern_post", { w: 40, h: 68 }, (c) => {
  c.rect(18, 14, 4, 54, "d"); c.vline(20, 14, 54, "D"); c.rect(14, 65, 12, 3, "N"); c.rect(15, 64, 10, 1, "m")
  c.rect(8, 10, 24, 3, "d"); c.hline(8, 10, 24, "D"); c.rect(6, 9, 3, 2, "D"); c.rect(31, 9, 3, 2, "D")
  c.poly([12, 6, 28, 6, 33, 10, 7, 10], "R"); c.hline(12, 6, 16, "r")
  for (const x of [20]) {
    c.rect(x - 4, 14, 8, 2, "A"); c.rect(x - 7, 16, 14, 17, "o"); c.rect(x - 8, 18, 16, 13, "o")
    c.rect(x - 5, 17, 9, 15, "Y"); c.rect(x - 3, 20, 5, 9, "y")
    for (const y of [20, 24, 28]) c.hline(x - 8, y, 16, "A"); c.rect(x - 4, 33, 8, 2, "A"); c.rect(x - 1, 35, 2, 5, "r")
  }
}, glow("yY", { r: 7, strength: 0.35, color: "#ff9a40" }))

// ground tile, 64 px wide, repeats sideways
sprite("ground", { w: 64, h: 80 }, (c) => {
  c.rect(0, 0, 64, 80, "N")
  // stone path on top
  c.rect(0, 0, 64, 11, "m"); c.hline(0, 0, 64, "x"); c.hline(0, 1, 64, "M"); c.hline(0, 10, 64, "n")
  for (const x of [0, 17, 38, 51]) { c.vline(x, 1, 9, "n"); c.vline(x + 1, 2, 8, "M") }
  c.hline(5, 6, 6, "N"); c.hline(24, 7, 8, "N"); c.hline(42, 5, 4, "N"); c.hline(55, 7, 5, "N")
  // moss hanging over the edge
  for (const [x, l] of [[3, 3], [4, 5], [5, 2], [21, 4], [22, 6], [23, 3], [24, 2], [45, 3], [46, 5], [47, 4], [58, 2], [59, 3]]) c.vline(x, 10, l, "G")
  for (const x of [4, 22, 46]) c.vline(x, 12, 5, "g")
  // rock courses fading into the dark
  const rows = [[17, [[2, 18], [23, 15], [41, 20]]], [31, [[-6, 14], [11, 22], [36, 14], [53, 16]]], [46, [[4, 24], [31, 13], [47, 15]]], [61, [[-8, 20], [15, 15], [33, 22]]]]
  rows.forEach(([y, stones], r) => stones.forEach(([x, w]) => {
    const top = "mNnn"[r], body = "NNnn"[r]
    c.rect(x, y, w, 11, r > 1 ? "n" : "N"); c.box(x, y, w, 11, "n"); c.hline(x + 1, y, w - 2, top); c.rect(x + 2, y + 2, w - 5, 2, body)
  }))
  c.grad(0, 40, 64, 40, "nk", "v", 0.6)
  for (const [y, xs] of [[46, [6, 32, 48]], [61, [16, 34]]]) for (const x of xs) c.hline(x, y, 10, "N")
})

sprite("stone", { w: 64, h: 96 }, (c) => {
  c.rect(0, 0, 64, 96, "m")
  for (let r = 0; r < 8; r++) for (let q = -1; q < 4; q++) {
    const x = q * 22 + (r % 2) * 11, y = 4 + r * 12
    c.rect(x, y, 21, 11, r > 4 ? "N" : "m"); c.hline(x, y, 21, r > 4 ? "m" : "M"); c.vline(x, y, 11, r > 4 ? "m" : "M")
    c.hline(x, y + 11, 22, "n"); c.vline(x + 21, y, 12, "n")
    if ((r * 5 + q * 3) % 4 === 0) { c.hline(x + 6, y + 6, 7, "N"); c.px(x + 12, y + 5, "N") }
  }
  c.rect(0, 0, 64, 5, "M"); c.hline(0, 0, 64, "x"); c.hline(0, 4, 64, "n")
  for (const [x, l] of [[8, 5], [9, 8], [10, 4], [34, 6], [35, 3], [52, 4], [53, 9], [54, 5]]) { c.vline(x, 1, l, "G"); c.px(x, l + 1, "g") }
})

// wooden platform; the game keeps both ends and repeats the middle by cropping
sprite("platform", { w: 132, h: 20 }, (c) => {
  c.rect(0, 0, 132, 9, "D"); c.hline(0, 0, 132, "b"); c.hline(1, 1, 130, "b"); c.hline(0, 5, 132, "d"); c.hline(0, 8, 132, "d")
  for (let x = 14; x < 132; x += 26) { c.vline(x, 1, 8, "d"); c.px(x - 2, 3, "a"); c.px(x + 2, 3, "a") }
  for (const x of [0, 126]) { c.rect(x, 0, 6, 11, "R"); c.hline(x, 0, 6, "f"); c.vline(x + 1, 1, 9, "r"); c.rect(x + 1, 11, 4, 2, "a") }
  for (let x = 20; x < 112; x += 26) { c.rect(x, 9, 7, 5, "R"); c.rect(x + 1, 9, 5, 7, "r"); c.px(x + 3, 16, "a"); c.px(x + 3, 17, "a") }
})

sprite("moon", { w: 60, h: 60 }, circ(29, 29, 29, "z"), (c) => {
  c.clip([29, 29, 29], () => c.circ(25, 25, 27, "Z"))
  for (const [x, y, r] of [[40, 18, 6], [20, 38, 7], [38, 42, 4], [16, 18, 3], [29, 27, 3]]) { c.circ(x, y, r, "z"); c.circ(x + 1, y + 1, Math.max(1, r - 2), "#e2cfa0") }
})

sprite("mountain", { w: 212, h: 130 }, (c) => {
  c.poly([0, 130, 30, 86, 52, 66, 78, 26, 98, 4, 106, 0, 116, 8, 136, 34, 158, 58, 184, 92, 212, 130], "N")
  c.poly([106, 0, 116, 8, 136, 34, 158, 58, 184, 92, 212, 130, 120, 130, 128, 92, 112, 60, 118, 34], "n")
  c.poly([106, 0, 116, 8, 126, 21, 118, 26, 112, 20, 106, 30, 100, 18, 92, 24, 88, 16, 98, 4], "M")
  c.poly([106, 0, 98, 4, 88, 16, 92, 24, 100, 18, 104, 10], "x")
  for (const [x, y, q, w] of [[78, 26, 62, 70], [92, 44, 76, 100], [54, 70, 34, 104]]) c.line(x, y, q, w, "m", 1)
  c.dither(0, 104, 212, 26, "N", "n", 0.5); c.recolor({ N: "n" }, [0, 118, 212, 12])
  c.clip((x, y) => { const l = [[0, 130], [30, 86], [52, 66], [78, 26], [98, 4], [106, 0], [116, 8], [136, 34], [158, 58], [184, 92], [212, 130]]; let i = 0; while (l[i + 1][0] <= x) i++; const [a, b] = [l[i], l[i + 1]]; return y < a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) }, () => c.rect(0, 0, 212, 130, "_"))
})

// castle: stone base and three floors with curved roofs
sprite("castle", { w: 178, h: 160 }, (c) => {
  const X = 89
  c.poly([14, 160, 24, 128, 154, 128, 164, 160], "m")
  for (let y = 131, r = 0; y < 160; y += 7, r++) for (let x = 10 + (r % 2) * 8; x < 170; x += 16) if (c.is(x, y, "m") && c.is(x + 14, y, "m")) { c.hline(x, y, 14, "M"); c.hline(x, y + 6, 15, "N"); c.vline(x + 14, y, 6, "N") }
  const floors = [[128, 112, 32], [90, 84, 27], [56, 58, 24]]
  for (const [y, w, h] of floors) {
    c.rect(X - w / 2, y - h, w, h, "x"); c.rect(X + w / 2 - 9, y - h, 9, h, "M"); c.rect(X - w / 2, y - 7, w, 7, "m"); c.hline(X - w / 2, y - 8, w, "N")
    for (let i = -1; i <= 1; i++) { const x = Math.round(X + i * w * 0.31); c.rect(x - 4, y - h + 9, 8, 9, "d"); c.rect(x - 3, y - h + 10, 6, 7, "Y"); c.rect(x - 1, y - h + 10, 1, 7, "A"); c.rect(x + 1, y - h + 10, 1, 7, "A"); c.px(x - 3, y - h + 10, "y") }
  }
  const roof = (y, w, h) => {
    const e = w / 2 + 15
    c.poly([X - w / 2 + 6, y - h, X + w / 2 - 6, y - h, X + w / 2 + 4, y - 4, X + e, y - 3, X + e, y + 1, X - e, y + 1, X - e, y - 3, X - w / 2 - 4, y - 4], "N")
    c.hline(X - e, y + 1, e * 2, "n"); c.hline(X - e + 1, y - 1, e * 2 - 2, "m"); c.line(X - e, y - 3, X - e - 2, y - 6, "m", 2); c.line(X + e - 1, y - 3, X + e + 1, y - 6, "m", 2)
    for (let x = X - w / 2 - 2; x < X + w / 2 + 4; x += 5) c.line(X + (x - X) * 0.82, y - h + 1, x, y - 3, "n", 1)
    c.hline(X - w / 2 + 6, y - h, w - 12, "M")
  }
  roof(96, 112, 13); roof(63, 84, 12); roof(32, 58, 16)
  c.poly([X - 14, 34, X, 20, X + 14, 34], "N"); c.line(X - 14, 33, X, 20, "M", 1); c.line(X, 20, X + 13, 33, "m", 1); c.rect(X - 2, 27, 4, 4, "a")
  c.line(X - 21, 15, X - 24, 9, "a", 2); c.line(X + 21, 15, X + 23, 9, "a", 2)
}, glow("Yy", { r: 5, strength: 0.25, color: "#ff9a40" }))

sprite("waterfall", { w: 136, h: 124 }, (c) => {
  c.poly([0, 124, 4, 60, 12, 30, 24, 10, 44, 0, 94, 0, 114, 12, 126, 34, 132, 70, 136, 124], "N")
  for (const p of [[8, 60, 30, 48, 36, 80, 14, 96], [18, 22, 40, 10, 42, 40, 24, 46], [98, 14, 114, 20, 118, 48, 100, 50], [102, 60, 126, 64, 128, 100, 106, 98]]) { c.poly(p, "m"); c.line(p[0], p[1], p[2], p[3], "M", 1); c.line(p[4], p[5], p[6], p[7], "n", 1) }
  c.poly([44, 0, 94, 0, 91, 112, 47, 112], "c")
  for (const [x, w, k] of [[47, 5, "C"], [55, 9, "C"], [58, 3, "v"], [68, 4, "C"], [75, 8, "v"], [77, 3, "C"], [86, 4, "C"]]) c.rect(x, 0, w, 112, k)
  for (const [x, y, l] of [[52, 8, 22], [64, 30, 26], [72, 4, 18], [84, 44, 30], [50, 62, 26], [66, 78, 20], [73, 58, 22], [88, 12, 16]]) c.vline(x, y, l, "c")
  for (const [x, y, l] of [[49, 30, 12], [70, 50, 16], [88, 74, 18], [56, 90, 12]]) c.vline(x, y, l, "v")
  c.hline(44, 0, 50, "v")
  for (const [x, y, r] of [[42, 116, 7], [54, 113, 8], [68, 115, 9], [82, 113, 8], [96, 117, 7]]) c.circ(x, y, r, "C")
  for (const [x, y, r] of [[44, 119, 5], [56, 117, 6], [70, 119, 7], [84, 117, 6], [95, 120, 4]]) c.circ(x, y, r, "v")
  for (const [x, y] of [[8, 58], [28, 47], [100, 13], [120, 62]]) { c.circ(x, y, 3, "g"); c.circ(x + 3, y - 1, 2, "G") }
})
