import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const filePath = (relativePath) => fileURLToPath(new URL(relativePath, import.meta.url))
const source = filePath('../artwork/Nyx-icon-source.png')
const iconsDirectory = filePath('../public/icons/')

await mkdir(iconsDirectory, { recursive: true })

const corner = await sharp(source)
  .extract({ left: 0, top: 0, width: 1, height: 1 })
  .raw()
  .toBuffer()
const maskableBackground = { r: corner[0], g: corner[1], b: corner[2], alpha: 1 }
const maskableArtwork = await sharp(source)
  .resize(360, 360, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
  .png()
  .toBuffer()

// ICO contains PNG frames so the legacy browser asset stays in sync too.
const icoSizes = [16, 32, 48, 64, 128, 256]
const icoFrames = await Promise.all(icoSizes.map((size) =>
  sharp(source).resize(size, size, { fit: 'cover' }).png().toBuffer()
))
const icoHeader = Buffer.alloc(6 + icoFrames.length * 16)
icoHeader.writeUInt16LE(1, 2)
icoHeader.writeUInt16LE(icoFrames.length, 4)
let offset = icoHeader.length
for (const [index, frame] of icoFrames.entries()) {
  const entry = 6 + index * 16
  const size = icoSizes[index]
  icoHeader[entry] = size === 256 ? 0 : size
  icoHeader[entry + 1] = icoHeader[entry]
  icoHeader.writeUInt16LE(1, entry + 4)
  icoHeader.writeUInt16LE(32, entry + 6)
  icoHeader.writeUInt32LE(frame.length, entry + 8)
  icoHeader.writeUInt32LE(offset, entry + 12)
  offset += frame.length
}

await Promise.all([
  writeFile(filePath('../public/favicon.ico'), Buffer.concat([icoHeader, ...icoFrames])),
  sharp(source)
    .resize(32, 32, { fit: 'cover' })
    .png({ compressionLevel: 9, palette: true })
    .toFile(filePath('../public/favicon-32.png')),
  sharp(source)
    .resize(180, 180, { fit: 'cover' })
    .png({ compressionLevel: 9 })
    .toFile(filePath('../public/apple-touch-icon.png')),
  sharp(source)
    .resize(192, 192, { fit: 'cover' })
    .png({ compressionLevel: 9 })
    .toFile(filePath('../public/icons/nyx-192.png')),
  sharp(source)
    .resize(512, 512, { fit: 'cover' })
    .png({ compressionLevel: 9 })
    .toFile(filePath('../public/icons/nyx-512.png')),
  sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: maskableBackground,
    },
  })
    .composite([{ input: maskableArtwork, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toFile(filePath('../public/icons/nyx-maskable-512.png')),
])

console.log('Generated optimized Nyx icons')
