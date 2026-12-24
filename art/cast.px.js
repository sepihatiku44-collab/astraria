include("palette.px.js")
pal({ B: "#17465c", F: "#2a8488", J: "#6cd8bc", L: "#d8fbe4", K: "#2b2550", O: "#4c4684", V: "#8088c4" }) // Melur: teal cloth, indigo hair
// Second hero (Melur), more enemies, the boss, the townspeople and their effects.

// ---------------------------------------------------------------- helpers
const rad = (d) => (d * Math.PI) / 180
const R = Math.round
const arc = (c, cx, cy, r0, r1, a0, a1, keys, squash = 1) => {
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) / squash, r = Math.hypot(dx, dy)
    let t = ((Math.atan2(dy, dx) * 180) / Math.PI - a0) / (a1 - a0)
    if (t < 0 || t > 1) { t += 360 / Math.abs(a1 - a0); if (t < 0 || t > 1) t -= 720 / Math.abs(a1 - a0) }
    if (t < 0 || t > 1) continue
    const inner = r1 - (r1 - r0) * Math.sin(Math.PI * Math.min(1, t * 0.62 + 0.12))
    if (r > r1 || r < inner) continue
    c.px(x, y, keys[Math.min(keys.length - 1, Math.floor(((r - inner) / (r1 - inner + 0.01)) * keys.length))])
  }
}

// ---------------------------------------------------------------- Melur, Kite Archer
sprite("_mhead", `
  ....KKOOKK....
  ..KKOOVVOOKK..
  .KOOVVVVOOOKK.
  .KOOOVVOOOOOK.
  KOuUOOOOOOOOK.
  KuUaUOOOOOOOK.
  KOuUOOOsOOsOK.
  KKOOOOssOsssO.
  KKOOsssssssss.
  KKOOssskssssk.
  KKOSssskssssk.
  .KOSsussssssu.
  .KKSSsssssss..
  ..KKSSssssS...
  ....SSSS......`)
sprite("_mhead_shut", { base: "_mhead" }, (c) => { c.rect(7, 9, 1, 2, "s"); c.rect(12, 9, 1, 2, "s"); c.hline(6, 10, 3, "K"); c.hline(11, 10, 2, "K") })

const melur = (c, p) => {
  const X = 47 + (p.x ?? 0), Y = 50 + (p.y ?? 0), L = p.lean ?? 0, hip = Y - 12
  const s = p.hair ?? [0, 0]
  // long tied hair behind everything
  c.line(X - 5 + L, hip - 18, X - 11 + L, hip - 12 + s[0], "K", 5)
  c.line(X - 11 + L, hip - 12 + s[0], X - 15 + L, hip - 3 + s[1], "K", 4)
  c.line(X - 6 + L, hip - 18, X - 11 + L, hip - 13 + s[0], "O", 2); c.line(X - 11 + L, hip - 12 + s[0], X - 14 + L, hip - 5 + s[1], "O", 1)
  c.rect(X - 9 + L, hip - 16 + R(s[0] / 2), 3, 3, "u")
  const leg = (f, back) => {
    const x0 = X + (back ? -2 : 2), fx = X + f[0], fy = Y - 1 + f[1], kx = R((x0 + fx) / 2) + (f[2] ?? 1), ky = R((hip + fy) / 2)
    c.line(x0, hip, kx, ky, back ? "S" : "s", 3)
    c.line(kx, ky, fx, fy - 2, back ? "B" : "F", 3)
    c.rect(fx - 2, fy - 1, 5, 2, "K"); c.hline(fx - 1, fy - 1, 3, "a")
  }
  leg(p.back ?? [-3, 0], true); leg(p.front ?? [4, 0], false)
  // far arm draws the string
  if (p.off) { c.line(X - 2 + L, hip - 8, X + p.off[0] + L, hip + p.off[1], "B", 3); c.rect(X + p.off[0] + L - 1, hip + p.off[1] - 1, 3, 3, "S") }
  // short kebaya and wrapped skirt
  const w = p.skirt ?? 0
  c.poly([X - 5, hip - 3, X + 5, hip - 3, X + 8 + w, hip + 5, X - 8 - w, hip + 5], "F")
  c.poly([X - 5, hip - 3, X - 1, hip - 3, X - 3, hip + 5, X - 8 - w, hip + 5], "B")
  c.hline(X - 8 - w, hip + 4, 16 + w * 2, "a"); c.hline(X - 7, hip + 2, 14, "J")
  c.poly([X - 5 + L, hip - 11, X + 4 + L, hip - 11, X + 5 + R(L / 2), hip - 2, X - 5 + R(L / 2), hip - 2], "L")
  c.poly([X - 5 + L, hip - 11, X - 2 + L, hip - 11, X - 2, hip - 2, X - 5 + R(L / 2), hip - 2], "J")
  c.line(X + 2 + L, hip - 10, X + 2, hip - 3, "F", 1); c.rect(X - 5 + R(L / 2), hip - 4, 11, 2, "u"); c.px(X + 2, hip - 4, "U")
  const n = p.nod ?? [0, 0]
  c.stamp(p.face ?? "_mhead", X - 7 + L + n[0], hip - 25 + n[1])
  // bow: a wau kite frame with ribbon tails
  const hand = p.hand ?? [8, -5], a = rad(p.bow ?? 0), hx = X + hand[0] + L, hy = hip + hand[1]
  const at = (t) => { const q = rad(t * 62), bx = Math.cos(q) * 13 - 9, by = Math.sin(q) * 15; return [R(hx + bx * Math.cos(a) - by * Math.sin(a)), R(hy + bx * Math.sin(a) + by * Math.cos(a))] }
  for (let i = -10; i < 10; i++) { const [x0, y0] = at(i / 10), [x1, y1] = at((i + 1) / 10); c.line(x0, y0, x1, y1, Math.abs(i + 0.5) > 7 ? "a" : i < 0 ? "r" : "R", 2) }
  const top = at(-1), end = at(1), nock = p.pull ? [X + p.off[0] + L, hip + p.off[1]] : [R((top[0] + end[0]) / 2), R((top[1] + end[1]) / 2)]
  c.line(top[0], top[1], nock[0], nock[1], "L"); c.line(end[0], end[1], nock[0], nock[1], "L")
  c.line(end[0], end[1], end[0] - 3 + (p.rib ?? 0), end[1] + 5, "u"); c.line(top[0], top[1], top[0] - 4, top[1] + 3 + (p.rib ?? 0), "u")
  if (p.pull) { const tx = R(hx + Math.cos(a) * 9), ty = R(hy + Math.sin(a) * 9); c.line(nock[0], nock[1], tx, ty, "y"); c.px(tx, ty, "J"); c.px(tx + 1, ty, "J") }
  c.line(X + 2 + L, hip - 8, hx, hy, "J", 3); c.line(X + 2 + L, hip - 9, hx, hy - 1, "L", 1)
  c.rect(hx - 1, hy - 1, 3, 3, "s")
}
const run = [
  { front: [9, 0, 0], back: [-8, -4, 2], y: 0 }, { front: [5, 0, 1], back: [-4, -6, 3], y: -1 }, { front: [-3, 0, 1], back: [5, -5, 3], y: -2 },
  { front: [-8, -4, 2], back: [9, 0, 0], y: 0 }, { front: [-4, -6, 3], back: [5, 0, 1], y: -1 }, { front: [5, -5, 3], back: [-3, 0, 1], y: -2 },
]
const melurClips = {
  Idle: [0, 1, 1, 0].map((b, i) => ({ nod: [0, b], hand: [8, -4 + b], bow: 24, hair: [[0, 0], [0, 1], [1, 1], [1, 0]][i], rib: [0, 1, 1, 0][i] })),
  Run: run.map((f, i) => ({ ...f, front: [f.front[0], f.front[1] - f.y, f.front[2]], back: [f.back[0], f.back[1] - f.y, f.back[2]], lean: 3, hand: [6, -3], bow: 60, off: [[-7, -5], [-5, -4], [0, -3], [6, -5], [3, -4], [-2, -3]][i], hair: [[-3, -7], [-4, -9], [-4, -10], [-3, -8], [-4, -10], [-5, -11]][i], skirt: i % 3 === 0 ? 1 : 0, rib: i % 2 })),
  Jump: [{ y: -2, front: [5, -5, 3], back: [-4, 1, 0], hand: [8, -9], bow: -10, off: [-7, -4], hair: [3, 5], nod: [0, -1] }],
  Fall: [{ y: -3, front: [5, 0, 2], back: [-6, -3, 1], hand: [8, -9], bow: 10, off: [-8, -13], hair: [-6, -14], skirt: 2 }],
  Dash: [{ lean: 7, front: [10, -1, 1], back: [-12, -3, 1], hand: [5, -2], bow: 85, off: [-8, -5], hair: [-1, -9], nod: [1, 3] }],
  AttackA: [
    { lean: -1, hand: [10, -8], bow: 0, off: [-4, -8], pull: 1, front: [7, 0], back: [-6, 0], hair: [0, 1] },
    { lean: -2, hand: [11, -8], bow: 0, off: [-8, -9], front: [8, 0], back: [-6, 0], hair: [-2, -2], fx: "shot", rib: 2 },
    { lean: 0, hand: [10, -7], bow: 6, off: [-8, -7], front: [8, 0], back: [-6, 0], hair: [-1, -1] },
  ],
  AttackB: [
    { lean: 1, hand: [6, -4], bow: 60, front: [5, 0], back: [-4, 0], hair: [1, 2] },
    { lean: -5, hand: [2, -8], bow: 80, off: [-9, -9], front: [15, -17, 0], back: [-3, 0], hair: [2, 1], fx: "kick", face: "_mhead_shut" },
    { lean: -3, hand: [4, -7], bow: 70, off: [-8, -8], front: [13, -8, 1], back: [-3, 0], hair: [0, 0] },
  ],
  Cast: [
    { front: [6, 0], back: [-6, 0], hand: [5, -11], bow: -60, off: [-3, -7], pull: 1, nod: [0, 0], face: "_mhead_shut", hair: [1, 2] },
    { y: -1, front: [6, 1], back: [-6, 1], hand: [6, -15], bow: -80, off: [-8, -8], nod: [-1, -1], hair: [-4, -6], skirt: 2 },
    { y: -1, front: [6, 1], back: [-6, 1], hand: [6, -14], bow: -80, off: [-8, -9], nod: [-1, -1], hair: [-6, -10], skirt: 3, rib: 2 },
  ],
  Hurt: [{ x: -1, lean: -5, front: [6, 0], back: [-3, 0], hand: [7, -2], bow: 50, off: [-8, -9], face: "_mhead_shut", hair: [3, 5], nod: [-1, 1] }],
  Dead: [{ front: [8, 0, -2], back: [-7, 0, 2], lean: 2, hand: [10, 2], bow: 85, face: "_mhead_shut", nod: [3, 5], hair: [6, 9] }],
}
for (const [clip, frames] of Object.entries(melurClips)) frames.forEach((p, i) => {
  sprite(`_melur_${clip}_${i}`, { w: 94, h: 51, outline: "k" }, (c) => melur(c, p))
  sprite(`melur_${clip}_${i}`, { w: 96, h: 52 }, stamp(`_melur_${clip}_${i}`, 0, -1), (c) => {
    if (p.fx === "shot") { arc(c, 58, 29, 9, 15, -60, 60, "FJL"); c.hline(70, 29, 18, "L"); c.hline(74, 28, 10, "J"); c.hline(74, 30, 10, "J") }
    if (p.fx === "kick") arc(c, 48, 32, 14, 32, 70, -50, "BFJLL", 0.95)
  })
})

// ---------------------------------------------------------------- Paper Crane: a cursed origami bird that spits ink
const crane = (c, p) => {
  const X = 27, Y = 20 + (p.y ?? 0), L = p.lean ?? 0, w = p.wing ?? -10
  c.poly([X - 2, Y, X - 11, Y + w * 0.8, X - 5, Y + 4], "W"); // far wing
  c.poly([X - 7, Y + 2, X - 20, Y - 5, X - 15, Y + 4], "W"); c.poly([X - 7, Y + 2, X - 20, Y - 5, X - 12, Y - 1], "w") // tail
  c.poly([X - 9, Y, X + 7, Y - 2, X + 8, Y + 4, X - 1, Y + 9], "w"); c.poly([X - 9, Y, X - 1, Y + 9, X + 1, Y + 3], "W"); c.line(X - 1, Y + 8, X + 6, Y + 3, "V")
  c.poly([X + 4, Y + 2, X + 8, Y - 1, X + 14 + L, Y - 10, X + 11 + L, Y - 10], "w"); c.line(X + 5, Y + 1, X + 11 + L, Y - 9, "W") // neck
  c.poly([X + 10 + L, Y - 11, X + 15 + L, Y - 12, X + 22 + L, Y - 7 + (p.beak ?? 0), X + 13 + L, Y - 7], "w"); c.rect(X + 14 + L, Y - 10, 2, 2, p.shut ? "k" : "e")
  if (p.beak) { c.poly([X + 13 + L, Y - 7, X + 20 + L, Y - 3, X + 14 + L, Y - 5], "p"); c.rect(X + 19 + L, Y - 7, 4, 4, "q"); c.px(X + 20 + L, Y - 7, "Q") }
  c.poly([X - 4, Y + 1, X + 6, Y, X - 2, Y + w, X - 7, Y + w * 1.15], "w"); c.poly([X - 4, Y + 1, X + 1, Y + 1, X - 7, Y + w * 1.15], "x") // near wing
  c.rect(X - 1, Y + 2, 3, 3, "p"); c.px(X + 2, Y + 4, "q"); c.px(X - 4, Y + 3, "P") // ink stain
}
const craneClips = {
  Walk: [{ wing: -16 }, { wing: -5, y: -1 }, { wing: 13, y: -2 }, { wing: 2, y: -1 }],
  Windup: [{ wing: -16, lean: -4, y: -2 }, { wing: -17, lean: -6, y: -3 }], Strike: [{ wing: 11, lean: 3, beak: 3 }],
  Recover: [{ wing: 4, lean: 2, y: 2 }, { wing: -4, lean: 1, y: 3 }], Hurt: [{ wing: 14, lean: -6, y: 1, shut: 1 }],
}
for (const [clip, frames] of Object.entries(craneClips)) frames.forEach((p, i) => {
  sprite(`_crane_${clip}_${i}`, { w: 54, h: 45, outline: "k" }, (c) => crane(c, p))
  sprite(`crane_${clip}_${i}`, { w: 56, h: 46 }, stamp(`_crane_${clip}_${i}`, 0, -1), (c) => c.ellipse(27, 44, clip === "Walk" ? 8 + (i % 2) : 8, 1, "k"))
})
for (let i = 0; i < 4; i++) sprite(`crane_Dead_${i}`, { w: 56, h: 46 }, (c) => { // burns away in scraps of paper
  const g = c.rng(3); for (let n = 0; n < 16 - i * 2; n++) { const a = g() * 6.3, d = 5 + i * 6 + g() * 5, x = R(28 + Math.cos(a) * d), y = R(20 + Math.sin(a) * d * 0.6 + i * i * 2); const z = 4 - i + (n % 2); if (z > 0) { c.poly([x, y, x + z + 1, y + 1, x + 1, y + z + 1], n % 4 === 0 ? "P" : n % 2 ? "w" : "W") } }
})

// ---------------------------------------------------------------- Inkwell Guard: a stone inkwell on legs, slow and armoured
const guard = (c, p) => {
  const X = 33 + (p.x ?? 0), Y = 50, L = p.lean ?? 0, h = p.h ?? 0, [f1, f2] = p.feet ?? [0, 0]
  for (const [fx, f, k] of [[-9, f1, "n"], [8, f2, "N"]]) { c.rect(X + fx - 3, Y - 8 - f, 7, 7, k); c.rect(X + fx - 4, Y - 3 - f, 10, 3, k); c.hline(X + fx - 3, Y - 3 - f, 8, "m") }
  const t = Y - 36 + h
  c.poly([X - 14 + L, t + 8, X + 14 + L, t + 8, X + 17 + L, t + 16, X + 13, Y - 7, X - 13, Y - 7, X - 17 + L, t + 16], "m")
  c.poly([X - 14 + L, t + 8, X - 6 + L, t + 8, X - 7, Y - 7, X - 13, Y - 7, X - 17 + L, t + 16], "N")
  c.poly([X + 4 + L, t + 9, X + 13 + L, t + 9, X + 15 + L, t + 15, X + 6 + L, t + 14], "M"); c.hline(X + 5 + L, t + 9, 7, "x")
  c.line(X - 3 + L, t + 24, X + 2 + L, t + 29, "n"); c.line(X + 2 + L, t + 29, X, t + 32, "n")
  c.rect(X - 15 + L, t + 4, 31, 5, "N"); c.hline(X - 15 + L, t + 4, 31, "M"); c.hline(X - 15 + L, t + 8, 31, "n") // rim
  c.ellipse(X + L, t + 4, 12, 2, "p"); c.circ(X + 2 + L, t + 1, 5, "P"); c.circ(X - 5 + L, t + 2, 3, "P"); c.px(X + 4 + L, t - 2, "Q"); c.hline(X + 1 + L, t - 2, 3, "q") // ink boiling over
  c.vline(X - 9 + L, t + 5, 9, "P"); c.vline(X - 8 + L, t + 5, 6, "P"); c.vline(X + 10 + L, t + 5, 5, "P")
  if (p.shut) { c.hline(X + 1 + L, t + 18, 4, "e"); c.hline(X + 9 + L, t + 18, 4, "e") } else { c.rect(X + 1 + L, t + 16, 4, 4, "E"); c.rect(X + 9 + L, t + 16, 4, 4, "E"); c.rect(X + 2 + L, t + 17, 3, 2, "e"); c.rect(X + 10 + L, t + 17, 3, 2, "e"); c.px(X + 4 + L, t + 17, "y"); c.px(X + 12 + L, t + 17, "y") }
  const [ax, ay] = p.fist ?? [15, -14], hx = X + ax, hy = Y + ay
  c.line(X + 12 + L, t + 17, hx, hy, "N", 5); c.circ(hx, hy, 6, "m"); c.circ(hx + 1, hy - 1, 4, "M"); c.hline(hx - 1, hy - 5, 4, "x"); c.line(hx - 3, hy + 3, hx + 3, hy + 3, "n")
}
const guardClips = {
  Walk: [{ feet: [0, 3] }, { h: 1 }, { feet: [3, 0], fist: [16, -13] }, { h: 1, fist: [16, -13] }],
  Windup: [{ lean: -2, fist: [6, -38] }, { lean: -4, h: 1, fist: [2, -42] }], Strike: [{ lean: 4, h: 2, x: 2, fist: [21, -8], fx: 1 }],
  Recover: [{ lean: 3, h: 3, x: 2, fist: [21, -6] }, { lean: 2, h: 2, x: 1, fist: [19, -7] }], Hurt: [{ lean: -5, x: -2, fist: [13, -22], shut: 1 }],
}
for (const [clip, frames] of Object.entries(guardClips)) frames.forEach((p, i) => {
  sprite(`_guard_${clip}_${i}`, { w: 70, h: 51, outline: "k" }, (c) => guard(c, p))
  sprite(`guard_${clip}_${i}`, { w: 72, h: 52 }, stamp(`_guard_${clip}_${i}`, 0, -1), (c) => { if (p.fx) { arc(c, 38, 34, 18, 32, -115, 25, "NmMx"); for (const [x, y] of [[50, 47], [64, 45], [69, 49], [46, 49]]) c.rect(x, y, 3, 2, "x") } })
})
for (let i = 0; i < 4; i++) sprite(`guard_Dead_${i}`, { w: 72, h: 52 }, (c) => { // cracks into rubble
  const g = c.rng(9); c.ellipse(34, 50, 12 + i * 4, 1 + (i < 2 ? 1 : 0), "p")
  for (let n = 0; n < 14 - i * 2; n++) { const x = R(18 + g() * 32 + (g() - 0.5) * i * 14), y = Math.min(47, R(16 + g() * 30 + i * i * 4)), z = 8 - i * 1.5 - (n % 3); if (z > 1) { c.rect(x, y, R(z), R(z * 0.8), n % 2 ? "m" : "N"); c.hline(x, y, R(z), "M") } }
})

// ---------------------------------------------------------------- Boss: Sumi Daimyo, the Unwritten King
const boss = (c, p) => {
  const X = 82 + (p.x ?? 0), Y = 109, L = p.lean ?? 0, h = p.h ?? 0, t = Y - 74 + h, [f1, f2] = p.feet ?? [0, 0]
  const hand = p.hand ?? [30, -34], a = rad(p.pole ?? -80), hx = X + hand[0], hy = Y + hand[1]
  const brush = () => {
    const at = (d) => [R(hx + Math.cos(a) * d), R(hy + Math.sin(a) * d)], seg = (d0, d1, k, w) => c.line(...at(d0), ...at(d1), k, w)
    seg(-(p.tail ?? 24), 26, "d", 5); seg(-(p.tail ?? 24), 26, "D", 3); seg(-(p.tail ?? 24) + 2, 24, "b", 1)
    seg(26, 30, "A", 8); seg(27, 29, "a", 6); seg(33, 39, "W", 11); seg(33, 38, "w", 8); seg(41, 46, "p", 9); seg(46, 51, "P", 5); seg(41, 45, "P", 5)
  }
  if (p.behind) brush()
  // ink cloak
  c.poly([X - 20 + L, t + 26, X - 36 + (p.cloak ?? 0), Y - 14, X - 40 + (p.cloak ?? 0), Y - 1, X - 8, Y - 1, X + 4, t + 24], "p")
  for (let i = 0; i < 4; i++) c.poly([X - 38 + i * 8 + (p.cloak ?? 0), Y - 14, X - 34 + i * 8 + (p.cloak ?? 0), Y - (i % 2 ? 1 : 5), X - 30 + i * 8 + (p.cloak ?? 0), Y - 14], "P")
  // feet
  for (const [fx, f, k] of [[-12, f1, "n"], [12, f2, "N"]]) { c.rect(X + fx - 6, Y - 18 - f, 13, 14, k); c.rect(X + fx - 8, Y - 6 - f, 19, 6, k); c.hline(X + fx - 7, Y - 6 - f, 17, "m"); c.hline(X + fx - 5, Y - 13 - f, 11, "A") }
  // armoured skirt
  for (let i = 0; i < 4; i++) { const x = X - 21 + i * 11; c.poly([x, Y - 32, x + 10, Y - 32, x + 12, Y - 13, x - 2, Y - 13], i < 1 ? "E" : "R"); for (let q = 0; q < 3; q++) c.hline(x - 1, Y - 27 + q * 5, 12, i < 1 ? "p" : "E"); c.hline(x - 2, Y - 14, 14, "a") }
  // chest: a mass of ink with lacquered plates
  c.ellipse(X + L, t + 36, 27, 21, "P"); c.recolor({ P: "p" }, [X - 30 + L, t + 10, 16, 50])
  c.poly([X - 14 + L, t + 24, X + 18 + L, t + 24, X + 22 + L, t + 42, X - 12, t + 46], "R"); c.poly([X - 14 + L, t + 24, X - 6 + L, t + 24, X - 4, t + 46, X - 12, t + 46], "E")
  for (let q = 0; q < 3; q++) c.hline(X - 12 + L, t + 29 + q * 6, 32, "E")
  c.poly([X + 1 + L, t + 26, X + 7 + L, t + 26, X + 10 + L, t + 33, X + 4 + L, t + 40, X - 2 + L, t + 33], "a"); c.poly([X + 3 + L, t + 29, X + 6 + L, t + 29, X + 7 + L, t + 33, X + 4 + L, t + 37, X + 1 + L, t + 33], "e"); c.rect(X + 3 + L, t + 31, 2, 2, "y")
  c.rect(X - 22, Y - 34, 44, 5, "A"); c.hline(X - 22, Y - 34, 44, "a"); c.rect(X - 1, Y - 36, 8, 8, "a"); c.rect(X + 1, Y - 34, 4, 4, "k")
  // head
  const H = t + 14 + (p.nod ?? 0), Q = X + 5 + L * 1.3 | 0
  c.circ(Q, H, 13, "P"); c.recolor({ P: "p" }, [Q - 14, H - 14, 8, 28])
  c.rect(Q - 2, H - 3, 6, 4, "E"); c.rect(Q + 7, H - 3, 5, 4, "E"); c.rect(Q, H - 2, 4, 2, "e"); c.rect(Q + 8, H - 2, 4, 2, "e"); c.px(Q + 3, H - 2, "y"); c.px(Q + 11, H - 2, "y")
  c.poly([Q - 4, H + 4, Q + 13, H + 4, Q + 11, H + 11, Q + 2, H + 13, Q - 5, H + 9], "R"); c.hline(Q - 3, H + 4, 15, "r") // half mask
  if (p.mouth) { c.rect(Q, H + 6, 10, 4, "k"); for (const x of [0, 4, 8]) c.rect(Q + x, H + 6, 2, 2, "w") } else for (const x of [1, 5, 9]) c.vline(Q + x, H + 6, 4, "w")
  c.poly([Q - 16, H - 5, Q - 13, H - 15, Q - 4, H - 20, Q + 6, H - 20, Q + 13, H - 14, Q + 16, H - 5], "N"); c.poly([Q + 2, H - 19, Q + 6, H - 19, Q + 12, H - 14, Q + 13, H - 7, Q + 5, H - 7], "m"); c.hline(Q + 3, H - 19, 5, "M")
  c.rect(Q - 18, H - 6, 36, 3, "A"); c.hline(Q - 18, H - 6, 36, "a"); c.poly([Q - 17, H - 4, Q - 9, H - 4, Q - 13, H + 8, Q - 20, H + 5], "N"); c.hline(Q - 18, H, 6, "m"); c.hline(Q - 19, H + 4, 6, "m")
  for (const s of [-1, 1]) { c.line(Q + 2 + s * 5, H - 13, Q + 2 + s * 14, H - 22, "a", 4); c.line(Q + 2 + s * 14, H - 22, Q + 2 + s * 15, H - 31, "a", 3); c.line(Q + 2 + s * 14, H - 23, Q + 2 + s * 15, H - 31, "Y", 1) } // crescent crest
  c.circ(Q + 2, H - 12, 4, "a"); c.circ(Q + 2, H - 12, 2, "r")
  if (!p.behind) brush()
  // shoulder plate and arm
  c.line(X + 18 + L, t + 30, hx, hy, "p", 12); c.line(X + 18 + L, t + 29, hx, hy, "P", 9); c.line(X + 19 + L, t + 26, hx + 1, hy - 3, "q", 2)
  c.poly([X + 6 + L, t + 20, X + 24 + L, t + 18, X + 32 + L, t + 30, X + 28 + L, t + 37, X + 10 + L, t + 35], "R"); c.poly([X + 8 + L, t + 20, X + 24 + L, t + 18, X + 28 + L, t + 23, X + 9 + L, t + 24], "r"); c.line(X + 10 + L, t + 35, X + 28 + L, t + 37, "a", 2); c.line(X + 9 + L, t + 29, X + 31 + L, t + 31, "E", 1)
  c.circ(hx, hy, 6, "P"); c.circ(hx + 1, hy - 1, 4, "q"); for (const q of [-3, 0, 3]) c.line(hx + q, hy + 2, hx + q + 1, hy + 5, "p")
}
const bossClips = {
  Walk: [{ feet: [0, 4] }, { h: 2, cloak: -2 }, { feet: [4, 0], cloak: -3 }, { h: 2, cloak: -1 }],
  Windup: [{ lean: -4, hand: [12, -66], pole: -135, behind: 1, h: 1 }, { lean: -7, hand: [4, -70], pole: -155, behind: 1, h: 3, mouth: 1, cloak: 4 }],
  Strike: [{ lean: 9, x: 3, h: 6, hand: [34, -26], pole: 18, tail: 8, mouth: 1, cloak: -4, fx: 1 }],
  Recover: [{ lean: 7, x: 3, h: 9, hand: [34, -20], pole: 14, tail: 8, nod: 3 }, { lean: 5, x: 2, h: 7, hand: [33, -22], pole: 8, tail: 8, nod: 4 }],
  Raise: [{ h: 3, hand: [26, -62], pole: -90, tail: 34, mouth: 1 }, { h: 4, hand: [26, -66], pole: -92, tail: 34, mouth: 1, cloak: 4, glow: 1 }],
  Stomp: [{ h: 8, lean: 3, hand: [30, -36], pole: 90, tail: 34, mouth: 1, cloak: -6 }],
  Hurt: [{ lean: -8, x: -3, h: 3, hand: [24, -40], pole: -60, nod: 2 }],
}
for (const [clip, frames] of Object.entries(bossClips)) frames.forEach((p, i) => {
  sprite(`_boss_${clip}_${i}`, { w: 174, h: 111, outline: "k" }, (c) => boss(c, p))
  sprite(`boss_${clip}_${i}`, { w: 176, h: 112 }, stamp(`_boss_${clip}_${i}`, 0, -1), (c) => { if (p.fx) arc(c, 92, 70, 44, 82, -150, 28, "pPqqQw", 0.92) }, glow("ey", { r: 3, strength: p.glow ? 0.9 : 0.35, color: "#ff5c80" }))
})
for (let i = 0; i < 4; i++) sprite(`boss_Dead_${i}`, { w: 176, h: 112 }, (c) => {
  if (i === 0) c.stamp("_boss_Hurt_0", 0, -1, { swap: { P: "q", R: "P", r: "q", N: "P", m: "q", a: "Q", A: "q", E: "p", D: "P", w: "Q", W: "q" } })
  const g = c.rng(4), H = [0, 46, 22, 8][i]
  if (i > 0) { c.ellipse(86, 111 - H / 2, 34 + i * 6, H / 2, "p"); c.ellipse(90, 110 - H / 2, 26 + i * 5, Math.max(1, H / 2 - 4), "P"); if (i < 3) { c.line(98, 111 - H, 104, 98 - H, "a", 3); c.line(84, 111 - H, 78, 98 - H, "a", 3) } }
  for (let n = 0; n < 34 - i * 7; n++) { const q = -g() * 3.14, d = 26 + i * 15 + g() * 22; c.circ(R(88 + Math.cos(q) * d), R(80 + Math.sin(q) * d * 0.85), Math.max(1, 4 - i + (n % 2)), n % 3 ? "P" : n % 2 ? "Q" : "q") }
})

// ---------------------------------------------------------------- townspeople
sprite("_elder", { w: 46, h: 51, outline: "k" }, (c) => {
  c.poly([14, 26, 30, 26, 34, 50, 10, 50], "N"); c.poly([14, 26, 19, 26, 16, 50, 10, 50], "n"); c.hline(10, 48, 24, "a"); c.line(26, 27, 27, 47, "m"); c.rect(13, 36, 19, 3, "A")
  c.circ(23, 17, 7, "s"); c.recolor({ s: "S" }, [15, 10, 5, 16]); c.poly([17, 20, 30, 20, 28, 31, 23, 35, 18, 30], "w"); c.line(18, 21, 20, 30, "W", 2); c.poly([15, 13, 17, 8, 24, 7, 29, 10, 30, 13], "W"); c.hline(18, 9, 9, "w"); c.circ(22, 6, 2, "W")
  c.hline(21, 17, 3, "k"); c.hline(27, 17, 3, "k"); c.hline(20, 15, 4, "w"); c.hline(27, 15, 3, "w")
  c.line(37, 14, 37, 49, "D", 2); c.line(37, 14, 41, 11, "D", 2); c.rect(39, 13, 5, 6, "o"); c.rect(40, 14, 3, 4, "y"); c.line(28, 30, 35, 33, "N", 4); c.rect(35, 32, 3, 3, "s")
})
sprite("_smith", { w: 46, h: 51, outline: "k" }, (c) => {
  c.rect(15, 40, 6, 10, "d"); c.rect(25, 40, 6, 10, "D"); c.rect(13, 48, 9, 3, "k"); c.rect(24, 48, 9, 3, "k")
  c.poly([12, 24, 34, 24, 33, 42, 13, 42], "W"); c.poly([16, 27, 31, 27, 32, 45, 14, 45], "D"); c.poly([16, 27, 20, 27, 18, 45, 14, 45], "d"); c.hline(14, 43, 18, "a"); c.vline(18, 23, 5, "d"); c.vline(29, 23, 5, "d")
  c.circ(23, 16, 7, "l"); c.recolor({ l: "H" }, [15, 9, 5, 16]); c.poly([15, 13, 17, 6, 28, 6, 31, 12], "h"); c.rect(15, 11, 16, 2, "r"); c.poly([20, 20, 30, 19, 28, 25, 22, 25], "h"); c.rect(22, 15, 2, 2, "k"); c.rect(28, 15, 2, 2, "k")
  c.line(33, 27, 38, 34, "l", 5); c.line(38, 38, 38, 20, "b", 2); c.rect(33, 13, 11, 8, "m"); c.hline(33, 13, 11, "x"); c.hline(33, 20, 11, "n"); c.line(13, 28, 10, 38, "H", 5)
})
sprite("_keeper", { w: 46, h: 51, outline: "k" }, (c) => {
  c.poly([16, 25, 28, 25, 34, 50, 10, 50], "t"); c.poly([20, 25, 28, 25, 34, 50, 22, 50], "T"); c.poly([16, 25, 28, 25, 26, 34, 18, 34], "U"); c.rect(15, 33, 14, 5, "a"); c.rect(24, 33, 4, 5, "A"); c.hline(10, 48, 24, "u")
  c.poly([14, 12, 18, 6, 27, 6, 31, 12, 30, 24, 14, 26], "h"); c.circ(23, 16, 6, "s"); c.poly([15, 13, 20, 8, 29, 9, 30, 14, 24, 12, 18, 16], "H"); c.circ(17, 6, 4, "h"); c.circ(18, 5, 2, "H"); c.line(13, 4, 21, 7, "a"); c.rect(23, 16, 1, 2, "k"); c.rect(27, 16, 1, 2, "k"); c.hline(25, 20, 2, "r")
  c.line(27, 28, 34, 30, "T", 4); c.poly([33, 21, 43, 23, 41, 33, 32, 31], "w"); c.line(35, 24, 40, 25, "P"); c.line(35, 27, 39, 28, "P")
})
for (const n of ["elder", "smith", "keeper"]) [0, 1, 1, 0].forEach((b, i) => sprite(`${n}_${i}`, { w: 48, h: 52 }, (c) => { // breathing: the upper body drops 1 px
  c.clip([0, 0, 48, 36 + b], () => c.stamp(`_${n}`, 0, b - 1)); c.clip([0, 36 + b, 48, 20], () => c.stamp(`_${n}`, 0, -1))
}, glow("y", { r: 4, strength: 0.4, color: "#ff9a40" })))

// ---------------------------------------------------------------- Melur's effects
for (let i = 0; i < 2; i++) sprite(`arrow_${i}`, { w: 26, h: 9 }, (c) => { c.hline(0 + i * 2, 4, 14, "F"); c.hline(4, 3 + i, 8, "J"); c.hline(8, 4, 13, "L"); c.poly([18, 1, 26, 4.5, 18, 8], "J"); c.poly([19, 3, 25, 4.5, 19, 6], "L"); c.px(3, 2 + i * 4, "u"); c.px(6, 6 - i * 4, "U") })
for (let i = 0; i < 4; i++) sprite(`gust_${i}`, { w: 100, h: 108 }, (c) => { // rising whirlwind
  for (let q = 0; q < 7; q++) { const y = 100 - q * 14 - i * 3, r = 14 + q * 5 + i; if (y < 6 || (i === 3 && q % 2)) continue
    for (let d = 0; d < 250 - i * 45; d += 3) { const a = rad(d + q * 70 + i * 80), x = 50 + Math.cos(a) * r, f = Math.sin(a) > 0; c.rect(R(x), R(y + Math.sin(a) * r * 0.24), 2, f ? 3 : 1, d < 50 ? "F" : f ? (d > 150 ? "L" : "J") : "F") } }
  const g = c.rng(2); for (let n = 0; n < 12; n++) c.poly([...(([x, y]) => [x, y, x + 4, y + 1, x + 1, y + 3])([R(18 + g() * 62), R((g() * 100 + 100 - i * 18) % 100)])], n % 2 ? "u" : "U")
})
for (let i = 0; i < 4; i++) sprite(`rain_${i}`, { w: 130, h: 112 }, (c) => { // falling light arrows
  const g = c.rng(6); for (let n = 0; n < 15; n++) { const x = R(12 + n * 7.6 + g() * 4), y = R(-20 - g() * 60 + i * 52); if (y > 100) { arc(c, x, 110, 1, 8 - i, 180, 360, "JL", 0.7); continue }
    c.line(x - 9, y - 26, x, y, "F", 1); c.line(x - 5, y - 14, x, y, "J", 2); c.line(x - 2, y - 6, x, y, "L", 2) }
  if (i > 0) { c.ellipse(65, 110, 20 + i * 14, 1, i < 3 ? "L" : "J"); for (let n = 0; n < 9; n++) c.vline(R(10 + g() * 110), R(100 - g() * 20), 6, "J") }
})
for (let i = 0; i < 5; i++) sprite(`kite_${i}`, { w: 240, h: 150 }, (c) => { // Wau Bulan: a giant moon kite sweeps the sky
  const k = [0.45, 0.85, 1, 1.04, 1.08][i], X = 120, Y = [84, 70, 62, 58, 54][i], thin = i === 4
  c.circ(X, Y, R(46 * k), thin ? "J" : "F"); c.circ(X, Y, R(43 * k), thin ? "." : "J"); if (thin) { c.circ(X, Y, R(44 * k), "_") }
  if (!thin) { c.circ(X, Y, R(37 * k), "L"); c.circ(X, Y, R(33 * k), "Z")
    const W = 52 * k, w = (s, col) => c.poly([X, Y - 14 * s * k, X + W * s, Y - 26 * k, X + W * 0.72 * s, Y - 4 * k, X, Y + 6 * k, X - W * 0.72 * s, Y - 4 * k, X - W * s, Y - 26 * k], col)
    w(1, "B"); w(0.86, "F"); w(0.62, "J"); w(0.4, "a")
    c.poly([X - 5 * k, Y, X + 5 * k, Y, X + 3, Y + 26 * k, X - 3, Y + 26 * k], "B"); arc(c, X, Y + 22 * k, 10 * k, 19 * k, 200, -20, "Ba"); arc(c, X, Y + 22 * k, 7 * k, 13 * k, 200, -20, "FJ")
    for (const s of [-1, 1]) { c.circ(R(X + s * 24 * k), R(Y - 15 * k), R(4 * k), "u"); c.circ(R(X + s * 24 * k), R(Y - 15 * k), R(2 * k), "y") } c.circ(X, R(Y - 6 * k), R(4 * k), "r"); c.circ(X, R(Y - 6 * k), R(2 * k), "y") }
  const g = c.rng(8); for (let n = 0; n < 26 - i * 3; n++) { const q = g() * 6.28, d = (40 + g() * 74) * k, x = X + Math.cos(q) * d * 1.05, y = Y + Math.sin(q) * d * 0.62 + i * 5, l = 5 + g() * 9; c.line(R(x), R(y), R(x + Math.cos(q) * l), R(y + Math.sin(q) * l * 0.6), n % 3 ? "L" : n % 2 ? "u" : "J", n % 4 ? 1 : 2) }
  if (i > 0 && i < 4) for (let n = 0; n < 9; n++) { const x = 14 + n * 26; c.vline(x, 96 + (n * 7) % 13, 50, "J"); c.vline(x + 1, 104 + (n * 5) % 11, 42, "L") } c.ellipse(120, 147, 40 + i * 19, 1, "L")
}, glow("yL", { r: 5, strength: 0.4, color: "#a0ffe0" }))

// ---------------------------------------------------------------- shared effects
for (let i = 0; i < 3; i++) sprite(`spark_${i}`, { w: 34, h: 34 }, (c) => { const r = [9, 15, 16][i], r0 = [0, 4, 11][i]; for (let n = 0; n < 8; n++) { const a = rad(n * 45 + 12), l = n % 2 ? r * 0.62 : r; c.line(R(17 + Math.cos(a) * r0), R(17 + Math.sin(a) * r0), R(17 + Math.cos(a) * l), R(17 + Math.sin(a) * l), i === 2 ? "Y" : n % 2 ? "Y" : "y", i === 1 && !(n % 2) ? 2 : 1) } if (i < 2) c.circ(17, 17, 4 - i, "Z") })
for (let i = 0; i < 4; i++) sprite(`levelup_${i}`, { w: 72, h: 96 }, (c) => { const w = [8, 22, 26, 20][i]; c.dither(36 - w, 4, w * 2, 90, ".", "Y", [0.5, 0.45, 0.3, 0.15][i]); if (i < 3) c.dither(36 - R(w / 2), 0, w, 94, ".", "y", 0.5); arc(c, 36, 88, 10 + i * 6, 16 + i * 6, 0, 359, "oYy", 0.26); const g = c.rng(5); for (let n = 0; n < 12; n++) { const x = R(10 + g() * 52), y = R(86 - g() * 40 - i * 14); if (y > 3) { c.vline(x, y - 2, 5, "Z"); c.hline(x - 2, y, 5, "Z") } } })
for (let i = 0; i < 4; i++) sprite(`inkfall_${i}`, { w: 44, h: 130 }, (c) => { // boss: brush of ink from the sky
  if (i < 2) { const h = [80, 128][i]; c.rect(12, 0, 20, h, "p"); c.rect(16, 0, 13, h - 3, "P"); c.rect(23, 0, 4, h - 10, "q"); c.vline(25, 0, h - 24, "Q"); c.poly([12, h - 1, 32, h - 1, 22, Math.min(130, h + 9)], "p") }
  if (i === 2) { c.dither(12, 20, 20, 104, ".", "P", 0.5); c.rect(18, 70, 8, 56, "P") }
  if (i > 0) { const g = c.rng(3); c.ellipse(22, 126, 12 + i * 3, 3, "p"); for (let n = 0; n < 12; n++) { const a = -g() * 3.14, d = 8 + i * 5 + g() * 5; c.circ(R(22 + Math.cos(a) * d), R(122 + Math.sin(a) * d * 1.3), n % 2 ? 1 : 2, n % 3 ? "P" : "Q") } }
})
for (let i = 0; i < 2; i++) sprite(`inkshot_${i}`, { w: 22, h: 14 }, (c) => { c.poly([0, 7 - i * 2, 12, 2, 12, 12], "p"); c.circ(14, 7, 5, "P"); c.circ(15, 6, 3, "q"); c.rect(16, 4, 2, 2, "Q"); c.px(3, 2 + i * 8, "q"); c.px(7, 11 - i * 8, "P") }) 
for (let i = 0; i < 3; i++) sprite(`wave_${i}`, { w: 230, h: 48 }, (c) => { // boss: ring of ink along the ground
  const d = [34, 74, 104][i], h = [40, 34, 18][i]; c.rect(115 - d, 45, d * 2, 3, "p"); for (const s of [-1, 1]) for (let n = 0; n < 5; n++) { const x = 115 + s * (d - n * 9), t = h * (1 - n * 0.2); c.poly([x - 6, 48, x + s * 5, 48 - t, x + 7, 48], n % 2 ? "P" : "p"); c.line(R(x + s * 3), R(48 - t + 3), x, 46, "q"); if (n === 0) c.line(R(x + s * 5), R(48 - t), R(x + s), 40, "Q") }
})

// ---------------------------------------------------------------- skill icons, 26 x 26
const icon = (name, bg, draw) => sprite(`icon_${name}`, { w: 26, h: 26 }, (c) => { c.rect(0, 0, 26, 26, bg[0]); c.dither(0, 12, 26, 14, bg[0], bg[1], 0.5); c.clip([1, 1, 24, 24], () => draw(c)); c.box(0, 0, 26, 26, "k") })
icon("ember", "Ep", (c) => arc(c, 8, 20, 9, 20, -100, 30, "RroYy"))
icon("lantern", "dp", (c) => { c.poly([1, 13, 11, 6, 11, 20], "r"); c.circ(15, 13, 7, "o"); c.circ(15, 13, 5, "Y"); c.circ(16, 13, 3, "y"); c.rect(12, 4, 7, 3, "a"); c.rect(12, 20, 7, 3, "a") })
icon("burst", "Rp", (c) => { for (let n = 0; n < 8; n++) { const a = rad(n * 45); c.line(13, 13, R(13 + Math.cos(a) * 11), R(13 + Math.sin(a) * 11), n % 2 ? "o" : "Y", 3) } c.circ(13, 13, 5, "y") })
icon("thousand", "PE", (c) => { for (const [x, y] of [[6, 16], [13, 7], [19, 15], [12, 19]]) { c.circ(x, y, 3, "o"); c.rect(x - 1, y - 2, 3, 4, "y"); c.vline(x, y + 4, 3, "r") } })
icon("volley", "BK", (c) => { for (const y of [6, 12, 18]) { c.hline(3, y, 14, "J"); c.hline(8, y + 1, 9, "L"); c.poly([16, y - 3, 23, y + 0.5, 16, y + 4], "L") } })
icon("updraft", "FB", (c) => { for (const [y, r] of [[21, 5], [15, 7], [9, 9], [4, 10]]) arc(c, 13, y, r - 3, r, 200, -30, "JL", 0.4) })
icon("feather", "BK", (c) => { for (const [x, y] of [[8, 12], [15, 17], [21, 11], [14, 6]]) { c.line(x - 5, y - 7, x, y, "J", 2); c.line(x - 1, y - 2, x + 1, y + 2, "L", 2) } })
icon("moonkite", "OK", (c) => { c.circ(13, 13, 10, "J"); c.circ(13, 13, 8, "Z"); c.poly([13, 10, 23, 5, 20, 13, 13, 16, 6, 13, 3, 5], "F"); c.poly([13, 12, 18, 9, 17, 12, 13, 14, 9, 12, 8, 9], "a"); c.poly([11, 15, 15, 15, 13, 22], "B") })
