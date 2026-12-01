/**
 * Rebuild every SocioQuest icon from the master logo.
 *
 *   npm run icons
 *
 * Input (do not re-encode): public/assets/branding/socioquest-logo-master.jpg
 * Replace that file with a new master, then run this script again.
 *
 * Square icons crop the Katipunero, flag, and sun (the part that still
 * reads at 32px). The full wide logo is used for the hero, Open Graph
 * image, and the Android splash plate.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(import.meta.dirname, '..')
const masterPath = path.join(root, 'public/assets/branding/socioquest-logo-master.jpg')
const BLACK = { r: 0, g: 0, b: 0, alpha: 1 }
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 }

/**
 * Source pixels on the 1536×1024 master. This frame holds the flag,
 * the Katipunero, and the sun, and stops above the wordmark so a 32px
 * favicon is not a chopped "Socio".
 */
const MARK_CROP = { left: 80, top: 0, width: 900, height: 548 }

const LAUNCHER_DENSITIES = [
  ['mipmap-mdpi', 48],
  ['mipmap-hdpi', 72],
  ['mipmap-xhdpi', 96],
  ['mipmap-xxhdpi', 144],
  ['mipmap-xxxhdpi', 192],
]

const FOREGROUND_DENSITIES = [
  ['mipmap-mdpi', 108],
  ['mipmap-hdpi', 162],
  ['mipmap-xhdpi', 216],
  ['mipmap-xxhdpi', 324],
  ['mipmap-xxxhdpi', 432],
]

function previewPath() {
  const flag = process.argv.indexOf('--preview')
  if (flag !== -1 && process.argv[flag + 1]) return process.argv[flag + 1]
  return null
}

async function ensureDir(filePath) {
  await mkdir(path.dirname(filePath), { recursive: true })
}

async function writePng(filePath, buffer) {
  await ensureDir(filePath)
  await writeFile(filePath, buffer)
}

async function fitOnCanvas(input, size, { padding = 0, background = BLACK } = {}) {
  const inner = Math.max(1, Math.round(size * (1 - padding * 2)))
  const resized = await sharp(input)
    .resize(inner, inner, { kernel: 'lanczos3', fit: 'fill' })
    .png()
    .toBuffer()
  return sharp({
    create: { width: size, height: size, channels: 4, background },
  })
    .composite([{ input: resized, gravity: 'center' }])
    .png()
    .toBuffer()
}

function maskSvg(size, kind) {
  if (kind === 'circle') {
    const r = size / 2
    return Buffer.from(
      `<svg width="${size}" height="${size}"><circle cx="${r}" cy="${r}" r="${r}" fill="#fff"/></svg>`
    )
  }
  const n = 4.6
  const a = size / 2
  const steps = 80
  const pts = []
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * Math.PI * 2
    const ct = Math.cos(t)
    const st = Math.sin(t)
    const x = a + a * Math.sign(ct) * Math.abs(ct) ** (2 / n)
    const y = a + a * Math.sign(st) * Math.abs(st) ** (2 / n)
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`)
  }
  return Buffer.from(
    `<svg width="${size}" height="${size}"><path d="M ${pts.join(' L ')} Z" fill="#fff"/></svg>`
  )
}

async function applyMask(input, kind) {
  const meta = await sharp(input).metadata()
  const size = meta.width
  return sharp(input)
    .ensureAlpha()
    .composite([{ input: maskSvg(size, kind), blend: 'dest-in' }])
    .png()
    .toBuffer()
}

function writeIco(images) {
  const count = images.length
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(count, 4)
  let offset = 6 + 16 * count
  const entries = []
  for (const { size, buffer } of images) {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(size >= 256 ? 0 : size, 0)
    entry.writeUInt8(size >= 256 ? 0 : size, 1)
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(buffer.length, 8)
    entry.writeUInt32LE(offset, 12)
    entries.push(entry)
    offset += buffer.length
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.buffer)])
}

async function buildMark() {
  const cropped = await sharp(masterPath).extract(MARK_CROP).png().toBuffer()
  const fitted = await sharp(cropped)
    .resize(1024, 1024, {
      kernel: 'lanczos3',
      fit: 'contain',
      background: BLACK,
    })
    .png()
    .toBuffer()
  return sharp({
    create: { width: 1024, height: 1024, channels: 4, background: BLACK },
  })
    .composite([{ input: fitted, gravity: 'center' }])
    .png()
    .toBuffer()
}

async function buildWidePlate(width, height, maxLogoWidth) {
  const maxLogoHeight = Math.round(height * 0.86)
  const logo = await sharp(masterPath)
    .resize(maxLogoWidth, maxLogoHeight, {
      kernel: 'lanczos3',
      fit: 'inside',
      background: BLACK,
    })
    .png()
    .toBuffer()
  return sharp({
    create: { width, height, channels: 3, background: BLACK },
  })
    .composite([{ input: logo, gravity: 'center' }])
    .png()
    .toBuffer()
}

async function buildPreview({ mark, maskable, foreground, og }) {
  const cellW = 180
  const cellH = 168
  const labelH = 32
  const cols = 6
  const rows = 2
  const width = cols * cellW
  const height = 24 + rows * (labelH + cellH)
  const tiles = []

  async function place(buffer, boxW, boxH, label, col, row) {
    const meta = await sharp(buffer).metadata()
    const image =
      meta.width === boxW && meta.height === boxH
        ? buffer
        : await sharp(buffer)
            .resize(boxW, boxH, { kernel: 'lanczos3', fit: 'contain', background: CLEAR })
            .png()
            .toBuffer()
    const placed = await sharp(image).metadata()
    const left = col * cellW + Math.round((cellW - placed.width) / 2)
    const top = 16 + row * (labelH + cellH) + labelH + Math.round((cellH - placed.height) / 2)
    tiles.push({ input: image, left, top })
    const caption = Buffer.from(
      `<svg width="${cellW}" height="${labelH}"><text x="${cellW / 2}" y="20" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#1E293B">${label}</text></svg>`
    )
    tiles.push({ input: caption, left: col * cellW, top: 12 + row * (labelH + cellH) })
  }

  const onBlack = async (buffer, size) =>
    sharp({ create: { width: size, height: size, channels: 4, background: BLACK } })
      .composite([
        {
          input: await sharp(buffer).resize(size, size, { fit: 'contain', background: CLEAR }).png().toBuffer(),
          gravity: 'center',
        },
      ])
      .png()
      .toBuffer()

  const fav16 = await sharp(mark).resize(16, 16, { kernel: 'lanczos3' }).png().toBuffer()
  const fav32 = await sharp(mark).resize(32, 32, { kernel: 'lanczos3' }).png().toBuffer()
  const adaptivePlate = await onBlack(foreground, 432)
  const circle = await applyMask(adaptivePlate, 'circle')
  const squircle = await applyMask(adaptivePlate, 'squircle')
  const round = circle

  await place(await sharp(fav16).resize(128, 128, { kernel: 'nearest' }).png().toBuffer(), 128, 128, 'favicon 16 ×8', 0, 0)
  await place(await sharp(fav32).resize(128, 128, { kernel: 'nearest' }).png().toBuffer(), 128, 128, 'favicon 32 ×4', 1, 0)
  await place(mark, 132, 132, 'square mark', 2, 0)
  await place(maskable, 132, 132, 'maskable', 3, 0)
  await place(og, 168, 88, 'Open Graph', 4, 0)
  await place(masterPath, 168, 112, 'wide master', 5, 0)

  await place(foreground, 132, 132, 'adaptive foreground', 0, 1)
  await place(circle, 132, 132, 'adaptive circle', 1, 1)
  await place(squircle, 132, 132, 'adaptive squircle', 2, 1)
  await place(round, 132, 132, 'round launcher', 3, 1)
  await place(
    await sharp(mark).resize(48, 48).resize(128, 128, { kernel: 'nearest' }).png().toBuffer(),
    128,
    128,
    'mdpi 48',
    4,
    1
  )
  await place(await sharp(mark).resize(192, 192).png().toBuffer(), 132, 132, '192 launcher', 5, 1)

  return sharp({
    create: { width, height, channels: 3, background: { r: 250, g: 246, b: 238 } },
  })
    .composite(tiles)
    .png()
    .toBuffer()
}

async function main() {
  const mark = await buildMark()
  const maskable512 = await fitOnCanvas(mark, 512, { padding: 0.11, background: BLACK })
  const foreground432 = await fitOnCanvas(mark, 432, { padding: 0.2, background: CLEAR })

  const publicIcons = path.join(root, 'public/icons')
  const sizes = {
    'favicon-16x16.png': 16,
    'favicon-32x32.png': 32,
    'icon-192.png': 192,
    'icon-512.png': 512,
  }
  for (const [name, size] of Object.entries(sizes)) {
    await writePng(
      path.join(publicIcons, name),
      await sharp(mark).resize(size, size, { kernel: 'lanczos3' }).png().toBuffer()
    )
  }
  await writePng(
    path.join(root, 'public/apple-touch-icon.png'),
    await sharp(mark).resize(180, 180, { kernel: 'lanczos3' }).png().toBuffer()
  )
  await writePng(path.join(publicIcons, 'icon-maskable-192.png'), await fitOnCanvas(mark, 192, { padding: 0.11, background: BLACK }))
  await writePng(path.join(publicIcons, 'icon-maskable-512.png'), maskable512)

  const og = await buildWidePlate(1200, 630, 960)
  await writePng(path.join(root, 'public/og-image.png'), og)

  const icoImages = []
  for (const size of [16, 32, 48]) {
    icoImages.push({
      size,
      buffer: await sharp(mark).resize(size, size, { kernel: 'lanczos3' }).png().toBuffer(),
    })
  }
  const ico = writeIco(icoImages)
  await writePng(path.join(root, 'src/app/favicon.ico'), ico)
  await writeFile(path.join(root, 'public/favicon.ico'), ico)

  const res = path.join(root, 'android/app/src/main/res')
  for (const [folder, size] of LAUNCHER_DENSITIES) {
    const square = await sharp(mark).resize(size, size, { kernel: 'lanczos3' }).png().toBuffer()
    await writePng(path.join(res, folder, 'ic_launcher.png'), square)
    const roundPlate = await fitOnCanvas(mark, size, { padding: 0.2, background: BLACK })
    await writePng(path.join(res, folder, 'ic_launcher_round.png'), await applyMask(roundPlate, 'circle'))
  }
  for (const [folder, size] of FOREGROUND_DENSITIES) {
    await writePng(
      path.join(res, folder, 'ic_launcher_foreground.png'),
      await fitOnCanvas(mark, size, { padding: 0.2, background: CLEAR })
    )
  }

  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`
  for (const name of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
    const filePath = path.join(res, 'mipmap-anydpi-v26', name)
    await ensureDir(filePath)
    await writeFile(filePath, adaptiveXml)
  }
  const colorXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#000000</color>
</resources>
`
  const colorPath = path.join(res, 'values/ic_launcher_background.xml')
  await ensureDir(colorPath)
  await writeFile(colorPath, colorXml)

  const splash = await buildWidePlate(1080, 1920, 920)
  await writePng(path.join(res, 'drawable-nodpi/splash.png'), splash)

  const outPreview = previewPath()
  if (outPreview) {
    const sheet = await buildPreview({
      mark,
      maskable: maskable512,
      foreground: foreground432,
      og,
    })
    await writePng(outPreview, sheet)
    console.log(`preview ${outPreview}`)
  }
  console.log('icons generated from', path.relative(root, masterPath))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
