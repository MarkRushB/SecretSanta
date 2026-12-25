import { T, group, mesh, V, pi } from './shapes.js'
import { undercoat, brush } from './fluff.js'
import atlas from './dora-uv.webp'

const { sin, cos, abs, exp, sqrt, hypot } = Math
const smooth = T.MathUtils.smoothstep
const gaussian = (x, y) => exp(-x * x - y * y)
export const tex = new T.TextureLoader().load(atlas)
tex.colorSpace = T.SRGBColorSpace
tex.anisotropy = 4

// The charts contain the photographed diffuse colour and some natural shading.
// Soft diffuse, edge and specular lights retain the tonal detail in the white fur.
export const surface = new T.ShaderMaterial({
  uniforms: { chart: { value: tex } },
  side: T.DoubleSide,
  vertexShader: `
   varying vec2 vUv; varying vec3 N,view; varying float tint;
   attribute float shade; varying vec3 objectP;
   void main(){
    objectP=position; vUv=uv; N=normalMatrix*normal;
    vec4 mv=modelViewMatrix*vec4(position,1.);
    view=-mv.xyz; tint=shade;
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader: `
   varying vec2 vUv; varying vec3 N,view; varying float tint;
   uniform sampler2D chart; varying vec3 objectP;
   void main(){
     vec3 n=normalize(N),v=normalize(view);
     vec3 base=texture2D(chart,vUv).rgb;
     if(vUv.x<.66665){
       vec3 fluff=texture2D(chart,vec2(.913+.067*objectP.x,.5+.455*objectP.y)).rgb;
       base=mix(fluff,base,smoothstep(-.22,.17,objectP.z));
     }
     vec3 key=normalize(vec3(-.5,.85,.8));
     float k=dot(n,key);
     float r=pow(max(0.,dot(n,normalize(vec3(.86,.85,-.53)))),2.);
     float edge=pow(1.-max(0.,dot(n,v)),3.);
     vec3 light=vec3(.79,.81,.9)+vec3(.29,.252,.191)*k+vec3(.36,.235,.122)*r;
     vec2 xy=(vUv*vec2(3.,2.)-1.);
     float eyes=1.-smoothstep(.067,.129,length((vec2(abs(xy.x),xy.y)-vec2(.405,.22))*vec2(1.,1.02)));
     float nose=1.-smoothstep(.145,.212,length(xy-vec2(.02,-.16)));
     float shine=max(0.,dot(n,normalize(v+key)));
     float wet=.15*eyes*pow(shine,186.)+.063*nose*pow(shine,41.);
     vec2 pupil=xy-vec2(xy.x>0.?.394:-.414,.22);
     vec2 offset=pupil-vec2(-.028,.025);
     float dotLight=1.-smoothstep(.008,.025,length(offset));
     float bounce=1.-smoothstep(.004,.011,length(pupil-vec2(.026,-.026)));
     base*=1.-.21*eyes;
     wet+=eyes*(dotLight*(xy.x>0.?.74:.29)+.41*bounce);
     vec3 col=base*light*tint+vec3(.93,.91,1.)*wet+edge*vec3(.073,.055,.05);
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`,
})
function patch(parent, p, n, uv, shade, index) {
  const geom = new T.BufferGeometry()
  for (const [name, ar, size] of [
    ['position', p, 3],
    ['normal', n, 3],
    ['uv', uv, 2],
    ['shade', shade, 1],
  ])
    geom.setAttribute(name, new T.Float32BufferAttribute(ar, size))
  geom.setIndex(index)
  if (!n.length) {
    geom.deleteAttribute('normal')
    geom.computeVertexNormals()
  }
  return mesh(parent, geom, surface)
}

// x and y are in head-radius units. The bridge, brow, orbital sockets, muzzle,
// nostrils and jaw are continuous surfaces so the profile also works in flight.
function face(x, y, base) {
  const u = abs(x)
  const brow = 0.055 * gaussian((u - 0.42) / 0.292, (y - 0.406) / 0.152)
  const socket = -0.098 * gaussian((u - 0.41) / 0.213, (y - 0.22) / 0.145)
  const ex = x < 0 ? -0.414 : 0.394
  const globe = 0.092 * gaussian((x - ex) / 0.112, (y - 0.22) / 0.111)
  const muzzle = 0.377 * exp(-((x / 0.652) ** 4) - ((y + 0.366) / 0.464) ** 4)
  const bridge = 0.157 * gaussian(x / 0.274, (y - 0.044) / 0.303)
  const cheeks = 0.113 * gaussian((u - 0.294) / 0.298, (y + 0.45) / 0.225)
  const noseX = x - 0.021,
    noseY = y + 0.16
  const nostril =
    0.064 * gaussian((abs(noseX) - 0.106) / 0.036, (noseY - 0.012) / 0.042)
  const nose =
    0.18 *
      (1 -
        smooth(
          hypot(noseX / (0.22 + 0.192 * noseY), noseY / 0.205),
          0.56,
          1.15,
        )) -
    nostril
  const chin = 0.211 * gaussian(x / 0.529, (y + 0.694) / 0.264)
  const mouth = -0.057 * gaussian((x - 0.045) / 0.194, (y + 0.531) / 0.054)
  return (
    base +
    brow +
    socket +
    globe +
    bridge +
    muzzle +
    cheeks +
    nose +
    chin +
    mouth
  )
}
const width = (y) =>
  (0.898 - 0.065 * y + 0.079 * gaussian(0, (y + 0.58) / 0.31)) *
  sqrt(Math.max(0, 1 - y * y))
export function frontZ(x, y) {
  const q = x / width(y)
  return face(x, y, 0.891 * sqrt(Math.max(0, (1 - y * y) * (1 - q * q))))
}
function sample(angle, y, side) {
  const a = sin(angle),
    b = cos(angle),
    r = sqrt(Math.max(0, 1 - y * y))
  const ripple = 0.0065 * sin(9 * angle + 11 * y) * cos(17 * y + sin(angle * 6))
  if (side) {
    const wave = sin(9 * angle + 1.24 * sin(y * 7) + side * y * 3)
    const scales =
      1 +
      (0.03 + 0.07 * smooth(-y, -0.48, 0.8)) * wave +
      0.019 * cos(angle * 14 - y * 13)
    const x =
      side * (0.138 - 0.096 * y + 0.027 * sin(7 * y)) +
      a * 0.358 * r * (1 - 0.24 * y) * scales
    const z = 0.333 * r * b * scales + 0.036 * cos(y * 7) + 0.073
    const uv = [
      (1440 + side * 80 + a * 73 + 3 * cos(y * 7)) / 1920,
      0.5 + 0.48 * y,
    ]
    return [
      V(x, 0.878 * y - 0.704 + ripple, z),
      uv,
      (side > 0 ? 1.03 : 1.07) + 0.105 * wave,
    ]
  }
  const x = width(y) * a
  const base = 0.891 * r * b
  const z = base + (face(x, y, base) - base) * smooth(b, 0.02, 0.58)
  const s = ripple * (1 - smooth(b, 0.28, 0.84))
  const pos = undercoat(V(x + s * a, y, z + s * b))
  // Wrap the unseen part of the skull with the outer coat, away from the face.
  const tx = b >= 0 ? x : Math.sign(x) * Math.min(0.967, abs(x) + 0.97 * -b)
  return [pos, [(tx + 1) / 3, (y + 1) * 0.5], 0.88 + 0.12 * smooth(b, 0, 0.56)]
}
function skin(root, side) {
  const cols = side ? 78 : 224,
    rows = side ? 66 : 134
  const p = [],
    uv = [],
    indices = [],
    shade = []
  for (let i = 0; i <= rows; i++) {
    const y = -cos((pi * i) / rows)
    for (let j = 0; j <= cols; j++) {
      const a = ((2 * j) / cols - 1) * pi
      const [v, st, c] = sample(a, y, side)
      p.push(...v.toArray())
      uv.push(...st)
      shade.push(c)
      const k = i * (cols + 1) + j
      if (i && j)
        indices.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1)
    }
  }
  const m = patch(root, p, [], uv, shade, indices)
  m.userData.portrait = true
  const hair = [],
    ns = [],
    coords = [],
    shades = [],
    idx = []
  let seed = 476 + side
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const count = side ? 2300 : 4700
  for (let i = 0; i < count; i++) {
    const theta = 2 * pi * rand() - pi,
      y = rand() * 1.992 - 0.996
    const [pt, st, c] = sample(theta, y, side)
    const x = pt.x
    if (!side) {
      if (cos(theta) > 0.2 && hypot(abs(x) - 0.407, y - 0.22) < 0.153) continue
      if (
        cos(theta) > 0.4 &&
        hypot((x - 0.02) / 0.241, (y + 0.16) / 0.21) < 1.03
      )
        continue
      if (Math.abs(x) < 0.21 && Math.abs(y + 0.49) < 0.11) continue
    }
    const n = sample(theta + 0.003, y, side)[0]
      .sub(pt)
      .cross(sample(theta, y + 0.002, side)[0].sub(pt))
      .normalize()
    const dir = V(
      side ? 0.24 * sin(y * 9 + side) : x * 0.86,
      side ? -1 : y > 0.39 ? 0.68 : -0.69,
      -0.29,
    )
    dir.addScaledVector(n, -dir.dot(n)).normalize()
    const cross = dir.clone().cross(n).normalize()
    dir.addScaledVector(cross, 0.63 * (rand() - 0.5)).normalize()
    const size = side ? 0.114 + rand() * 0.115 : 0.043 + rand() * 0.081
    const w = (0.45 + rand()) * (side ? 0.0054 : 0.0049)
    const value = c * (0.82 + rand() * 0.31),
      phase = theta * 5 + y * 13
    const seg = side ? 5 : 3
    for (let j = 0; j <= seg; j++) {
      const u = j / seg
      const v = pt.clone().addScaledVector(dir, u * size)
      v.addScaledVector(n, -0.005 + size * u * (0.73 - 0.49 * u))
      v.addScaledVector(
        cross,
        (side ? 0.024 : 0.007) * (sin(phase + u * 5.6) - sin(phase)),
      )
      const k = shades.length
      for (const sign of [-1, 1]) {
        const t = v.clone().addScaledVector(cross, sign * w * (1 - u * u))
        hair.push(t.x, t.y, t.z)
        ns.push(n.x, n.y, n.z)
        coords.push(...st)
        shades.push(value * (0.96 + 0.1 * u))
      }
      if (j) idx.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  const tufts = patch(root, hair, ns, coords, shades, idx)
  tufts.userData.soft = true
}
// Upper eyelids travel over the corneal curvature. Their colour comes from the brow.
function eyelid(head, side) {
  const nx = 30,
    ny = 10,
    cx = side < 0 ? -0.414 : 0.395
  const pos = [],
    uv = [],
    index = [],
    nor = [],
    sh = []
  for (let i = 0; i <= ny; i++)
    for (let j = 0; j <= nx; j++) {
      const x = cx + (j / nx - 0.5) * 0.31
      pos.push(x, 0.36, 0)
      nor.push(0, 0, 1)
      uv.push((x + 1) / 3, 0.5 + (0.404 - (i / ny) * 0.044) * 0.5)
      sh.push(1 - 0.41 * (i / ny) ** 6)
      const k = sh.length - 1
      if (i && j) index.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1)
    }
  const lid = patch(head, pos, nor, uv, sh, index)
  lid.frustumCulled = false
  lid.userData.soft = true
  const attr = lid.geometry.attributes.position
  return (blink) => {
    lid.visible = blink > 0.01
    if (!lid.visible) return
    for (let i = 0; i <= ny; i++)
      for (let j = 0; j <= nx; j++) {
        const k = i * (nx + 1) + j,
          x = attr.getX(k)
        const span = Math.sqrt(Math.max(0, 1 - ((2 * j) / nx - 1) ** 2))
        const y = 0.22 + span * (0.165 - (0.31 * blink * i) / ny)
        attr.setXYZ(k, x, y, frontZ(x, y) + 0.014)
      }
    attr.needsUpdate = true
  }
}
export function portrait(head) {
  skin(head, 0)
  const ears = [],
    blinkers = []
  for (const side of [-1, 1]) {
    const ear = group(head, side * 0.757, 0.409, 0.045)
    skin(ear, side)
    ears.push(ear)
    blinkers.push(eyelid(head, side))
  }
  return {
    ears,
    fluff: brush(head, sample),
    blink(t) {
      const v = Math.max(0, 1 - Math.abs(((t + 1.8) % 4.8) - 1) / 0.107)
      blinkers.forEach((fn) => fn(v))
    },
  }
}
