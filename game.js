import { landscape } from './landscape.js'
import { impression } from './impression.js'
import { T, V, pi, group, mesh, oval, flat, glow } from './shapes.js'
import { orbit, timeline } from './orbit.js'
import { tex } from './portrait.js'
import { winter, rand } from './world.js'
import { pup, launcher } from './cast.js'
const mix = T.MathUtils.lerp,
  clamp = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const up = V(0, 1, 0)
export function game(canvas) {
  const r = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  r.shadowMap.enabled = true
  r.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(36, 1, 0.06, 200)
  scene.add(new T.HemisphereLight(0xfff9ff, 0xdbbde6, 1.645))
  const key = new T.DirectionalLight(0xffe4c2, 2.24)
  const fill = new T.DirectionalLight(0x9bbfff, 1.048)
  fill.position.set(5, 3, 3)
  const back = new T.DirectionalLight(0xffe9b7, 2.37)
  back.position.set(2, 4, -4)
  scene.add(key, fill, back, key.target)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = 0.022
  key.shadow.bias = -0.0003
  Object.assign(key.shadow.camera, {
    left: -5,
    right: 5,
    top: 5,
    bottom: -5,
    near: 1,
    far: 30,
  })
  const village = group(scene)
  const terrain = winter(village)
  const backcloth = landscape()
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const space = orbit()
  const floor = mesh(
    scene,
    new T.PlaneGeometry(180, 100),
    new T.ShadowMaterial({ color: 0x142f39, opacity: 0.48 }),
  )
  floor.rotation.x = -pi / 2
  floor.receiveShadow = true
  let dirty = true
  r.autoClear = false
  const cannon = launcher(village),
    dog = pup(scene)
  for (const rig of [cannon.rig, dog.rig])
    rig.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = !o.userData.soft
        o.receiveShadow = true
      }
    })
  let aspect, mobile, H, W
  function resize() {
    W = canvas.clientWidth
    H = canvas.clientHeight
    aspect = W / H
    mobile = aspect < 0.97
    cam.aspect = aspect
    r.setPixelRatio(
      Math.min(2, window.devicePixelRatio, Math.sqrt(2450000 / (W * H))),
    )
    r.setSize(W, H, false)
    dirty = true
  }
  resize()
  window.addEventListener('resize', resize)
  const start = cannon.muzzle.clone().add(V(0.428, 0.91, 0.141))
  const { rig, head, body, prize, scarf, paws, ears } = dog
  const smoke = [],
    confetti = []
  const flash = glow(scene, ...cannon.muzzle.toArray(), 4.5)
  for (let i = 0; i < 19; i++)
    smoke.push(oval(scene, 0xffedd6, 0, 0, 0, 1, 1, 1, 10))
  const chipGeo = new T.BoxGeometry(0.11, 0.19, 0.026)
  const colors = [0xd73c20, 0xffc864, 0x146260, 0xfff1bb, 0xe58f63].map(flat)
  for (let i = 0; i < 95; i++)
    confetti.push({
      o: mesh(scene, chipGeo, colors[i % 5]),
      x: rand() * 2 - 1,
      y: rand(),
      z: rand() * 3 - 1,
    })
  // The flight camera uses a wide lens and a radial distortion pass on the whole scene.
  const lensTarget = new T.WebGLRenderTarget(1, 1, { samples: 2 })
  const { lens, fish } = impression(lensTarget)
  let mode = 'setup',
    epoch = 0,
    lastFrame = -100
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  function change(newMode) {
    mode = newMode
    epoch = performance.now()
  }
  function frame(time) {
    requestAnimationFrame(frame)
    if (!tex.image) return
    if (
      !dirty &&
      time - lastFrame <
        (mode === 'setup' || mode === 'result' || mode === 'done' ? 31 : 13)
    )
      return
    lastFrame = time
    const t = time * 0.001,
      age = Math.max(0, time - epoch) * 0.001
    const bob = 0.044 * Math.sin(2.86 * t),
      ready = mode === 'ready',
      home = mode === 'setup'
    const charge = mode === 'charge' ? clamp(age / 1.22) : 0
    const airborne = mode === 'flight',
      finish = mode === 'result' || mode === 'done'
    const elapsed = airborne ? age : -1
    const inSpace = elapsed >= timeline.exit && elapsed < timeline.entry
    const flightClock =
      elapsed < timeline.exit
        ? elapsed
        : inSpace
          ? mix(
              timeline.exit,
              2.73,
              (elapsed - timeline.exit) / (timeline.entry - timeline.exit),
            )
          : elapsed - timeline.entry + 2.73
    const f = airborne ? flightClock : finish ? 4.64 + age : -1
    const orbitPose = inSpace ? space.pose(age, aspect, reduced) : null
    space.transition(elapsed)
    village.visible = floor.visible = !inSpace
    const land = f - 3.43,
      arc = clamp(f / 3.43),
      high = 4 * arc * (1 - arc)
    const close = airborne && f > 0.65 && f < 2.73
    const focus = home ? 0 : ready ? ease(age / 0.66) : 1
    let centerX = mix(mobile ? 0.5 : 0.685, 0.5, focus),
      centerY = mix(
        mobile ? (H < 690 ? 0.72 : 0.703) : 0.5,
        mobile ? 0.594 : 0.566,
        focus,
      )
    let height = mix(
      mobile
        ? Math.max(H < 690 ? 15.1 : 12.97, 7.75 / aspect)
        : Math.max(7.37, 10.64 / aspect),
      Math.max(8.86, (mobile ? 6.82 : 7.6) / aspect),
      focus,
    )
    let view = V(0, 4.16, 12.5),
      look = V(0, 2.605, 0),
      fov = 0,
      roll = 0
    const load = ready
      ? ease(age / 0.265) * (1 - ease((age - 0.33) / 0.418))
      : 0
    const recoil = f >= 0 ? Math.sin(pi * clamp(f / 0.34)) * 0.41 : 0
    cannon.barrel.position.y = -recoil - charge * 0.09
    cannon.barrel.scale.set(1 + charge * 0.03, 1, 1 + charge * 0.03)
    rig.position
      .copy(start)
      .addScaledVector(cannon.aim, -1.52 * load - charge * 0.245)
    rig.position.y += bob + charge * 0.027 * Math.sin(t * 52)
    rig.rotation.set(
      0.027,
      0.125,
      -0.215 + Math.sin(1.81 * t) * 0.041 + charge * 0.019 * Math.sin(t * 49),
      'YXZ',
    )
    rig.scale.setScalar(
      1 -
        0.56 * load +
        (ready ? 0.08 * Math.sin(pi * clamp((age - 0.7) / 0.28)) : 0),
    )
    const down = inSpace
      ? 1 - orbitPose.look
      : f >= 0
        ? 1 - ease((land - 0.13) / 0.53)
        : ease((charge - 0.11) / 0.46)
    const curious =
      (land > 0 ? 0.35 : 1) *
      ease((Math.sin(t * 1.76 - 0.83) + 0.12) / 0.82) *
      (1 - down)
    const happy =
      f >= 0
        ? 1 - 0.14 * ease(land / 0.78)
        : clamp(0.949 - 0.416 * curious + 0.076 * Math.sin(3.21 * t))

    const sitting = f < 0 ? 1 : 1 - ease(f / 0.41)
    head.position.set(0.052 * sitting, 0.174 * sitting, 0.063 * sitting)
    head.rotation.set(
      -0.027 * (1 - down) - 0.053 * curious,
      (land > 0 ? 0.046 : -0.167) * (1 - down) + 0.048 * Math.sin(t * 1.94),
      (1 - down) *
        ((land > 0 ? 0.116 : 0.317) +
          0.11 * curious +
          0.045 * Math.sin(t * 1.73)) +
        0.018 * Math.sin(t * 3),
    )
    body.scale.set(0.94, 0.56, 0.91)
    body.rotation.x = 0
    dog.tail.visible = inSpace
    dog.tail.rotation.y = 0.65 * Math.sin(t * 15)
    prize.visible = false
    scarf.scale.setScalar(1 - load * 0.91)
    scarf.rotation.z = 0.18 + Math.sin(3.4 * t) * 0.036
    paws[0].position.set(-0.652, -0.934, 0.693)
    paws[1].position.set(0.644, -1.285, 0.534)
    for (let i = 0; i < 2; i++)
      ears[i].rotation.set(
        i ? -0.055 : -0.262,
        0,
        (i ? 1 : -1) * ((i ? -0.042 : 0.092) + Math.sin(t * 3.08 + i) * 0.045),
      )
    if (f >= 0) {
      const lift = ease(f / 0.5),
        drop = ease((f - 2.64) / 0.84)
      rig.position.set(
        mix(start.x, 34, arc),
        mix(start.y, 1.38, arc) + high * 9.5,
        mix(start.z, 0, arc),
      )
      rig.rotation.set(
        -0.24 * lift + 0.49 * drop,
        mix(0.125, 1.53, lift) - 0.97 * drop,
        -0.19 + 0.23 * Math.sin(f * 4.1),
        'YXZ',
      )
      body.scale.setScalar(1)
      body.rotation.x = lift * 1.22
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1
        paws[i].position.lerp(
          V(side * 0.879, -0.856 + 0.123 * Math.sin(f * 9 + i), 0.955),
          lift,
        )
        ears[i].rotation.set(
          mix(i ? -0.055 : -0.262, 0.86, lift),
          0,
          side *
            ((i ? -0.042 : 0.092) +
              lift * (0.65 + 0.11 * Math.sin(f * 15.2 + i))),
        )
      }
      scarf.rotation.z = 0.02 + 0.24 * Math.sin(9 * t)
      if (f <= 0.65) {
        view.add(V(arc * 22, arc * 13, arc * 5))
        look.lerp(rig.position, 0.84 * ease(f / 0.4))
        centerY = mix(centerY, 0.5, ease(f / 0.38))
        if (!reduced) look.x += 0.09 * Math.sin(f * 80) * (1 - clamp(f / 0.44))
        height *= 1 + 0.24 * ease(f / 0.6)
      } else if (inSpace) {
        const {
          dx,
          dy,
          rise,
          dive,
          look: pause,
          roll: spin,
          wide,
          distance,
          flip,
        } = orbitPose
        centerX = dx
        centerY = dy
        // Keep the camera ahead of Dora on the way out, then let her tumble
        // past it and dive down towards the globe.
        view
          .copy(rig.position)
          .add(V(distance, 0.59 - 0.34 * rise, 0.87 * (1 - rise)))
        look.copy(rig.position).add(V(0, -0.19 - 0.36 * rise, 0))
        fov = 90 - 21 * rise + 14 * dive
        fish.power.value = reduced ? 0 : wide
        rig.rotation.set(
          -0.22 + 0.25 * rise + 0.3 * flip,
          pi / 2 -
            0.21 * (1 - rise) -
            0.12 * pause -
            (reduced ? 0 : pi * ease((dive - 0.28) / 0.64)),
          spin,
          'YXZ',
        )
        head.rotation.set(
          -0.05 - (mobile ? 0.285 : 0.085) * pause,
          -0.14 * pause,
          0.09 * Math.sin(t * 4.1) + 0.14 * pause,
        )
        body.rotation.x = 1.21 - 0.89 * rise + 0.83 * flip
        scarf.rotation.z = 0.125 * Math.sin(elapsed * 5.8) + 0.19 * pause
        for (let i = 0; i < 2; i++) {
          const s = i ? 1 : -1
          ears[i].rotation.set(
            0.92 - 0.84 * rise + 0.65 * flip,
            0,
            s *
              (0.91 - 0.59 * rise + 0.155 * Math.sin(t * 6 + i) + 0.71 * flip),
          )
          paws[i].position.set(
            s * (0.849 + 0.224 * rise),
            -0.83 - 0.21 * rise + 0.16 * Math.sin(t * 7 + i * 3),
            0.985 - 0.482 * rise + 0.48 * flip,
          )
        }
      } else if (close) {
        const u = (f - 0.65) / 2.08,
          zoom = Math.sin(pi * u) ** 0.52
        const dist = 3.76 - zoom * 0.99 + Math.max(0, 0.91 / aspect - 1) * 1.83
        view
          .copy(rig.position)
          .add(
            V(
              dist,
              0.43 + 0.63 * Math.sin(pi * 1.42 * u),
              1.26 * Math.cos(u * pi),
            ),
          )
        look.copy(rig.position).add(V(0, -0.16, 0))
        fov = 80 + zoom * 13
        roll = reduced ? 0 : 0.145 * Math.sin(u * 5.9)
        rig.rotation.x = -0.14 - 0.19 * Math.sin(u * 4.2)
        rig.rotation.y = 1.55 - 0.23 * Math.cos(u * pi)
        centerY = 0.5
        fish.power.value = reduced ? 0 : zoom * 0.73
      } else {
        const settle = ease((land + 0.245) / 1.08),
          approach = ease((f - 2.73) / 0.7)
        view.set(
          34 - 4 * (1 - approach),
          mix(5.4, 3.17, settle),
          mix(14.18, 10.86, settle),
        )
        look.set(
          34 - 4.18 * (1 - approach),
          mix(4.21, 1.95, approach) + settle * 0.33,
          0,
        )
        centerY = mix(0.5, mobile ? 0.626 : H < 480 ? 0.58 : 0.628, settle)
        height = mix(
          Math.max(10.52, 10.9 / aspect),
          Math.max(H < 490 ? 9.84 : 8.14, 5.96 / aspect),
          settle,
        )
        if (land > 0) {
          const emerge = ease((land - 0.16) / 0.61),
            spring = Math.sin(pi * clamp((land - 0.46) / 0.59))
          rig.position.set(
            34,
            mix(1.38, 0.36, ease(land / 0.21)) +
              emerge * 2.16 +
              spring * 0.39 +
              bob,
            0,
          )
          rig.scale.setScalar(
            0.58 + emerge * 0.48 + 0.42 * (1 - ease(land / 0.22)),
          )
          rig.rotation.set(
            0.03,
            -0.055,
            -0.057 + Math.sin(t * 2.2) * 0.05,
            'YXZ',
          )
          body.rotation.x = 0
          prize.visible = land > 0.16
          prize.scale.setScalar(1.141 * emerge)
          prize.position.set(0, -2.069, 1.01)
          for (let i = 0; i < 2; i++) {
            const s = i ? 1 : -1
            paws[i].position.set(
              s * (0.883 - 0.299 * emerge),
              -1.437,
              1.46 + s * 0.07,
            )
            ears[i].rotation.set(
              0,
              0,
              s * (0.045 + spring * 0.38 + 0.05 * Math.sin(t * 4 + i)),
            )
          }
        }
      }
    }
    flash.visible = f >= 0 && f < 0.37
    if (flash.visible) flash.material.opacity = 1 - clamp(f / 0.37)
    smoke.forEach((p, i) => {
      const touchdown = land >= 0,
        u = clamp((touchdown ? land : f) / 0.939)
      p.visible = u > 0 && u < 1
      if (!p.visible) return
      const a = i * 2.4,
        s = (1.2 + (i % 4) * 0.49) * u
      if (touchdown)
        p.position.set(
          34 + Math.sin(a) * s,
          0.4 + Math.sin(pi * u) * ((i % 4) * 0.39),
          Math.cos(a) * s,
        )
      else
        p.position
          .copy(cannon.muzzle)
          .add(
            V(
              s * Math.sin(a),
              u * 1.63 + s * Math.cos(a),
              0.68 * u * ((i % 4) - 1),
            ),
          )
      p.scale.setScalar((0.33 + (i % 3) * 0.13) * Math.sin(pi * u) ** 0.56)
    })
    confetti.forEach(({ o, x, y, z }, i) => {
      const u = (land - 0.52) / 2.71
      o.visible = u > 0 && u < 1
      if (o.visible) {
        o.position.set(
          34 + x * (0.9 + u * 9) + 0.26 * Math.sin(t * 7 + i),
          1 + (15 + 17 * y) * u - 38 * u * u,
          z * (1 + u),
        )
        o.rotation.set(i + u * 18, u * 28, x * t)
        o.scale.setScalar(0.69 + y)
      }
    })
    dog.fluff(
      t,
      reduced
        ? 0
        : airborne
          ? down * ease(f / 0.43) * (1 - ease(land / 0.25))
          : 0,
    )
    dog.expression(t, down, inSpace ? 1 - orbitPose.look : happy)
    dog.arms.forEach((arm, i) => {
      const shoulder = V(i ? 0.55 : -0.55, -1.025, 0.08)
      const direction = paws[i].position.clone().sub(shoulder)
      arm.position.copy(shoulder).addScaledVector(direction, 0.5)
      arm.scale.y = direction.length() * 0.56
      arm.quaternion.setFromUnitVectors(up, direction.normalize())
    })
    cam.position.copy(view)
    cam.lookAt(look)
    cam.rotateZ(roll)
    cam.fov = fov || (2 * Math.atan(height / 25) * 180) / pi
    cam.setViewOffset(W, H, (0.5 - centerX) * W, (centerY - 0.5) * H, W, H)
    key.target.position.set(rig.position.x - 0.36, rig.position.y - 1, 0)
    key.position.copy(key.target.position).add(V(-4.5, 7.5, 6.4))
    terrain(t, cam, land)
    backcloth.position(aspect, focus, f, roll)
    dirty = false
    if (!close) fish.power.value = 0
    const pixelRatio = r.getPixelRatio()
    const width = Math.round(W * pixelRatio),
      heightPx = Math.round(H * pixelRatio)
    lensTarget.setSize(width, heightPx)
    fish.resolution.value.set(width, heightPx)
    r.setRenderTarget(lensTarget)
    r.clear()
    r.render(inSpace ? space.sky : backcloth.scene, ortho)
    r.clearDepth()
    r.render(scene, cam)
    r.setRenderTarget(null)
    r.clear()
    r.render(lens, ortho)
  }
  requestAnimationFrame(frame)
  return change
}
