import { T, V, mesh } from './shapes.js'
import { surface } from './portrait.js'

// The final UV strip holds the pale fur sampled from the dog's front leg.
export function coat(parent, origin, radii, kind, count) {
  const g = new T.SphereGeometry(1, 40, 30)
  const p = g.attributes.position
  let seed = count + 34
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const { sin, cos } = Math
  function point(x, y, z) {
    const wave =
      cos(x * 18 + 2 * sin(y * 8)) * sin(z * 15 + y * 18) +
      0.46 * sin(x * 23 + z * 13 + y * 22)
    const toes =
      kind === 'paw'
        ? 0.043 * Math.cos(x * 8.6) * Math.max(0, -y + z * 0.48)
        : 0
    const s = 1 + 0.018 * wave + toes
    return [
      V(x * radii[0] * s, y * radii[1] * s, z * radii[2] * s),
      0.913 + 0.067 * x,
      0.5 + 0.462 * y,
      1 + 0.036 * wave,
    ]
  }
  const tint = []
  for (let i = 0; i < p.count; i++) {
    const [a, u, v, c] = point(p.getX(i), p.getY(i), p.getZ(i))
    p.setXYZ(i, a.x, a.y, a.z)
    g.attributes.uv.setXY(i, u, v)
    tint.push(c)
  }
  g.setAttribute('shade', new T.Float32BufferAttribute(tint, 1))
  g.computeVertexNormals()
  const base = mesh(parent, g, surface, ...origin)
  const positions = [],
    normals = [],
    uv = [],
    tones = [],
    indices = []
  for (let i = 0; i < count; i++) {
    const y = ((i + 0.5) * 2) / count - 1,
      a = 2.399963 * i + 0.15 * rand(),
      r = Math.sqrt(1 - y * y)
    const x = r * cos(a),
      z = r * sin(a)
    const [root, u, v, c] = point(x, y, z)
    const n = V(x / radii[0], y / radii[1], z / radii[2]).normalize()
    const d = V(rand() - 0.5, -1, 0.36 * rand())
    d.addScaledVector(n, -d.dot(n)).normalize()
    const cross = d.clone().cross(n).normalize()
    const len = (kind === 'body' ? 0.087 : 0.055) * (0.58 + rand() * 0.77)
    const brightness = c * (0.87 + rand() * 0.24)
    for (let j = 0; j < 4; j++) {
      const t = j / 3
      const center = root
        .clone()
        .addScaledVector(n, len * (t * 0.99 - t * t * 0.59) - 0.002)
        .addScaledVector(d, t * len)
      center.addScaledVector(cross, 0.008 * sin(t * 5.3 + i))
      const k = tones.length
      for (const side of [-1, 1]) {
        const w = center
          .clone()
          .addScaledVector(cross, side * 0.005 * (1 - t * t))
        positions.push(w.x, w.y, w.z)
        normals.push(n.x, n.y, n.z)
        uv.push(u, v)
        tones.push(brightness * (0.92 + 0.17 * t))
      }
      if (j) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  const geo = new T.BufferGeometry()
  for (const [key, ar, size] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['uv', uv, 2],
    ['shade', tones, 1],
  ]) {
    geo.setAttribute(key, new T.Float32BufferAttribute(ar, size))
  }
  geo.setIndex(indices)
  const hairs = mesh(base, geo, surface)
  hairs.userData.soft = true
  return base
}
