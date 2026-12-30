import * as T from './engine.js'
import { V, pi, box, cyl, bake, fighter, teams } from './models.js'
let seed = 9133
function rnd() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const sin = Math.sin,
  cos = Math.cos
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(52, 1, 0.065, 1650),
  light = new T.DirectionalLight(0xffd29b, 3.25)
scene.fog = new T.FogExp2(0xf1ac81, 0.0053)
const ambient = new T.HemisphereLight(0xfff3ff, 0xd9977c, 1.88)
const fill = new T.DirectionalLight(0x9ac7ff, 1.16)
fill.position.set(-3, 5, 6)
scene.add(light, light.target, ambient, fill, camera)
light.castShadow = true
light.shadow.mapSize.set(1024, 1024)
light.shadow.normalBias = 0.038
light.shadow.bias = -0.0004
export function lights(pos, extent) {
  light.position.copy(pos).add(V(62, 62, -65))
  light.target.position.copy(pos)
  const c = light.shadow.camera
  Object.assign(c, { left: -extent, right: extent, bottom: -extent, top: extent, near: 1, far: 235 })
  c.updateProjectionMatrix()
}
function texture(n, draw) {
  let c = document.createElement('canvas')
  c.width = c.height = n
  draw(c.getContext('2d'), n)
  let t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
function glowMap(solid = false) {
  return texture(128, (c, n) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (let [i, a] of solid
      ? [
          [0, 1],
          [0.45, 0.8],
          [1, 0],
        ]
      : [
          [0, 1],
          [0.1, 0.7],
          [0.32, 0.26],
          [0.7, 0.06],
          [1, 0],
        ])
      g.addColorStop(i, 'rgba(255,255,255,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, n, n)
  })
}
const glow = glowMap(),
  blur = glowMap(true)
export function flare(g, col, size, x, y, z, opacity = 1) {
  const m = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: col,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity,
    }),
  )
  m.position.set(x, y, z)
  m.scale.set(size, size, 1)
  g.add(m)
  return m
}
const contact = new T.MeshBasicMaterial({
  color: 0x240e1a,
  map: blur,
  transparent: true,
  opacity: 0.69,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
})
export function shadow(g, w, d) {
  let m = new T.Mesh(new T.PlaneGeometry(w, d), contact)
  m.rotation.x = -pi / 2
  m.position.y = 0.045
  g.add(m)
  return m
}
const noise = texture(256, (c) => {
  let img = c.createImageData(256, 256)
  for (let i = 0; i < img.data.length; i += 4) {
    let b = rnd() * 255
    img.data.set([b, b, b, 255], i)
  }
  c.putImageData(img, 0, 0)
})
const sky = new T.Mesh(
  new T.SphereGeometry(1100, 44, 24),
  new T.ShaderMaterial({
    uniforms: { noiseMap: { value: noise } },
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D noiseMap;varying vec3 dir;
 float n(vec2 p){return texture2D(noiseMap,p/256.).r;}
 float fbm(vec2 p){return .51*n(p)+.26*n(p*2.04)+.14*n(p*4.12)+.09*n(p*8.21);}
 void main(){
 vec3 d=normalize(dir);float h=max(.0,d.y);
 vec3 sun=normalize(vec3(.765,.242,-1.));float ds=distance(sun,d);
 vec3 c=mix(vec3(1.,.712,.52),vec3(.63,.40,.43),smoothstep(.0,.31,h));
 c=mix(c,vec3(.075,.15,.28),smoothstep(.13,.68,h));
 c=mix(c,vec3(.024,.043,.106),smoothstep(.54,1.,h));
 vec2 star=vec2(atan(d.z,d.x),asin(d.y))*360.;
 c+=smoothstep(.23,.59,h)*step(.993,n(floor(star)+.5))*(1.-smoothstep(.0,.41,length(fract(star)-.5)));
 vec3 planet=normalize(vec3(-.055,.532,-1.));vec3 q=(d-planet)/.245;float r=length(q);
 if(r<1.){
 float rim=sqrt(1.-r*r);vec3 norm=normalize(q-rim*planet);
 float lit=clamp(dot(norm,normalize(vec3(.89,-.59,-.28))),.0,1.);
 float cloud=fbm(q.xy*vec2(8.,22.)+rim*5.);
 c=mix(c,vec3(.215,.19,.29)+vec3(.97,.65,.41)*lit*(.52+.45*cloud),.77*smoothstep(.09,.57,h));
 c+=vec3(1.,.73,.52)*pow(r,21.)*(.14+.42*lit);
 }
 c+=vec3(.8,.57,.42)*exp(-abs(r-1.)*27.)*.13;
 vec2 uv=d.xz/(h+.04)*vec2(1.6,5.);
 float cloud=fbm(uv+fbm(uv*1.9));
 c=mix(c,vec3(1.,.63,.4),smoothstep(.51,.8,cloud)*.53*smoothstep(.0,.17,h)*(1.-smoothstep(.3,.68,h)));
 c+=vec3(1.,.55,.21)*(.46*exp(-ds*3.)+.82*exp(-ds*12.));
 c=mix(c,vec3(1.,1.,.86),1.-smoothstep(.047,.049,ds));
 c+=.027*(n(gl_FragCoord.xy)-.5);
 gl_FragColor=vec4(c,1.);
 }`,
  }),
)
sky.renderOrder = 4
scene.add(sky)
const sand = texture(1024, (c, n) => {
  const a = new Float32Array(n * n)
  for (let j = 1; j <= 128; j *= 2) {
    let m = n / j,
      f = Float32Array.from({ length: m * m }, () => rnd() - 0.5)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        let i = (x / j) | 0,
          k = (y / j) | 0,
          u = x / j - i,
          v = y / j - k,
          i2 = (i + 1) % m,
          k2 = (k + 1) % m
        a[y * n + x] +=
          ((f[k * m + i] * (1 - u) + f[k * m + i2] * u) * (1 - v) +
            (f[k2 * m + i] * (1 - u) + f[k2 * m + i2] * u) * v) *
          (j == 1 ? 60 : j == 128 ? 53 : 24)
      }
  }
  const img = c.createImageData(n, n)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let b = a[y * n + x],
        r = b + sin(y * 0.123 + 3 * sin(x * 0.0184) + b * 0.013) * 5
      img.data.set([170 + r, 109 + r * 0.79, 78 + r * 0.65, 255], (y * n + x) * 4)
    }
  c.putImageData(img, 0, 0)
  for (let j = 0; j < 3600; j++) {
    let x = rnd() * n,
      y = rnd() * n,
      r = 0.4 + 3 * rnd() ** 4
    c.fillStyle = '#34182c80'
    c.fillRect(x, y, r * 1.4, r)
    c.fillStyle = '#ffcf9377'
    c.fillRect(x + 1, y - 1, r, 0.8)
  }
})
sand.colorSpace = T.SRGBColorSpace
sand.repeat.set(42, 42)
sand.anisotropy = 4
const ground = new T.Mesh(
  new T.PlaneGeometry(920, 920),
  new T.MeshStandardMaterial({ map: sand, bumpMap: sand, bumpScale: 0.14, roughness: 1, color: 0xd6bfc3 }),
)
ground.rotation.x = -pi / 2
ground.receiveShadow = true
scene.add(ground)
function peaks(radius, base, height, tint) {
  const pos = [],
    col = []
  for (let i = 0; i <= 490; i++) {
    let a = (2 * pi * i) / 490,
      h = base + height * (0.5 + 0.19 * sin(a * 9) + 0.09 * sin(a * 23) + 0.08 * cos(a * 41) + rnd() * 0.19)
    for (let k = 0; k <= 7; k++) {
      let f = k / 7,
        r = radius + f * 33 + rnd() * 8
      pos.push(sin(a) * r, -3 + (h + 3) * f, cos(a) * r)
      let c = new T.Color(tint).multiplyScalar(0.57 + f * 0.18 + rnd() * 0.28)
      col.push(...c)
    }
  }
  let geo = new T.BufferGeometry(),
    ix = []
  for (let i = 0; i < 490; i++)
    for (let j = 0; j < 7; j++) {
      let p = i * 8 + j
      ix.push(p, p + 8, p + 9, p, p + 9, p + 1)
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setIndex(ix)
  scene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
}
peaks(266, 9, 78, 0x4c3d52)
peaks(180, 3, 38, 0x564253)
const cliffs = new T.Group()
for (let i = 0; i < 51; i++) {
  let a = rnd() * 6.28,
    r = 142 + rnd() * 86,
    x = r * sin(a),
    z = r * cos(a),
    h = 7 + rnd() ** 2 * 39,
    w = 6 + rnd() * 25
  for (let j = 0; j < 6; j++) {
    let m = cyl(
      cliffs,
      [0x5a3635, 0x714336, 0x744239][j % 3],
      x + (rnd() - 0.5) * w,
      h * 0.37,
      z + (rnd() - 0.5) * w,
      w * (0.25 + rnd() * 0.6),
      h * (0.65 + rnd() * 0.55),
      w * 0.58,
      0.08 * rnd(),
      rnd(),
      0.15 * rnd(),
    )
    m.geometry = new T.CylinderGeometry(0.38, 0.59, 1, 7)
  }
}
scene.add(bake(cliffs, false))
const rubble = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial({ flatShading: true }),
    4300,
  ),
  tmp = new T.Object3D()
for (let i = 0; i < rubble.count; i++) {
  let r = i < 1550 ? rnd() * 38 : rnd() * 162,
    a = rnd() * pi * 2,
    w = 0.018 + rnd() ** 4 * (r > 110 ? 2.5 : r < 22 ? 0.17 : 0.43)
  tmp.position.set(sin(a) * r, 0, cos(a) * r)
  tmp.rotation.set(rnd(), rnd(), rnd())
  tmp.scale.set(w, w * 0.45, w * 0.72)
  tmp.updateMatrix()
  rubble.setMatrixAt(i, tmp.matrix)
  rubble.setColorAt(i, new T.Color(0x784435).multiplyScalar(0.35 + rnd()))
}
rubble.receiveShadow = true
scene.add(rubble)
export const field = new T.Group(),
  decor = new T.Group(),
  blocks = [],
  relays = []
scene.add(field, decor)
const fort = new T.Group()
function station(x, z, w, h, d) {
  blocks.push({ x, z, w: w / 2, h, d: d / 2 })
  box(fort, 0x372e35, x, h * 0.46, z, w, h * 0.92, d)
  box(fort, 0x887467, x, h * 0.62, z, w * 0.96, h * 0.74, d * 1.015)
  box(fort, 0x4c4448, x, h - 0.16, z, w * 1.02, 0.32, d * 1.02)
  for (let i of [-1, 1]) {
    box(fort, 0x33303a, x, h * 0.75, z + i * 0.52 * d, w * 0.85, h * 0.17, 0.14)
    for (let j = -2; j <= 2; j++)
      box(fort, 0xffb158, x + j * w * 0.17, h * 0.76, z + i * 0.53 * d, w * 0.09, 0.12, 0.13, 0, 0, 0, true)
    for (let j of [-1, 1])
      box(fort, 0x514447, x + j * w * 0.47, h * 0.45, z + i * 0.48 * d, 0.6, h * 0.94, 0.82)
  }
  // Reinforced seams, access hatches, floodlights and cooling fins.
  for (let side of [-1, 1]) {
    box(fort, 0x2e2933, x + side * w * 0.505, h * 0.44, z, 0.075, h * 0.64, d * 0.79)
    for (let rib = -2; rib <= 2; rib++)
      box(fort, 0x635657, x + side * w * 0.515, h * 0.42, z + rib * d * 0.14, 0.16, h * 0.57, d * 0.11)
    box(fort, 0x3b353a, x, h * 0.34, z + side * d * 0.516, w * 0.52, h * 0.68, 0.12)
    box(fort, 0x76635a, x, h * 0.31, z + side * d * 0.528, w * 0.4, h * 0.6, 0.11)
    box(fort, 0x352d38, x, h * 0.31, z + side * d * 0.539, 0.12, h * 0.6, 0.12)
    box(fort, 0xc65d2c, x, h * 0.52, z + side * d * 0.546, w * 0.37, h * 0.07, 0.07)
  }
  for (let i = -2; i <= 2; i++) box(fort, 0x61545a, x + w * i * 0.16, h + 0.043, z, w * 0.13, 0.105, d * 0.74)
  if (h > 4) {
    cyl(fort, 0x5d5150, x, h + 0.5, z, w * 0.42, 1.1, d * 0.53)
    cyl(fort, 0x2c2b34, x, h + 2, z, 0.15, 4, 0.15)
  }
}
for (let s of [-1, 1]) {
  for (let [x, z, w, h, d] of [
    [-23, 24, 12, 5, 6],
    [25, 19, 10, 4, 10],
    [57, 34, 8, 7, 13],
    [-65, 8, 6, 3, 11],
    [10, 51, 13, 3, 6],
    [-42, 57, 14, 6, 9],
    [79, -32, 16, 6, 14],
    [-80, -54, 10, 13, 12],
    [27, -4, 4, 2, 4],
    [-9, 16, 4, 2, 4],
    [-46, 21, 6, 2, 4],
    [32, 42, 6, 3, 4],
    [-22, 65, 6, 3, 5],
  ])
    station(s * x, s * z, w, h, d)
}
for (let side of [-1, 1]) {
  for (let [x, z] of [
    [-85, 105],
    [78, 96],
    [-4, 121],
    [119, 10],
  ]) {
    let a = x * side,
      b = z * side
    cyl(fort, 0x4c3e42, a, 4, b, 9, 8, 9)
    cyl(fort, 0x9d8877, a, 11, b, 5, 7, 5)
    for (let j = 0; j < 5; j++) cyl(fort, 0x403740, a, 9 + j, b, 5.5, 0.23, 5.5)
    cyl(fort, 0x373643, a, 14, b, 2.4, 6, 2.4)
    let dish = cyl(fort, 0x938682, a, 18, b, 14, 3.6, 14, -0.94 * side)
    dish.geometry = new T.CylinderGeometry(0.5, 0.16, 1, 24, 1, true)
    cyl(fort, 0x383643, a, 19, b - side * 1.6, 0.36, 8, 0.36, -0.94 * side)
    for (let j of [-1, 1]) {
      cyl(fort, 0x5a4441, a + j * 8, 6, b, 2.1, 12, 2.1)
      cyl(fort, 0xff6831, a + j * 8, 11, b, 2.2, 0.4, 2.2, 0, 0, 0, true)
    }
  }
}
field.add(bake(fort))
for (let [i, x, z] of [
  [0, -45, -6],
  [1, 0, 0],
  [2, 45, 6],
]) {
  let g = new T.Group(),
    p = new T.Group()
  g.position.set(x, 0, z)
  field.add(g)
  cyl(p, 0x373642, 0, 0.2, 0, 2.5, 0.4, 2.5)
  cyl(p, 0xa59e95, 0, 1.35, 0, 1.4, 2.5, 1.4)
  cyl(p, 0x302f39, 0, 3, 0, 0.39, 5, 0.39)
  for (let j = 0; j < 4; j++)
    box(p, 0x424452, sin((j * pi) / 2) * 0.85, 1.8, cos((j * pi) / 2) * 0.85, 0.36, 3.6, 0.36)
  g.add(bake(p))
  let mat = new T.MeshBasicMaterial({ color: 0xffd785, transparent: true, opacity: 0.9 })
  let ring = new T.Mesh(new T.RingGeometry(11.68, 12, 80), mat)
  ring.rotation.x = -pi / 2
  ring.position.y = 0.062
  g.add(ring)
  let beam = new T.Mesh(new T.CylinderGeometry(0.18, 0.32, 17, 10), mat)
  beam.position.y = 10
  g.add(beam)
  let aura = flare(g, 0xffbf66, 8, 0, 5.6, 0)
  aura.scale.y = 25
  relays.push({ x, z, i, mat, aura, owner: -1, value: 0 })
}
const props = new T.Group()
for (let [x, z, h] of [
  [-31, -56, 21],
  [42, -55, 17],
  [49, -65, 23],
  [64, -56, 12],
  [-10, -45, 9],
  [22, -51, 10],
  [-58, -64, 24],
  [37, -42, 9],
]) {
  cyl(props, 0x493b43, x, h * 0.3, z, h * 0.18, h * 0.61, h * 0.18)
  cyl(props, 0x362a38, x, h * 0.7, z, h * 0.05, h * 0.6, h * 0.05)
  for (let j = 0; j < 3; j++) cyl(props, 0x403446, x, h * (0.63 + j * 0.05), z, h * 0.28, 0.46, h * 0.28)
  for (let i of [-1, 1]) {
    box(props, 0x483542, x + i * h * 0.17, h * 0.14, z, h * 0.21, h * 0.29, h * 0.19)
    box(props, 0xf8b25b, x + i * h * 0.17, h * 0.212, z + h * 0.1, h * 0.15, 0.17, 0.18, 0, 0, 0, true)
  }
  for (let j = 0; j < 4; j++) cyl(props, 0x2e2938, x, h * (0.27 + j * 0.06), z, h * 0.21, 0.27, h * 0.21)
  flare(decor, 0xff5421, 3.4, x, h, z)
}
decor.add(bake(props))
export const jets = []
for (let i = 0; i < 6; i++) {
  let j = fighter(i % 2)
  scene.add(j)
  jets.push(j)
  for (let k of [-1, 1]) flare(j, teams[i % 2], 2.4, 1.07 * k, 0.1, -3)
}
const dust = new T.BufferGeometry(),
  coords = []
for (let i = 0; i < 1200; i++) coords.push((rnd() - 0.5) * 92, rnd() ** 2 * 14, (rnd() - 0.5) * 92)
dust.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
const flecks = new T.Points(
  dust,
  new T.PointsMaterial({
    size: 0.088,
    color: 0xffc690,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    map: glow,
  }),
)
scene.add(flecks)
export function ambience(t, menu) {
  sky.position.copy(camera.position)
  flecks.position.set(camera.position.x + sin(t * 0.24) * 12, 0, camera.position.z - 15)
  jets.forEach((j, i) => {
    if (menu) {
      let v = (t * 0.024 + i * 0.44) % 1
      j.position.set((v - 0.45) * 136, 14 + (i % 3) * 4 + sin(t * 0.4 + i) * 1.5, -32 - i * 7)
      j.rotation.set(0.02, 1.92, -0.28 + sin(t * 0.4) * 0.2)
      j.scale.setScalar(0.48 + (i % 2) * 0.21)
    } else {
      let a = t * (0.21 + i * 0.017) + i * 4
      j.position.set(104 * sin(a), 29 + 7 * i + 6 * sin(a * 2), 80 * cos(a))
      j.rotation.set(0, a + pi / 2, 0.4)
      j.scale.setScalar(1)
    }
  })
}
