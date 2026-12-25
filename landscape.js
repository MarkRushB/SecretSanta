import { T, mesh, pi } from './shapes.js'

// Two ink plates in a common landscape coordinate system. All marks are
// generated once at load time. The shader moves the plates with the camera.
const ink = '#0b2030',
  night = '#112e41',
  sea = '#1f4d5b',
  blue = '#3d7180',
  lake = '#679399',
  ice = '#b8cbc2',
  paper = '#f5e7c7',
  warm = '#ffd384',
  red = '#ab392a'
const { sin, cos, abs, sqrt, pow } = Math
export function landscape() {
  let seed = 412819
  const rnd = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const jitter = (r) => (rnd() * 2 - 1) * r
  let ctx
  function plate() {
    const c = document.createElement('canvas')
    c.width = 3584
    c.height = 2240
    ctx = c.getContext('2d')
    ctx.scale(1.4, 1.4)
    ctx.translate(380, 500)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    return map
  }
  function poly(c, ...p) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.moveTo(p[0], p[1])
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1])
    ctx.closePath()
    ctx.fill()
  }
  function slash(c, x, y, u, v, w = 1) {
    const d = Math.hypot(u - x, v - y) || 1,
      dx = ((v - y) * w) / d,
      dy = ((x - u) * w) / d
    poly(c, x + dx * 0.4, y + dy * 0.4, x - dx * 0.46, y - dy * 0.46, u, v)
  }
  function circle(c, x, y, r) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * pi)
    ctx.fillStyle = c
    ctx.fill()
  }
  function rect(c, x, y, w, h) {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  function star(x, y, r, c = warm) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(jitter(0.18))
    for (let i = 0; i < 8; i++) {
      poly(c, -0.143 * r, 0, r * (i % 2 ? 0.48 : 1), 0, 0, 0.145 * r)
      ctx.rotate(pi / 4)
    }
    circle(paper, 0, 0, 0.18 * r)
    ctx.restore()
  }
  function cut(c, x1, y1, x2, y2, w = 1, n = 6) {
    let path = []
    for (let j = 0; j <= n; j++) {
      const t = j / n
      path.push(
        x1 + t * (x2 - x1) + jitter(w * 0.19),
        y1 + (y2 - y1) * t + jitter(w * 0.26),
      )
    }
    for (let j = 1; j < path.length / 2; j++) {
      let k = 2 * j
      slash(
        c,
        path[k - 2],
        path[k - 1],
        path[k],
        path[k + 1],
        w * (1.15 + rnd()),
      )
    }
  }
  // The sky is scraped with curved strokes radiating from a gilt moon.
  const sky = plate()
  // Coarse stock grain shared by the printed invitation and its buttons.
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 180
  const paperCtx = sheet.getContext('2d')
  const paperData = paperCtx.createImageData(180, 180)
  for (let i = 0; i < paperData.data.length; i += 4) {
    const noise = ((i * 781.34) % 37.12) + 26 * Math.sin(112.131 * i)
    paperData.data[i] = 78
    paperData.data[i + 1] = 40
    paperData.data[i + 2] = 19
    paperData.data[i + 3] = Math.max(0, noise * 0.54)
  }
  paperCtx.putImageData(paperData, 0, 0)
  document.documentElement.style.setProperty(
    '--paper',
    'url(' + sheet.toDataURL() + ')',
  )
  const mx = 985,
    my = 198
  const g = ctx.createLinearGradient(0, 0, 0, 550)
  for (const [p, c] of [
    [0, ink],
    [0.55, night],
    [0.87, blue],
    [1, ice],
  ])
    g.addColorStop(p, c)
  rect(g, -380, -500, 2560, 1600)
  ctx.save()
  ctx.translate(mx, my)
  for (let i = 0; i < 8900; i++) {
    const a = rnd() * 2 * pi,
      r = 104 + pow(rnd(), 1.36) * 1230
    ctx.globalAlpha = 0.08 + rnd() * 0.44
    ctx.strokeStyle = r < 188 && rnd() < 0.27 ? warm : r < 355 ? lake : blue
    ctx.lineWidth = 0.46 + rnd() * 0.99
    ctx.beginPath()
    ctx.arc(0, 0, r, a, a + (0.028 + rnd() * 0.098))
    ctx.stroke()
  }
  ctx.restore()
  for (let i = 0; i < 1010; i++) {
    let x = rnd() * 2560 - 380,
      y = rnd() * 1000 - 500
    if (Math.hypot(x - mx, y - my) < 126) continue
    circle(i % 4 ? ice : warm, x, y, 0.5 + rnd() ** 4 * 1.72)
  }
  for (const [x, y, r] of [
    [127, 234, 21],
    [253, 149, 7],
    [684, 90, 16],
    [763, 301, 10],
    [1159, 146, 11],
    [1424, 72, 13],
    [1554, 242, 22],
    [1674, 137, 9],
    [1213, 279, 7],
    [905, 51, 11],
    [808, 212, 8],
    [1232, 22, 6],
    [54, 355, 9],
    [365, 121, 5],
    [1592, 319, 7],
  ])
    star(x, y, r)
  for (let j = 0; j < 175; j++) {
    const a = (2 * pi * j) / 175,
      r = 123 + rnd() * 55
    slash(
      j % 3 ? lake : warm,
      mx + 107 * cos(a),
      my + 107 * sin(a),
      mx + r * cos(a),
      my + r * sin(a),
      j % 5 ? 1.55 : 2.6,
    )
  }
  circle(ink, mx, my, 105)
  circle(warm, mx, my, 101)
  circle('#ffe4aa', mx - 3, my - 2, 97)
  ctx.save()
  ctx.beginPath()
  ctx.arc(mx, my, 100, 0, 2 * pi)
  ctx.clip()
  for (let i = 0; i < 740; i++) {
    const x = mx + jitter(115),
      y = my + jitter(113)
    slash(
      i % 4 ? warm : paper,
      x,
      y,
      x + 5 + rnd() * 49,
      y + jitter(1.5),
      0.5 + rnd() * 1.5,
    )
  }
  ctx.restore()
  function cloud(x, y, w) {
    for (let i = 0; i < 45; i++) {
      const u = rnd(),
        v = sin(pi * u),
        dx = w * u
      const yy = y - 17 * v + rnd() * v * 23 + 4 * sin(11 * u)
      slash(
        i % 6 ? lake : paper,
        x + dx,
        yy,
        x + dx + (w - dx) * rnd() * 0.87,
        yy - 2,
        0.54 + 2 * rnd(),
      )
    }
  }
  cloud(645, 256, 319)
  cloud(1030, 185, 260)
  cloud(2, 300, 165)
  cloud(1357, 304, 380)
  // Uneven mountain ridges with snow facets cut into the shadow side.
  function mountain(x, y, width, base, c, hi) {
    const shape = [x - width, base]
    let count = 74
    const top = (u) =>
      y +
      (base - y) * Math.abs(u) ** 0.91 +
      (8 * sin(14 * u) + 6 * sin(28 * u) + 3 * sin(u * 86)) * (1 - Math.abs(u))
    for (let i = -count; i <= count; i++) {
      const u = i / count
      shape.push(x + u * width, top(u) + jitter(3))
    }
    poly(c, ...shape, x + width, base + 55, x - width, base + 55)
    ctx.save()
    ctx.clip()
    for (let i = 0; i < 365; i++) {
      const u = jitter(1),
        s = x + width * u,
        t = top(u) + jitter(6)
      const d = (base - t) * (0.16 + pow(rnd(), 2) * 0.56)
      slash(
        u < 0 ? hi : blue,
        s,
        t,
        s - d * (0.83 + 0.27 * sin(u * 9)) + jitter(8),
        t + d,
        2 + rnd() ** 3 * 16,
      )
    }
    for (let i = 0; i < 420; i++) {
      const u = jitter(1),
        s = x + width * u,
        t = top(u) + rnd() * (base - top(u))
      slash(
        i % 4 ? c : hi,
        s,
        t,
        s - 13 - rnd() * 25,
        t + 17 + rnd() * 26,
        1.35,
      )
    }
    ctx.restore()
  }
  for (let j = 0; j < 12; j++)
    mountain(-325 + j * 218, 308 + rnd() * 134, 318, 613, blue, ice)
  for (const [x, y, w] of [
    [65, 292, 404],
    [335, 386, 325],
    [738, 367, 312],
    [1098, 318, 365],
    [1170, 364, 351],
    [1533, 334, 374],
    [1725, 264, 369],
    [1934, 318, 392],
  ])
    mountain(x, y, w, 604, sea, lake)
  function hill(y, amp, phase, c, mark) {
    const h = (x) =>
      y + sin(x * 0.005 + phase) * amp + 9 * sin(x * 0.014 + phase)
    const pts = [-380, 1100]
    for (let x = -380; x <= 2180; x += 8) pts.push(x, h(x) + jitter(1.5))
    poly(c, ...pts, 2180, 1100)
    for (let i = 0; i < 1340; i++) {
      const x = rnd() * 2560 - 380,
        e = h(x),
        d = pow(rnd(), 2) * 110
      slash(
        mark,
        x,
        e + d,
        x + 8 + rnd() * 41,
        e + d + jitter(4) + amp * 0.12 * cos(x * 0.005 + phase),
        rnd() * 2.5,
      )
    }
    return h
  }
  function fir(x, y, H, c, detail = false) {
    const drift = jitter(0.054) * H,
      wide = 0.14 + rnd() * 0.109
    poly(c, x - H * 0.016, y, x + drift, y - H * 1.045, x + H * 0.013, y)
    const n = detail ? 29 : 15
    for (let j = 0; j < n; j++) {
      const t = 0.02 + (0.91 * j) / n,
        px = x + drift * (1 - t),
        py = y - H * (1 - t)
      for (const s of [-1, 1]) {
        const w = s * H * (0.012 + wide * t) * (0.57 + 0.55 * rnd())
        const a = H * (0.043 + 0.066 * rnd() + t * 0.058)
        const ex = px + w,
          ey = py + a
        poly(
          c,
          px - s * 0.013 * H,
          py - 0.04 * H,
          ex,
          ey,
          ex - 0.31 * w,
          ey - 0.048 * a,
          ex + 0.04 * w,
          ey + 0.13 * a,
          px,
          py + a * 0.76,
        )
        if (!detail) continue
        for (let k = 0; k < 7; k++) {
          const q = rnd(),
            xx = px + w * q,
            yy = py + a * q
          slash(
            c,
            xx,
            yy,
            xx + s * H * (0.008 + rnd() * 0.049),
            yy + H * 0.047 * rnd(),
            H * 0.022,
          )
        }
        if (j % 2 === 0 || rnd() > 0.77) {
          const xx = px + w * 0.21,
            yy = py + 0.16 * a
          poly(
            s < 0 ? ice : lake,
            xx,
            yy,
            ex,
            ey,
            ex - w * 0.18,
            ey - a * 0.08,
            px + w * 0.56,
            py + a * 0.64,
          )
          for (let k = 0; k < 4; k++) {
            const q = rnd()
            slash(
              s < 0 ? paper : ice,
              px + q * w,
              py + q * a,
              px + q * w + s * 0.032 * H,
              py + q * a + 0.017 * H,
              H * (0.003 + 0.007 * rnd()),
            )
          }
        }
      }
    }
  }
  for (let l = 0; l < 2; l++) {
    const ridge = hill(514 + l * 52, 21, 1 + l, l ? sea : blue, l ? night : sea)
    for (let x = -350; x < 2170; x += 3 + 8 * rnd())
      fir(x, ridge(x) + 7, 18 + rnd() ** 2 * (l ? 97 : 68), l ? sea : blue)
  }
  const town = plate()
  const snow = hill(626, 26, 0.7, ice, lake)
  function cabin(x, y, w, tower = false) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(w / 100, w / 100)
    const wall = rnd() > 0.45 ? red : night
    if (tower) {
      rect(ink, -18, -165, 38, 160)
      rect(red, -16, -161, 20, 113)
      poly(ink, -25, -155, 0, -259, 26, -155)
      poly(ice, -25, -155, 0, -259, -7, -172)
      rect(warm, -1, -270, 2, 17)
      rect(warm, -6, -266, 12, 1.6)
      rect(paper, -25, -157, 50, 3)
      for (let j = 0; j < 3; j++) rect(warm, -12 + j * 9, -147, 4, 19)
      circle(ink, -2, -107, 12)
      circle(warm, -2, -107, 9)
      cut(night, -2, -107, -2, -114, 1, 1)
      cut(ink, -2, -107, 4, -105, 1.5, 1)
    } else {
      rect(ink, 24, -84, 11, 32)
      rect(paper, 22, -84, 15, 3)
      for (let k = 0; k < 6; k++) {
        ctx.beginPath()
        ctx.moveTo(29 + k, -86)
        ctx.bezierCurveTo(
          25,
          -100 - k * 2,
          90,
          -92 - k * 2,
          86 + k * 6,
          -118 - k,
        )
        ctx.lineWidth = 0.9
        ctx.strokeStyle = ice
        ctx.stroke()
      }
    }
    poly(ink, -54, 1, -54, -45, -18, -89, 55, -42, 55, 0)
    poly(wall, -51, 0, -51, -42, -18, -83, 15, -41, 15, 0)
    for (let i = 0; i < 27; i++)
      slash(
        i % 3 ? ink : sea,
        -51,
        -41 + i * 1.55,
        17 + rnd() * 27,
        -41 + i * 1.55,
        1,
      )
    poly(ink, -64, -41, -17, -93, 24, -93, 65, -45, 14, -41, -17, -74)
    poly(ice, -17, -92, 24, -92, 64, -46, 19, -46)
    for (let j = 0; j < 26; j++) {
      const u = rnd()
      slash(
        j % 4 ? paper : lake,
        24 - u * 40,
        -92,
        62 - 40 * u,
        -47,
        1 + rnd() * 3,
      )
    }
    poly(paper, -63, -44, -18, -94, 22, -46, 15, -45, -18, -83, -57, -42)
    poly(paper, 14, -48, 66, -49, 63, -44, 15, -42)
    circle(warm, -18, -57, 5)
    for (const xx of [-43, -25, -7, 23, 39]) {
      rect(ink, xx - 2, -33, 14, 21)
      rect(warm, xx, -31, 10, 16)
      rect(red, xx + 4, -31, 1.4, 16)
      rect(ink, xx, -24, 10, 1.2)
      slash(paper, xx - 3, -14, xx + 15, -15, 3)
    }
    slash(ink, -64, 3, 106, -2, 11)
    slash(paper, -74, 5, 56, 0, 12)
    ctx.restore()
  }
  for (let x = -270; x < 2190; x += 49 + rnd() * 60) {
    for (let j = 0; j < 3; j++)
      fir(x + jitter(67), snow(x), 70 + rnd() * 69, night)
    cabin(x, snow(x) + rnd() * 16, 43 + rnd() * 53)
  }
  for (const [x, w, tower] of [
    [232, 97],
    [751, 87],
    [900, 96, true],
    [1006, 95],
    [1111, 77],
    [1571, 108],
    [1731, 92, true],
  ])
    cabin(x, snow(x) + 30, w, tower)
  const field = hill(700, 29, 2, '#e6dfc7', '#91aca8')
  for (let i = 0; i < 2500; i++) {
    const x = rnd() * 2560 - 380,
      y = field(x) + rnd() * 424
    slash(
      i % 4 ? ice : lake,
      x,
      y,
      x + 5 + 82 * pow(rnd(), 2),
      y - 3 + jitter(3),
      0.5 + 2 * rnd(),
    )
  }
  for (const [x, y, h] of [
    [57, 761, 492],
    [208, 714, 328],
    [268, 710, 177],
    [805, 702, 203],
    [757, 693, 264],
    [1055, 676, 174],
    [1667, 702, 340],
    [1781, 758, 571],
    [1550, 660, 195],
    [1840, 732, 458],
    [125, 738, 428],
    [1704, 764, 481],
    [11, 831, 603],
    [-104, 717, 417],
    [1946, 755, 503],
  ]) {
    slash(sea, x - 30, y, x + 236, y - 13, 13)
    fir(x, y, h, ink, true)
    for (let j = 0; j < 17; j++)
      slash(
        j % 3 ? ice : paper,
        x - 45 + rnd() * 45,
        y + jitter(8),
        x + 76 * rnd(),
        y - 6 + jitter(10),
        2 + rnd() * 4,
      )
  }
  // Irregular wind-swept snow shadows.
  for (let i = 0; i < 430; i++) {
    const x = 1000 + rnd() * 650,
      y = 820 + jitter(33)
    slash(
      i % 3 ? lake : blue,
      x,
      y,
      x + 15 + rnd() * 134,
      y + jitter(7),
      0.6 + rnd() * 2.6,
    )
  }
  // Foreground needles, berry clusters and carved veins at the foot of the print.
  const corner = document.createElement('canvas')
  corner.width = 880
  corner.height = 544
  ctx = corner.getContext('2d')
  ctx.scale(2, 2)
  ctx.translate(0, 272)
  function twig(x, y, length, angle) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    slash(ink, 0, 0, length, 0, 11)
    for (let i = 0; i < length; i += 2.3) {
      for (const sign of [1, -1]) {
        const h = (24 + rnd() * 34) * (1 - (0.4 * i) / length)
        const dx = 14 + rnd() * 39
        const ex = i + dx,
          ey = sign * h
        poly(
          ink,
          i,
          -sign * 4,
          ex,
          ey,
          i + dx * 0.52,
          ey * 0.34,
          i + 11,
          sign * 1.4,
        )
        slash(
          rnd() < 0.43 ? blue : sea,
          i + dx * 0.17,
          sign * h * 0.13,
          ex,
          ey,
          1.6 + rnd() * 3,
        )
        if (rnd() < 0.33) slash(ice, ex, ey, i + dx * 0.57, ey * 0.55, 1.4)
      }
    }
    slash(sea, 0, 1, length, 0, 4)
    ctx.restore()
  }
  function holly(x, y, angle) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (let s of [-1, 1]) {
      if (s === 1) {
        ctx.lineTo(0, 0)
      }
      ctx.quadraticCurveTo(35, 3 * s, 38, 25 * s)
      ctx.quadraticCurveTo(58, 10 * s, 80, 21 * s)
      ctx.quadraticCurveTo(86, 6 * s, 118, 0)
      ctx.lineTo(0, 0)
    }
    ctx.fillStyle = night
    ctx.fill()
    slash(lake, 10, 0, 118, 0, 3)
    for (let k = 0; k < 16; k++) {
      const dx = 10 + 4.7 * k
      for (let sign of [-1, 1])
        slash(
          k % 4 ? sea : blue,
          dx,
          0,
          dx + 21,
          sign * (13 + 5 * sin(0.18 * dx)),
          3,
        )
    }
    ctx.restore()
  }
  function berry(x, y, r) {
    circle(ink, x, y, r + 1)
    circle('#a82816', x, y, r)
    circle('#db4928', x - 1, y - 2, r * 0.8)
    circle(paper, x - 2, y - r * 0.52, r * 0.18)
    slash(ink, x + 1, y + r * 0.8, x + r * 0.94, y + r * 0.13, 1.8)
  }
  twig(-18, 15, 226, -1.16)
  twig(-17, -9, 207, -0.65)
  twig(-10, 11, 317, -0.196)
  holly(44, -13, -1.02)
  holly(60, -28, -0.45)
  holly(30, -5, -0.16)
  for (let pt of [
    [71, -44, 11],
    [91, -55, 12],
    [94, -32, 9],
    [57, -27, 9],
    [163, -37, 8],
    [181, -31, 7],
    [177, -51, 9],
  ])
    berry(...pt)
  const trim = new T.CanvasTexture(corner)
  trim.colorSpace = T.SRGBColorSpace
  const scene = new T.Scene()
  const uniforms = {
    branches: { value: trim },
    frame: { value: new T.Vector2() },
    shift: { value: new T.Vector2() },
    ratio: { value: 1 },
    sky: { value: sky },
    town: { value: town },
    zoom: { value: 1 },
    origin: { value: new T.Vector2() },
    size: { value: new T.Vector2() },
    travel: { value: new T.Vector2() },
    tilt: { value: 0 },
  }
  mesh(
    scene,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader:
        'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
    varying vec2 v;
    uniform sampler2D sky,town,branches;
    uniform vec2 frame;
    uniform float zoom,tilt,ratio;uniform vec2 shift;
    uniform vec2 origin,size,travel;
    vec2 coords(vec2 point){
      return vec2((point.x+380.)/2560.,(1100.-point.y)/1600.);
    }
    void main(){
      vec2 p=(vec2(v.x,1.-v.y)-.5)*size;
      p=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p;
      vec2 front=origin+travel+p*zoom;
      vec2 far=origin+.61*travel+p*(.6+.4*zoom);
      far+=shift;
      far.x=985.+(far.x-985.)*ratio;
      if(far.x>2177.)far.x=4354.-far.x;
      if(front.x>2177.)front.x=4354.-front.x;
      if(front.y>1070.)front.y=1070.-mod(front.y-1070.,145.);
      vec3 skyTone=texture2D(sky,coords(far)).rgb;
      vec4 houses=texture2D(town,coords(front));
      vec3 col=mix(skyTone,houses.rgb,houses.a);
      vec2 q=vec2(min(v.x,1.-v.x)*frame.x,v.y)/vec2(.462,.285);
      q.y+=frame.y;
      if(v.x>.5)q*=vec2(1.54,1.81);
      if(q.x<1.&&q.y<1.){
       vec4 bough=texture2D(branches,q);
       col=mix(col,bough.rgb,bough.a);
      }
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  return {
    scene,
    position(aspect, focus, f, roll) {
      const mobile = aspect < 0.97,
        width = mobile ? Math.min(1230, aspect * 1530) : 1800
      const height = mobile ? width / aspect : 1000
      const u = uniforms
      u.size.value.set(width, height)
      u.ratio.value = mobile ? 1 : Math.min(1.4, Math.max(0.65, aspect / 1.8))
      u.origin.value.set(
        mobile ? 985 + width * 0.261 : 900,
        mobile ? 430 + height * 0.19 : 500,
      )
      const rise =
        f < 0
          ? 0
          : f <= 0.65
            ? T.MathUtils.smoothstep(f, 0, 0.77)
            : f < 2.73
              ? 1
              : 1 - T.MathUtils.smoothstep(f, 2.73, 3.44)
      const pan =
        f < 0 ? 0 : f < 2.73 ? Math.min(f, 0.92) : Math.max(0, 3.43 - f)
      u.travel.value.set(
        (mobile ? 0 : 302) * focus + pan * 115,
        (mobile ? -height * 0.06 : 114) * focus - 487 * rise,
      )
      u.shift.value.set(mobile ? 0 : 161 * focus, mobile ? 0 : -80 * focus)
      u.zoom.value = 1 + 0.085 * focus + 0.17 * rise
      u.tilt.value = roll * 0.69
      u.frame.value.set(aspect, mobile ? 1.1 : 0.4 * focus + 1.1 * rise)
    },
  }
}
