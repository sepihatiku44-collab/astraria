// The other heroes from the owner's character sheets, standing idle. Original art drawn as code.
// They are only shown on the title screen: they cannot be played yet.
pal({
  k: "#1d1b3a",
  S: "#dc9a80", s: "#ffe0c8", x: "#ffb8a8", w: "#c9c4da", 4: "#ffffff",               // skin, blush, cloth in shadow, white
  g: "#94641c", G: "#e2ae38", y: "#ffe88c",                             // gold
  v: "#231f36", V: "#423c5c", d: "#46291c", D: "#7a4c30", e: "#b47c5c", // black cloth, leather
  h: "#6c6484", H: "#a49cb8", l: "#d2cce0", L: "#f6f3fb",               // silver hair
  j: "#6a4c50", J: "#a17c78", m: "#cda69c", M: "#eccdbf",               // rose brown hair
  a: "#2b1c57", A: "#5a33b5", B: "#8c62ff", C: "#c8b7ff",               // purple
  n: "#1f4630", N: "#3a7a4c", o: "#6cbc6c", O: "#b8f08c",               // green
  p: "#a8487c", P: "#e88cb0", q: "#ffc4d8", Q: "#ffe8f0",               // pink
  r: "#8c1f48", R: "#e0406c", z: "#2c86d8", Z: "#9ce4ff",               // ruby, blue potion
})
const rad = (d) => (d * Math.PI) / 180
const FOOT = 84, X = 56, W = 112, HIP = FOOT - 11

const paint = (c, x, y, grid) => grid.trim().split("\n").forEach((row, j) => [...row.trim()].forEach((key, i) => { if (key !== ".") c.px(x + i, y + j, key) }))
/** Every face looks to the right. (x, y) = its upper left corner, 26 wide. */
const face = (c, x, y, dark, light) => paint(c, x, y + 10, `
  .......ssssssssssssss.....
  .......sssssssssssssss....
  ......Sssssssssssssssss...
  ......Sssssssssssssssss...
  .....SsSsskkkssssskkkss...
  .....SSssk1114sss1114ss...
  ......Sssk1144sss1144ss...
  .......Sss1224sss1224s....
  ........xxs22sssss22xs....
  ........SssssssSsssss.....
  ..........SSsssssssS......`.replaceAll("1", dark).replaceAll("2", light))
const DARK = { V: "v", D: "d", 4: "w" }
const leg = (c, x, top, main, trim, far) => {
  const key = far ? DARK[main] : main
  c.rect(x - 2, FOOT - top, 5, top - 1, key); c.rect(x - 2, FOOT - 3, 7, 3, key)
  c.hline(x - 2, FOOT - top, 5, far ? "g" : trim); c.hline(x + 1, FOOT - 1, 4, far ? "g" : trim); c.hline(x - 2, FOOT - 4, 5, far ? "g" : trim)
}

const heroes = {
  // ---------------------------------------------------------------- purple hat, book and orb
  arcanist(c, b, i) {
    const chest = HIP - 11 + b, sway = i > 1 ? 1 : 0
    c.poly([X - 5, chest, X + 6, chest, X + 10, HIP + 4, X + 5, HIP + 9, X - 7, HIP + 9, X - 17 - sway, HIP + 6, X - 11, HIP - 3], "A")
    c.line(X - 5, chest + 2, X - 13 - sway, HIP + 4, "B", 1); c.line(X, chest + 5, X - 5, HIP + 6, "a", 4)
    c.line(X - 17 - sway, HIP + 6, X - 7, HIP + 8, "G", 2); c.line(X - 7, HIP + 8, X + 4, HIP + 8, "G", 2); c.px(X - 11, HIP + 2, "y"); c.hline(X - 12, HIP + 3, 3, "G")
    leg(c, X - 4, 9, "V", "G", true); leg(c, X + 4, 9, "V", "G")
    c.rect(X - 5, HIP - 2, 12, 5, "4"); c.rect(X + 3, HIP - 2, 4, 5, "w"); c.hline(X - 5, HIP + 3, 12, "G")
    c.rect(X - 5, chest, 12, 10, "V"); c.rect(X + 1, chest + 3, 3, 5, "4"); c.hline(X - 5, HIP - 4, 12, "D"); c.rect(X + 2, HIP - 5, 3, 3, "G")
    c.rect(X - 4, HIP - 2, 2, 4, "z"); c.px(X - 4, HIP - 1, "Z"); c.rect(X - 1, HIP - 2, 2, 4, "B"); c.px(X - 1, HIP - 1, "C")
    c.poly([X - 9, chest + 5, X - 4, chest - 1, X + 7, chest - 1, X + 10, chest + 5, X + 2, chest + 3], "A"); c.line(X - 9, chest + 5, X + 2, chest + 3, "G", 1); c.line(X + 2, chest + 3, X + 10, chest + 5, "G", 1)
    c.rect(X + 1, chest + 3, 3, 3, "B"); c.px(X + 1, chest + 3, "C")
    // book
    c.poly([X + 9, chest + 2, X + 20, chest, X + 21, chest + 11, X + 10, chest + 13], "a"); c.poly([X + 9, chest + 2, X + 20, chest, X + 20, chest + 2, X + 9, chest + 4], "L")
    c.line(X + 10, chest + 12, X + 20, chest + 10, "G", 1); c.vline(X + 15, chest + 4, 6, "y"); c.hline(X + 13, chest + 7, 5, "G"); c.rect(X + 8, chest + 9, 4, 4, "V"); c.rect(X + 8, chest + 9, 2, 2, "s")
    // raised hand with the orb
    c.line(X - 7, chest + 5, X - 14, chest + 6, "4", 4); c.rect(X - 18, chest + 4, 4, 4, "V"); c.hline(X - 18, chest + 4, 3, "s")
    const oy = chest - 6 - (i % 2); c.circ(X - 18, oy, 6, "A"); c.circ(X - 18, oy, 4, "B"); c.circ(X - 18, oy, 2, "C"); c.px(X - 18, oy, "4")
    for (let n = 0; n < 4; n++) { const t = rad(n * 90 + i * 22); c.rect(X - 18 + Math.round(Math.cos(t) * 9), oy + Math.round(Math.sin(t) * 9), 2, 2, "C") }
    const x = X - 13, y = chest - 21
    face(c, x, y, "A", "B")
    paint(c, x, y + 6, `
      ......HllLLllllLLlllH.....
      ....HHllLLllllLLllllHH....
      ...HHlllLlllllLlllllHlH...
      ..HHllllHlllHHllHllHHlHH..
      ..HlllHHHllHHsHHlHssHllH..
      .HHllHSHHHHsssssHHsssHHlH.
      .HllHSsHsssssssssssssHHlH.
      HHlHHSs................HHH
      .HHlHSS.................H.
      ..HHHhh................HH.
      ...HhHh...............hh..
      ....hhh..............hh...`)
    // the hat: brim, cone that falls to the left, gem and hanging crystals
    c.poly([x - 6, y + 9, x + 4, y + 3, x + 22, y + 2, x + 33, y + 5, x + 30, y + 8, x + 18, y + 7, x + 4, y + 9, x - 3, y + 13], "A"); c.line(x - 5, y + 11, x + 5, y + 8, "a", 2)
    c.line(x - 5, y + 12, x + 5, y + 8, "G", 1); c.line(x + 5, y + 8, x + 18, y + 7, "G", 1); c.line(x + 18, y + 7, x + 32, y + 7, "G", 1)
    c.poly([x + 3, y + 5, x + 4, y - 6, x - 1, y - 13, x - 9, y - 12, x - 14, y - 7, x - 11, y - 15, x + 1, y - 19, x + 13, y - 14, x + 23, y + 3], "A")
    c.poly([x + 11, y - 13, x + 14, y - 13, x + 23, y + 3, x + 16, y + 4], "a"); c.line(x + 5, y - 8, x + 8, y + 1, "B", 2); c.line(x - 2, y - 16, x + 5, y - 16, "B", 2)
    c.line(x + 3, y + 3, x + 23, y + 1, "G", 2); c.line(x + 4, y + 1, x + 22, y - 1, "v", 2)
    c.circ(x + 17, y, 4, "G"); c.circ(x + 17, y, 2, "B"); c.px(x + 16, y - 1, "4"); c.vline(x + 17, y - 6, 2, "y")
    c.vline(x - 14, y - 6, 3, "G"); c.rect(x - 15, y - 3 + sway, 3, 5, "B"); c.px(x - 14, y + 2 + sway, "A"); c.px(x - 15, y - 2 + sway, "C")
    c.vline(x - 4, y + 13, 3, "G"); c.rect(x - 5, y + 16 + sway, 3, 5, "B"); c.px(x - 5, y + 17 + sway, "C")
  },
  // ---------------------------------------------------------------- pony tail and two curved blades
  "blade-dancer"(c, b, i) {
    const chest = HIP - 11 + b, x = X - 13, y = chest - 21, sway = [0, 1, 2, 1][i]
    // pony tail
    const tail = [[x + 4, y + 2], [x - 5, y - 1], [x - 12 - sway, y + 6], [x - 15 - sway, y + 16], [x - 12 - sway, y + 27], [x - 15 - sway, y + 34]]
    tail.slice(1).forEach(([tx, ty], n) => c.line(...tail[n], tx, ty, n % 2 ? "l" : "l", [9, 11, 10, 8, 5][n]))
    c.line(x - 8 - sway, y + 3, x - 11 - sway, y + 14, "L", 2); c.line(x - 16 - sway, y + 10, x - 16 - sway, y + 22, "H", 2); c.line(x - 8 - sway, y + 14, x - 9 - sway, y + 25, "H", 2)
    // far blade behind the back
    const blade = (px, py, turn) => {
      const at = (f, side) => [px + Math.round(Math.cos(rad(turn)) * f - Math.sin(rad(turn)) * side), py + Math.round(Math.sin(rad(turn)) * f + Math.cos(rad(turn)) * side)]
      const curve = (f) => -(f * f) / 110
      for (let f = 4; f < 30; f++) { const w = f < 24 ? 3 : 2; for (let s = 0; s < w; s++) c.px(...at(f, curve(f) + s), s === 0 ? "C" : f % 7 === 3 ? "G" : "A") }
      for (let f = 6; f < 28; f++) c.px(...at(f, curve(f) - 1), f > 20 ? "4" : "B")
      c.line(...at(-6, 0), ...at(2, 0), "v", 2); c.rect(...at(3, -2), 3, 5, "G"); c.px(...at(4, 0), "P"); c.line(...at(-7, 0), ...at(-9, 4), "A", 2)
    }
    blade(X + 15, HIP - 5 + b, -52)
    // coat tails
    c.poly([X - 5, HIP - 5, X - 14 - sway, HIP + 6, X - 10, HIP + 9, X - 2, HIP + 1], "A"); c.line(X - 14 - sway, HIP + 6, X - 10, HIP + 8, "G", 1)
    c.poly([X + 5, HIP - 5, X + 13, HIP + 5, X + 9, HIP + 8, X + 3, HIP + 1], "4"); c.line(X + 13, HIP + 5, X + 9, HIP + 8, "G", 1); c.line(X + 6, HIP - 2, X + 9, HIP + 6, "w", 1)
    leg(c, X - 4, 8, "V", "G", true); c.rect(X - 6, HIP, 5, 4, "S"); leg(c, X + 4, 8, "V", "G"); c.rect(X + 2, HIP, 5, 4, "s")
    c.poly([X - 6, HIP - 5, X + 7, HIP - 5, X + 8, HIP + 2, X + 3, HIP + 1, X, HIP + 4, X - 7, HIP + 2], "V"); c.poly([X - 6, HIP - 4, X - 1, HIP - 4, X - 2, HIP + 5, X - 9, HIP + 3], "4"); c.line(X - 9, HIP + 3, X - 2, HIP + 5, "G", 1)
    c.poly([X - 4, chest, X + 6, chest, X + 6, HIP - 5, X - 4, HIP - 5], "V"); c.line(X - 4, chest + 1, X + 1, chest + 4, "G", 1); c.line(X + 6, chest + 1, X + 1, chest + 4, "G", 1); c.rect(X, chest - 1, 4, 2, "s")
    c.rect(X - 6, HIP - 6, 13, 3, "A"); c.hline(X - 6, HIP - 6, 13, "B"); c.rect(X + 1, HIP - 7, 3, 4, "G"); c.px(X + 2, HIP - 6, "P"); c.line(X + 2, HIP - 3, X + 1 + (i > 1 ? 1 : 0), HIP + 4, "A", 2)
    c.line(X + 6, chest + 3, X + 13, HIP - 6 + b, "s", 3); c.line(X + 9, chest + 5, X + 13, HIP - 6 + b, "4", 4); c.rect(X + 12, HIP - 8 + b, 4, 4, "V")
    c.line(X - 5, chest + 3, X - 10, HIP - 6 + b, "s", 3); c.line(X - 7, chest + 6, X - 11, HIP - 4 + b, "4", 5); c.rect(X - 13, HIP - 4 + b, 4, 4, "V"); c.hline(X - 13, HIP - 4 + b, 4, "G")
    blade(X - 11, HIP - 2 + b, 152)
    face(c, x, y, "A", "B")
    paint(c, x, y + 1, `
      ........HHHHHHHHH.........
      ......HHllllLLlllHHH......
      .....HllllLLLllllllHH.....
      ....HlllLLLlllllLLlllH....
      ...HllLLLllllllLLllllHH...
      ..HHlLLllllllllLllllllH...
      ..HllLllllllllllllHlllHH..
      .HHllllllHlllllllHllHllH..
      .HlllllHHllllHllHHllHllH..
      .HllllHHllllHsHHlHHlHHlH..
      .HlllHsHHlHHsssHHsssHHlHH.
      HHllHSsHHHsssssssssssHHlH.
      HHlHHSs..............sHlH.
      .HllHSS................HlH
      .HHlHh.................HlH
      ..HllHh................Hl.
      ...HlHh................HH.
      ....HHh................H..`)
    // gold flower band
    for (const [fx, fy] of [[4, 3], [8, 1], [13, 0], [18, 1]]) { c.rect(x + fx - 1, y + fy, 4, 2, "G"); c.px(x + fx, y + fy - 1, "y") }
    c.circ(x + 3, y + 7, 3, "G"); c.rect(x + 2, y + 6, 3, 3, "q"); c.px(x + 3, y + 7, "R"); c.line(x + 1, y + 10, x - sway, y + 18, "A", 2); c.px(x + 1, y + 11, "G")
  },
  // ---------------------------------------------------------------- headband, green cape and bow
  ranger(c, b, i) {
    const chest = HIP - 11 + b, x = X - 13, y = chest - 21, sway = [0, 1, 2, 1][i]
    // quiver, cape, tails of the headband
    c.line(X - 9, chest + 8, X - 13, chest - 4, "D", 6); for (const [ax, ay] of [[-16, -9], [-13, -11], [-10, -9]]) { c.line(X + ax, chest + ay, X + ax + 1, chest + ay + 5, "o", 2); c.px(X + ax, chest + ay - 1, "O") }
    c.poly([X - 6, chest, X + 4, chest, X + 2, HIP + 5, X - 5, HIP + 8, X - 17 - sway, HIP + 5, X - 12, HIP - 4], "N"); c.line(X - 6, chest + 2, X - 13 - sway, HIP + 3, "o", 1); c.line(X - 1, chest + 4, X - 5, HIP + 5, "n", 4)
    c.line(X - 17 - sway, HIP + 5, X - 5, HIP + 7, "G", 2); c.px(X - 11, HIP + 2, "y"); c.hline(X - 12, HIP + 3, 3, "G")
    leg(c, X - 4, 9, "D", "e", true); leg(c, X + 4, 9, "D", "G"); c.rect(X + 2, FOOT - 9, 5, 2, "e")
    c.poly([X - 6, HIP - 4, X + 7, HIP - 4, X + 9, HIP + 2, X - 8, HIP + 2], "N"); c.rect(X, HIP - 3, 5, 5, "4"); c.hline(X - 8, HIP + 2, 17, "G")
    c.rect(X - 5, chest, 12, 8, "D"); c.rect(X + 1, chest + 1, 4, 6, "4"); c.line(X - 5, chest + 1, X + 6, HIP - 5, "d", 2); c.hline(X - 6, HIP - 4, 13, "d"); c.rect(X + 1, HIP - 5, 3, 3, "G"); c.rect(X - 6, HIP - 3, 4, 4, "e")
    // bow in the far hand
    const bx = X + 15
    const bow = [[bx - 5, chest - 15], [bx + 1, chest - 10], [bx + 4, chest - 3], [bx + 1, chest + 3], [bx + 4, chest + 9], [bx + 1, chest + 16], [bx - 5, chest + 21]]
    bow.slice(1).forEach(([px, py], n) => c.line(...bow[n], px, py, n === 2 || n === 3 ? "e" : "D", 2)); c.line(bx + 1, chest - 9, bx + 4, chest - 3, "G", 1); c.line(bx + 4, chest + 9, bx + 1, chest + 15, "G", 1); c.rect(bx + 2, chest - 5, 2, 3, "o"); c.rect(bx + 2, chest + 8, 2, 3, "o")
    c.line(bx - 5, chest - 14, bx - 5, chest + 20, "O", 1)
    c.line(X + 6, chest + 4, X + 14, chest + 4, "4", 4); c.rect(X + 12, chest + 1, 4, 5, "d"); c.px(X + 15, chest + 2, "s")
    c.line(X - 5, chest + 4, X - 9, HIP - 3 + b, "4", 4); c.line(X - 8, chest + 8, X - 9, HIP - 3 + b, "D", 4); c.rect(X - 11, HIP - 3 + b, 4, 3, "s")
    c.poly([X - 8, chest + 3, X - 5, chest - 2, X + 7, chest - 2, X + 9, chest + 3, X + 1, chest + 5], "N"); c.line(X - 6, chest + 1, X + 5, chest + 2, "o", 1); c.line(X - 7, chest + 3, X + 1, chest + 4, "n", 1)
    c.line(x + 2, y + 12, x - 6 - sway, y + 17, "N", 3); c.line(x + 2, y + 13, x - 4 - sway, y + 22, "N", 3); c.line(x + 1, y + 12, x - 5 - sway, y + 16, "o", 1)
    face(c, x, y, "n", "o")
    paint(c, x - 1, y - 3, `
      ............HHHH...........
      ..........HHllLHH..........
      ..........HlHHHHH..........
      .....H....HlH....HH........
      .....HHHHHHllHHHHlHHH......
      ..HHHllllLLlllllllllHHH....
      ...HllllLLlllllLLlllllHH...
      .HHlllLLlllllLLLllllHllHHH.
      ..HllLLlllllLLLllllllHlHH..
      HHllLllllllllLllllHlllHlH..
      .HHlllllHllllllHllHHlllHHH.
      ..HllllHHllllHHllHHHllHHH..
      .HHlllHHNHllHNHllHNNHlHNHH.
      HHlllHNNNNHlHNNHlHNyNHHNH..
      .HHHlHNnNNNHNNNNHNNNNNHNHH.
      ...HHHSnnnnnnnnnnnnnnnHHH..
      ..HHhHSs...............HHH.
      ...hhHSS...............hH..
      ....hhh................h...
      .....hh....................`)
    c.vline(x + 13, y + 9, 3, "G"); c.hline(x + 12, y + 10, 3, "y")
  },
  // ---------------------------------------------------------------- long hair, flowers and lotus staff
  "bloom-priest"(c, b, i) {
    const chest = HIP - 11 + b, x = X - 13, y = chest - 21, sway = [0, 1, 2, 1][i]
    // long hair behind the body
    c.poly([x + 2, y + 8, x + 12, y + 6, X + 6, chest + 6, X + 1, HIP + 1, X - 8, HIP + 5, X - 17 - sway, HIP + 3, X - 13 - sway, HIP - 4, X - 17 - sway, HIP - 9, X - 14, chest], "m")
    c.line(x + 1, y + 16, X - 13 - sway, HIP + 1, "J", 3); c.line(x + 5, y + 18, X - 8 - sway, HIP + 2, "M", 2); c.line(X - 3, chest + 2, X - 5, HIP + 1, "J", 2)
    // dress: pink inside, white with a gold hem
    c.poly([X - 5, HIP - 5, X + 6, HIP - 5, X + 13, HIP + 5, X + 6, HIP + 7, X - 6, HIP + 7, X - 14 - sway, HIP + 5], "P")
    leg(c, X - 4, 7, "4", "G", true); leg(c, X + 4, 7, "4", "G")
    c.poly([X - 5, HIP - 5, X + 1, HIP - 5, X - 1, HIP + 3, X - 6, HIP + 6, X - 14 - sway, HIP + 4], "4"); c.poly([X + 2, HIP - 5, X + 6, HIP - 5, X + 13, HIP + 4, X + 7, HIP + 5, X + 3, HIP + 2], "4"); c.line(X + 6, HIP - 3, X + 10, HIP + 3, "Q", 2)
    c.line(X - 14 - sway, HIP + 4, X - 6, HIP + 5, "G", 1); c.line(X - 6, HIP + 5, X - 1, HIP + 2, "G", 1); c.line(X + 3, HIP + 2, X + 7, HIP + 4, "G", 1); c.line(X + 7, HIP + 4, X + 13, HIP + 4, "G", 1)
    c.poly([X - 4, chest, X + 6, chest, X + 6, HIP - 5, X - 4, HIP - 5], "4"); c.rect(X - 4, HIP - 6, 10, 2, "p"); c.rect(X, HIP - 7, 4, 4, "G"); c.rect(X + 1, HIP - 6, 2, 2, "R"); c.px(X + 2, chest + 3, "G"); c.rect(X + 1, chest + 3, 3, 2, "G"); c.px(X + 2, chest + 3, "q"); c.line(X - 4, chest + 4, X, chest + 6, "N", 1)
    // staff with a lotus
    const sx = X + 17, top = chest - 16
    c.line(sx - 3, FOOT - 1, sx, top + 7, "D", 2); c.line(sx - 3, FOOT - 3, sx - 1, top + 12, "e", 1); c.rect(sx - 3, chest + 12, 3, 3, "G")
    for (let n = 0; n < 20; n++) { const t = rad(120 + n * 14); c.rect(sx + Math.round(Math.cos(t) * 8), top + Math.round(Math.sin(t) * 9), 2, 2, n % 5 === 2 ? "y" : "G") }
    paint(c, sx - 6, top - 4, `
      ......q......
      ..q..qQq..q..
      ..Pq.qQq.qP..
      ...PqqQqqP...
      ...pPqQqPp...
      .oN.pPqPp.No.
      ..oNNpPpNNo..
      ....NGGGN....`)
    // sleeves
    c.line(X + 6, chest + 4, X + 13, chest + 7, "4", 4); c.poly([X + 8, chest + 4, X + 14, chest + 5, X + 13, chest + 14, X + 6, chest + 12], "4"); c.line(X + 6, chest + 12, X + 13, chest + 14, "G", 1); c.rect(X + 13, chest + 5, 4, 4, "s")
    c.poly([X - 5, chest + 2, X - 2, chest + 6, X - 5, chest + 14, X - 13, chest + 12, X - 9, chest + 5], "4"); c.line(X - 13, chest + 12, X - 5, chest + 13, "G", 1); c.line(X - 11, chest + 10, X - 7, chest + 11, "q", 1); c.rect(X - 10, chest + 13, 4, 3, "s"); c.line(X - 6, chest + 1, X - 2, chest + 3, "N", 2)
    face(c, x, y, "r", "R")
    paint(c, x, y + 1, `
      .........JJJJJJJJ.........
      ......JJJmmmMMmmmJJ.......
      ....JJmmmMMMmmmmmmmJJ.....
      ...JmmmMMMmmmmmMMmmmmJ....
      ..JmmMMMmmmmmmMMmmmmmmJ...
      ..JmMMmmmmmmmMMmmmmmmmJ...
      .JJmMmmmmmmmmmmmmmJmmmJJ..
      .JmmmmmmJmmmmmmmmJmmJmmJ..
      .JmmmmmJJmmmmJmmJJmmJmmJ..
      .JmmmmJJmmmmJsJJmJJmJJmJ..
      .JmmmJsJJmJJsssJJsssJJmJJ.
      JJmmJSsJJJsssssssssssJJmJ.
      JmmJJSs..............sJmJ.
      JmmmJSS................JmJ
      JmmmJj.................JmJ
      .JmmmJj................JmJ
      .JmmmJj................JmJ
      ..JmmJj...............JmJ.
      ..JmmJj...............JJ..`)
    // tiara, flowers and ribbon
    c.line(x + 7, y + 4, x + 15, y + 1, "G", 2); c.line(x + 15, y + 1, x + 22, y + 5, "G", 2); c.line(x + 15, y - 3, x + 15, y + 1, "y", 1); c.rect(x + 14, y, 3, 3, "P"); c.px(x + 14, y, "Q")
    c.line(x - 1, y + 14, x - 6 - sway, y + 26, "P", 3); c.line(x + 1, y + 14, x - 2 - sway, y + 24, "q", 2)
    c.line(x - 5, y + 11, x + 3, y + 12, "N", 3); c.line(x - 3, y + 4, x + 5, y + 4, "o", 2); c.line(x - 6, y + 13, x - 3, y + 11, "o", 1)
    paint(c, x - 5, y + 2, `
      ....qQ.....
      .qQ.QQ.Qq..
      .QQQQQQQQ..
      ..QQqqqQQ..
      qQQqyyqQQQ.
      QQQqyGqQQq.
      ..QQqqqQ...
      .QQQQQQQQ..
      .qQ.QQ.Qq..
      ....qQ.....`)
    c.rect(x + 20, y + 4, 3, 3, "Q"); c.px(x + 21, y + 5, "y"); c.rect(x + 23, y + 7, 2, 3, "o")
  },
}
for (const [name, hero] of Object.entries(heroes)) [0, 1, 1, 0].forEach((b, i) => {
  sprite(`${name.replace("-", "_")}_${i}`, { w: W, h: 88, outline: "k" }, (c) => hero(c, b, i))
})
sheet("heroes", ["arcanist_*", "blade_dancer_*", "ranger_*", "bloom_priest_*"], { cols: 4, pad: 1 })
