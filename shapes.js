import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export { T }
export const pi = Math.PI,
  V = (...p) => new T.Vector3(...p)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
const mats = new Map(),
  geos = new Map()
export function paint(color, shine = 0) {
  if (color.isMaterial) return color
  const key = color + '-' + shine
  if (!mats.has(key))
    mats.set(
      key,
      new T.MeshPhongMaterial({
        color,
        specular: new T.Color().setScalar(shine),
        shininess: 32,
      }),
    )
  return mats.get(key)
}
export const flat = (color) => new T.MeshBasicMaterial({ color })
export function mesh(parent, geo, color, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, paint(color))
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
function geom(key, make) {
  if (!geos.has(key)) geos.set(key, make())
  return geos.get(key)
}
export function oval(p, c, x, y, z, w, h = w, d = w, n = 32) {
  const o = mesh(
    p,
    geom('s' + n, () => new T.SphereGeometry(1, n, Math.ceil(n * 0.7))),
    c,
    x,
    y,
    z,
  )
  o.scale.set(w, h, d)
  return o
}
export function box(p, c, x, y, z, w, h, d, r = 0.05) {
  const g = geom([w, h, d, r].join(), () =>
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
  )
  return mesh(p, g, c, x, y, z)
}
export function cyl(p, c, x, y, z, a, b, h, n = 48) {
  const g = geom('c' + [a, b, h, n], () => new T.CylinderGeometry(a, b, h, n))
  return mesh(p, g, c, x, y, z)
}
export function ring(p, c, x, y, z, r, t) {
  return mesh(
    p,
    geom('r' + [r, t], () => new T.TorusGeometry(r, t, 12, 56)),
    c,
    x,
    y,
    z,
  )
}
export function line(p, c, pts, r, n = 20) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((v) => V(...v))),
      n,
      r,
      8,
    ),
    c,
  )
}
export function lathe(p, c, pts, n = 56) {
  return mesh(
    p,
    new T.LatheGeometry(
      pts.map((a) => new T.Vector2(...a)),
      n,
    ),
    c,
  )
}
export function star(p, c, x, y, z, r, depth = 0.06) {
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    let a = (i * pi) / 5,
      s = i % 2 ? r * 0.56 : r
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * s, Math.cos(a) * s)
  }
  shape.closePath()
  return mesh(
    p,
    new T.ExtrudeGeometry(shape, {
      depth,
      bevelThickness: 0.025,
      bevelSize: 0.022,
      bevelSegments: 3,
    }),
    c,
    x,
    y,
    z,
  )
}
export function texture(fn, size = 128) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  fn(canvas.getContext('2d'), size)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  return t
}
const soft = texture((ctx, s) => {
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  for (const [i, a] of [
    [0, 1],
    [0.28, 0.7],
    [0.68, 0.19],
    [1, 0],
  ])
    g.addColorStop(i, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, s, s)
})
const disk = new T.PlaneGeometry(1, 1)
export function shadow(p, x, z, w, d, opacity = 0.56, y = 0.015) {
  const m = mesh(
    p,
    disk,
    new T.MeshBasicMaterial({
      map: soft,
      transparent: true,
      depthWrite: false,
      color: 0x262356,
      opacity,
    }),
    x,
    y,
    z,
  )
  m.rotation.x = -pi / 2
  m.scale.set(w, d, 1)
  return m
}
export function glow(p, x, y, z, size, color = 0xffb83f, opacity = 0.7) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      color,
      transparent: true,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  )
  p.add(s)
  s.position.set(x, y, z)
  s.scale.setScalar(size)
  return s
}
// Bake static parts with the same material into a single instanced draw call.
export function batch(root) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map()
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.material.transparent) return
    const key = o.geometry.uuid + o.material.uuid
    if (!sets.has(key)) sets.set(key, [])
    sets.get(key).push(o)
  })
  for (const list of sets.values()) {
    if (list.length < 3) continue
    const a = new T.InstancedMesh(
      list[0].geometry,
      list[0].material,
      list.length,
    )
    list.forEach((o, i) => {
      a.setMatrixAt(i, o.matrixWorld.clone().premultiply(inv))
      o.removeFromParent()
    })
    root.add(a)
  }
}
export const gold = paint(0xeeb751, 0.11),
  cream = paint(0xfff1ce, 0.045),
  red = paint(0xbd301b, 0.04),
  wine = paint(0x68262b, 0.03),
  teal = paint(0x15565b, 0.018)
// Printed wrapping papers with an alternating brass star and dot.
const wrapping = [0xbd301b, 0x15565b, 0xeab75b, 0x25455e, 0xa63223].map(
  (tone, i) => {
    const map = texture((ctx, n) => {
      ctx.fillStyle = '#' + tone.toString(16).padStart(6, '0')
      ctx.fillRect(0, 0, n, n)
      ctx.fillStyle = i === 2 ? '#b5743c' : '#eedaab'
      const size = n / 6
      for (let row = 0; row < 6; row++)
        for (let col = 0; col < 6; col++) {
          ctx.save()
          ctx.translate(size * (col + 0.5), size * (row + 0.5))
          ctx.beginPath()
          if ((row + col) % 2) {
            for (let j = 0; j < 8; j++) {
              const scale = (j % 2 ? 0.06 : 0.218) * size
              ctx.lineTo(
                scale * Math.sin((j * pi) / 4),
                scale * Math.cos((j * pi) / 4),
              )
            }
          } else ctx.arc(0, 0, size * 0.042, 0, pi * 2)
          ctx.fill()
          ctx.restore()
        }
    }, 256)
    return new T.MeshPhongMaterial({ map, shininess: 12, specular: 0x0b0c0e })
  },
)
export function present(p, x, y, z, size, idx = 0, rot = 0) {
  const g = group(p, x, y, z)
  const base = [
    red,
    teal,
    paint(0xeab75b, 0.1),
    paint(0x25455e, 0.08),
    paint(0xa63223, 0.1),
  ][idx % 5]
  const ribbon = [gold, cream, red, gold, cream][idx % 5]
  g.rotation.y = rot
  g.scale.setScalar(size)
  box(
    g,
    idx % 5 === 0 || idx % 5 === 1 ? wrapping[idx % 5] : base,
    0,
    0.407,
    0,
    1,
    0.814,
    1,
    0.018,
  )
  box(g, base, 0, 0.835, 0, 1.08, 0.226, 1.08, 0.015)
  for (let i = 0; i < 2; i++) {
    const a = group(g)
    a.rotation.y = (i * pi) / 2
    box(a, ribbon, 0, 0.415, 0, 0.17, 0.825, 1.018, 0.032)
    box(a, ribbon, 0, 0.84, 0, 0.18, 0.24, 1.091, 0.02)
  }
  for (const s of [-1, 1]) {
    const loop = ring(g, ribbon, s * 0.178, 1.087, 0, 0.157, 0.046)
    loop.scale.set(1.15, 0.63, 1.65)
    loop.rotation.z = s * 0.49
  }
  oval(g, ribbon, 0, 1.052, 0, 0.102, 0.1, 0.108, 16)
  return g
}
