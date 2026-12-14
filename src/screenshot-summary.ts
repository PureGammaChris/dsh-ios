/** Local capture provenance. The digest covers only the original image bytes. */
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'

const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

interface SizeHint {
  width?: number
  height?: number
}

function dimensions(header: Buffer, hint?: SizeHint): SizeHint {
  if (header.length >= 24 && header.subarray(0, 8).equals(signature)
    && header.toString('ascii', 12, 16) === 'IHDR') {
    const width = header.readUInt32BE(16)
    const height = header.readUInt32BE(20)
    if (width && height) return { width, height }
  }
  if (hint?.width && hint.height) return { width: hint.width, height: hint.height }
  return {}
}

/** Hash the bytes decoded from WDA just once, before discarding the buffer. */
export function describeBuffer(png: Buffer, hint?: SizeHint) {
  return {
    bytes: png.length,
    sha256: createHash('sha256').update(png).digest('hex'),
    ...dimensions(png, hint),
  }
}

/** Keep at most the 24-byte PNG header between chunks when reading a simulator file. */
export async function describeFile(path: string, signal?: AbortSignal) {
  const hash = createHash('sha256')
  const header = Buffer.alloc(24)
  let bytes = 0
  for await (const part of createReadStream(path, { signal })) {
    const chunk = part as Buffer
    if (bytes < header.length) chunk.copy(header, bytes, 0, header.length - bytes)
    bytes += chunk.length
    hash.update(chunk)
  }
  return { bytes, sha256: hash.digest('hex'), ...dimensions(header.subarray(0, bytes)) }
}
