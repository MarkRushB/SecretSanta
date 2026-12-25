import { finery } from './bows.js'
import { portrait } from './portrait.js'
import { coat } from './coat.js'
import {
  T,
  group,
  mesh,
  oval,
  box,
  cyl,
  ring,
  lathe,
  star,
  pi,
  texture,
  paint,
  flat,
  gold,
  red,
  wine,
  cream,
  shadow,
  present,
  V,
} from './shapes.js'
const choc = paint(0x371c27, 0.06),
  white = paint(0xfff9ed, 0.06),
  ink = paint(0x171426, 0.18)
const glass = new T.MeshPhongMaterial({
  map: texture((ctx, s) => {
    const gr = ctx.createLinearGradient(0, 0, 0, s)
    for (const [stop, col] of [
      [0, '#84caff'],
      [0.27, '#2c4978'],
      [0.5, '#151939'],
      [0.72, '#0c1027'],
      [1, '#45508b'],
    ])
      gr.addColorStop(stop, col)
    ctx.fillStyle = gr
    ctx.fillRect(0, 0, s, s)
  }, 256),
  shininess: 80,
  specular: 0x555468,
})
export function pup(parent) {
  const rig = group(parent),
    head = group(rig),
    body = group(rig, 0, -0.92, -0.1)
  coat(rig, [0, -0.77, 0.12], [0.61, 0.48, 0.565], 'body', 580)
  const tail = group(body, 0, -1.11, -0.415)
  coat(tail, [0, -0.16, -0.212], [0.143, 0.19, 0.32], 'body', 400).rotation.x =
    -0.51
  coat(
    tail,
    [0, -0.19, -0.533],
    [0.169, 0.188, 0.267],
    'body',
    440,
  ).rotation.x = 0.4
  coat(body, [0, -0.52, 0], [0.74, 0.975, 0.685], 'body', 2050)

  for (const side of [-1, 1]) {
    coat(body, [side * 0.435, -1.141, 0.105], [0.356, 0.49, 0.433], 'body', 680)
    coat(body, [side * 0.477, -1.385, 0.422], [0.291, 0.299, 0.357], 'paw', 550)
  }
  const collar = group(rig, 0, -0.884, 0)
  const persimmon = paint(0xf1829f, 0.075)
  oval(collar, 0xffc1d0, 0, 0, 0, 0.727, 0.157, 0.723)
  const scarf = group(collar, -0.6, -0.02, 0.09)
  for (let i = 0; i < 2; i++) {
    const end = group(scarf)
    end.rotation.z = i ? 0.22 : -0.34
    box(
      end,
      i ? persimmon : paint(0xe44366),
      -0.637,
      0,
      0,
      1.39,
      0.222,
      0.094,
      0.036,
    )
    for (let k = 0; k < 2; k++)
      box(end, cream, -1.06 - k * 0.116, 0, 0, 0.057, 0.226, 0.104, 0.018)
  }
  const bow = group(collar, 0, -0.141, 0.807)
  bow.scale.setScalar(0.79)
  for (const s of [-1, 1]) {
    const lobe = group(bow)
    lobe.rotation.z = s * 0.122
    const ribbon = new T.SphereGeometry(1, 54, 44)
    const p = ribbon.attributes.position,
      cols = []
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k),
        y = p.getY(k),
        z = p.getZ(k)
      const a = (x + 1) * 0.5
      p.setXYZ(
        k,
        s * 0.469 * a,
        Math.sign(y) * Math.pow(Math.abs(y), 0.58) * (0.076 + 0.155 * a),
        z * 0.088 +
          Math.sin(a * Math.PI) * 0.025 -
          0.024 * Math.cos(y * 6.7) * (1 - a),
      )
      const stripe = Math.abs(y - 0.071 * Math.sin(x * 4))
      const color = new T.Color(stripe > 0.49 ? 0xe83850 : 0xc71937)
      cols.push(color.r, color.g, color.b)
    }
    ribbon.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
    ribbon.computeVertexNormals()
    const fabric = new T.MeshPhongMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      specular: 0x271416,
      shininess: 26,
    })
    mesh(lobe, ribbon, fabric)
    for (const [a, b] of [
      [0.145, 0.02],
      [0.241, 0.04],
      [0.28, -0.036],
      [0.337, 0.019],
      [0.395, -0.011],
      [0.19, -0.034],
    ]) {
      oval(lobe, cream, s * a, b, 0.087, 0.011, 0.011, 0.012, 10)
    }
  }
  oval(bow, gold, 0, 0, 0.071, 0.113, 0.11, 0.098)
  oval(bow, red, 0, -0.018, 0.165, 0.044, 0.034, 0.01, 16)
  for (const s of [-1, 0, 1])
    oval(
      bow,
      red,
      s * 0.041,
      0.038 - Math.abs(s) * 0.013,
      0.162,
      0.014,
      0.02,
      0.013,
      12,
    )
  const { ears, blink, fluff } = portrait(head)
  const style = finery(head, body, ears)
  const paws = [],
    arms = []
  for (const side of [-1, 1]) {
    const paw = group(rig)
    paws.push(paw)
    const arm = group(rig)
    arms.push(arm)
    coat(arm, [0, 0, 0], [0.204, 1, 0.205], 'arm', 760)
    coat(paw, [0, 0, 0], [0.27, 0.292, 0.265], 'paw', 1150)
    for (let j = -1; j <= 1; j++)
      coat(paw, [j * 0.116, -0.128, 0.095], [0.126, 0.148, 0.153], 'paw', 85)
  }
  const mouth = group(head, 0.033, -0.513, 1.188)
  const smile = oval(
    mouth,
    paint(0x311821, 0.018),
    0,
    -0.047,
    0.034,
    0.24,
    0.106,
    0.115,
  )
  smile.geometry = smile.geometry.clone()
  const lip = smile.geometry.attributes.position
  for (let i = 0; i < lip.count; i++) {
    const x = lip.getX(i),
      y = lip.getY(i)
    lip.setY(
      i,
      y * (1 - 0.29 * x * x) +
        1.08 * x * x -
        0.26 * Math.exp(-((Math.abs(x) - 0.49) ** 2) / 0.06),
    )
    lip.setZ(i, lip.getZ(i) - 0.23 * x * x)
  }
  smile.geometry.computeVertexNormals()
  smile.rotation.x = 0.16
  const tongueGeo = new T.SphereGeometry(1, 54, 46)
  const tPos = tongueGeo.attributes.position,
    tones = []
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i),
      y = tPos.getY(i),
      z = tPos.getZ(i)
    const u = (1 - y) / 2
    const groove =
      Math.exp(-x * x * 129) * T.MathUtils.smoothstep(y, -0.71, 0.65)
    const tip = 1 - Math.exp(-u * 6)
    const thickness = 0.049 * z - 0.015 * groove
    tPos.setXYZ(
      i,
      0.159 * x * (1 + 0.092 * y) + 0.018 * u * u,
      -0.322 * u - 0.026 + 0.057 * tip,
      0.179 * tip - 0.028 + thickness + 0.016 * Math.sin(3 * u),
    )
    const col = new T.Color(0xf88b9f).lerp(
      new T.Color(0x58182f),
      0.26 * groove + 0.85 * Math.max(0, 1 - u * 1.34),
    )
    col.multiplyScalar(0.97 + 0.023 * Math.sin(i * 372.8))
    tones.push(col.r, col.g, col.b)
  }
  tongueGeo.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  tongueGeo.computeVertexNormals()
  const tongue = mesh(
    mouth,
    tongueGeo,
    new T.MeshPhongMaterial({
      vertexColors: true,
      specular: 0x331822,
      shininess: 26,
    }),
    0,
    0,
    0.019,
  )
  const goggles = group(head, 0, 0, 0)
  const frame = group(goggles)
  oval(frame, 0x452235, 0, 0, 0, 1.094, 0.109, 1.004)
  box(frame, gold, 0, 0.005, 1.055, 0.479, 0.084, 0.108)
  const glint = flat(0xcdeaff),
    lenses = []
  for (const side of [-1, 1]) {
    const lens = group(frame, side * 0.457, 0, 0.975)
    lenses.push(lens)
    lens.rotation.y = side * 0.306
    oval(lens, choc, 0, 0, 0, 0.469, 0.434, 0.144)
    oval(lens, gold, 0, 0, 0.054, 0.451, 0.409, 0.131)
    oval(lens, ink, 0, 0, 0.095, 0.404, 0.354, 0.124)
    const g = mesh(lens, new T.SphereGeometry(1, 40, 28), glass, 0, 0, 0.121)
    g.scale.set(0.368, 0.331, 0.113)
    oval(
      lens,
      glint,
      -0.147,
      0.134,
      0.214,
      0.106,
      0.041,
      0.013,
      24,
    ).rotation.z = 0.61
    oval(lens, glint, -0.016, 0.196, 0.215, 0.037, 0.029, 0.012, 16)
    box(lens, gold, side * 0.451, 0, -0.052, 0.104, 0.135, 0.139, 0.03)
  }
  function expression(time, down, joy) {
    blink(time)
    style(time, down)
    goggles.visible = down > 0.01
    goggles.scale.setScalar(T.MathUtils.smoothstep(down, 0, 0.35))
    goggles.rotation.x = -1.45 + 1.347 * down
    goggles.position.y = 0.032 + 0.31 * (1 - down)
    frame.position.z = 0.042 + 0.25 * Math.sin(down * pi)
    for (const lens of lenses) lens.scale.setScalar(0.79 + 0.12 * down)
    const show = T.MathUtils.smoothstep(joy, 0.54, 0.92)
    mouth.visible = show > 0.045
    mouth.scale.set(0.71 + 0.29 * show, show, 0.89 + 0.11 * show)
    tongue.scale.y = 1 + 0.065 * Math.sin(time * 7.5)
    tongue.rotation.x = 0.035 + 0.07 * Math.cos(time * 4.1)
  }

  const prize = present(rig, 0, -1.91, 0.94, 1.11, 0, -0.1)
  return {
    rig,
    tail,
    head,
    body,
    collar,
    ears,
    paws,
    arms,
    tongue,
    scarf,
    prize,
    expression,
    fluff,
  }
}
export function launcher(parent) {
  const rig = group(parent, -0.87, 1.07, 0),
    tube = group(rig)
  const aim = V(0.691, 0.66, 0.33).normalize()
  tube.quaternion.setFromUnitVectors(V(0, 1, 0), aim)
  const barrel = group(tube)
  lathe(barrel, red, [
    [0, -1.05],
    [0.48, -0.98],
    [0.794, -0.77],
    [0.98, -0.45],
    [1.07, 0.03],
    [1.062, 0.43],
    [0.987, 1.22],
    [1.013, 1.82],
    [1.093, 2.34],
    [0.945, 2.36],
    [0.93, 1.7],
    [0, 1.7],
  ])
  cyl(barrel, 0x401d38, 0, 2.31, 0, 0.972, 0.96, 0.06)
  for (const [y, r, t, c] of [
    [-0.54, 0.955, 0.074, gold],
    [0.55, 1.05, 0.047, wine],
    [0.625, 1.04, 0.039, gold],
    [1.927, 1.06, 0.058, gold],
    [2.033, 1.09, 0.075, wine],
    [2.175, 1.1, 0.118, gold],
    [2.354, 1.107, 0.128, gold],
  ]) {
    ring(barrel, c, 0, y, 0, r, t).rotation.x = pi / 2
  }
  lathe(barrel, gold, [
    [1.202, 2.16],
    [1.22, 2.225],
    [1.231, 2.354],
  ])
  cyl(barrel, 0x451832, 0, 2.38, 0, 0.996, 0.996, 0.044)
  const badge = group(barrel, 0, 1.427, 0)
  badge.scale.set(0.829, 0.829, 1)
  badge.rotation.y = -0.36
  const enamel = paint(0x0b2e39, 0.08)
  cyl(badge, gold, 0, 0, 0.997, 0.504, 0.504, 0.087, 56).rotation.x = pi / 2
  cyl(badge, enamel, 0, 0, 1.044, 0.449, 0.449, 0.025, 56).rotation.x = pi / 2
  ring(badge, gold, 0, 0, 1.06, 0.406, 0.009)
  for (let j = 0; j < 8; j++) {
    const ray = group(badge, 0, 0, 1.066)
    ray.rotation.z = (j * pi) / 4 - 0.15
    const len = j % 2 ? 0.238 : 0.38
    const s = new T.Shape()
    s.moveTo(-0.076, 0.078)
    s.lineTo(0, len)
    s.lineTo(0.076, 0.078)
    s.lineTo(0, 0)
    mesh(
      ray,
      new T.ShapeGeometry(s),
      new T.MeshBasicMaterial({
        color: j % 2 ? 0xe8a948 : 0xffde91,
        side: T.DoubleSide,
      }),
    )
    oval(ray, gold, 0, 0.31, 0.004, 0.013, 0.013, 0.01, 8)
  }
  oval(badge, red, 0, 0, 1.071, 0.085, 0.085, 0.019, 24)
  for (const s of [-1, 1]) {
    const a = group(barrel, 0, 1.31, 0)
    a.rotation.y = -0.36 + s * 0.723
    star(a, gold, 0, 0, 0.987, 0.155)
  }
  const wood = paint(0x412038, 0.064)
  for (const s of [-1, 1]) {
    const wheel = group(rig, 0, -0.09, s * 0.93)
    wheel.rotation.y = s == 1 ? -0.19 : pi - 0.19
    const disc = (c, r, d, z) => {
      cyl(wheel, c, 0, 0, z, r, r, d, 56).rotation.x = pi / 2
    }
    disc(wood, 0.974, 0.446, 0)
    ring(wheel, wood, 0, 0, 0.134, 0.856, 0.117)
    disc(wine, 0.805, 0.108, 0.214)
    ring(wheel, gold, 0, 0, 0.269, 0.758, 0.046)
    disc(0x901832, 0.666, 0.034, 0.265)
    for (let i = 0; i < 8; i++) {
      const spoke = group(wheel)
      spoke.rotation.z = (i * pi) / 4
      box(spoke, red, 0, 0.443, 0.297, 0.149, 0.52, 0.078, 0.035)
      oval(spoke, gold, 0, 0.635, 0.339, 0.045, 0.045, 0.033, 12)
    }
    disc(wood, 0.38, 0.131, 0.339)
    disc(gold, 0.29, 0.171, 0.368)
    oval(wheel, gold, 0, 0, 0.442, 0.248, 0.248, 0.106)
    shadow(parent, -0.87, s * 0.93, 3, 1.1, 0.87)
  }
  shadow(parent, -0.565, 0, 6, 3.6, 0.61)
  const muzzle = V(0, 2.36, 0)
    .applyQuaternion(tube.quaternion)
    .add(rig.position)
  return { rig, tube, barrel, aim, muzzle }
}
