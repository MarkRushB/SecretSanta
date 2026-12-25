import { T, pi, group, present, shadow, batch, texture } from './shapes.js'
let seed = 1039
export const rand = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
export function winter(front) {
  const foreground = group(front)
  for (const [x, z, n, c, r] of [
    [-2.92, 0.48, 1.12, 1, -0.41],
    [-2.68, 1.57, 0.706, 2, 0.23],
    [2.16, 0.96, 1.12, 0, -0.34],
    [1.64, 1.81, 0.74, 1, 0.23],
    [3.12, 0.408, 0.832, 2, 0.3],
    [-3.88, -0.67, 1.04, 0, 0.36],
  ]) {
    present(foreground, x, 0, z, n, c, r)
    shadow(foreground, x, z, n * 3.03, n * 2.38, 0.93)
  }
  batch(foreground)
  const pile = group(front, 34, 0, 0),
    loose = []
  for (let j = 0; j < 3; j++) {
    for (let i = -5; i <= 5; i++) {
      const x = i * 1.152 + (rand() - 0.5) * 0.3,
        z = (j - 1) * 1.218
      if (!j || Math.abs(x) > 1.03) {
        const n = 0.78 + 0.56 * rand()
        const a = present(
          pile,
          x,
          0,
          z,
          n,
          Math.floor(rand() * 5),
          rand() * 1.24 - 0.62,
        )
        shadow(pile, x, z, 2.6, 2.4)
        if (j < 2 && Math.abs(x) > 1.35 && rand() < 0.75)
          present(
            pile,
            x,
            n * 1.01,
            z,
            0.64 + 0.39 * rand(),
            i * i + j + 1,
            rand(),
          )
        if (j === 1 && Math.abs(i) === 1) {
          front.attach(a)
          loose.push({ a, origin: a.position.clone(), sign: i })
        }
      }
    }
  }
  shadow(pile, 0, 0, 4, 3)
  batch(pile)
  const stars = [],
    flakes = []
  for (let i = 0; i < 2200; i++) {
    const a = rand() * pi * 2,
      h = rand() * 1.16
    stars.push(86 * Math.cos(a), 86 * h, 86 * Math.sin(a))
  }
  for (let i = 0; i < 1370; i++)
    flakes.push(rand() * 68 - 16, rand() * 21, rand() * 29 - 18)
  function dust(pts, size, alpha) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    const map = texture((ctx, s) => {
      ctx.fillStyle = 'white'
      ctx.beginPath()
      ctx.arc(s / 2, s / 2, s * 0.46, 0, 2 * pi)
      ctx.fill()
    })
    const cloud = new T.Points(
      geo,
      new T.PointsMaterial({
        color: 0xffffff,
        size,
        map,
        transparent: true,
        opacity: alpha,
        depthWrite: false,
        fog: false,
      }),
    )
    front.add(cloud)
    return cloud
  }
  const field = dust(stars, 0.31, 0.36),
    snowfall = dust(flakes, 0.061, 0.8)
  const sparkleMap = texture((ctx, s) => {
    ctx.translate(s / 2, s / 2)
    ctx.fillStyle = 'white'
    ctx.beginPath()
    ctx.moveTo(s * 0.5, 0)
    for (let j = 0; j < 4; j++) {
      ctx.quadraticCurveTo(s * 0.052, s * 0.052, 0, s * 0.5)
      ctx.rotate(pi / 2)
    }
    ctx.fill()
  })
  const sparkles = []
  for (let i = 0; i < 16; i++) {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        color: i % 2 ? 0xffedb0 : 0xe6f4ff,
        map: sparkleMap,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    )
    m.position.set(rand() * 79 - 33, rand() * 9 + 2.2, -13 - rand() * 8)
    front.add(m)
    sparkles.push(m)
  }
  return (t, camera, land) => {
    loose.forEach(({ a, origin, sign }) => {
      const u = Math.min(1, Math.max(0, land / 0.85))
      a.position.copy(origin)
      a.position.x += sign * 0.46 * u
      a.position.y += Math.sin(pi * u) * 1.53
      a.rotation.z = sign * Math.sin(pi * u) * 0.78
    })

    field.position.copy(camera.position)
    const pos = snowfall.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setY(
        i,
        (flakes[i * 3 + 1] + 21 - (((0.32 + (i % 5) * 0.085) * t) % 21)) % 21,
      )
      pos.setX(i, flakes[i * 3] + 0.26 * Math.sin(t * 0.8 + i))
    }
    pos.needsUpdate = true
    sparkles.forEach((s, i) =>
      s.scale.setScalar(
        (0.13 + 0.081 * (i % 4)) * (1 + 0.31 * Math.sin(t * 2 + i)),
      ),
    )
  }
}
