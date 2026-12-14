/** Offline capture checks, no device, model or image upload required. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { describeBuffer, describeFile } from '../src/screenshot-summary.ts'

test('device buffers and streamed files identify the same capture, independent of the path', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'capture-summary-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = join(dir, 'screen.png')
  const png = Buffer.alloc(131073)
  Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(png)
  png.writeUInt32BE(1170, 16)
  png.writeUInt32BE(2532, 20)
  const expected = {
    bytes: png.length, sha256: createHash('sha256').update(png).digest('hex'),
    width: 1170, height: 2532,
  }
  await writeFile(file, png)
  assert.deepEqual(describeBuffer(png, { width: 1, height: 2 }), expected)
  assert.deepEqual(await describeFile(file), expected)
  png[png.length - 1] = 1
  await writeFile(file, png)
  assert.notEqual((await describeFile(file)).sha256, expected.sha256)
  await assert.rejects(describeFile(file, AbortSignal.abort()), { name: 'AbortError' })
})

test('short headers never invent dimensions or copy arbitrary WDA metadata', () => {
  const bytes = Buffer.from('test')
  const base = { bytes: 4, sha256: createHash('sha256').update(bytes).digest('hex') }
  assert.deepEqual(describeBuffer(bytes), base)
  assert.deepEqual(describeBuffer(bytes, { width: 2 }), base)
  assert.deepEqual(describeBuffer(bytes, { width: 3, height: 4, pngBase64: 'ignored' }),
    { ...base, width: 3, height: 4 })
})
