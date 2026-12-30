import * as T from './engine.js'
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  pi = Math.PI
export const teams = [0x38dfff, 0xff4527],
  paint = [0x1b718b, 0x982c23]
export const stats = [
  {
    name: 'Ranger',
    desc: 'Fight on foot with a rapid pulse rifle. Leap over cover and blast squads with a grenade.',
    gun: 'Pulse rifle',
    ability: 'Ion grenade',
    hp: 130,
    speed: 10,
    h: 2,
    r: 0.62,
    delay: 0.105,
    dmg: 23,
    cd: 7,
  },
  {
    name: 'Speeder',
    desc: 'Race between relays on a light repulsor bike. Fire guided rockets on the move.',
    gun: 'Burst lasers',
    ability: 'Seeker rockets',
    hp: 230,
    speed: 24,
    h: 1.85,
    r: 1.25,
    delay: 0.08,
    dmg: 17,
    cd: 8,
  },
  {
    name: 'Strider',
    desc: 'Outflank heavy armor in a nimble two-legged scout. Chain lightning through enemy ranks.',
    gun: 'Twin repeaters',
    ability: 'Arc discharge',
    hp: 440,
    speed: 12,
    h: 6.2,
    r: 1.7,
    delay: 0.18,
    dmg: 43,
    cd: 10,
  },
  {
    name: 'Siege Walker',
    desc: 'Lead the assault with heavy cannons and a deflector shield that absorbs incoming fire.',
    gun: 'Heavy cannons',
    ability: 'Deflector shield',
    hp: 850,
    speed: 6.7,
    h: 10,
    r: 3.55,
    delay: 0.52,
    dmg: 114,
    cd: 15,
  },
  {
    name: 'Crawler',
    desc: 'Hold the line in a mobile fortress. Repair nearby allies with a burst of nanites.',
    gun: 'Plasma mortar',
    ability: 'Repair pulse',
    hp: 1050,
    speed: 5.5,
    h: 7.4,
    r: 3.7,
    delay: 0.8,
    dmg: 155,
    cd: 13,
  },
]
const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.57, metalness: 0.24 })
const unlit = new T.MeshBasicMaterial({ vertexColors: true })
const shape = new T.BoxGeometry(),
  rounded = new T.RoundedBoxGeometry(1, 1, 1, 1, 0.14),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  sphere = new T.SphereGeometry(0.5, 14, 10)
const dark = 0x19202b,
  gray = 0x495566,
  white = 0xe6dcc7
function part(g, geo, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, light = false) {
  const m = new T.Mesh(geo, light ? unlit : metal)
  m.userData.tone = col
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.rotation.set(rx, ry, rz)
  g.add(m)
  return m
}
export const box = (g, ...p) => part(g, shape, ...p),
  soft = (g, ...p) => part(g, rounded, ...p),
  cyl = (g, ...p) => part(g, tube, ...p),
  orb = (g, ...p) => part(g, sphere, ...p)
export function bake(g, cast = true) {
  const bins = [[], []]
  g.updateMatrixWorld(true)
  g.traverse((m) => {
    if (!m.isMesh) return
    let a = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    a.applyMatrix4(m.matrixWorld)
    for (let k of Object.keys(a.attributes)) if (k != 'position' && k != 'normal') a.deleteAttribute(k)
    const n = a.attributes.position.count,
      c = new T.Color(m.userData.tone),
      colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3)
    a.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    bins[+(m.material === unlit)].push(a)
  })
  let out = new T.Group()
  bins.forEach((b, i) => {
    if (!b.length) return
    let m = new T.Mesh(T.mergeGeometries(b), i ? unlit : metal)
    m.castShadow = cast
    m.receiveShadow = true
    out.add(m)
  })
  return out
}
function gun(g, s, x, y, z, k = 1) {
  const a = new T.Group()
  g.add(a)
  a.position.set(x, y, z)
  a.scale.setScalar(k)
  soft(a, dark, 0, 0, 0, 0.19, 0.21, 0.78)
  box(a, gray, 0, 0.01, 0.34, 0.16, 0.16, 0.5)
  soft(a, 0xafafb1, 0, 0.025, 0.1, 0.2, 0.14, 0.34)
  cyl(a, dark, 0, 0, 0.63, 0.12, 0.43, 0.12, pi / 2)
  cyl(a, gray, 0, 0, 0.78, 0.16, 0.2, 0.16, pi / 2)
  box(a, dark, 0, -0.18, 0, 0.12, 0.23, 0.19, 0.23)
  box(a, gray, 0, 0.13, 0, 0.08, 0.08, 0.43)
  cyl(a, dark, 0, 0.2, -0.03, 0.16, 0.32, 0.16, pi / 2)
  cyl(a, teams[s], 0, 0.2, -0.2, 0.11, 0.02, 0.11, pi / 2, 0, 0, true)
  for (let i = 0; i < 5; i++) box(a, dark, 0, 0.03, 0.31 + i * 0.046, 0.18, 0.17, 0.02)
  for (let j of [-1, 1]) {
    box(a, teams[s], j * 0.1, 0.02, 0.04, 0.01, 0.033, 0.16, 0, 0, 0, true)
    box(a, paint[s], j * 0.1, 0, -0.2, 0.02, 0.17, 0.09)
  }
}
export function rifle(s) {
  const g = new T.Group()
  gun(g, s, 0, 0, 0)
  soft(g, dark, 0.055, -0.1, 0.37, 0.21, 0.17, 0.19)
  soft(g, paint[s], 0.16, -0.23, 0.21, 0.19, 0.2, 0.46, -0.6, -0.45)
  soft(g, dark, -0.04, -0.17, -0.15, 0.16, 0.24, 0.24)
  const r = bake(g, false)
  r.rotation.y = pi
  return r
}
function soldier(s) {
  const g = new T.Group(),
    armor = s ? 0x50535e : 0xd1cabd
  soft(g, dark, 0, 1.16, 0, 0.53, 0.63, 0.34)
  soft(g, armor, 0, 1.36, 0.02, 0.63, 0.36, 0.44)
  soft(g, paint[s], 0, 1.47, 0.03, 0.65, 0.13, 0.46)
  box(g, dark, 0, 1.29, 0.24, 0.31, 0.15, 0.06)
  box(g, teams[s], 0, 1.32, 0.274, 0.19, 0.03, 0.02, 0, 0, 0, true)
  soft(g, gray, 0, 1.29, -0.245, 0.44, 0.58, 0.22)
  box(g, teams[s], 0, 1.38, -0.36, 0.28, 0.052, 0.04, 0, 0, 0, true)
  soft(g, dark, 0, 1.73, 0, 0.435, 0.44, 0.44)
  orb(g, armor, 0, 1.83, 0, 0.5, 0.41, 0.52)
  soft(g, armor, 0, 1.63, 0.14, 0.34, 0.16, 0.28)
  soft(g, dark, 0, 1.77, 0.15, 0.48, 0.16, 0.27)
  box(g, teams[s], 0, 1.78, 0.289, 0.37, 0.05, 0.013, 0, 0, 0, true)
  box(g, dark, 0, 1.62, 0.28, 0.14, 0.09, 0.03)
  soft(g, paint[s], 0, 1.54, 0.025, 0.48, 0.12, 0.46)
  for (let j of [-1, 1]) {
    cyl(g, gray, j * 0.236, 1.75, 0, 0.16, 0.07, 0.16, 0, 0, pi / 2)
    soft(g, armor, j * 0.36, 1.36, 0, 0.23, 0.29, 0.34)
    soft(g, paint[s], j * 0.38, 1.37, 0, 0.215, 0.1, 0.36)
    soft(g, dark, j * 0.36, 1.22, 0.13, 0.2, 0.23, 0.41, 0.65)
    soft(g, armor, j * 0.27, 1.23, 0.39, 0.18, 0.2, 0.38, -0.42, -j * 0.55)
    soft(g, dark, j * 0.16, 1.32, 0.53, 0.18, 0.17, 0.18)
    soft(g, gray, j * 0.235, 0.97, 0.1, 0.15, 0.2, 0.28)
  }
  gun(g, s, -0.12, 1.38, 0.52, 0.8)
  const a = bake(g)
  for (let j of [-1, 1]) {
    let leg = new T.Group()
    soft(leg, dark, 0, -0.4, 0, 0.226, 0.93, 0.247)
    soft(leg, armor, 0, -0.2, 0.03, 0.24, 0.32, 0.25)
    soft(leg, gray, 0, -0.62, 0, 0.23, 0.36, 0.25)
    soft(leg, armor, 0, -0.45, 0.1, 0.21, 0.19, 0.17)
    soft(leg, dark, 0, -0.84, 0.055, 0.24, 0.17, 0.38)
    leg = bake(leg)
    leg.position.set(0.15 * j, 0.93, 0)
    leg.name = 'leg' + (j > 0 ? 1 : 0)
    a.add(leg)
  }
  return a
}
export function fighter(s) {
  let g = new T.Group()
  soft(g, gray, 0, 0, -0.4, 1.36, 1, 5)
  soft(g, white, 0, 0, 2, 0.72, 0.54, 3.2)
  orb(g, 0x182636, 0, 0.41, 0.6, 0.93, 0.76, 2.24)
  for (let j of [-1, 1]) {
    box(g, white, 1.64 * j, -0.04, -0.48, 3.3, 0.15, 2.5, 0, 0.45 * j, 0.09 * j)
    box(g, paint[s], 2.75 * j, 0.01, -1.15, 0.48, 0.22, 2.4, 0, 0.45 * j, 0.09 * j)
    cyl(g, dark, 1.07 * j, 0.1, -1, 0.93, 3.7, 0.93, pi / 2)
    cyl(g, teams[s], 1.07 * j, 0.1, -2.87, 0.76, 0.13, 0.76, pi / 2, 0, 0, true)
    box(g, gray, 1.08 * j, 0.86, -1.75, 0.13, 1.7, 1.17, -0.42, 0, -0.3 * j)
    box(g, dark, 3.02 * j, 0.12, -1, 0.17, 0.18, 3.4)
  }
  return bake(g, false)
}
export const fleet = [[], []]
export async function load() {
  const src = (await new T.GLTFLoader().loadAsync('./hw7_details__retry_school.glb')).scene
  src.updateMatrixWorld(true)
  const pieces = [[], [], [], []]
  src.traverse((m) => {
    if (!m.isMesh) return
    let geom = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    geom.applyMatrix4(m.matrixWorld)
    geom.computeBoundingBox()
    let x = geom.boundingBox.getCenter(V()).x,
      kind = x < -9 ? 0 : x < 8 ? 1 : x < 32 ? 2 : 3
    const h = [1.12, 6.2, 10, 6.7][kind],
      k = h / [2, 8.726, 20.638, 20.04][kind]
    geom.translate(
      ...[
        [15.43, 3.6, 0.52],
        [0.07, 4.07, -0.28],
        [-18.85, 4.44, 0],
        [-56.04, 4.21, 10.94],
      ][kind],
    )
    if (kind == 3) geom.rotateY(0.105)
    geom.scale(k, k, k)
    let mat = m.material.name,
      base = mat.includes('001')
        ? 0x333843
        : mat.includes('004')
          ? 0x20222d
          : mat.includes('002')
            ? 0x545360
            : 0xb4b0aa
    if (kind == 0 || kind == 3)
      base =
        mat == 'Material.004' || mat == 'Material' ? 0xa74722 : mat.includes('metallic') ? 0x474250 : 0x242532
    if ((kind == 2 && geom.boundingBox.max.y < 5.61) || (kind == 1 && geom.boundingBox.max.y < 4.65))
      base = mat.includes('001') ? 0x232934 : 0x76747a
    const buckets = Array.from({ length: 5 }, () => [[], []]),
      p = geom.attributes.position.array,
      n = geom.attributes.normal.array
    for (let i = 0; i < p.length; i += 9) {
      const x = (p[i] + p[i + 3] + p[i + 6]) / 3,
        y = (p[i + 1] + p[i + 4] + p[i + 7]) / 3,
        z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3
      let id = 0
      if (kind === 1 && geom.boundingBox.min.y < 0.7) id = 1 + +(x > 0)
      if (kind === 2 && y < 5.45 && Math.abs(z) > 1.3) id = 1 + +(x > 0) + 2 * +(z > 0)
      for (let j = i; j < i + 9; j++) {
        buckets[id][0].push(p[j])
        buckets[id][1].push(n[j])
      }
    }
    buckets.forEach(([p, n], id) => {
      if (!p.length) return
      let geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      geo.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
      pieces[kind].push({ id, geo, base, accent: kind === 2 && mat === 'Material.002' && p.length <= 18 })
    })
  })
  for (let s = 0; s < 2; s++) {
    fleet[s].push(soldier(s))
    pieces.forEach((list, k) => {
      let groups = Array.from({ length: 5 }, () => new T.Group()),
        g = groups[0],
        t = teams[s],
        p = paint[s]
      for (const { id, geo, base, accent } of list)
        part(groups[id], geo, accent ? t : base, 0, 0, 0, 1, 1, 1, 0, 0, 0, accent)
      if (k === 0) {
        const pilot = soldier(s)
        pilot.scale.setScalar(0.61)
        pilot.position.set(0, 0.47, -0.36)
        pilot.name = 'pilot'
        for (let j of [-1, 1]) {
          cyl(g, dark, j * 0.43, 0.36, -1.58, 0.29, 0.97, 0.29, pi / 2)
          cyl(g, t, j * 0.43, 0.36, -2.08, 0.21, 0.03, 0.21, pi / 2, 0, 0, true)
        }
        g.userData.pilot = pilot
      }
      if (k === 1) {
        box(g, t, 0, 5.61, 1.01, 1.12, 0.11, 0.15, 0, 0, 0, true)
        box(g, p, 0, 5.11, -1.05, 1.45, 0.39, 0.12)
      }
      if (k === 2) {
        box(g, t, 0.05, 7.22, 5.84, 1.21, 0.12, 0.09, 0, 0, 0, true)
        box(g, p, 0, 8.22, -5.46, 3.6, 0.59, 0.42)
      }
      if (k === 3) {
        cyl(g, dark, 0, 6.72, 2, 2.3, 0.58, 2.3)
        soft(g, p, 0, 7, 2, 2.1, 0.72, 1.86)
        for (let j of [-1, 1]) cyl(g, gray, j * 0.65, 7.12, 3.5, 0.43, 3.5, 0.43, pi / 2)
      }
      for (let j of [-1, 1]) {
        let [x, y, z, w] = [
          [0.38, 0.66, -1.44, 0.68],
          [0.82, 5.29, -0.13, 0.9],
          [1.73, 8, -2.22, 2.03],
          [2.05, 4.1, 0, 3.42],
        ][k]
        box(g, p, j * x, y, z, 0.31, w * 0.48, w)
        box(g, t, j * (x + 0.16), y, z, 0.035, w * 0.096, w * 0.66, 0, 0, 0, true)
      }
      let a = bake(g)
      if (k == 0) a.add(g.userData.pilot)
      groups.slice(1).forEach((u, i) => {
        if (!u.children.length) return
        let pivot = V(0, k == 1 ? 3.68 : 5.42, k == 1 ? -0.4 : i < 2 ? -3.95 : 2.35)
        let leg = bake(u)
        leg.position.copy(pivot)
        leg.children.forEach((m) => m.geometry.translate(...pivot.clone().negate()))
        leg.name = 'leg' + i
        a.add(leg)
      })
      fleet[s].push(a)
    })
  }
}
export function pose(model, kind, time, step, walking) {
  for (let a of model.children)
    if (a.name.startsWith('leg')) {
      let i = +a.name[3],
        s = i === 1 || i === 2 ? 1 : -1
      a.rotation.x = Math.sin(step) * walking * s * [0.63, 0, 0.24, 0.18, 0][kind]
      a.position.y =
        [0.93, 0, 3.68, 5.42, 0][kind] +
        Math.max(0, Math.cos(step) * walking * s) * [0.06, 0, 0.32, 0.49, 0][kind]
    }
  model.position.y = kind == 1 ? 0.42 + Math.sin(time * 3) * 0.1 : Math.abs(Math.sin(step)) * walking * 0.048
}

// Collapse nearby vertices for distant units. Keep original normals and paint
// boundaries, and share the reduced buffers across every instance of a unit.
const reduced = new WeakMap()
export function distantModel(root, k, far) {
  if (!!root.userData.distant === far) return
  root.userData.distant = far
  root.traverse((m) => {
    if (!m.isMesh || m.material === unlit) return
    if (!m.full) m.full = m.geometry
    if (!far) {
      m.geometry = m.full
      return
    }
    if (!reduced.has(m.full)) {
      const g = m.full,
        pos = g.attributes.position.array,
        cell = [0.04, 0.075, 0.126, 0.186, 0.23][k]
      const bins = new Map(),
        lookup = new Array(pos.length / 3)
      for (let i = 0; i < pos.length; i += 3) {
        let key =
          (Math.round(pos[i] / cell) * 1024 + Math.round(pos[i + 1] / cell)) * 1024 +
          Math.round(pos[i + 2] / cell)
        if (!bins.has(key)) bins.set(key, [0, 0, 0, 0])
        let b = bins.get(key)
        b[0] += pos[i]
        b[1] += pos[i + 1]
        b[2] += pos[i + 2]
        b[3]++
        lookup[i / 3] = b
      }
      const indices = []
      for (let i = 0; i < lookup.length; i += 3) {
        let a = lookup[i],
          b = lookup[i + 1],
          c = lookup[i + 2]
        if (a !== b && a !== c && b !== c) indices.push(i, i + 1, i + 2)
      }
      let out = new T.BufferGeometry()
      for (let key of ['position', 'normal', 'color']) {
        const src = g.attributes[key].array,
          dst = new Float32Array(indices.length * 3)
        indices.forEach((i, j) => {
          const b = lookup[i]
          for (let n = 0; n < 3; n++) dst[3 * j + n] = key === 'position' ? b[n] / b[3] : src[3 * i + n]
        })
        out.setAttribute(key, new T.Float32BufferAttribute(dst, 3))
      }
      reduced.set(g, out)
    }
    m.geometry = reduced.get(m.full)
  })
}
