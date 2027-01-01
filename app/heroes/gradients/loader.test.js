import { expect, test } from 'vitest'
import { sheetLoader } from './loader.js'

test('two packs share one worker and install each sheet once even when replies arrive in reverse order', async () => {
  const workers = []
  const requests = []
  const installed = []
  class Worker {
    constructor() {
      workers.push(this)
    }
    postMessage(message) {
      requests.push(message)
    }
  }
  const document = {
    defaultView: { Worker, URL: { createObjectURL: (blob) => blob.url, revokeObjectURL() {} } },
    createElement: () => ({}),
    head: {
      append(link) {
        installed.push(link.href)
        link.onload()
      }
    }
  }
  const first = sheetLoader('first')
  const second = sheetLoader('second')
  const a = first(document)
  const b = second(document)
  expect(first(document)).toBe(a)
  expect(workers).toHaveLength(1)
  expect(requests.map((r) => r.name)).toEqual(['first', 'second'])
  for (const { name, requestId } of requests.reverse()) {
    workers[0].onmessage({ data: { requestId, blob: { url: name } } })
    if (name === 'second') {
      await b
      expect(installed).toEqual(['second'])
    }
  }
  await a
  expect(installed).toEqual(['second', 'first'])
  expect(second(document)).toBe(b)
})
