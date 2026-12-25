import { T, V, mesh, pi } from './shapes.js'
const { sin, cos, abs, exp } = Math
const smooth = T.MathUtils.smoothstep

// Follow the parting on the forehead and leave the little heart uncovered.
function growth(p) {
  const temples = smooth(abs(p.x), 0.123, 0.37)
  const brow = 0.58 - 0.137 * temples
  return smooth(p.y, brow, brow + 0.232)
}

// Loft the undercoat, tapering it into the existing face at the brow line.
export function undercoat(p) {
  const amount = growth(p)
  if (!amount) return p
  const { x, y, z } = p
  const wave =
    0.011 * sin(x * 22 + z * 6) * cos(z * 16 - y * 3) +
    0.008 * sin(z * 26 - y * 7 + x * 14)
  const part = exp(-((x + 0.05) ** 2) * 14 - (z - 0.11) ** 2 * 8)
  const h = amount * (0.066 + wave + 0.051 * part)
  p.y += h * (0.54 + 0.46 * y)
  p.x += x * amount * (0.105 + wave)
  p.z += z * h
  return p
}

const vert = `
attribute vec3 tangentFur;
attribute vec3 fiber;
uniform float time,wind;
varying vec3 tint;
void main(){
 float u=fiber.x;
 vec3 p=position;
 float bend=u*u*wind;
 p.z-=bend*.148;
 p.x+=bend*.029*sin(time*14.+p.x*7.+p.z*4.);
 p.y+=bend*(.016*sin(time*18.+p.x*9.)-.023);
 vec4 view=modelViewMatrix*vec4(p,1.);
 vec3 tanV=normalMatrix*(tangentFur-vec3(0.,0.,wind*u*.65));
 vec3 side=cross(tanV,view.xyz);
 view.xyz+=fiber.y*side/max(.0001,length(side));
 gl_Position=projectionMatrix*view;
 vec3 n=normalize(normalMatrix*normal);
 float light=dot(n,normalize(vec3(-.5,.85,.8)));
 float rim=pow(1.-abs(dot(n,normalize(view.xyz))),2.);
 float value=(.784+.216*light)*fiber.z;
 tint=vec3(1.,.992,.979)*value+vec3(.091,.102,.122)*rim;
}`
const frag = `
varying vec3 tint;
void main(){
 gl_FragColor=vec4(tint,1.);
 #include <colorspace_fragment>
}`

export function brush(head, sample) {
  const geo = new T.BufferGeometry()
  const pos = [],
    tangent = [],
    normal = [],
    params = [],
    indices = []
  let seed = 7721
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const signed = () => 2 * rand() - 1
  const count = 680,
    steps = 8
  // A lock has a common bend. Its finer hairs diverge just at the tip.
  for (let i = 0; i < count; i++) {
    const angle = i * 2.3999632
    const y = 0.445 + (0.554 * (i + rand())) / count
    const center = sample(angle, y, 0)[0]
    const w = growth(center)
    if (w < 0.05) continue
    const { x, z } = center
    const n = V(1.23 * x, y, 1.16 * z).normalize()
    const comb = Math.tanh(5 * (x + 0.07 + 0.09 * sin(z * 7.3)))
    const crown = smooth(y, 0.71, 0.975)
    const fore = smooth(z, 0.19, 0.6)
    const flick = 0.5 + 0.5 * cos(18 * x + 6 * z + 1.3 * sin(10 * z))
    const wave = rand() * 2 * pi
    const tuft = exp(
      -(((x - 0.045 + 0.18 * z) / 0.135) ** 2 + ((z - 0.124) / 0.225) ** 2),
    )
    const lift =
      (0.072 + 0.026 * signed() + 0.031 * flick + 0.05 * crown + tuft * 0.112) *
      w
    const flow = V(
      0.138 * comb + 0.064 * signed() + 0.038 * crown,
      -0.077 + 0.083 * crown + 0.061 * fore,
      0.008 * fore - 0.113 * crown + 0.079 * signed(),
    )
    flow.addScaledVector(n, -n.dot(flow)).normalize()
    const across = flow.clone().cross(n).normalize()
    const length = (0.136 + 0.079 * rand() + 0.05 * flick - 0.097 * tuft) * w
    const rootLight = 0.83 + 0.115 * rand() + 0.044 * flick
    const curl = 0.012 + 0.019 * rand() + 0.013 * tuft
    const turn = 0.065 * signed()
    const strands = 9
    for (let k = 0; k < strands; k++) {
      const scatter = k > 6
      const scale = 0.87 + rand() * (scatter ? 0.49 : 0.26)
      const a = signed() * 0.056,
        b = signed() * 0.042
      const width = (scatter ? 0.00195 : 0.0033) * (0.69 + rand() * 0.77)
      const light = rootLight * (0.87 + 0.23 * rand())
      const phase = wave + 0.33 * signed()
      const drift = (scatter ? 0.075 : 0.027) * signed()
      const path = []
      for (let j = 0; j <= steps; j++) {
        const u = j / steps
        const offset = (sin(u * 5.63 + phase) - sin(phase)) * curl * w
        const puff =
          lift * (1.66 * u - 0.88 * u * u + 0.132 * sin(u * pi)) +
          0.011 * sin(2 * pi * u) * w
        const reach = u * length * scale
        path.push(
          center
            .clone()
            .addScaledVector(n, -0.016 + scale * puff + drift * u * u * 0.53)
            .addScaledVector(flow, reach + b * (1 - 0.45 * u))
            .addScaledVector(
              across,
              a * (1 - 0.69 * u) + offset + (drift + turn) * u * u,
            ),
        )
      }
      for (let j = 0; j <= steps; j++) {
        const u = j / steps
        const p = path[j],
          t = path[Math.min(steps, j + 1)]
            .clone()
            .sub(path[Math.max(0, j - 1)])
            .normalize()
        const first = pos.length / 3
        const shade =
          light *
          (0.842 + 0.265 * smooth(u, 0, 0.92) + 0.048 * sin(u * 5.63 + phase))
        for (const s of [-1, 1]) {
          pos.push(p.x, p.y, p.z)
          normal.push(n.x, n.y, n.z)
          tangent.push(t.x, t.y, t.z)
          params.push(u, s * width * (1 - u * u), shade)
        }
        if (j)
          indices.push(first - 2, first - 1, first, first, first - 1, first + 1)
      }
    }
  }
  for (const [name, values] of [
    ['position', pos],
    ['normal', normal],
    ['tangentFur', tangent],
    ['fiber', params],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(values, 3))
  geo.setIndex(indices)
  const uniforms = { time: { value: 0 }, wind: { value: 0 } }
  const shader = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: vert,
    fragmentShader: frag,
  })
  const hair = mesh(head, geo, shader)
  hair.userData.soft = true
  return (time, wind) => {
    uniforms.time.value = time
    uniforms.wind.value = wind
  }
}
