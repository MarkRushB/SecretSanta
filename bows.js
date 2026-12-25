import {
  T,
  group,
  mesh,
  oval,
  paint,
  texture,
  line,
  pi,
  flat,
} from './shapes.js'
import { frontZ } from './portrait.js'

const { sin, cos, pow, abs } = Math
function cotton(count, shade, dot) {
  const map = texture((ctx, n) => {
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, n, n)
    ctx.fillStyle = dot
    const step = n / count
    for (let row = 0; row < count; row++) {
      for (let i = -1; i <= count; i++) {
        ctx.beginPath()
        ctx.arc(
          (i + 0.25 + 0.5 * (row % 2)) * step,
          (row + 0.5) * step,
          step * 0.159,
          0,
          2 * pi,
        )
        ctx.fill()
      }
    }
  }, 512)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return new T.MeshPhongMaterial({
    map,
    shininess: 18,
    specular: 0x21121b,
    side: T.DoubleSide,
  })
}
const fabric = cotton(6, '#ffc4d3', '#ba405d')
const jersey = cotton(10, '#ffc5d1', '#ca4865')
const piping = paint(0xffe2e7, 0.08)
const pearl = paint(0xfff7ed, 0.65)
const spark = flat(0xfffcf5)

// A closed, gathered fabric loop. The scalloped edge and the inset pleats
// share the same surface, so their shadows follow each ear in flight.
function loop(parent, sign) {
  const rows = 36,
    cols = 44
  const geom = new T.PlaneGeometry(1, 1, cols, rows)
  const p = geom.attributes.position,
    uv = geom.attributes.uv
  const at = (u, v) => {
    const fold = sin(1.94 * pi * v + 0.58 * u + 0.3)
    const puff = Math.pow(Math.max(0, sin(u * pi)), 0.65)
    const x =
      0.29 * u +
      0.016 * (1 - v * v) * u +
      0.009 * fold * u -
      0.041 * pow(abs(v), 5) * pow(u, 8)
    const y = v * (0.072 + 0.139 * u - 0.033 * pow(u, 12)) + 0.014 * u * u
    const z = 0.071 * puff + (0.012 + 0.015 * u) * fold + 0.009 * v * v
    return [sign * x, y, z]
  }
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const k = j * (cols + 1) + i,
        u = i / cols,
        v = 1 - (2 * j) / rows
      const [x, y, z] = at(u, v)
      p.setXYZ(k, x, y, z)
      uv.setXY(k, 0.16 + x * 1.24, 0.44 + y * 1.37)
    }
  geom.computeVertexNormals()
  mesh(parent, geom, fabric)
  const back = geom.clone(),
    q = back.attributes.position
  for (let i = 0; i < q.count; i++)
    q.setZ(
      i,
      q.getZ(i) -
        0.13 * pow(Math.max(0, sin((pi * (i % (cols + 1))) / cols)), 0.65),
    )
  back.computeVertexNormals()
  mesh(parent, back, fabric)
  for (const edge of [1, -1]) {
    line(
      parent,
      piping,
      Array.from({ length: 15 }, (_, i) => at(i / 14, edge)),
      0.009,
      16,
    )
  }
  line(
    parent,
    piping,
    Array.from({ length: 36 }, (_, i) => at(1, 1 - (2 * i) / 35)),
    0.01,
    44,
  )
}
function ribbon(parent, side) {
  const bow = group(parent, side * 0.916, 0.271, 0.427)
  bow.scale.setScalar(1.09)
  bow.rotation.y = side * 0.19
  for (const s of [-1, 1]) {
    const petal = group(bow)
    petal.rotation.z = s * 0.114
    if (s !== side) petal.scale.set(0.74, 0.86, 0.88)
    loop(petal, s)
    const tail = group(bow, s * 0.015, -0.034, -0.021)
    tail.rotation.z = s * 0.47
    const g = new T.PlaneGeometry(0.136, 0.235, 8, 14)
    const a = g.attributes.position,
      b = g.attributes.uv
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        u = 1 - b.getY(i)
      a.setXYZ(
        i,
        x * (0.79 + 0.38 * u),
        -0.235 * u + 0.044 * (1 - abs(x) / 0.068) * pow(u, 8),
        0.026 * sin(u * 5) + 0.014 * cos(41 * x),
      )
      b.setXY(i, 1.24 * x, u * 0.33)
    }
    g.computeVertexNormals()
    mesh(tail, g, fabric)
  }
  oval(bow, 0xf07899, 0, 0, 0.022, 0.084, 0.115, 0.066)
  oval(bow, pearl, 0, 0, 0.081, 0.053)
  oval(bow, spark, -0.018, 0.02, 0.13, 0.011)
  return bow
}
function jewel(root, y, r, tilt, color) {
  const h = group(root, 0.009, y, frontZ(0.009, y) + 0.036)
  h.rotation.z = tilt
  h.rotation.x = -Math.atan(
    (frontZ(0, y - 0.015) - frontZ(0, y + 0.015)) / 0.03,
  )
  const shape = new T.Shape()
  shape.moveTo(0, -0.89)
  shape.bezierCurveTo(-0.22, -0.68, -1.06, -0.15, -0.93, 0.43)
  shape.bezierCurveTo(-0.8, 0.94, -0.31, 0.87, 0, 0.51)
  shape.bezierCurveTo(0.31, 0.87, 0.8, 0.94, 0.93, 0.43)
  shape.bezierCurveTo(1.06, -0.15, 0.22, -0.68, 0, -0.89)
  const gem = new T.ExtrudeGeometry(shape, {
    depth: 0.135,
    bevelThickness: 0.18,
    bevelSize: 0.09,
    bevelSegments: 3,
    curveSegments: 11,
  })
  mesh(h, gem, paint(color, 0.65))
  const p = shape.getSpacedPoints(41).map((a) => [a.x, a.y, 0.19])
  line(h, 0xffc0b6, p, 0.066, 60)
  oval(h, spark, -0.41, 0.43, 0.35, 0.188, 0.105, 0.039).rotation.z = 0.54
  h.scale.setScalar(r)
}
export function finery(head, body, ears) {
  const pair = ears.map((ear, i) => ribbon(head, i ? 1 : -1))
  const gems = group(head)
  jewel(gems, 0.552, 0.079, -0.23, 0xed628d)
  jewel(gems, 0.242, 0.059, 0.19, 0xff85ad)
  oval(gems, pearl, 0.01, 0.126, frontZ(0.01, 0.126) + 0.019, 0.024)
  const shirt = new T.SphereGeometry(
    1,
    72,
    40,
    0.0,
    2 * pi,
    0.16 * pi,
    0.58 * pi,
  )
  const uv = shirt.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.6, uv.getY(i))
  mesh(body, shirt, jersey, 0, -0.52, 0).scale.set(0.799, 1.048, 0.748)
  return (time, down) => {
    gems.visible = down < 0.69
    pair.forEach((bow, i) => {
      const s = i ? 1 : -1
      const ear = ears[i].rotation
      bow.rotation.z = s * (0.58 + 0.057 * sin(time * 4.7 + i)) + 0.27 * ear.z
      bow.rotation.x =
        -0.045 + (ear.x < 0 ? 0.72 : 0.17) * ear.x + 0.042 * sin(time * 4.7 + i)
      bow.position.set(
        s * (0.916 + 0.09 * down) + 0.124 * ear.z,
        0.303 + 0.123 * abs(ear.z) - 0.229 * Math.min(0, ear.x),
        0.468 - (ear.x < 0 ? 0.48 : 0.22) * ear.x,
      )
    })
  }
}
