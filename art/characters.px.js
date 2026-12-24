include("palette.px.js")

// ---------------------------------------------------------------- helpers
const rad = (d) => (d * Math.PI) / 180
// A glowing swing trail around (cx, cy), from angle a0 to a1. It fades towards a0.
const arc = (c, cx, cy, r0, r1, a0, a1, keys, squash = 1) => {
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) / squash
    const r = Math.hypot(dx, dy)
    let t = ((Math.atan2(dy, dx) * 180) / Math.PI - a0) / (a1 - a0)
    if (t < 0 || t > 1) { t += 360 / Math.abs(a1 - a0); if (t < 0 || t > 1) { t -= 720 / Math.abs(a1 - a0) } }
    if (t < 0 || t > 1) continue
    const inner = r1 - (r1 - r0) * Math.sin(Math.PI * Math.min(1, t * 0.62 + 0.12)) // crescent
    if (r > r1 || r < inner) continue
    const k = (r - inner) / (r1 - inner + 0.01)
    c.px(x, y, keys[Math.min(keys.length - 1, Math.floor(k * keys.length))])
  }
}

// ---------------------------------------------------------------- Toma
sprite("_head", `
  ...hh.hHh.....
  ..hHlhHlHh....
  ...hhrRrh..h..
  .h.hHHHHhhHHh.
  hHhHHllHHHHHh.
  .hHHllHHHHHHHh
  hHHHHHHHHHHHh.
  .haaaaaaaaaaa.
  hHHHhHhsHhshs.
  hHHhHssshssss.
  .hShsskssssks.
  hhHSsskssssks.
  .h.Ssssssssss.
  ...SSssssssS..
  .....SSSSS....`)
sprite("_head_shut", { base: "_head" }, (c) => { c.rect(6, 10, 1, 2, "s"); c.rect(11, 10, 1, 2, "s"); c.hline(5, 11, 3, "h"); c.hline(10, 11, 2, "h") })
sprite("_head_yell", { base: "_head" }, (c) => { c.rect(8, 12, 3, 2, "R") ; c.px(9, 9, "h"); c.px(5, 9, "h"); c.px(6,9,"h"); c.px(11, 9, "h") })
sprite("_lamp", { outline: "k" }, `
  ..dd..
  .aAAa.
  oYyyYo
  oyyyyo
  oYyyYo
  oYyyYo
  .oYYo.
  .aAAa.
  ...r..`)

const toma = (c, p) => {
  const X = 47 + (p.x ?? 0), Y = 50 + (p.y ?? 0), L = p.lean ?? 0
  const hip = Y - 12
  // scarf tail, behind everything
  const s = p.scarf ?? [0, 0]
  c.line(X - 3 + L, hip - 10, X - 10 + L, hip - 9 + s[0], "R", 3)
  c.line(X - 10 + L, hip - 9 + s[0], X - 17 + L, hip - 8 + s[1], "r", 3)
  c.line(X - 4 + L, hip - 11, X - 12 + L, hip - 11 + s[0], "f", 1)
  // staff behind the body when resting
  const hand = p.hand ?? [6, -5], a = rad(p.pole ?? -70)
  const hx = X + hand[0] + L, hy = hip + hand[1]
  const staff = () => {
    const tx = Math.round(hx + Math.cos(a) * 15), ty = Math.round(hy + Math.sin(a) * 15)
    c.line(Math.round(hx - Math.cos(a) * 9), Math.round(hy - Math.sin(a) * 9), tx, ty, "D", 2)
    c.line(hx, hy, tx, ty, "b", 1)
    const [lx, ly] = p.lamp ?? [0, 1]
    c.stamp("_lamp", tx - 4 + lx, ty + ly)
  }
  const leg = (f, back) => {
    const fx = X + f[0], fy = Y - 1 + f[1], kx = Math.round((X + (back ? -2 : 2) + fx) / 2) + (f[2] ?? 1), ky = Math.round((hip + fy) / 2)
    c.line(X + (back ? -2 : 2), hip, kx, ky, back ? "W" : "w", 4)
    c.line(kx, ky, fx, fy - 2, back ? "W" : "w", 3)
    c.rect(fx - 2, fy - 1, 5, 2, "d"); c.hline(fx - 1, fy - 1, 3, "R")
  }
  leg(p.back ?? [-4, 0], true)
  if (p.off) { c.line(X - 3 + L, hip - 7, X + p.off[0] + L, hip + p.off[1], "i", 3); c.rect(X + p.off[0] + L - 1, hip + p.off[1] - 1, 3, 3, "S") }
  leg(p.front ?? [4, 0], false)
  // coat
  c.poly([X - 5 + L, hip - 11, X + 5 + L, hip - 11, X + 6 + L, hip - 3, X + 7, hip + 3, X - 7, hip + 3, X - 6 + L, hip - 3], "I")
  c.poly([X - 5 + L, hip - 11, X - 2 + L, hip - 11, X - 3, hip + 3, X - 7, hip + 3, X - 6 + L, hip - 3], "i")
  c.hline(X - 7, hip + 2, 14, "a"); c.hline(X - 7, hip + 1, 14, "j")
  c.line(X + 2 + L, hip - 10, X + 3, hip + 1, "a", 1)
  c.rect(X - 6 + Math.round(L / 2), hip - 3, 12, 2, "R"); c.px(X + 1, hip - 3, "r"); c.px(X + 2, hip - 2, "r")
  // head and scarf collar
  const n = p.nod ?? [0, 0]
  c.stamp(p.face ?? "_head", X - 7 + L + n[0], hip - 24 + n[1])
  c.rect(X - 5 + L, hip - 12, 10, 3, "r"); c.hline(X - 4 + L, hip - 12, 8, "f"); c.hline(X - 5 + L, hip - 10, 9, "R")
  staff()
  // front arm
  c.line(X + 2 + L, hip - 7, hx, hy, "I", 4); c.line(X + 2 + L, hip - 8, hx, hy - 1, "j", 1)
  c.rect(hx - 1, hy - 1, 3, 3, "s"); c.px(hx - 1, hy + 1, "S")
}

const clips = {
  Idle: [0, 1, 1, 0].map((b, i) => ({
    y: 0, nod: [0, b], hand: [7, -5 + b], pole: -72, scarf: [[1, 3], [1, 2], [2, 4], [2, 5]][i], lamp: [[0, 1], [0, 2], [1, 2], [0, 2]][i],
  })),
  Run: [
    { front: [9, 0, 0], back: [-8, -4, 2], y: 0 }, { front: [5, 0, 1], back: [-4, -6, 3], y: -1 }, { front: [-3, 0, 1], back: [5, -5, 3], y: -2 },
    { front: [-8, -4, 2], back: [9, 0, 0], y: 0 }, { front: [-4, -6, 3], back: [5, 0, 1], y: -1 }, { front: [5, -5, 3], back: [-3, 0, 1], y: -2 },
  ].map((f, i) => ({ ...f, front: [f.front[0], f.front[1] - f.y, f.front[2]], back: [f.back[0], f.back[1] - f.y, f.back[2]], lean: 3, hand: [2, -3], pole: 205 + [0, 4, 8, 4, 0, -4][i], lamp: [-2, -2 + (i % 2)], off: [[8, -6], [6, -4], [1, -3], [-3, -4], [0, -3], [5, -4]][i], scarf: [[-1, 1], [-2, -1], [-3, -1], [-2, 1], [-1, -1], [-2, -2]][i] })),
  Jump: [{ y: -2, front: [5, -5, 3], back: [-5, 1, 0], hand: [6, -9], pole: -50, off: [-7, -8], scarf: [3, 8], lamp: [-1, 3], nod: [0, -1] }],
  Fall: [{ y: -3, front: [6, 0, 2], back: [-6, -3, 1], hand: [6, -12], pole: -80, off: [-8, -12], scarf: [-5, -11], lamp: [0, -7] }],
  Dash: [{ lean: 7, y: 0, front: [11, -1, 1], back: [-12, -2, 1], hand: [-1, -3], pole: 188, off: [12, -5], scarf: [0, -1], lamp: [-3, -3], face: "_head_yell", nod: [1, 3] }],
  AttackA: [
    { lean: -2, hand: [0, -12], pole: -130, front: [6, 0], back: [-6, 0], face: "_head_yell", scarf: [1, 2] },
    { lean: 4, hand: [10, -6], pole: 8, front: [10, 0], back: [-8, 0], face: "_head_yell", scarf: [-2, 0], fx: [16, 36, -120, 20] },
    { lean: 4, hand: [9, -3], pole: 38, front: [10, 0], back: [-8, 0], scarf: [-1, 2], fx: [28, 37, -60, 45] },
  ],
  AttackB: [
    { lean: 3, hand: [6, 0], pole: 70, front: [9, 0], back: [-7, 0], face: "_head_yell", scarf: [-1, 0], lamp: [-1, -4] },
    { lean: 3, hand: [10, -8], pole: -12, front: [10, 0], back: [-8, 0], face: "_head_yell", scarf: [2, 3], fx: [16, 36, 80, -30], lamp: [0, -4] },
    { lean: 1, hand: [7, -12], pole: -60, front: [9, 0], back: [-7, 0], scarf: [2, 5], fx: [28, 37, 10, -75] },
  ],
  Cast: [
    { y: 0, front: [6, 0], back: [-6, 0], hand: [5, -9], pole: -90, nod: [0, 1], face: "_head_shut", scarf: [1, 2] },
    { y: -1, front: [6, 1], back: [-6, 1], hand: [5, -15], pole: -90, off: [-8, -12], nod: [0, -1], face: "_head_yell", scarf: [-3, -6] },
    { y: -1, front: [6, 1], back: [-6, 1], hand: [5, -14], pole: -90, off: [-8, -11], nod: [0, -1], face: "_head_yell", scarf: [-4, -9] },
  ],
  Hurt: [{ x: -1, lean: -5, front: [6, 0], back: [-3, 0], hand: [5, -1], pole: -35, off: [-8, -9], face: "_head_shut", scarf: [4, 8], nod: [-1, 1] }],
  Dead: [{ y: 0, front: [8, 0, -2], back: [-7, 0, 2], lean: 2, hand: [9, 2], pole: -60, face: "_head_shut", nod: [3, 5], scarf: [7, 11], lamp: [1, 2] }],
}
for (const [clip, frames] of Object.entries(clips)) frames.forEach((p, i) => {
  sprite(`_toma_${clip}_${i}`, { w: 94, h: 51, outline: "k" }, (c) => toma(c, p))
  sprite(`toma_${clip}_${i}`, { w: 96, h: 52 }, stamp(`_toma_${clip}_${i}`, 0, -1), (c) => {
    if (p.fx) arc(c, 48 + 4, 30, p.fx[0], p.fx[1], p.fx[2], p.fx[3], "roYyy", 0.72)
  }, glow("Yy", { r: 4, strength: 0.28, color: "#ff9a40" }))
})

// ---------------------------------------------------------------- Ink Imp: a spilled-ink creature with a stolen brush
const imp = (c, p) => {
  const X = 47 + (p.x ?? 0), Y = 42, sx = p.w ?? 0, sy = p.h ?? 0, L = p.lean ?? 0
  const top = Y - 20 - sy
  const arm = p.arm ?? [9, -8], a = rad(p.pole ?? -75), hx = X + arm[0], hy = Y + arm[1]
  const tail = p.tail ?? 7
  const brush = () => {
    const tx = Math.round(hx + Math.cos(a) * 11), ty = Math.round(hy + Math.sin(a) * 11)
    c.line(Math.round(hx - Math.cos(a) * tail), Math.round(hy - Math.sin(a) * tail), tx, ty, "b", 2)
    c.line(tx, ty, Math.round(tx + Math.cos(a) * 2), Math.round(ty + Math.sin(a) * 2), "a", 4)
    c.line(Math.round(tx + Math.cos(a) * 4), Math.round(ty + Math.sin(a) * 4), Math.round(tx + Math.cos(a) * 6), Math.round(ty + Math.sin(a) * 6), "w", 5)
    c.line(Math.round(tx + Math.cos(a) * 7), Math.round(ty + Math.sin(a) * 7), Math.round(tx + Math.cos(a) * 10), Math.round(ty + Math.sin(a) * 10), "p", 3)
  }
  if (p.behind) brush()
  // feet
  const [f1, f2] = p.feet ?? [0, 0]
  c.ellipse(X - 6, Y - 1 - f1, 3, 2, "p"); c.ellipse(X + 5, Y - 1 - f2, 3, 2, "p")
  // body: round top, dripping skirt
  c.ellipse(X + L, top + 9, 10 + sx, 9, "P")
  c.poly([X - 10 - sx + L, top + 9, X + 11 + sx + L, top + 9, X + 10 + sx, Y - 4, X - 9 - sx, Y - 4], "P")
  for (let i = 0; i < 5; i++) c.rect(X - 9 - sx + i * 4 + (p.drip ?? 0) % 2, Y - 5, 3, [3, 1, 2, 1, 3][(i + (p.drip ?? 0)) % 5], "P")
  c.recolor({ P: "p" }, [X - 12 - sx, top - 2, 7, 28])
  c.ellipse(X + 3 + L, top + 4, 5, 2, "q"); c.hline(X + 2 + L, top + 3, 4, "Q")
  // horns: two curling drops of ink
  c.line(X - 5 + L, top + 2, X - 8 + L, top - 4, "P", 3); c.px(X - 9 + L, top - 6, "q"); c.px(X - 8 + L, top - 6, "q")
  c.line(X + 5 + L, top + 2, X + 8 + L, top - 4, "P", 3); c.px(X + 9 + L, top - 6, "Q"); c.px(X + 8 + L, top - 6, "q")
  // face
  const ey = top + 9
  if (p.shut) { c.line(X + L, ey, X + 2 + L, ey + 1, "e"); c.line(X + 8 + L, ey, X + 6 + L, ey + 1, "e") }
  else {
    c.rect(X - 1 + L, ey - 1, 3, 4, "e"); c.rect(X + 6 + L, ey - 1, 3, 4, "e"); c.px(X + 1 + L, ey, "y"); c.px(X + 8 + L, ey, "y")
    c.px(X - 1 + L, ey - 1, "P"); c.px(X + 8 + L, ey - 1, "P")
  }
  if (p.mouth) { c.rect(X + 1 + L, ey + 5, 6, 3, "E"); c.px(X + 2 + L, ey + 5, "w"); c.px(X + 5 + L, ey + 5, "w") }
  else c.hline(X + 2 + L, ey + 5, 4, "p")
  if (!p.behind) brush()
  c.line(X + 8 + L, Y - 9, hx, hy, "P", 3); c.rect(hx - 1, hy - 1, 3, 3, "q")
}
const impClips = {
  Walk: [{ feet: [0, 2], drip: 0 }, { feet: [0, 0], h: 1, drip: 1, pole: -78 }, { feet: [2, 0], drip: 2, pole: -82 }, { feet: [0, 0], h: 1, drip: 3, pole: -78 }],
  Windup: [{ lean: -2, h: -1, w: 1, arm: [2, -17], pole: -125, mouth: 1, behind: 1 }, { lean: -3, h: -2, w: 2, arm: [1, -18], pole: -140, mouth: 1, drip: 1, behind: 1 }],
  Strike: [{ lean: 4, x: 3, w: 1, arm: [13, -8], pole: 8, tail: 1, mouth: 1, fx: [14, 34, -125, 15] }],
  Recover: [{ lean: 3, x: 2, h: -2, w: 1, arm: [13, -7], pole: 22, tail: 1, drip: 1 }, { lean: 3, x: 2, h: -1, arm: [13, -7], pole: 18, tail: 1, drip: 2 }],
  Hurt: [{ lean: -4, x: -2, h: -2, w: 1, arm: [11, -12], pole: -40, tail: 2, shut: 1, mouth: 1 }],
}
for (const [clip, frames] of Object.entries(impClips)) frames.forEach((p, i) => {
  sprite(`_imp_${clip}_${i}`, { w: 94, h: 43, outline: "k" }, (c) => imp(c, p))
  sprite(`imp_${clip}_${i}`, { w: 96, h: 44 }, stamp(`_imp_${clip}_${i}`, 0, -1), (c) => { if (p.fx) arc(c, 52, 28, p.fx[0], p.fx[1], p.fx[2], p.fx[3], "pPqQ", 0.72) })
})
// death: the ink splashes and sinks into the ground
for (let i = 0; i < 4; i++) sprite(`imp_Dead_${i}`, { w: 96, h: 44 }, (c) => {
  const r = [11, 13, 15, 14][i], hh = [8, 5, 3, 1][i]
  c.ellipse(48, 43 - hh, r, hh, "p"); c.ellipse(49, 42 - hh, r - 3, Math.max(1, hh - 2), "P")
  for (let n = 0; n < 9; n++) {
    const a = rad(-170 + n * 20), d = 9 + i * 6 + (n % 3) * 2
    const y = 32 + Math.sin(a) * d + i * i * 2.2
    if (y < 42 && i < 3) c.circ(Math.round(48 + Math.cos(a) * d), Math.round(y), i < 2 ? 1 + (n % 2) : 1, n % 2 ? "q" : "P")
  }
})

// ---------------------------------------------------------------- skill effects
for (let i = 0; i < 4; i++) sprite(`slash_${i}`, { w: 70, h: 48 }, (c) => {
  const a = [[-95, 0, 14, 42], [-95, 75, 14, 46], [-40, 88, 26, 46], [20, 92, 36, 46]][i]
  arc(c, 18, 24, a[2], a[3], a[0], a[1], i < 3 ? "RrooYyy" : "RroY", 0.52)
  for (let n = 0; n < 5 + i * 2; n++) { const q = rad(a[1] - n * 14 - i * 5); c.rect(Math.round(18 + Math.cos(q) * (44 + (n * 7) % 6)), Math.round(24 + Math.sin(q) * 23), n % 2 + 1, n % 2 + 1, n % 3 ? "o" : "Y") }
})
for (let i = 0; i < 4; i++) sprite(`burst_${i}`, { w: 120, h: 75 }, (c) => {
  const r = [22, 38, 50, 57][i], w = [16, 14, 9, 4][i]
  for (let y = 0; y < 75; y++) for (let x = 0; x < 120; x++) {
    const dx = x - 59.5, dy = (y - 37) / 0.62, a = Math.atan2(dy, dx), wob = Math.sin(a * 7 + i) * 3 + Math.sin(a * 13 + i * 2) * 2
    const k = (Math.hypot(dx, dy) - (r + wob - w)) / w
    if (k >= 0 && k <= 1) c.px(x, y, "yYYoorR"[Math.floor(k * 6.99)])
  }
  for (let n = 0; n < 14; n++) { const a = rad(n * 26 + i * 9); c.rect(Math.round(60 + Math.cos(a) * (r + 1)), Math.round(37 + Math.sin(a) * (r + 1) * 0.62 - i * 2), 2, 2, n % 2 ? "Y" : "o") }
})
sprite("_fly", { outline: "k" }, `
  ...aAAa...
  ..oYYYYo..
  .oYyyyyYo.
  .oyyyyyyo.
  .oyyRRyyo.
  .oyyRRyyo.
  .oYyyyyYo.
  .oYYyyYYo.
  ..oYYYYo..
  ...aAAa...
  ....rr....`)
for (let i = 0; i < 2; i++) sprite(`lantern_${i}`, { w: 17, h: 17 }, (c) => {
  c.poly([0, 8, 7, 2 + i, 7, 14 - i], "r"); c.poly([2 + i, 8, 8, 4, 8, 12], "o")
}, stamp("_fly", 4, 2))
for (let i = 0; i < 6; i++) sprite(`thousand_${i}`, { w: 310, h: 160 }, (c) => {
  const R = c.rng(5)
  // columns of light rising from the ground, then a wave spreading outwards
  const reach = [40, 80, 115, 140, 152, 155][i], tall = [50, 100, 130, 110, 70, 30][i]
  for (let n = 0; n < 15; n++) {
    const x = 12 + n * 20 + ((n * 7) % 9), far = Math.abs(x - 155)
    if (far > reach) continue
    const h = Math.round(tall * (1 - far / 220) * (0.7 + ((n * 5) % 7) / 16)), w = i < 4 ? 7 : 3
    c.dither(x - 2, 156 - h, w + 4, h, ".", "o", 0.35); c.rect(x + 1, 156 - h + 8, w - 2, h - 8, "o"); c.rect(x + 2, 156 - h + 16, Math.max(1, w - 4), h - 16, "Y")
  }
  c.rect(155 - reach, 155, reach * 2, 4, "o"); c.rect(155 - reach + 8, 156, reach * 2 - 16, 2, "y")
  for (let n = 0; n < 52; n++) {
    const x = Math.floor(8 + R() * 282), y0 = 150 + R() * 60, speed = 26 + R() * 14, y = Math.round(y0 - i * speed - 20), big = R() > 0.45
    if (y < -14 || y > 146) continue
    for (let q = 1; q < 5; q++) if (y + 14 + q * 5 < 160) c.rect(x + 5 + (q + i) % 2, y + 13 + q * 5, q < 3 ? 2 : 1, 3, q < 3 ? "o" : "r")
    if (big) c.stamp("_fly", x, y); else c.stamp("_lamp", x + 2, y)
  }
}, glow("yY", { r: 6, strength: 0.5, color: "#ffb050" }))
