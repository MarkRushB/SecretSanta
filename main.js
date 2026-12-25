import { timeline } from './orbit.js'
import { game } from './game.js'
import { fx, toggle } from './fx.js'
import { assign, addNames } from './draw.js'
const $ = (id) => document.getElementById(id)
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
let animate = () => {},
  noGL = false
try {
  animate = game($('stage'))
} catch (e) {
  console.warn(e)
  noGL = true
}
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
function list() {
  $('names').replaceChildren()
  $('empty').hidden = !!names.length
  $('count').textContent = names.length + ' 人'
  $('error').textContent = ''
  for (const [i, name] of names.entries()) {
    const btn = document.createElement('button')
    btn.setAttribute('aria-label', '移除 ' + name)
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
}
function add(text, target = 'error') {
  try {
    names = addNames(names, text)
  } catch (e) {
    $(target).textContent = e.message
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
  $('error').textContent = ''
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
  $('picked').textContent = ''
  $('owner').textContent = ''
  if (!$('progress').hidden)
    $('progress').textContent =
      '第 ' + (turn + 1) + ' / ' + names.length + ' 位'
  if (mode === 'setup') list()
  if (mode === 'ready') {
    $('label').textContent = '蓄力发射'
    $('charge').style.transition = 'none'
    $('charge').style.width = '0%'
    $('who').textContent = '轮到 ' + names[turn] + ' 啦！'
    fx('load')
  }
  if (mode === 'charge') {
    $('charge').style.transition = 'width 1.22s linear'
    $('charge').style.width = '100%'
    $('label').textContent = '蓄力中…'
  }
  if (mode === 'result') {
    $('picked').textContent = names[turn] + ' 抽到了'
    $('owner').textContent = names[order[turn]] + ' 的礼物'
    $('next').innerHTML =
      (turn === names.length - 1 ? '完成抽奖' : '下一位') + icon('arrow')
  }
  if (mode === 'done')
    $('total').textContent = names.length + ' 份礼物，圣诞快乐！'
  persist()
}
$('start').onclick = () => {
  if ($('name').value.trim()) {
    if (!add($('name').value)) return
    $('name').value = ''
  }
  if (names.length < 2) {
    $('error').textContent =
      '名单里还差 ' + (2 - names.length) + ' 人，先添加朋友吧！'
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
function modal(title, body, yes = '知道了', ok = () => true) {
  $('caption').textContent = title
  $('content').innerHTML = body
  $('warning').textContent = ''
  $('confirm').textContent = yes
  $('confirm').onclick = () => {
    if (ok()) $('modal').close()
  }
  $('modal').showModal()
}
$('close').onclick = () => $('modal').close()
$('modal').onclick = (e) => {
  if (e.target === $('modal')) $('modal').close()
}
$('bulk').onclick = () => {
  modal(
    '批量添加',
    '每行一个名字，也可以用逗号或顿号分隔。<textarea id="batch" aria-label="批量输入名字" placeholder="小明，小红，豆豆"></textarea>',
    '加入名单',
    () => add($('batch').value, 'warning'),
  )
  $('batch').focus()
}
$('rules').onclick = () =>
  modal(
    '怎么玩？',
    '<p>① 每人准备一份礼物，写上自己的名字。把所有人的名字加入名单，至少 2 人，重名请用不同昵称。</p><p>② 按名单顺序轮流抽奖。轮到你时，点一下「蓄力发射」，小狗会帮你找回礼物。</p><p>③ 记住你抽到的是谁的礼物，点「下一位」再传给朋友。每份礼物只会被抽到一次，没人会抽中自己。</p><p>本轮进度保存在当前标签页，返回名单会结束本轮。</p>',
  )
$('leave').onclick = () =>
  modal(
    '结束本轮？',
    '这会清除本轮抽奖结果，保留参与名单。重新开始时会重新随机分配礼物。',
    '结束并返回',
    () => {
      reset()
      return true
    },
  )
function tool(id, svg, title) {
  $(id).innerHTML = icon(svg)
  $(id).title = title
  $(id).setAttribute('aria-label', title)
}
$('sound').onclick = () =>
  toggle()
    ? tool('sound', 'volume', '关闭音效')
    : tool('sound', 'mute', '开启音效')
$('expand').hidden = !document.fullscreenEnabled
$('expand').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    modal('无法全屏', '当前浏览器限制了全屏显示，你可以继续在当前窗口抽奖。')
  }
}
document.onfullscreenchange = () =>
  document.fullscreenElement
    ? tool('expand', 'exit', '退出全屏')
    : tool('expand', 'full', '全屏')
restore()
screen(state)
if (noGL)
  modal(
    '当前设备无法显示 3D 动画',
    '请在支持 WebGL 2 的浏览器中打开，并启用硬件加速。也可以继续使用简版抽奖。',
    '继续抽奖',
  )
