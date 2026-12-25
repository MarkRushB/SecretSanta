import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { copy } from './i18n.js'
import { addNames, NameError } from './draw.js'

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
test('both languages cover all labels, dialog paragraphs and messages', () => {
  const zh = copy['zh-CN']
  for (const locale of Object.values(copy)) {
    for (const key of Object.keys(zh))
      assert.equal(typeof locale[key], typeof zh[key], key)
    for (const [, key] of html.matchAll(/data-(?:copy|label)="([^"]+)"/g)) {
      assert.equal(typeof locale[key], 'string', key)
      assert.ok(locale[key].trim())
    }
    for (const [type, parts] of Object.entries(zh.dialogs)) {
      assert.equal(locale.dialogs[type].length, parts.length)
      assert.ok(locale.dialogs[type].every((line) => line.trim()))
    }
    assert.equal(locale.oops.length, 3)
  }
})

test('switching copy keeps user-supplied names verbatim', () => {
  const name = '林夏 & Zoë $&'
  for (const locale of Object.values(copy)) {
    for (const key of ['who', 'remove', 'picked', 'owner'])
      assert.ok(locale[key](name).includes(name))
    assert.ok(locale.errors.duplicate(name).includes(name))
  }
})

test('validation failures can be re-rendered in either language', () => {
  for (const [value, code] of [
    [' , ', 'empty'],
    ['a'.repeat(17), 'tooLong'],
    ['ELLA', 'duplicate'],
  ]) {
    assert.throws(
      () => addNames(['Ella'], value),
      (err) => {
        assert.ok(err instanceof NameError)
        assert.equal(err.code, code)
        for (const locale of Object.values(copy))
          assert.ok(locale.errors[code](err.value))
        if (code === 'duplicate') assert.equal(err.value, value)
        return true
      },
    )
  }
})
