// Sample a uniform permutation, accepting only those without fixed points.
function integerBelow(limit) {
  const bucket = new Uint32Array(1)
  const end = 2 ** 32 - (2 ** 32 % limit)
  do {
    crypto.getRandomValues(bucket)
  } while (bucket[0] >= end)
  return bucket[0] % limit
}
export function assign(count) {
  if (!Number.isInteger(count) || count < 2)
    throw new RangeError('至少需要 2 人')
  const order = Array.from({ length: count }, (_, i) => i)
  do {
    for (let i = count - 1; i > 0; i--) {
      const j = integerBelow(i + 1)
      ;[order[i], order[j]] = [order[j], order[i]]
    }
  } while (order.some((giver, player) => giver === player))
  return order
}
// Keep validation independent of the selected language, even for active errors.
export class NameError extends Error {
  constructor(code, value) {
    super(code)
    this.code = code
    this.value = value
  }
}
export function addNames(list, input) {
  const entries = input
    .split(/[,，、;；\n\r\t]+/)
    .map((x) => x.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  if (!entries.length) throw new NameError('empty')
  const taken = new Set(list.map((n) => n.normalize('NFKC').toLowerCase()))
  for (const name of entries) {
    if ([...name].length > 16) throw new NameError('tooLong')
    const key = name.normalize('NFKC').toLowerCase()
    if (taken.has(key)) throw new NameError('duplicate', name)
    taken.add(key)
  }
  return list.concat(entries)
}
