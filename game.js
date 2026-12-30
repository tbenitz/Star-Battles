import * as T from './engine.js'
import { V, pi, teams, stats, load, distantModel, fleet, rifle, pose } from './models.js'
import {
  scene,
  camera,
  lights,
  field,
  decor,
  blocks,
  relays,
  jets,
  flare,
  shadow,
  ambience,
} from './world.js'
const $ = (id) => document.getElementById(id),
  { sin, cos, abs, hypot, min, max, random, sqrt } = Math,
  clamp = T.MathUtils.clamp
const view = $('view'),
  hud = $('hud'),
  ctx = hud.getContext('2d')
const color = ['#57e2ff', '#ff654b'],
  names = ['Rebellion', 'Dominion']
let mode = 'loading',
  kind = 3,
  side = 0,
  hero,
  time = 0,
  prev = 0,
  W,
  H,
  scale,
  render
let audio,
  sound = true,
  noiseBuffer
function unlock() {
  if (!audio) {
    audio = new AudioContext()
    noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
    let a = noiseBuffer.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = random() * 2 - 1
  }
  audio.resume()
}
function tone(a, b, d, v = 0.12, type = 'sine') {
  if (!sound || !audio || v < 0.001) return
  const t = audio.currentTime,
    g = audio.createGain()
  let o
  if (type == 'noise') {
    o = audio.createBufferSource()
    o.buffer = noiseBuffer
    let f = audio.createBiquadFilter()
    f.frequency.setValueAtTime(a, t)
    f.frequency.exponentialRampToValueAtTime(b, t + d)
    o.connect(f)
    f.connect(g)
  } else {
    o = audio.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(a, t)
    o.frequency.exponentialRampToValueAtTime(b, t + d)
    o.connect(g)
  }
  g.gain.setValueAtTime(v, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  g.connect(audio.destination)
  o.start()
  o.stop(t + d)
}
let quality = 1,
  average = 0.025,
  frames = 0,
  lockStart = 0
function resize() {
  W = innerWidth
  H = innerHeight
  scale = clamp(min(W / 1250, H / 720), 0.72, 1.7)
  render.setPixelRatio(min(1.5, devicePixelRatio, sqrt(1380000 / (W * H))) * quality)
  render.setSize(W, H, false)
  hud.width = W
  hud.height = H
  camera.aspect = W / H
  camera.updateProjectionMatrix()
}
const preview = new T.Group()
scene.add(preview)
function cards() {
  const stage = new T.Scene(),
    cam = new T.PerspectiveCamera(25, 2.12, 0.08, 120)
  const l = new T.DirectionalLight(0xffe2bc, 3.6)
  l.position.set(-3, 6, 5)
  stage.add(l, new T.HemisphereLight(0xffffff, 0xb7b5cb, 2.4))
  render.setPixelRatio(1)
  render.setSize(320, 151, false)
  render.setClearColor(0, 0)
  stats.forEach((s, i) => {
    const m = fleet[side][i].clone()
    stage.add(m)
    m.rotation.y = -1.07
    let b = new T.Box3().setFromObject(m, true),
      c = b.getCenter(V()),
      d = b.getSize(V())
    cam.position.copy(c).add(V(0, 0.19, 1).multiplyScalar(max(d.y * 2.53, d.x * 1.24) + d.z * 0.2))
    cam.lookAt(c)
    render.render(stage, cam)
    let card = $('cards').children[i]
    if (!card) {
      card = document.createElement('button')
      card.className = 'card'
      card.innerHTML = '<span>0' + (i + 1) + '</span><img alt=""><b>' + s.name + '</b>'
      card.onclick = () => choose(i)
      $('cards').append(card)
    }
    card.querySelector('img').src = view.toDataURL()
    stage.remove(m)
  })
  resize()
}
function choose(i) {
  kind = i
  let s = stats[i]
  $('name').textContent = s.name
  $('primary').textContent = s.gun
  $('special').textContent = s.ability
  $('desc').textContent = s.desc
  $('unitNo').textContent = '0' + (i + 1) + ' / 05'
  $('faction').textContent = names[side]
  $('crest').setAttribute('href', side ? '#crown' : '#wings')
  document.body.style.setProperty('--side', color[side])
  Array.from($('cards').children).forEach((e, k) => e.classList.toggle('active', i === k))
  if (preview.children[1]) preview.children[1].geometry.dispose()
  preview.clear()
  hero = fleet[side][i].clone()
  preview.add(hero)
  preview.scale.setScalar([4.4, 2.62, 1.48, 0.91, 0.66][i])
  shadow(
    preview,
    ...[
      [2, 1.4],
      [2.4, 5.3],
      [4.5, 4],
      [7.5, 14],
      [9, 17],
    ][i],
  )
  tone(560, 860, 0.08, 0.05)
}
$('team').onclick = () => {
  if (inMatch) return
  side = 1 - side
  cards()
  choose(kind)
}
$('sound').onclick = () => {
  unlock()
  sound = !sound
  $('waves').setAttribute('d', sound ? 'M16 8q4 4 0 8m3-11q7 7 0 14' : 'M16 9l6 6m0-6-6 6')
  tone(450, 800, 0.18)
}
$('full').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen().catch(() => {})
}
function menu() {
  mode = 'menu'
  $('lobby').hidden = false
  $('veil').hidden = $('battle').hidden = true
  field.visible = false
  decor.visible = preview.visible = true
  camera.fov = 48
  camera.updateProjectionMatrix()
  camera.position.set(0, 2.65, 21)
  camera.rotation.set(0.055, 0, 0)
  lights(V(6, 3, 0), 14)
  $('team').disabled = inMatch
  choose(kind)
}
function previewFrame() {
  let ratio = clamp(camera.aspect / 1.6, 0.55, 1.1)
  preview.position.set((3.87 * camera.aspect) / ratio, 0, 21 - 21 / ratio)
  preview.rotation.y = [-0.47, -0.92, -0.8, -0.79, -0.86][kind] + sin(time * 0.4) * 0.065
  pose(hero, kind, time, 0, 0)
}
function loop(now) {
  requestAnimationFrame(loop)
  if (!['play', 'menu'].includes(mode)) return
  const raw = max(0.001, (now - prev) / 1000)
  let dt = min(0.066, raw)
  prev = now
  time += dt
  if (mode === 'play') {
    // Lower 3D resolution on integrated GPUs while preserving sharp HUD text.
    average += (min(0.1, raw) - average) * 0.08
    if (++frames > 85) {
      const old = quality
      if (average > 0.035) quality = max(0.62, quality - 0.13)
      else if (average < 0.019) quality = min(1, quality + 0.08)
      if (quality !== old) resize()
      frames = 0
    }
  }
  if (mode === 'menu') previewFrame()
  else update(dt)
  ambience(time, mode === 'menu')
  render.render(scene, camera)
}
async function boot() {
  try {
    render = new T.WebGLRenderer({
      canvas: view,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    render.shadowMap.enabled = true
    render.shadowMap.type = T.PCFShadowMap
    await load()
    cards()
    $('loading').hidden = true
    menu()
    addEventListener('resize', resize)
    requestAnimationFrame(loop)
  } catch (e) {
    console.error(e)
    $('status').textContent = 'Could not start. ' + e.message + ' • Check WebGL 2 and reload.'
  }
}
boot()
let inMatch = false
const actors = [],
  effects = [],
  events = [],
  keys = new Set(),
  guns = [],
  squads = new T.Group()
field.add(squads)
let player,
  yaw = 0,
  pitch = 0,
  first,
  fire = false,
  zoom = false,
  score,
  kills,
  deaths,
  captures,
  matchTime,
  dead
let heat,
  cooling,
  hit = 0,
  hurt = 0,
  kick = 0,
  strike = 0,
  info = 0,
  target,
  stepSound = 0,
  held = false,
  notice = ''
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
const dir = (a) => V(sin(a), 0, -cos(a)),
  face = (v) => Math.atan2(v.x, -v.z)
const center = (u) => u.pos.clone().add(V(0, u.h * (u.k == 3 ? 0.71 : 0.62), 0))
const letter = (i) => 'ABC'[i]
function message(t, d = 2) {
  notice = t
  info = d
}
function spawn(k, s, n, human = false) {
  const root = new T.Group(),
    body = fleet[s][k].clone(),
    config = stats[k],
    sign = s ? -1 : 1
  root.add(body)
  shadow(
    root,
    ...[
      [1.7, 1.45],
      [2.6, 5],
      [4.4, 4],
      [7.5, 14],
      [9, 17],
    ][k],
  )
  const u = {
    ...config,
    k,
    s,
    n,
    human,
    root,
    body,
    pos: root.position,
    vel: V(),
    rot: s ? pi : 0,
    walk: 0,
    step: 0,
    wait: 0,
    skill: 0,
    recent: 0,
    shield: 0,
    spawn: 2,
    route: null,
  }
  let x = human ? -3.5 : [-46, 0, 46, -36, -14, 36, 15, -55, 52][n],
    z = human ? 44 : 37 + 9 * Math.floor(n / 3)
  u.pos.set(sign * x, 0, sign * z)
  root.rotation.y = pi - u.rot
  actors.push(u)
  squads.add(root)
  return u
}
function remove(u) {
  u.root.children[1].geometry.dispose()
  squads.remove(u.root)
  actors.splice(actors.indexOf(u), 1)
}
function reset() {
  for (const u of actors) u.root.children[1].geometry.dispose()
  for (const m of squads.children) if (m.material) m.material.dispose()
  actors.length = events.length = effects.length = 0
  squads.clear()
  score = [0, 0]
  kills = deaths = captures = matchTime = strike = 0
  for (let r of relays) {
    r.value = 0
    r.owner = -1
    r.mat.color.set(0xffd785)
    r.aura.material.color.copy(r.mat.color)
  }
  for (let s = 0; s < 2; s++) [0, 2, 1, 0, 3, 0, 0, 1, 4].forEach((k, i) => spawn(k, s, i))
  inMatch = true
}
function deploy() {
  unlock()
  if (!inMatch) reset()
  if (player && actors.includes(player)) remove(player)
  player = spawn(kind, side, 10, true)
  first = kind === 0
  yaw = side ? pi : 0
  pitch = first ? -0.013 : -0.225
  heat = hit = hurt = kick = dead = 0
  cooling = false
  if (!guns.length) {
    for (let i = 0; i < 2; i++) {
      let g = rifle(i)
      camera.add(g)
      guns.push(g)
    }
  }
  tone(155, 530, 0.4, 0.16)
  message('Take the relays   •   WASD move   /   Q ability   /   F strike   /   V view', 5)
  resume()
}
function resume() {
  mode = 'play'
  $('veil').hidden = $('lobby').hidden = true
  $('battle').hidden = false
  field.visible = true
  decor.visible = preview.visible = false
  lockStart = performance.now()
  view.requestPointerLock?.()?.catch(() => message('Drag to aim   •   R or left click to fire'))
  prev = performance.now()
  view.focus()
}
function dialog(type) {
  const result = type === 'end',
    help = type === 'help'
  mode = type
  keys.clear()
  fire = zoom = held = false
  document.exitPointerLock?.()
  $('veil').hidden = $('dialog').hidden = false
  $('heading').textContent = result
    ? score[side] > score[1 - side]
      ? 'Victory'
      : 'Defeat'
    : help
      ? 'Controls'
      : 'Battle paused'
  $('subtitle').textContent = help ? 'Khepri Ridge' : names[side] + '   /   ' + stats[kind].name
  $('manual').hidden = result
  $('summary').textContent = help
    ? ''
    : Math.floor(score[side]) +
      ' – ' +
      Math.floor(score[1 - side]) +
      '    •    ' +
      kills +
      ' eliminations    •    ' +
      deaths +
      ' deaths    •    ' +
      captures +
      ' captures'
  $('resume').textContent = help ? 'Back' : result ? 'Play again' : 'Resume'
  $('hangar').hidden = help
  $('hangar').textContent = result ? 'Unit selection' : 'Change unit'
}
function back() {
  if (mode === 'help') menu()
  else if (mode === 'pause') resume()
  else if (mode === 'end') deploy()
}
$('guide').onclick = () => dialog('help')
$('resume').onclick = back
$('hangar').onclick = () => {
  guns.forEach((g) => (g.visible = false))
  menu()
}
$('deploy').onclick = deploy
function moveAim(x, y) {
  const m = zoom ? 0.0011 : 0.0026
  yaw += x * m
  pitch = clamp(pitch - y * m, -1.23, 1.1)
}
addEventListener('mousemove', (e) => {
  if (
    mode === 'play' &&
    (document.pointerLockElement || held) &&
    performance.now() - lockStart > 120 &&
    abs(e.movementX) < 400 &&
    abs(e.movementY) < 320
  )
    moveAim(e.movementX, e.movementY)
})
view.onmousedown = (e) => {
  if (mode !== 'play') return
  held = true
  if (e.button == 0) fire = true
  if (e.button == 2) zoom = true
  if (!document.pointerLockElement) view.requestPointerLock?.()?.catch(() => {})
}
addEventListener('mouseup', (e) => {
  held = false
  if (e.button === 0) fire = false
  if (e.button === 2) zoom = false
})
document.oncontextmenu = (e) => e.preventDefault()
document.onpointerlockchange = () => {
  lockStart = performance.now()
  if (mode === 'play' && !document.pointerLockElement) dialog('pause')
}
addEventListener('blur', () => {
  if (mode === 'play') dialog('pause')
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('keydown', (e) => {
  if (e.repeat) return
  const c = e.code
  if (['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(c)) e.preventDefault()
  if (c === 'KeyM') return $('sound').click()
  if (mode === 'menu') {
    if (c === 'Enter') deploy()
    else if (/^Digit[1-5]$/.test(c)) choose(+c[5] - 1)
    else if (c === 'ArrowLeft' || c === 'ArrowRight') choose((kind + (c === 'ArrowLeft' ? 4 : 1)) % 5)
    return
  }
  if (mode !== 'play') {
    if (['Escape', 'KeyP', 'Enter'].includes(c)) back()
    return
  }
  keys.add(c)
  if (c === 'KeyP' || c === 'Escape') return dialog('pause')
  if (dead) return
  if (c === 'KeyV') {
    first = !first
    pitch = first ? -0.035 : -0.225
    message(first ? 'First-person view' : 'Chase view', 1)
  }
  if (c === 'Space' && !kind && player.pos.y <= 0.001) player.vel.y = 10.6
  if (c === 'KeyQ') ability()
  if (c === 'KeyF') orbital()
})
function animate(t, fn) {
  effects.push({ t, life: t, fn })
  fn(0)
}
function after(t, fn) {
  events.push({ t, fn })
}
const beamGeo = new T.BoxGeometry(1, 1, 1),
  ballGeo = new T.SphereGeometry(1, 16, 10),
  ringGeo = new T.RingGeometry(0.94, 1, 48)
function fx(geo, col, opacity = 1) {
  let m = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color: col,
      depthWrite: false,
      transparent: true,
      opacity,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    }),
  )
  squads.add(m)
  return m
}
function vanish(m) {
  squads.remove(m)
  m.material.dispose()
}
function beam(a, b, col, w = 0.08, t = 0.13) {
  const m = fx(beamGeo, col)
  m.position.lerpVectors(a, b, 0.5)
  m.lookAt(b)
  m.scale.set(w, w, a.distanceTo(b))
  animate(t, (k) => {
    m.material.opacity = 1 - k
    if (k >= 1) vanish(m)
  })
}
function boom(p, r, col = 0xff8538) {
  let m = flare(squads, col, r * 4, ...p),
    a = fx(ballGeo, col, 0.66)
  a.position.copy(p)
  animate(0.46, (k) => {
    m.material.opacity = 1 - k
    m.scale.setScalar(r * (2 + 4 * k))
    a.scale.setScalar(r * sqrt(k) * 0.69)
    a.material.opacity = (1 - k) ** 3
    if (k >= 1) {
      vanish(m)
      vanish(a)
    }
  })
  if (r > 2) {
    let v = 0.5 / (1 + dist(p, player.pos) * 0.06)
    tone(1500, 60, 0.7, v, 'noise')
    tone(105, 30, 0.55, v * 0.52)
    for (let i = 0; i < 8; i++) {
      const a = fx(beamGeo, 0xffbc52),
        d = V(random() - 0.5, random(), random() - 0.5).multiplyScalar(r * 2)
      a.scale.set(0.09, 0.1, 0.57)
      a.lookAt(d)
      animate(0.66, (k) => {
        a.position.copy(p).addScaledVector(d, k)
        a.position.y -= 5 * k * k
        a.material.opacity = 1 - k
        if (k >= 1) vanish(a)
      })
    }
  }
}
function damage(u, amount, from) {
  if (u.hp <= 0 || u.s === from.s || u.spawn > 0 || u.shield > 0) return
  u.hp -= amount
  u.recent = 6
  if (from.human) {
    hit = 0.19
    tone(940, 460, 0.055, 0.035)
  }
  if (u.human) {
    hurt = 0.42
    tone(202, 51, 0.17, 0.15, 'triangle')
  }
  if (u.hp > 0) return
  boom(center(u), max(3, u.r * 1.55))
  u.root.visible = false
  if (from.human) {
    kills++
    message('Eliminated  /  ' + u.name, 1.6)
    tone(620, 1250, 0.21, 0.08)
  }
  if (u.human) {
    dead = 4
    deaths++
    fire = false
    zoom = false
  } else
    after(4 + random() * 3, () => {
      remove(u)
      spawn(u.k, u.s, u.n)
    })
}
function blast(p, r, dmg, from, col) {
  boom(p, r * 0.66, col)
  for (let u of actors) {
    let d = dist(p, u.pos)
    if (d < r + u.r) damage(u, dmg * max(0.22, 1 - (0.7 * d) / r), from)
  }
}
// Ray against a box, clamped to the distance of the nearest hit.
function boxHit(o, v, x, z, w, d, low, high, maxD) {
  let a = (x - w - o.x) / (v.x || 1e-8),
    b = (x + w - o.x) / (v.x || 1e-8)
  let c = (z - d - o.z) / (v.z || 1e-8),
    e = (z + d - o.z) / (v.z || 1e-8)
  let f = (low - o.y) / (v.y || 1e-8),
    g = (high - o.y) / (v.y || 1e-8)
  let near = max(0, min(a, b), min(c, e), min(f, g))
  return near <= min(maxD, max(a, b), max(c, e), max(f, g)) ? near : maxD
}
function wall(o, v, m) {
  for (let b of blocks) m = boxHit(o, v, b.x, b.z, b.w, b.d, 0, b.h, m)
  return m
}
function trace(o, v, s, assist = false) {
  let m = wall(o, v, v.y < -0.001 ? min(240, -o.y / v.y) : 240),
    unit = null
  for (let u of actors) {
    if (u.hp <= 0 || u.s === s) continue
    let d = u.r + (assist ? min(0.95, dist(o, u.pos) * 0.013) : 0)
    let t = boxHit(o, v, u.pos.x, u.pos.z, d, d, u.pos.y, u.pos.y + u.h + 0.14, m)
    if (t < m) {
      m = t
      unit = u
    }
  }
  return { p: o.clone().addScaledVector(v, m), unit, m }
}
function clear(a, b) {
  let d = b.clone().sub(a),
    l = d.length()
  return wall(a, d.normalize(), l) >= l - 0.05
}
function aim() {
  return trace(camera.position, camera.getWorldDirection(V()), side, true)
}
function muzzle(u) {
  const a = center(u),
    d = dir(u.rot)
  a.y = u.pos.y + u.h * [0.68, 0.55, 0.73, 0.68, 0.96][u.k]
  return a
    .addScaledVector(d, [0.84, 1.85, 1.87, 6.15, 4.25][u.k])
    .addScaledVector(V(-d.z, 0, d.x), [0.18, 0.36, 0.24, 0.5, 0.66][u.k] * (u.step % 2 ? 1 : -1))
}
function shoot(u, enemy) {
  const start = muzzle(u),
    col = teams[u.s],
    human = u.human
  u.step++
  u.wait = u.delay * (human ? 1 : 1.85 + random() * 1.48)
  let end, who
  if (human) {
    let t = aim()
    end = t.p
    who = t.unit
    if (first && kind === 0) start.copy(V(0.19, -0.14, -1).applyMatrix4(camera.matrixWorld))
    let off = end.clone().sub(start),
      len = off.length(),
      stop = wall(start, off.normalize(), len)
    if (stop < len - 0.01) {
      end = start.clone().addScaledVector(off, stop)
      who = null
    }
    heat += u.delay * 0.49 + 0.028
    if (heat >= 1) {
      heat = 1
      cooling = true
      message('Weapon overheated', 1.5)
    }
    kick = min(0.14, kick + 0.032 + u.delay * 0.08)
  } else {
    let vec = center(enemy).sub(start),
      spread = 0.55 + vec.length() * 0.033
    vec.add(V(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(spread * 2.2))
    let t = trace(start, vec.normalize(), u.s)
    end = t.p
    who = t.unit
  }
  let v = human ? 0.11 : 0.033 / (1 + 0.04 * dist(u.pos, player.pos))
  tone(u.k >= 3 ? 290 : 980, 62, 0.18 + u.delay * 0.16, v, 'sawtooth')
  if (u.k >= 3) tone(153, 34, 0.35, v * 1.6)
  let w = u.k >= 3 ? 0.18 : 0.065
  if (u.k === 4) {
    let last = start
    for (let i = 1; i <= 9; i++) {
      let b = start.clone().lerp(end, i / 9)
      b.y += sin((pi * i) / 9) * start.distanceTo(end) * 0.095
      beam(last, b, col, w, 0.23)
      last = b
    }
  } else beam(start, end, col, w, human ? 0.1 : 0.16)
  let dmg = u.dmg * (human ? 1 : enemy.human ? 0.24 : 0.43)
  if (who) damage(who, dmg, u)
  if (u.k >= 3) blast(end, u.k === 4 ? 5.5 : 3.6, dmg * 0.46, u, col)
  else if (who || end.y < 0.15) boom(end, 0.63, col)
}
function mark(p, r, t, col) {
  let m = fx(ringGeo, col)
  m.position.copy(p)
  m.position.y = 0.15
  m.rotation.x = -pi / 2
  animate(t, (k) => {
    m.scale.setScalar(r * (1 - k * 0.3))
    m.material.opacity = 0.7 + 0.3 * cos(k * 23)
    if (k >= 1) vanish(m)
  })
}
function groundAim(range) {
  let t = aim(),
    p = t.unit ? t.unit.pos.clone() : t.p
  p.y = 0
  if (dist(player.pos, p) > range) p = player.pos.clone().addScaledVector(dir(yaw), range)
  p.y = 0.13
  return p
}
function orbital() {
  if (strike > 0) return message('Orbital strike ready in ' + Math.ceil(strike) + 's')
  strike = 32
  const p = groundAim(135),
    owner = player
  mark(p, 15, 2.5, 0xffac38)
  message('Strike confirmed  /  ' + Math.round(dist(p, player.pos)) + ' m')
  tone(440, 1200, 1, 0.16)
  for (let i = 0; i < 8; i++)
    after(1.15 + i * 0.185, () => {
      let end = p.clone().add(V(sin(i * 2.4), 0, cos(i * 2.4)).multiplyScalar(i ? 7 + random() * 4 : 0))
      beam(end.clone().add(V(25, 155, -9)), end, 0xffce70, 1.03, 0.42)
      blast(end, 10, 340, owner)
    })
}
function ability() {
  let u = player,
    p = groundAim(73),
    a = muzzle(u),
    col = teams[side]
  if (u.skill > 0) return message(u.ability + ' ready in ' + Math.ceil(u.skill) + 's')
  u.skill = u.cd
  tone(295, 876, 0.32, 0.11)
  message(u.ability)
  if (kind === 0) {
    let m = fx(ballGeo, col)
    m.scale.setScalar(0.29)
    mark(p, 7, 0.8, col)
    animate(0.8, (k) => {
      m.position.copy(a).lerp(p, k)
      m.position.y += sin(k * pi) * 7
      if (k >= 1) {
        vanish(m)
        blast(p, 8, 330, u, col)
      }
    })
  } else if (kind === 1) {
    let enemy =
      aim().unit ||
      actors
        .filter((e) => e.s !== side && e.hp > 0 && dist(e.pos, u.pos) < 95)
        .sort((a, b) => dist(a.pos, p) - dist(b.pos, p))[0]
    for (let i = 0; i < 3; i++)
      after(i * 0.145, () => {
        let m = fx(ballGeo, 0xffbe67),
          last = a.clone()
        m.scale.setScalar(0.31)
        animate(0.57, (k) => {
          m.position.copy(a).lerp(enemy?.hp > 0 ? center(enemy) : p, k)
          m.position.y += sin(k * pi) * (3 + i)
          m.position.x += (i - 1) * sin(pi * k) * 5
          beam(last, m.position, 0xff9840, 0.13, 0.14)
          last.copy(m.position)
          if (k >= 1) {
            vanish(m)
            blast(last, 4, 119, u)
          }
        })
      })
  } else if (kind === 2) {
    let candidates = actors.filter((e) => e.hp > 0 && e.s !== side)
    let c =
      aim().unit ||
      candidates.filter((e) => clear(a, center(e))).sort((a, b) => dist(a.pos, p) - dist(b.pos, p))[0]
    if (!c || dist(c.pos, u.pos) > 78) {
      u.skill = 0
      return message('No target in range')
    }
    for (let i = 0; i < 5 && c; i++) {
      let b = center(c)
      beam(a, b, 0x76dfff, 0.34, 0.48)
      damage(c, 220 - i * 19, u)
      boom(b, 2, 0x64dbff)
      a = b
      candidates = candidates.filter((e) => e !== c)
      c = candidates.filter((e) => dist(a, e.pos) < 22).sort((x, y) => dist(a, x.pos) - dist(a, y.pos))[0]
    }
  } else if (kind === 3) {
    u.shield = 5
    let m = fx(ballGeo, col, 0.12)
    m.scale.set(6.3, 6.4, 7.4)
    animate(5, (k) => {
      m.position.copy(center(u))
      m.position.y = 4.7
      m.material.opacity = (first ? 0.025 : 0.09) * (1 - k ** 6)
      if (k >= 1) vanish(m)
    })
  } else {
    for (let e of actors)
      if (e.s === side && e.hp > 0 && dist(u.pos, e.pos) < 26) {
        e.hp = min(stats[e.k].hp, e.hp + stats[e.k].hp * 0.4)
        boom(center(e), 1.9, 0x55ffbb)
      }
    mark(u.pos, 26, 1.33, 0x56ffc4)
  }
}
// Shortest clear path around inflated obstacle corners, cached for each chassis.
const grids = new Map()
function navigation(radius) {
  if (grids.has(radius)) return grids.get(radius)
  let points = []
  function visible(a, b) {
    const v = b.clone().sub(a),
      d = v.length()
    v.normalize()
    for (let r of blocks)
      if (boxHit(a, v, r.x, r.z, r.w + radius, r.d + radius, -1, 100, d) < d - 0.001) return false
    return true
  }
  for (let b of blocks)
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        let p = V(b.x + i * (b.w + radius + 0.3), 0, b.z + j * (b.d + radius + 0.3))
        if (!blocks.some((r) => abs(p.x - r.x) < r.w + radius && abs(p.z - r.z) < r.d + radius))
          points.push(p)
      }
  let edges = points.map((a, i) =>
    points.map((b, j) => (visible(a, b) ? [j, dist(a, b)] : null)).filter(Boolean),
  )
  let grid = (a, b) => {
    if (visible(a, b)) return [b]
    let ds = points.map((p) => (visible(a, p) ? dist(a, p) : Infinity)),
      used = [],
      prev = []
    for (;;) {
      let j = -1,
        cost = Infinity
      for (let i = 0; i < ds.length; i++)
        if (!used[i] && ds[i] + dist(points[i], b) < cost) {
          j = i
          cost = ds[i] + dist(points[i], b)
        }
      if (j < 0) return [b]
      if (visible(points[j], b)) {
        let path = [b]
        while (j !== undefined) {
          path.unshift(points[j])
          j = prev[j]
        }
        return path
      }
      used[j] = true
      for (let [k, len] of edges[j])
        if (ds[k] > ds[j] + len) {
          ds[k] = ds[j] + len
          prev[k] = j
        }
    }
  }
  grids.set(radius, grid)
  return grid
}
function ai(u, dt) {
  const a = center(u)
  let best = 82,
    e = null
  for (let other of actors) {
    if (other.hp <= 0 || other.s === u.s || other.spawn > 0) continue
    let d = dist(u.pos, other.pos) * (other.human ? 1.08 : 1)
    if (d < best && clear(a, center(other))) {
      best = d
      e = other
    }
  }
  if (!u.route || !u.route.length || u.reroute <= 0) {
    let id = u.n % 3
    if (u.s) id = 2 - id
    if (relays[id].owner === u.s && u.n >= 3 && random() < 0.7) {
      let options = relays.filter((r) => r.owner !== u.s)
      if (options.length) id = options[Math.floor(random() * options.length)].i
    }
    let r = relays[id],
      p = V(r.x + sin(u.n * 4 + time) * 7.5, 0, r.z + cos(u.n * 4 + time) * 7.5)
    u.route = navigation(u.r)(u.pos, p)
    u.reroute = 6 + random() * 6
  }
  u.reroute -= dt
  let next = u.route[0],
    v = next.clone().sub(u.pos)
  if (v.length() < 0.65) {
    u.route.shift()
    v.set(0, 0, 0)
  }
  let dest = face(e ? e.pos.clone().sub(u.pos) : v)
  u.rot += Math.atan2(sin(dest - u.rot), cos(dest - u.rot)) * min(1, dt * 6)
  if (e && u.wait <= 0 && abs(sin((dest - u.rot) * 0.5)) < 0.22) shoot(u, e)
  return v.normalize().multiplyScalar(u.speed * (e ? 0.55 : 0.78))
}
function drive(u, dt) {
  u.wait -= dt
  u.spawn -= dt
  u.recent -= dt
  u.skill -= dt
  u.shield -= dt
  if (u.recent <= 0) u.hp = min(stats[u.k].hp, u.hp + stats[u.k].hp * 0.052 * dt)
  let vel
  if (u.human) {
    let dx = +keys.has('KeyD') - keys.has('KeyA'),
      dz = +keys.has('KeyW') - keys.has('KeyS')
    u.rot = yaw
    vel = dir(yaw)
      .multiplyScalar(dz)
      .addScaledVector(dir(yaw + pi / 2), dx)
      .normalize()
    vel.multiplyScalar(u.speed * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1.52 : 1))
  } else vel = ai(u, dt)
  const t = min(1, dt * [14, 4, 6, 4, 3][u.k])
  u.vel.x += (vel.x - u.vel.x) * t
  u.vel.z += (vel.z - u.vel.z) * t
  u.vel.y -= 22 * dt
  let p = u.pos
  p.addScaledVector(u.vel, dt)
  if (p.y <= 0) {
    p.y = 0
    u.vel.y = 0
  }
  for (let b of [...relays, ...actors]) {
    if (b === u || b.hp <= 0) continue
    let q = b.pos || b,
      d = dist(p, q),
      r = (b.r || 1) + u.r
    if (d < r && d > 0.001) {
      let f = ((r - d) / d) * (b.pos ? (u.human ? 0.27 : 0.7) : 1)
      p.x += (p.x - q.x) * f
      p.z += (p.z - q.z) * f
    }
  }
  for (let b of blocks) {
    let dx = p.x - b.x,
      dz = p.z - b.z,
      x = b.w + u.r - abs(dx),
      z = b.d + u.r - abs(dz)
    if (x > 0 && z > 0) {
      if (x < z) p.x += Math.sign(dx || 1) * (x + 0.005)
      else p.z += Math.sign(dz || 1) * (z + 0.005)
    }
  }
  p.x = clamp(p.x, -101, 101)
  p.z = clamp(p.z, -87, 87)
  let speed = hypot(u.vel.x, u.vel.z)
  u.walk += speed * dt * [1.16, 0.3, 0.59, 0.35, 0.32][u.k]
  if (!u.human) distantModel(u.body, u.k, dist(p, player.pos) > (zoom ? 72 : 36) + u.h * 1.8)
  u.root.rotation.y = pi - u.rot
  pose(u.body, u.k, time, u.walk, min(1, speed / u.speed))
  if (u.human && speed > 1 && stepSound <= 0 && p.y < 0.1) {
    stepSound = pi / (speed * [1.16, 0.35, 0.59, 0.35, 0.52][u.k])
    tone(u.k >= 2 ? 136 : 470, 42, u.k >= 2 ? 0.42 : 0.16, 0.085, 'noise')
  }
}
function cameraStep(dt) {
  const p = player.pos,
    k = kind
  let forward = dir(yaw),
    eye = p.clone().add(V(0, [1.68, 1.82, 5.62, 7.28, 6.62][k], 0))
  if (first) {
    const front = [0, 0.38, 0.76, 5.4, 5.2][k]
    camera.position.copy(eye).addScaledVector(forward, max(0, wall(eye, forward, front) - 0.08))
    if (k === 0) camera.position.y += sin(player.walk * 2) * min(0.042, player.vel.length() * 0.004)
  } else {
    let range = [5.5, 8.4, 12.5, 23.5, 24.5][k]
    let off = forward
      .clone()
      .multiplyScalar(-range)
      .add(V(0, range * (0.345 - min(0.18, pitch) * 0.74), 0))
    let length = off.length()
    off.normalize()
    let stop = wall(eye, off, length)
    camera.position.copy(eye).addScaledVector(off, max(0.01, stop - 0.25))
    if (stop < length * 0.58) player.root.visible = false
  }
  if (dead) camera.position.y += 4 - dead
  camera.rotation.set(pitch + kick * 0.15, -yaw, 0, 'YXZ')
  camera.fov += ((zoom ? 34 : first ? 75 : 64) - camera.fov) * min(1, dt * 12)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  guns.forEach((g, i) => {
    g.visible = first && k === 0 && i === side && !dead
    if (g.visible) {
      g.position.set(zoom ? 0.19 : 0.296, -0.284 + sin(player.walk) * 0.012, -0.599 + kick)
      g.rotation.set(kick * 0.6, pi + 0.166, 0)
      g.scale.setScalar(0.56)
    }
  })
  target = aim()
  lights(p, 32)
}
// A flyby attacks an enemy-held relay. Both factions get a warning ring.
function flyby() {
  const i = Math.floor(matchTime / 16),
    s = i % 2
  const options = relays.filter((r) => r.owner === 1 - s)
  if (!options.length) return
  const r = options[Math.floor(random() * options.length)]
  const jet = jets[i % 6],
    point = V(r.x, 0.18, r.z)
  mark(point, 13, 3.4, teams[s])
  if (dist(player.pos, r) < 28)
    message(s === side ? 'Friendly air support' : 'Incoming air raid  /  Leave relay ' + letter(r.i), 3)
  for (let j = -2; j <= 2; j++)
    after(2.4 + j * 0.22, () => {
      let end = point.clone().add(V(j * 4, 0.12, sin(j * 2) * 4))
      beam(jet.position, end, teams[s], 0.36, 0.33)
      blast(end, 5.5, 84, { s }, teams[s])
    })
}
function conquest(dt) {
  for (let r of relays) {
    let near = actors.filter((u) => u.hp > 0 && dist(r, u.pos) < 12),
      diff = near.reduce((v, u) => v + (u.s ? -1 : 1), 0)
    r.contested = near.some((u) => u.s !== near[0].s)
    if (diff) r.value = clamp(r.value + Math.sign(diff) * dt * (0.16 + 0.087 * min(3, abs(diff))), -1, 1)
    let was = r.owner
    if (r.value >= 1) r.owner = 0
    else if (r.value <= -1) r.owner = 1
    else if ((r.owner === 0 && r.value <= 0) || (r.owner === 1 && r.value >= 0)) r.owner = -1
    if (was !== r.owner) {
      r.mat.color.set(teams[r.owner] || 0xffd785)
      r.aura.material.color.copy(r.mat.color)
      if (r.owner === side && near.includes(player)) {
        captures++
        message('Relay ' + letter(r.i) + ' captured')
        tone(523, 1046, 0.6, 0.16)
      } else if (was === side) message('Relay ' + letter(r.i) + ' lost')
    }
    if (r.owner >= 0) score[r.owner] = min(300, score[r.owner] + dt)
  }
  if (max(...score) >= 300) {
    inMatch = false
    dialog('end')
  }
}
function update(dt) {
  matchTime += dt
  if (matchTime % 16 < dt) flyby()
  info -= dt
  stepSound -= dt
  strike -= dt
  hit -= dt
  hurt -= dt
  kick *= Math.exp(-dt * 13)
  if (dead) {
    dead -= dt
    if (dead <= 0) {
      remove(player)
      player = spawn(kind, side, 10, true)
      dead = heat = 0
      cooling = false
      yaw = side ? pi : 0
      pitch = first ? -0.02 : -0.225
      message('Reinforcements deployed')
    }
  }
  for (let list of [events, effects])
    for (let i = list.length - 1; i >= 0; i--) {
      let e = list[i]
      e.t -= dt
      if (e.life) e.fn(min(1, 1 - e.t / e.life))
      if (e.t <= 0) {
        if (!e.life) e.fn()
        list.splice(i, 1)
      }
    }
  if (!dead) {
    player.root.visible = !first
    yaw += dt * 1.88 * (+keys.has('ArrowRight') - keys.has('ArrowLeft'))
    pitch = clamp(pitch + dt * (+keys.has('ArrowUp') - keys.has('ArrowDown')), -1.23, 1.1)
  }
  for (let u of actors) if (u.hp > 0) drive(u, dt)
  cameraStep(dt)
  if (!dead && (fire || keys.has('KeyR') || keys.has('ControlLeft')) && !cooling) {
    if (player.wait <= 0) shoot(player)
  } else {
    heat = max(0, heat - dt * (cooling ? 0.54 : 0.44))
    if (heat <= 0) cooling = false
  }
  conquest(dt)
  draw()
}
const panel = '#091420cf',
  gold = '#ffc268',
  white = '#f9fbff'
function draw() {
  const c = ctx,
    s = scale,
    w = W / s,
    h = H / s,
    x = w / 2,
    y = h / 2
  c.setTransform(s, 0, 0, s, 0, 0)
  c.clearRect(0, 0, w, h)
  function rect(x, y, w, h, col) {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  function txt(str, x, y, n = 14, col = white, a = 'center', bold = false) {
    c.fillStyle = col
    c.textAlign = a
    c.font = bold ? n + 'px Barlow' : 'bold ' + n + 'px Arial'
    c.textBaseline = 'middle'
    c.shadowColor = '#000a'
    c.shadowBlur = 4
    c.fillText(str, x, y)
    c.shadowBlur = 0
  }
  function dot(x, y, r, col, line = 0) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * pi)
    if (line) {
      c.strokeStyle = col
      c.lineWidth = line
      c.stroke()
    } else {
      c.fillStyle = col
      c.fill()
    }
  }
  function project(p) {
    let q = p.project(camera)
    if (q.z >= 1 || q.z <= -1 || abs(q.x) > 1 || abs(q.y) > 1) return null
    return [x + q.x * x, y - q.y * y]
  }
  function badge(x, y, r, size) {
    const col = color[r.owner] || gold
    c.save()
    c.translate(x, y)
    c.rotate(pi / 4)
    rect(-size / 2, -size / 2, size, size, col)
    rect(2 - size / 2, 2 - size / 2, size - 4, size - 4, panel)
    c.restore()
    txt(letter(r.i), x, y, 16, col)
  }
  if (first && kind > 0) {
    for (let a of [-1, 1]) {
      c.save()
      c.translate(x, y)
      c.scale(a, 1)
      c.fillStyle = '#171b26'
      c.beginPath()
      c.moveTo(x * 0.72, y)
      c.lineTo(x, y * 0.36)
      c.lineTo(x, y)
      c.fill()
      c.strokeStyle = color[side]
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(x * 0.75, y - 2)
      c.lineTo(x - 3, y * 0.44)
      c.stroke()
      c.restore()
    }
  }
  for (let r of relays) {
    let pos = project(V(r.x, 10, r.z)),
      d = dist(player.pos, r)
    if (pos && d > 12) {
      let [a, b] = pos
      badge(a, b, r, 24)
      txt(Math.floor(d) + ' m', a, b + 29, 12)
    }
    if (d <= 12 && !dead) {
      let col = r.value > 0 ? color[0] : color[1]
      rect(x - 116, 87, 232, 38, panel)
      rect(x - 116, 122, 232 * abs(r.value), 3, col)
      txt(
        'RELAY ' +
          letter(r.i) +
          '   /   ' +
          (r.contested ? 'CONTESTED' : r.owner === side ? 'DEFENDING' : 'CAPTURING'),
        x,
        105,
        14,
      )
    }
  }
  for (let u of actors) {
    if (u === player || u.hp <= 0 || dist(u.pos, player.pos) > 114) continue
    let p = project(u.pos.clone().add(V(0, u.h + 0.78, 0)))
    if (!p || !clear(camera.position, center(u))) continue
    let [a, b] = p,
      col = color[u.s]
    if (u.s !== side) {
      c.fillStyle = col
      c.beginPath()
      c.moveTo(a - 5, b - 6)
      c.lineTo(a + 5, b - 6)
      c.lineTo(a, b + 1)
      c.fill()
      if (target.unit === u || u.recent > 3) {
        rect(a - 21, b - 14, 42, 4, panel)
        rect(a - 21, b - 14, (42 * u.hp) / stats[u.k].hp, 4, col)
        txt(u.name.toUpperCase(), a, b - 23, 11)
      }
    } else dot(a, b, 4, col, 2)
  }
  if (zoom) {
    let g = c.createRadialGradient(x, y, y * 0.6, x, y, w * 0.57)
    g.addColorStop(0, '#05081000')
    g.addColorStop(1, '#050810de')
    rect(0, 0, w, h, g)
  }
  if (hurt > 0) {
    let g = c.createRadialGradient(x, y, y * 0.45, x, y, w * 0.53)
    g.addColorStop(0, '#cc150000')
    g.addColorStop(1, 'rgba(246,44,20,' + hurt * 2 + ')')
    rect(0, 0, w, h, g)
  }
  rect(x - 219, 19, 438, 51, panel)
  for (let i of [0, 1]) {
    let j = i === 0 ? side : 1 - side,
      sign = i ? 1 : -1
    rect(x + (i ? 85 : -219), 67, 134, 3, '#ffffff30')
    rect(x + sign * 85, 67, (sign * 134 * score[j]) / 300, 3, color[j])
    txt(Math.floor(score[j]), x + sign * 109, 44, 29, color[j], 'center', true)
    txt(names[j].toUpperCase(), x + sign * 172, 44, 11)
  }
  for (let r of relays) badge(x + (r.i - 1) * 49, 44, r, 25)
  txt('FIRST TO 300', x, 81, 10, white)
  const radarX = 103,
    radarY = h - 105
  dot(radarX, radarY, 79, panel)
  dot(radarX, radarY, 78, '#ffffff78', 1)
  dot(radarX, radarY, 40, '#ffffff42', 1)
  c.save()
  c.translate(radarX, radarY)
  c.beginPath()
  c.arc(0, 0, 77, 0, pi * 2)
  c.clip()
  c.fillStyle = '#ffffff12'
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(-66, -90)
  c.lineTo(66, -90)
  c.fill()
  c.rotate(-yaw)
  c.translate(-player.pos.x, -player.pos.z)
  for (let b of blocks) rect(b.x - b.w, b.z - b.d, b.w * 2, b.d * 2, '#d4e1ed55')
  for (let r of relays) {
    dot(r.x, r.z, 10, color[r.owner] || gold, 1.3)
    c.save()
    c.translate(r.x, r.z)
    c.rotate(yaw)
    txt(letter(r.i), 0, 0, 12)
    c.restore()
  }
  for (let u of actors) if (u !== player && u.hp > 0) dot(u.pos.x, u.pos.z, u.k >= 3 ? 3.8 : 2.65, color[u.s])
  c.restore()
  txt('▲', radarX, radarY, 16)
  rect(196, h - 92, 224, 64, panel)
  txt(player.name.toUpperCase(), 209, h - 69, 22, white, 'left', true)
  txt(Math.ceil(max(0, player.hp)) + ' HP', 407, h - 68, 14, color[side], 'right')
  rect(209, h - 49, 198, 8, '#ffffff38')
  rect(209, h - 49, (198 * max(0, player.hp)) / stats[kind].hp, 8, color[side])
  if (player.shield > 0 || player.spawn > 0)
    txt(
      'SHIELD   ' + Math.ceil(max(player.shield, player.spawn)) + 's',
      209,
      h - 106,
      13,
      color[side],
      'left',
    )
  for (let i = 0; i < 2; i++) {
    let label = i ? 'ORBITAL STRIKE' : player.ability.toUpperCase(),
      cd = i ? strike : player.skill,
      a = w - 338 + i * 159,
      col = cd > 0 ? '#bac4d0' : gold
    rect(a, h - 92, 151, 64, panel)
    rect(a, h - 31, 151 * (1 - max(0, cd) / (i ? 32 : player.cd)), 3, col)
    txt(i ? 'F' : 'Q', a + 19, h - 66, 25, col, 'center', true)
    txt(cd > 0 ? Math.ceil(cd) + ' s' : 'READY', a + 89, h - 69, 15, col)
    txt(label, a + 76, h - 46, 11)
  }
  rect(x - 88, h - 56, 176, 5, panel)
  rect(x - 88, h - 56, 176 * heat, 5, cooling ? color[1] : gold)
  txt(cooling ? 'COOLING' : player.gun.toUpperCase(), x, h - 37, 12)
  let aimColor = target.unit ? color[1 - side] : white
  c.save()
  c.translate(x, y)
  dot(0, 0, 2, aimColor)
  dot(0, 0, 13 + kick * 61, '#ffffff90', 1)
  if (hit > 0) c.rotate(pi / 4)
  for (let i = 0; i < 4; i++) {
    rect(9 + kick * 68, -1, hit > 0 ? 10 : 7, 2, hit > 0 ? gold : aimColor)
    c.rotate(pi / 2)
  }
  c.restore()
  txt('P   /   PAUSE', w - 27, 35, 12, white, 'right')
  txt(kills + '   ELIMINATIONS', 26, 35, 12, white, 'left')
  if (dead) {
    rect(0, 0, w, h, '#060e1f85')
    txt('UNIT LOST', x, y - 10, 58, white, 'center', true)
    txt('Redeploying in ' + Math.ceil(dead), x, y + 42, 17, gold)
  }
  $('tip').textContent = info > 0 && !dead ? notice : ''
}
