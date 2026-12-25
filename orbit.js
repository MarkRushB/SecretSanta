import { T, mesh } from './shapes.js'
import earthURL from './earth.webp'

// Seconds after the cannon fires. The same clock controls the shot, audio and reveal.
export const timeline = {
  exit: 1.25,
  coast: 3.29,
  turn: 4.8,
  entry: 6.04,
  impact: 6.74,
  reveal: 7.95,
}
const map = new T.TextureLoader().load(earthURL)
map.wrapS = T.RepeatWrapping
map.colorSpace = T.SRGBColorSpace
const clamp = (v) => Math.max(0, Math.min(1, v))
const ease = (t) => {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
const mix = T.MathUtils.lerp
function makeSky() {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = 2048),
    h = (canvas.height = 1280),
    ctx = canvas.getContext('2d')
  let seed = 97612
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function halo(x, y, r, c) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, c)
    g.addColorStop(1, 'transparent')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  ctx.fillStyle = '#071927'
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'lighter'
  halo(80, 480, 980, '#183b86')
  halo(1560, 970, 800, '#1e5362')
  halo(1510, 90, 650, '#10276d')
  for (let i = 0; i < 1850; i++) {
    const x = random() * w,
      y = h - 0.52 * x + 190 * Math.sin(x * 0.003) + 380 * (random() - 0.5)
    halo(
      x,
      y,
      12 + random() ** 3 * 143,
      i % 3 ? 'rgba(62,92,250,.026)' : 'rgba(250,104,223,.032)',
    )
  }
  for (let i = 0; i < 4700; i++) {
    const x = random() * w,
      y = random() * h,
      r = 0.26 + random() ** 5 * 1.39
    ctx.globalAlpha = 0.18 + 0.82 * random()
    if (r > 1.47) halo(x, y, 11, '#407cc1')
    ctx.fillStyle = i % 6 ? '#d1e9ff' : '#ffe0ad'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    if (i % 104 === 0) {
      ctx.save()
      ctx.translate(x, y)
      halo(0, 0, 24, '#567abb')
      ctx.beginPath()
      ctx.scale(2.23, 2.23)
      ctx.fillStyle = '#ffd382'
      ctx.moveTo(7, 0)
      for (let j = 0; j < 4; j++) {
        ctx.quadraticCurveTo(0.65, 0.65, 0, 7)
        ctx.rotate(Math.PI / 2)
      }
      ctx.fill()
      ctx.restore()
    }
  }
  const stars = new T.CanvasTexture(canvas)
  stars.colorSpace = T.SRGBColorSpace
  return stars
}

export function orbit() {
  const sky = new T.Scene()
  const uniforms = {
    map: { value: map },
    stars: { value: makeSky() },
    aspect: { value: 1 },
    radius: { value: 1 },
    center: { value: new T.Vector2() },
    spin: { value: 0 },
    drift: { value: 0 },
  }
  // Analytic sphere: reconstruct its visible hemisphere per pixel, then rotate
  // its 3D normals into longitude and latitude for the land and cloud texture.
  mesh(
    sky,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader:
        'varying vec2 screen;void main(){screen=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 screen;
    uniform sampler2D map,stars;
    uniform float radius,spin,drift,aspect;
    uniform vec2 center;
    void main(){
      vec2 uv=(screen-.5)*vec2(min(1.,aspect/1.6),min(1.,1.6/aspect));
      vec3 sky=texture2D(stars,uv*(.9-.04*drift)+vec2(.5+.038*drift,.5-.025*drift)).rgb;
      vec2 p=(screen-center)*vec2(aspect,1.)/radius;
      float d=length(p);
      vec3 n=vec3(p,sqrt(max(0.,1.-d*d)));
      vec3 light=normalize(vec3(.67,.58,.57));
      float lit=dot(n,light);
      float edge=max(0.,d-1.);
      sky+=(.38+.62*max(0.,lit))*vec3(.08,.44,1.)*(.98*exp(-46.*edge)+.24*exp(-7.*edge));
      float aa=max(.0007,fwidth(d));
      // Gilt graduations and two orbital arcs like those on a celestial chart.
      float turn=atan(p.y,p.x)+spin*.38;
      float ticks=abs(fract(turn*22.91831)-.5);
      float major=step(.396,abs(fract(turn*3.81972)-.5));
      float dial=(1.-smoothstep(.04,.19,ticks))*step(1.1,d)*step(d,1.137+.047*major);
      dial+=1.-smoothstep(.0,aa*1.47,abs(d-1.082));
      dial+=1.-smoothstep(.0,aa,abs(d-1.207));
      vec2 plane=mat2(.92,.392,-.392,.92)*p;
      float ring=length(plane*vec2(.51,1.34));
      dial+=.54*(1.-smoothstep(.0,aa*1.1,abs(ring-1.)));
      sky+=vec3(.68,.377,.115)*dial*(1.-smoothstep(.27,.64,radius));
      if(d<1.+aa){
        vec3 u=n;
        float tilt=-.18;
        u.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*u.xy;
        u.yz=mat2(.963,-.269,.269,.963)*u.yz;
        vec2 st=vec2(.5+(atan(u.x,u.z)+spin)/6.283185,.5+asin(clamp(u.y,-1.,1.))/3.141593);
        vec3 land=texture2D(map,st).rgb;
        vec3 globe=land*(.087+1.21*max(0.,lit)) + vec3(.001,.009,.038);
        float sea=smoothstep(.02,.17,land.b-land.r);
        globe+=sea*vec3(.29,.48,.75)*pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),60.);
        float fresnel=1.-n.z;
        globe+=vec3(.13,.49,1.0)*pow(fresnel,2.5)*(.36+1.6*max(0.,lit));
        globe+=vec3(.52,.87,1.)*pow(fresnel,12.);
        sky=mix(globe,sky,smoothstep(1.-aa,1.+aa,d));
      }
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  const caption = document.getElementById('oops'),
    haze = document.getElementById('haze')
  function transition(t) {
    const white = Math.max(
      0,
      1 - Math.abs(t - timeline.exit) / 0.191,
      1 - Math.abs(t - timeline.entry) / 0.197,
    )
    haze.style.opacity = String(ease(white))
    const show = ease((t - 3.47) / 0.17) * (1 - ease((t - 4.72) / 0.16))
    caption.hidden = show < 0.001
    if (!caption.hidden) {
      const kick = Math.sin(Math.PI * show) * 0.155
      caption.style.transform =
        'translate(-50%,-50%) rotate(-6deg) scale(' + (show + kick) + ')'
    }
  }
  function pose(t, aspect, reduced) {
    const portrait = aspect < 0.97
    const elapsed = t - timeline.exit
    const flight = clamp(elapsed / 2.44),
      rise = 1 - (1 - flight) ** 2.24
    const dive = clamp((t - timeline.turn) / (timeline.entry - timeline.turn))
    const returning = ease(dive),
      plunge = dive ** 3.6
    const look = ease((t - 3.12) / 0.44) * (1 - ease((t - 4.52) / 0.44))
    const flip = ease((t - 4.72) / 1.03)
    const alignment = (s) => mix(s, 0.5, returning)
    const x = alignment(mix(0.41, portrait ? 0.342 : 0.249, rise))
    const y = alignment(mix(-0.44, portrait ? 0.742 : 0.497, rise))
    const size = portrait
      ? Math.min(0.16, 0.29 * aspect)
      : Math.min(0.184, aspect * 0.152)
    uniforms.center.value.set(x, y)
    uniforms.radius.value = size + (1 - rise) * 1.12 + plunge * 1.52
    uniforms.aspect.value = aspect
    uniforms.spin.value = 0.15 + 0.17 * elapsed - 0.31 * returning
    uniforms.drift.value = rise - 0.9 * plunge
    const dx = mix(0.5, portrait ? 0.543 : 0.675, rise)
    const dy = mix(0.5, portrait ? 0.334 : 0.48, rise)
    const roll = reduced
      ? 0
      : 0.13 * Math.sin(t * 4.25) + 0.26 * look - 2 * Math.PI * flip
    return {
      dx: alignment(dx),
      dy: alignment(dy),
      rise,
      dive,
      flip,
      look,
      roll,
      wide: mix(0.52, 0, ease(elapsed / 1.19)),
      distance:
        3.14 +
        rise * 0.98 +
        look * 0.48 +
        returning * 2.72 +
        (portrait ? 0.29 * rise : 0) +
        Math.max(0, 0.935 / aspect - 1) * 2.46,
    }
  }
  return { sky, pose, transition }
}
