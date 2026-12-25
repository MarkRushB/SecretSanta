import { setupMusic } from './music.js'
import { timeline } from './orbit.js'
import { game } from './game.js'
import { fx, toggle, soundOn } from './fx.js'
import { copy } from './i18n.js'
import { assign, addNames, NameError } from './draw.js'
const $ = (id) => document.getElementById(id)
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
let animate = () => {},
  noGL = false
let names = [],
  order = [],
  turn = 0,
  state = 'setup'
const storage = 'santa2026.local.v1'
function persist() {
  try {
    sessionStorage.setItem(
      storage,
      JSON.stringify({ names, order, turn, state }),
    )
  } catch {}
}
function restore() {
  try {
    const data = JSON.parse(sessionStorage.getItem(storage))
    if (
      !data ||
      !Array.isArray(data.names) ||
      data.names.some((n) => typeof n !== 'string')
    )
      return
    names = data.names
    const deck = data.order
    if (
      deck.length === names.length &&
      new Set(deck).size === names.length &&
      deck.every(
        (n, i) => Number.isInteger(n) && n >= 0 && n < names.length && i !== n,
      ) &&
      Number.isInteger(data.turn) &&
      names[data.turn]
    ) {
      order = deck
      turn = data.turn
      state = ['result', 'done'].includes(data.state) ? data.state : 'ready'
    }
  } catch {}
}

// Keep preferences outside the tab's draw data. A language switch only paints
// labels and never enters a game state, restarts a timer or generates a draw.
const languageKey = 'santa2026.language'
let locale = 'zh-CN'
try {
  if (localStorage.getItem(languageKey) === 'en') locale = 'en'
} catch {}
let text = copy[locale]
let dialogType
const errors = { error: null, warning: null }

function showError(id, issue = null) {
  errors[id] = issue
  $(id).textContent = issue ? text.errors[issue.code](issue.value) : ''
}

function labelList() {
  $('count').textContent = text.count(names.length)
  Array.from($('names').children).forEach((button, i) => {
    button.setAttribute('aria-label', text.remove(names[i]))
  })
}

function labelRound() {
  $('progress').textContent = $('progress').hidden
    ? ''
    : text.progress(turn + 1, names.length)
  $('who').textContent = $('turn').hidden ? '' : text.who(names[turn])
  $('label').textContent = state === 'charge' ? text.charging : text.launch
  $('picked').textContent = state === 'result' ? text.picked(names[turn]) : ''
  $('owner').textContent =
    state === 'result' ? text.owner(names[order[turn]]) : ''
  $('next').innerHTML =
    (turn === names.length - 1 ? text.finish : text.next) + icon('arrow')
  $('total').textContent = state === 'done' ? text.total(names.length) : ''
}

function labelDialog() {
  if (!dialogType) return
  const [title, confirm, ...paragraphs] = text.dialogs[dialogType]
  $('caption').textContent = title
  $('confirm').textContent = confirm
  $('instructions').replaceChildren(
    ...paragraphs.map((line) => {
      const p = document.createElement('p')
      p.textContent = line
      return p
    }),
  )
}

function tool(id, svg, title) {
  if (svg) $(id).innerHTML = icon(svg)
  $(id).title = title
  $(id).setAttribute('aria-label', title)
}
const music = setupMusic($, () => text, labelTools)
try {
  animate = game($('stage'))
} catch (e) {
  console.warn(e)
  noGL = true
}
function labelTools() {
  music.render()
  tool('sound', soundOn ? 'volume' : 'mute', soundOn ? text.mute : text.unmute)
  tool('rules', 'help', text.rules)
  const full = !!document.fullscreenElement
  tool('expand', full ? 'exit' : 'full', full ? text.exitFull : text.enterFull)
  tool('language', null, text.switchTo)
  $('language').textContent = text.language
}

function translate() {
  text = copy[locale]
  document.documentElement.lang = locale
  for (const el of document.querySelectorAll('[data-copy]'))
    el.textContent = text[el.dataset.copy]
  for (const el of document.querySelectorAll('[data-label]'))
    el.setAttribute('aria-label', text[el.dataset.label])
  $('name').placeholder = text.placeholder
  $('batch').placeholder = text.example
  const earth = document.createElement('span')
  earth.textContent = text.oops[1]
  $('oops').replaceChildren(text.oops[0], earth, text.oops[2])
  labelTools()
  labelList()
  labelRound()
  labelDialog()
  for (const key of Object.keys(errors)) showError(key, errors[key])
}
$('language').onclick = () => {
  locale = locale === 'zh-CN' ? 'en' : 'zh-CN'
  try {
    localStorage.setItem(languageKey, locale)
  } catch {}
  translate()
}

function list() {
  $('names').replaceChildren()
  $('empty').hidden = !!names.length
  showError('error')
  for (const [i, name] of names.entries()) {
    const btn = document.createElement('button')
    btn.innerHTML = icon('cross')
    btn.prepend(document.createTextNode(name))
    btn.onclick = () => {
      names.splice(i, 1)
      fx('tap')
      list()
      persist()
    }
    $('names').append(btn)
  }
  labelList()
}
function add(text, target = 'error') {
  try {
    names = addNames(names, text)
  } catch (e) {
    if (!(e instanceof NameError)) throw e
    showError(target, e)
    return false
  }
  list()
  $('names').scrollTop = $('names').scrollHeight
  fx('tap')
  persist()
  return true
}
$('add').onsubmit = (e) => {
  e.preventDefault()
  if (add($('name').value)) {
    $('name').value = ''
    $('name').focus()
  }
}
$('name').oninput = () => {
  showError('error')
}
function screen(mode) {
  state = mode
  animate(mode)
  $('setup').hidden = mode !== 'setup'
  $('turn').hidden = !['ready', 'charge'].includes(mode)
  $('launch').disabled = mode !== 'ready'
  $('streaks').hidden = true
  $('leave').hidden = !['ready', 'result'].includes(mode)
  $('progress').hidden = ['setup', 'done', 'flight', 'result'].includes(mode)
  $('result').hidden = mode !== 'result'
  $('done').hidden = mode !== 'done'
  labelRound()
  if (mode === 'setup') list()
  if (mode === 'ready') {
    $('charge').style.transition = 'none'
    $('charge').style.width = '0%'
    fx('load')
  }
  if (mode === 'charge') {
    $('charge').style.transition = 'width 1.22s linear'
    $('charge').style.width = '100%'
  }
  persist()
}
$('start').onclick = () => {
  if ($('name').value.trim()) {
    if (!add($('name').value)) return
    $('name').value = ''
  }
  if (names.length < 2) {
    showError('error', { code: 'missing', value: 2 - names.length })
    $('name').focus()
    return
  }
  order = assign(names.length)
  turn = 0
  screen('ready')
}
$('launch').onclick = () => {
  if (state !== 'ready') return
  screen('charge')
  fx('charge')
  setTimeout(() => {
    screen('flight')
    fx('fire')
    const at = (ms, fn) => setTimeout(fn, noGL ? ms * 0.24 : ms)
    at(650, () => {
      $('streaks').hidden = noGL
    })
    at(2160, () => {
      $('streaks').hidden = true
    })
    at(1000 * timeline.coast, () => {
      if (!noGL) fx('huh')
    })
    at(1000 * timeline.turn, () => {
      $('streaks').hidden = noGL
      if (!noGL) fx('dive')
    })
    at(1000 * timeline.entry, () => {
      $('streaks').hidden = true
    })
    at(1000 * timeline.impact, () => fx('land'))
    at(1000 * (timeline.impact + 0.68), () => fx('win'))
    at(1000 * timeline.reveal, () => screen('result'))
  }, 1220)
}
$('next').onclick = () => {
  if (turn + 1 === names.length) {
    screen('done')
    fx('win')
  } else {
    turn++
    screen('ready')
  }
}
function reset() {
  order = []
  turn = 0
  screen('setup')
}
$('again').onclick = reset

// A modal dialog makes the rest of the page inert. Move the same language
// control into its top layer, retaining the textarea and validation state.
const toolbar = $('language').parentNode
function modal(type, ok = () => true) {
  dialogType = type
  labelDialog()
  $('batch').hidden = type !== 'bulk'
  $('batch').value = ''
  showError('warning')
  $('confirm').onclick = () => {
    if (ok()) $('modal').close()
  }
  $('modal').append($('language'))
  $('modal').showModal()
  $('content').scrollTop = 0
  if (type === 'bulk') $('batch').focus()
}
$('modal').onclose = () => {
  if ($('modal').open) return
  dialogType = null
  toolbar.append($('language'))
}
$('batch').oninput = () => showError('warning')
$('close').onclick = () => $('modal').close()
$('modal').onclick = (e) => {
  if (e.target === $('modal')) $('modal').close()
}
$('bulk').onclick = () => modal('bulk', () => add($('batch').value, 'warning'))
$('rules').onclick = () => modal('rules')
$('leave').onclick = () =>
  modal('leave', () => {
    reset()
    return true
  })
$('sound').onclick = () => {
  toggle()
  music.syncSound()
  labelTools()
}
$('expand').hidden = !document.fullscreenEnabled
$('expand').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    modal('fullscreen')
  }
}
document.onfullscreenchange = labelTools
restore()
screen(state)
translate()
if (noGL) modal('noGL')
