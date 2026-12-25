import { soundOn, toggle } from './fx.js'

export function setupMusic($, language, refreshTools) {
  const audio = $('bgm')
  const menu = $('player')
  const button = $('music')
  const input = $('song')
  const gain = $('gain')
  let localURL, filename, issue
  // Armed only until a gesture starts playback or the user makes a choice.
  let armed = !!audio.src
  let wanted = armed
  let request = 0

  function render() {
    const t = language()
    button.title = armed && soundOn ? t.play + ' · ' + t.music : t.music
    button.setAttribute('aria-label', button.title)
    button.classList.toggle('playing', !audio.paused && !audio.muted)
    button.classList.toggle('attention', !!issue)
    $('track').textContent = filename || (audio.src ? t.song : t.localOnly)
    $('musicStatus').textContent = issue ? t[issue] : ''
    $('play').hidden = !audio.src || !!audio.error
    $('play').textContent = !soundOn ? t.unmutePlay : audio.paused ? t.play : t.pause
    $('level').hidden = !audio.src || audio.volume !== gain.valueAsNumber / 100
  }
  function open(show) {
    menu.hidden = !show
    button.setAttribute('aria-expanded', String(show))
  }
  function failed(key) {
    issue = key
    wanted = armed = false
    render()
  }
  function syncSound(autoplay = false) {
    const id = ++request
    audio.muted = !soundOn
    if (!wanted || !soundOn || !audio.src || audio.error) {
      audio.pause()
    } else {
      armed = false
      issue = null
      audio.play().catch(() => {
        if (request !== id) return
        // A fresh browser may require a user gesture for audible playback.
        if (autoplay && !audio.error) {
          armed = true
          render()
          return
        }
        failed(audio.error ? 'badTrack' : 'blocked')
      })
    }
    render()
  }
  // The note opens the menu and counts as the first gesture. Never override
  // an explicit pause, the master mute button or the player's own controls.
  function activate(event) {
    if (!event.isTrusted || !armed || !soundOn ||
        event.target.closest?.('#player, #sound')) return
    syncSound()
  }
  document.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button === 0) activate(event)
  }, true)
  document.addEventListener('touchend', activate, { capture: true, passive: true })
  document.addEventListener('click', event => {
    if (!event.target.closest('#music, #player, #language, #sound')) open(false)
    activate(event)
  }, true)
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) {
      open(false)
      button.focus()
    }
    if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey &&
        (event.key.length === 1 || event.key === 'Enter')) activate(event)
  }, true)
  button.onclick = () => open(menu.hidden)
  $('play').onclick = () => {
    armed = false
    wanted = audio.paused || !soundOn
    if (!soundOn) toggle()
    syncSound()
    refreshTools()
  }
  gain.oninput = () => {
    audio.volume = gain.valueAsNumber / 100
    $('percent').textContent = gain.value + '%'
  }
  gain.oninput()
  $('pick').onclick = () => input.click()
  input.onchange = () => {
    const file = input.files[0]
    if (!file) return
    input.value = ''
    if (!file.size || !/\.mp3$/i.test(file.name)) {
      issue = 'badTrack'
      render()
      return
    }
    if (localURL) URL.revokeObjectURL(localURL)
    filename = file.name
    localURL = URL.createObjectURL(file)
    audio.src = localURL
    issue = null
    armed = false
    wanted = true
    syncSound()
  }
  audio.onerror = () => { if (audio.error) failed('badTrack') }
  audio.onplay = audio.onpause = audio.onplaying = render
  if (audio.src) syncSound(true)
  return { render, syncSound }
}
