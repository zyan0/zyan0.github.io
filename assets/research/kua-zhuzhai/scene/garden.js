// Garden coordinates are metres, with the courtyards opening towards +Z.
// Bake the many non-repeating branches, leaves and glazed bands by finish.
export function addGarden(THREE, root, seed = 7) {
  const { sin, cos, PI } = Math, tau = PI * 2, golden = PI * (3 - Math.sqrt(5))
  let state = seed >>> 0
  function rand(lo = 0, hi = 1) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return lo + (hi - lo) * (state / 4294967296)
  }
  const pick = a => a[Math.floor(rand(0, a.length))]
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
  const up = V(0, 1, 0)
  const at = (p, x, y, z) => V(p.x + x, p.y + y, p.z + z)
  const polar = (p, a, r, h) => at(p, r * cos(a), h, r * sin(a))
  const along = (p, axis, n) => p.clone().addScaledVector(axis, n)
  const colors = new Map()
  function tint(c, k = 1) {
    if (typeof c !== 'number') return c.clone().multiplyScalar(k)
    if (!colors.has(c)) colors.set(c, new THREE.Color(c))
    return colors.get(c).clone().multiplyScalar(k)
  }

  const buckets = []
  function batch(name, roughness, shadow = true, extra = {}) {
    const b = { name, roughness, shadow, extra, p: [], c: [] }
    buckets.push(b)
    return b
  }
  const timber = batch('槐荫 · 枝干', 0.97)
  const foliage = batch('槐荫 · 枝叶', 0.89)
  const flowers = batch('石榴与夹竹桃', 0.76)
  const stone = batch('湖石与盆座', 0.93)
  const ceramic = batch('青花与茶叶末釉', 0.36)
  const pool = batch('缸中游鱼', 0.46, false)
  const water = batch('缸中水色', 0.17, false, {
    transparent: true, opacity: 0.38, depthWrite: false, side: THREE.FrontSide
  })
  function tri(b, a, d, e, c) {
    const col = typeof c === 'number' ? tint(c) : c
    b.p.push(a.x, a.y, a.z, d.x, d.y, d.z, e.x, e.y, e.z)
    for (let i = 0; i < 3; i++) b.c.push(col.r, col.g, col.b)
  }
  function quad(b, a, d, e, f, c) {
    tri(b, a, d, e, c)
    tri(b, e, f, a, c)
  }
  function stem(b, p, q, r, s, c, n = 5) {
    const w = q.clone().sub(p).normalize()
    const u = w.clone().cross(Math.abs(w.y) > 0.97 ? V(1) : up).normalize()
    const v = u.clone().cross(w)
    let a = along(p, u, r), d = along(q, u, s)
    for (let i = 1; i <= n; i++) {
      const t = i * tau / n
      const normal = u.clone().multiplyScalar(cos(t)).addScaledVector(v, sin(t))
      const e = along(q, normal, s), f = along(p, normal, r)
      quad(b, a, d, e, f, tint(c, rand(0.86, 1.08)))
      a = f
      d = e
    }
  }
  // A crooked two-ring solid for cloud-like masses of leaves, stones and fruit.
  function lump(b, p, rx, ry, rz, c, n = 7, warp = 0.17) {
    const angle = rand(0, tau), low = [], high = []
    const bottom = at(p, -warp * rx, -ry, 0)
    const top = at(p, warp * rx, ry, -0.4 * warp * rz)
    for (let i = 0; i < n; i++) {
      const a = angle + tau * i / n, h = a + PI / n
      const l = rand(0.91 - warp, 0.91 + warp), r = rand(0.82 - warp, 0.82 + warp)
      low.push(at(p, rx * cos(a) * l, ry * rand(-0.47, -0.19), rz * sin(a) * l))
      high.push(at(p, rx * cos(h) * r, ry * rand(0.27, 0.56), rz * sin(h) * r))
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      tri(b, bottom, low[i], low[j], tint(c, rand(0.62, 0.77)))
      tri(b, low[i], high[i], low[j], tint(c, rand(0.79, 0.98)))
      tri(b, high[i], high[j], low[j], tint(c, rand(0.94, 1.1)))
      tri(b, high[i], top, high[j], tint(c, rand(1.04, 1.22)))
    }
  }
  function leaf(p, a, len, width, rise, arch, c, folded = false) {
    const mid = polar(p, a, len * 0.48, rise * 0.5 + arch)
    const l = polar(mid, a - PI / 2, width, 0), r = polar(mid, a + PI / 2, width, 0)
    const end = polar(p, a, len, rise)
    if (!folded) return quad(foliage, p, r, end, l, c)
    mid.y += width * 0.45
    quad(foliage, p, r, mid, l, c)
    quad(foliage, mid, r, end, l, tint(c, 1.13))
  }

  const bark = [0x645442, 0x655645, 0x73614b, 0x574e41]
  const greens = [0x517250, 0x6b854e, 0x839857, 0x657f4a, 0x76915a, 0x91a65e]
  const dark = [0x345f4b, 0x4e7445, 0x557b41, 0x446d4c]
  function pinnate(p, a, scale) {
    // Three pairs of leaflets and a tip, suspended just outside the crown.
    const q = polar(p, a, scale * 0.56, -scale * 0.35)
    stem(foliage, p, q, scale * 0.014, 0.005, 0x6e7742, 3)
    const color = pick(greens)
    for (let j = 1; j <= 3; j++) {
      const base = p.clone().lerp(q, j * 0.28)
      for (const side of [-1, 1])
        leaf(base, a + side * 0.94, scale * 0.225, scale * 0.075, -scale * 0.11, scale * 0.05, color)
    }
    leaf(q, a, scale * 0.18, scale * 0.07, -0.14 * scale, 0.02, color)
  }
  // Sparse sprays of cream flowers on the sunny edges of the locusts.
  function locustBloom(p, a) {
    const tip = polar(p, a, 0.3, -0.38)
    const prior = state
    stem(foliage, p, tip, 0.012, 0.004, 0x788644, 3)
    for (let i = 0; i < 6; i++) {
      const origin = p.clone().lerp(tip, 0.3 + i * 0.134)
      const dir = a + i * golden
      const d = 0.079 - 0.004 * i
      const left = polar(origin, dir - 0.76, d, -d * 0.56)
      const right = polar(origin, dir + 0.78, d, -d * 0.57)
      const end = polar(origin, dir, d * 1.4, -d * 1.55)
      const fore = polar(origin, dir, d * 1.37, -d * 0.43)
      const c = pick([0xf0e6ba, 0xe4e0ab, 0xe9e7c4, 0xcad394])
      tri(flowers, left, fore, end, c)
      tri(flowers, fore, right, end, tint(c, 0.89))
      tri(flowers, origin, right, fore, c)
      tri(flowers, origin, fore, left, tint(c, 1.06))
    }
    state = prior
  }
  function locust(x, z) {
    const base = V(x, -0.12, z), twist = rand(0, tau)
    const hip = polar(base, twist, 0.17, 1.12)
    const fork = polar(hip, twist + 2.2, 0.37, rand(1.17, 1.59))
    const head = polar(fork, twist + 4.2, 0.23, 1.32)
    stem(timber, base, hip, 0.42, 0.29, bark[0], 9)
    stem(timber, hip, fork, 0.31, 0.25, bark[0], 8)
    stem(timber, fork, head, 0.26, 0.16, bark[1], 7)
    for (let i = 0; i < 7; i++) {
      const a = twist + i * golden
      stem(timber, polar(base, a, 0.14, 0.49), polar(base, a + 0.13, rand(0.57, 0.97), -0.05),
        0.2, 0.047, pick(bark))
    }
    for (let i = 0; i < 8; i++) {
      const a = twist + golden * i
      const collar = fork.clone().lerp(head, i / 8)
      const span = i < 5 ? rand(1.64, 2.18) : rand(0.68, 1.2)
      const elbow = polar(collar, a - 0.22, span * 0.56, rand(0.62, 1.04))
      const tip = polar(collar, a, span, 4.61 + 0.22 * i - collar.y + rand(-0.16, 0.14))
      stem(timber, collar, elbow, 0.164, 0.115, pick(bark), 6)
      stem(timber, elbow, tip, 0.122, 0.058, pick(bark))
      lump(foliage, tip, 1.22, 0.99, 1.24, pick(i < 4 ? dark : greens), 8)
      for (const side of [-1, 1]) {
        const d = a + side * rand(0.82, 1.87)
        const bud = polar(tip, d, rand(0.73, 1.06), rand(-0.24, 0.32))
        stem(timber, elbow, bud, 0.077, 0.022, pick(bark))
        lump(foliage, bud, 0.97, 0.73, 0.98, pick(greens))
        for (let j = 0; j < 2; j++) {
          const t = d + j * 1.3 - 0.58
          pinnate(polar(bud, t, 0.68, -0.19), t, rand(0.76, 1.07))
          if ((i + j + side) % 3 === 0) locustBloom(polar(bud, t + 0.19, 0.78, -0.21), t)
        }
      }
    }
    lump(foliage, polar(head, twist, 0.22, 6.12 - head.y), 1.43, 1.02, 1.45, pick(greens), 9)
  }

  function disc(b, center, r, color, n = 24, gap = 0) {
    for (let i = 0; i < n; i++) {
      const a = i * (tau - gap) / n, next = (i + 1) * (tau - gap) / n
      tri(b, center, polar(center, next, r, 0), polar(center, a, r, 0), color)
    }
  }
  // Each profile entry supplies the colour up to the next break in the glaze.
  function turn(b, p, profile, n = 24) {
    for (let i = 0; i < n; i++) {
      const a = tau * i / n, next = tau * (i + 1) / n
      for (let j = 1; j < profile.length; j++) {
        const [r, h, c] = profile[j - 1], [s, k] = profile[j]
        quad(b, polar(p, a, r, h), polar(p, a, s, k),
          polar(p, next, s, k), polar(p, next, r, h), c)
      }
    }
  }
  const china = 0xe7ebe1, blue = 0x225381, cobalt = 0x224568
  function planter(p) {
    // Stone foot, waist and rolled porcelain rim.
    turn(stone, p, [[0.5, 0, 0x88877a], [0.5, 0.085, 0xb2ae9c], [0.425, 0.14, 0x89877b], [0.33, 0.14]], 8)
    turn(ceramic, p, [
      [0.32, 0.135, cobalt], [0.328, 0.2, china], [0.37, 0.23, blue],
      [0.39, 0.27, china], [0.518, 0.67, blue], [0.526, 0.695, china],
      [0.535, 0.72, cobalt], [0.578, 0.735, blue], [0.578, 0.795, china],
      [0.496, 0.795, 0xb1c4c1], [0.47, 0.704]
    ], 32)
    disc(ceramic, at(p, 0, 0.71, 0), 0.48, 0x493b2c, 32)
    // Cobalt brushwork follows the taper of the pot. Small lotus medallions
    // alternate with a pair of curved leaves between the two fine rules.
    const ink = (a, y) => polar(p, a, 0.396 + 0.32 * (y - 0.27), y)
    for (let i = 0; i < 8; i++) {
      const a = i * tau / 8
      for (let j = -2; j <= 2; j++) {
        const d = a + j * 0.103, mid = 0.492 - Math.abs(j) * 0.034
        quad(ceramic, ink(a, 0.395), ink(d - 0.057, mid),
          ink(a + j * 0.132, mid + 0.105), ink(d + 0.057, mid), j % 2 ? blue : cobalt)
      }
      for (const s of [-1, 1]) {
        quad(ceramic, ink(a, 0.395), ink(a + 0.14 * s, 0.329),
          ink(a + 0.31 * s, 0.366), ink(a + 0.17 * s, 0.385), blue)
      }
      quad(ceramic, ink(a + 0.39, 0.4), ink(a + 0.318, 0.51),
        ink(a + 0.39, 0.61), ink(a + 0.46, 0.51), cobalt)
    }
    return at(p, 0, 0.705, 0)
  }

  function goldfish(o, a, s, c, white) {
    const point = (x, y, z) => polar(polar(o, a, x * s, y * s), a + PI / 2, z * s, 0)
    const nose = point(0.112, 0, 0), back = point(0.033, 0.045, 0)
    const waist = point(-0.083, 0.003, 0), belly = point(0.024, -0.032, 0)
    for (const d of [-1, 1]) {
      const fin = point(0.025, 0, d * 0.044)
      tri(pool, nose, back, fin, c)
      tri(pool, fin, back, waist, white ? 0xffdfb4 : c)
      tri(pool, fin, waist, belly, c)
      tri(pool, fin, belly, nose, c)
      tri(pool, fin, point(-0.044, -0.008, d * 0.079), point(-0.028, 0, 0), 0xe9a457)
      tri(pool, waist, point(-0.179, 0.019, 0.061 * d), point(-0.148, 0.003, 0), c)
      tri(pool, point(0.084, 0.017, 0.016 * d), point(0.056, 0.024, 0.018 * d),
        point(0.062, 0.015, 0.03 * d), 0x251d13)
    }
    tri(pool, back, point(-0.022, 0.056, 0), waist, c)
  }
  function fishJar(p) {
    turn(ceramic, p, [
      [0.385, 0, 0x4d472e], [0.406, 0.065, 0x625431], [0.53, 0.128, 0x625c31],
      [0.663, 0.335, 0x797439], [0.711, 0.581, 0x797840], [0.704, 0.75, 0x605a2d],
      [0.682, 0.805, 0x725f2f], [0.715, 0.835, 0x9a8446], [0.71, 0.873, 0xaba060],
      [0.656, 0.887, 0x7e763c], [0.628, 0.86, 0x474927], [0.634, 0.76, 0x37514a],
      [0.649, 0.55, 0x30423a], [0.56, 0.452]
    ], 32)
    // Yellow flecks in the olive glaze, placed on the actual polygon facets.
    // Use a separate sequence so surface detail never changes plant silhouettes.
    const prior = state
    for (let i = 0; i < 32; i++) {
      const a = tau * i / 32, next = tau * (i + 1) / 32
      for (let j = 0; j < 12; j++) {
        const h = rand(0.355, 0.744)
        const r = h < 0.581 ? 0.665 + (h - 0.335) * 0.048 / 0.246
          : 0.713 - (h - 0.581) * 0.007 / 0.169
        const point = polar(p, a, r, h).lerp(polar(p, next, r, h), rand(0.08, 0.92))
        const w = rand(0.002, 0.006), tangent = (a + next + PI) / 2
        tri(ceramic, polar(point, tangent, w, 0), at(point, 0, w * 1.6, 0),
          polar(point, tangent, -w, 0), pick([0x968839, 0xac9b50, 0x554f29]))
      }
    }
    state = prior
    disc(pool, at(p, 0, 0.455, 0), 0.567, 0x244a42, 32)
    const surf = at(p, 0, 0.774, 0), start = rand(0, tau)
    disc(water, surf, 0.635, 0x70a79a, 32)
    for (let i = 0; i < 4; i++) {
      const a = start + i * 1.6
      goldfish(polar(surf, a, i === 0 ? 0.16 : 0.39, rand(-0.115, -0.072)),
        a + 1.8, rand(0.77, 1.24), [0xe15b28, 0xf1a02a, 0xd64021, 0xf07727][i], i % 2 === 0)
    }
    for (let i = 0; i < 3; i++) {
      const o = polar(surf, start + i * 0.42 - 0.6, 0.47, 0.003 + i * 0.004)
      disc(pool, o, [0.108, 0.122, 0.073][i], [0x86a454, 0x689354, 0x8eac58][i], 10, 0.46)
    }
    for (let i = 0; i < 3; i++) {
      const r = 0.285 + 0.118 * i
      for (let j = 0; j < 8; j++) {
        const a = 1.78 + i * 1.26 + j * 0.105
        quad(pool, polar(surf, a, r, 0.002), polar(surf, a, r + 0.009, 0.002),
          polar(surf, a + 0.106, r + 0.009, 0.002), polar(surf, a + 0.106, r, 0.002), 0xb1d0bd)
      }
    }
  }

  function blossom(p, size, color) {
    const angle = rand(0, tau)
    for (let j = 0; j < 5; j++) {
      const a = angle + j * tau / 5
      const center = polar(p, a, size * 0.59, size * 0.34)
      const last = polar(p, a + 0.21, size, size * rand(0.14, 0.54))
      quad(flowers, p, polar(center, a + PI / 2, size * 0.37, 0), last,
        polar(center, a - PI / 2, size * 0.35, 0), tint(color, rand(0.82, 1.11)))
    }
    disc(flowers, at(p, 0, 0.24 * size, 0), size * 0.235, 0xffd373, 5)
  }
  function oleander(p) {
    const start = rand(0, tau)
    for (let i = 0; i < 10; i++) {
      const a = start + i * golden, length = i < 6 ? rand(0.42, 0.72) : rand(0.12, 0.32)
      const base = polar(p, a, 0.13, 0)
      const joint = polar(base, a + 0.16, length * 0.57, 0.59)
      const tip = polar(base, a, length, i < 6 ? rand(0.89, 1.32) : rand(1.29, 1.62))
      stem(timber, base, joint, 0.027, 0.015, 0x725f3c)
      stem(timber, joint, tip, 0.017, 0.008, 0x677343)
      for (let j = 0; j < 7; j++) {
        const node = j < 3 ? base.clone().lerp(joint, 0.36 + j * 0.21) : joint.clone().lerp(tip, (j - 3) * 0.27)
        for (let k = 0; k < 3; k++) {
          const h = rand(-0.14, 0.08) + j * 0.028
          leaf(node, a + j * 1.3 + k * tau / 3, rand(0.21, 0.365), 0.039, h, 0.055, pick(dark), true)
        }
      }
      const pink = pick([0xe4868a, 0xec9f9f, 0xf4b0ae, 0xd76174, 0xf5c6b9])
      for (let j = 0; j < 5; j++) {
        const bloom = polar(tip, a + j * golden, j ? 0.091 : 0, j ? 0.024 : 0.095)
        stem(foliage, tip, bloom, 0.008, 0.004, 0x54723a, 3)
        blossom(bloom, rand(0.062, 0.106), pink)
      }
    }
  }

  function fruit(p, a, size) {
    const red = pick([0xbb3922, 0xde5720, 0xc54a22, 0xd57528])
    const spot = polar(p, a, 0.068, -0.165)
    stem(timber, p, spot, 0.011, 0.009, 0x6d6c2b, 4)
    lump(flowers, spot, size, size * 1.08, size, red, 7, 0.04)
    const calyx = at(spot, 0, -size, 0)
    for (let k = 0; k < 5; k++) {
      const d = k * tau / 5
      tri(flowers, polar(calyx, d - 0.65, size * 0.23, 0.01),
        polar(calyx, d + 0.65, size * 0.23, 0.01),
        polar(calyx, d, size * 0.32, -size * 0.37), 0x9d341f)
    }
  }
  function pomegranate(p) {
    const phase = rand(0, tau)
    const heel = polar(p, phase, 0.16, 0.49)
    const shoulder = polar(heel, phase + 2.7, 0.25, 0.44)
    stem(timber, p, heel, 0.123, 0.098, 0x68452f, 7)
    stem(timber, heel, shoulder, 0.101, 0.076, bark[0], 7)
    for (let j = 0; j < 7; j++) {
      const a = phase + golden * j
      const crotch = heel.clone().lerp(shoulder, j / 6)
      const axis = polar(crotch, a, rand(0.26, 0.56), rand(0.28, 0.48))
      const tip = polar(shoulder, a + 0.29, j < 5 ? rand(0.81, 1.12) : rand(0.13, 0.36),
        0.84 + j * 0.116)
      stem(timber, crotch, axis, 0.055, 0.044, pick(bark))
      stem(timber, axis, tip, 0.045, 0.022, pick(bark))
      lump(foliage, tip, 0.47, 0.43, 0.52, pick(dark), 7)
      for (const side of [-1, 1]) {
        const t = a + side * 1.13
        const node = polar(tip, t, 0.49, rand(-0.26, 0.24))
        stem(timber, axis, node, 0.027, 0.009, pick(bark))
        lump(foliage, node, 0.365, 0.324, 0.349, pick(greens), 6)
        for (let k = 0; k < 4; k++) {
          const d = t + k * 1.53
          const twig = polar(node, d, 0.377, rand(-0.13, 0.22))
          stem(foliage, node, twig, 0.012, 0.004, 0x70613b, 3)
          for (let m = 0; m < 5; m++) {
            const base = node.clone().lerp(twig, 0.53 + m * 0.116)
            leaf(base, d + (m % 2 ? 1 : -1) * rand(0.41, 1.26), rand(0.106, 0.186),
              0.042, rand(-0.081, 0.091), 0.017, pick(greens))
          }
          if (k === 0 && (j + side) % 3 !== 0) fruit(twig, d, rand(0.081, 0.118))
          if (k === 1 || (k === 3 && j % 2 === 1)) blossom(twig, rand(0.048, 0.085), 0xea4820)
        }
      }
    }
  }
  function rockery(p, s) {
    const rocks = [
      [0, 0.29, 0, 0.63, 0.44, 0.48, 0x818885],
      [0.22, 0.81, 0.09, 0.36, 0.77, 0.37, 0x757f7e],
      [0.03, 1.41, 0.06, 0.45, 0.37, 0.39, 0x919693],
      [-0.44, 0.45, 0.03, 0.24, 0.46, 0.25, 0x697473],
      [-0.68, 0.22, 0.24, 0.31, 0.32, 0.3, 0x939688],
      [0.44, 0.16, 0.36, 0.28, 0.22, 0.28, 0x969c96]
    ]
    for (const [x, y, z, w, h, d, color] of rocks)
      lump(stone, at(p, s * x, y, z), w, h, d, color, 6, 0.31)
    for (let i = 0; i < 7; i++) {
      const base = polar(p, i * golden, rand(0.53, 0.76), 0.004)
      for (let j = 0; j < 11; j++)
        leaf(base, j * golden, rand(0.19, 0.42), 0.024, rand(0.08, 0.32), 0.11, pick(dark), true)
    }
  }

  for (const side of [-1, 1]) {
    locust(8 * side, 22)
    locust(13 * side, 22)
    pomegranate(planter(V(side * 5.11, 0, -4.87)))
    oleander(planter(V(side * 5.68, 0, 4.38)))
    fishJar(V(side * 4.25, 0, -0.24))
    rockery(V(side * 7.04, 0, -3.07), side)
  }

  for (const b of buckets) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3))
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    const material = new THREE.MeshStandardMaterial({
      side: THREE.DoubleSide, vertexColors: true, roughness: b.roughness, ...b.extra
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = b.name
    mesh.castShadow = b.shadow
    mesh.receiveShadow = true
    root.add(mesh)
  }
}
