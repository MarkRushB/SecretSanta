import assert from 'node:assert/strict'
import test from 'node:test'
import { assign, addNames } from './draw.js'

test('2 to 100 participants, 100 trials each', () => {
  for (let n = 2; n <= 100; n++) {
    for (let run = 0; run < 100; run++) {
      const choices = assign(n)
      assert.equal(choices.length, n)
      assert.equal(new Set(choices).size, n)
      assert.ok(
        choices.every(
          (gift, player) =>
            Number.isInteger(gift) && gift < n && gift >= 0 && gift !== player,
        ),
      )
    }
  }
})
test('a single player cannot start, two players exchange gifts', () => {
  assert.throws(() => assign(1))
  assert.deepEqual(assign(2), [1, 0])
})
test('mixed separators and whitespace, duplicate names, and atomic batch validation', () => {
  const list = addNames([], '小米，阿吉、Lana; Amber\n西西\t  Amy  Chen  ')
  assert.deepEqual(list, ['小米', '阿吉', 'Lana', 'Amber', '西西', 'Amy Chen'])
  assert.throws(() => addNames(list, 'Roger, lana'))
  assert.throws(() => addNames(list, '小红，小红'))
  assert.throws(() => addNames(list, ' ,  '))
  assert.equal(list.length, 6)
})
