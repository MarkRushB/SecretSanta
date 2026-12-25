// Short synthesized toy sound effects. No playback before a user gesture.
let ac, master
export let soundOn = true
export function toggle() {
  soundOn = !soundOn
  if (master) master.gain.value = soundOn ? 0.26 : 0
  if (soundOn) fx('tap')
  return soundOn
}
export function fx(event) {
  if (!soundOn || !window.AudioContext) return
  try {
    if (!ac) {
      ac = new AudioContext()
      master = ac.createGain()
      master.gain.value = 0.26
      master.connect(ac.destination)
    }
    if (ac.state === 'suspended') ac.resume()
    function sweep(freq, end, secs, volume, delay = 0, noise = false) {
      const t = ac.currentTime + delay,
        g = ac.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(
        volume,
        t + Math.min(0.04, secs * 0.16),
      )
      g.gain.exponentialRampToValueAtTime(0.0001, t + secs)
      const osc = noise ? ac.createBufferSource() : ac.createOscillator(),
        filter = ac.createBiquadFilter()
      if (noise) {
        osc.buffer = ac.createBuffer(
          1,
          Math.ceil(ac.sampleRate * secs),
          ac.sampleRate,
        )
        const data = osc.buffer.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        filter.type = 'lowpass'
        osc.connect(filter)
        filter.connect(g)
      } else osc.connect(g)
      const f = noise ? filter.frequency : osc.frequency
      f.setValueAtTime(freq, t)
      f.exponentialRampToValueAtTime(end, t + secs)
      g.connect(master)
      osc.start(t)
      osc.stop(t + secs)
    }
    if (event === 'tap') sweep(480, 950, 0.15, 0.62)
    if (event === 'load') {
      sweep(384, 92, 0.26, 0.8)
      sweep(240, 740, 0.39, 0.87, 0.5)
    }
    if (event === 'charge') {
      sweep(125, 1200, 1.43, 0.57)
      for (let i = 0; i < 10; i++)
        sweep(160 + i * 32, 310 + i * 44, 0.14, 0.42, i * 0.116)
    }
    if (event === 'fire') {
      sweep(166, 30, 0.67, 1.5)
      sweep(3300, 90, 0.78, 1.1, 0, true)
      sweep(1720, 388, 2.9, 0.34, 0.53, true)
    }
    if (event === 'huh') {
      sweep(1580, 320, 0.28, 0.46)
      sweep(270, 685, 0.25, 0.66, 0.23)
      sweep(1180, 1630, 0.12, 0.16, 0.24, true)
      sweep(420, 197, 0.22, 0.39, 0.52)
    }
    if (event === 'dive') {
      sweep(1080, 104, 1.98, 0.59)
      sweep(370, 3150, 1.4, 0.41, 0.38, true)
      sweep(1540, 340, 0.71, 0.25, 1.18, true)
    }
    if (event === 'land') {
      sweep(280, 48, 0.42, 1.2)
      sweep(1700, 351, 0.5, 1, 0, true)
    }
    if (event === 'win') {
      for (let i = 0; i < 11; i++) {
        const f = 990 + Math.random() * 2300
        sweep(f, f * 0.993, 0.39, 0.19, Math.random() * 0.39)
      }
    }
  } catch {}
}
