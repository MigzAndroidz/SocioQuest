import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

function channel(hex: string, index: number): number {
  const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  return (
    0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2)
  )
}

function contrast(a: string, b: string): number {
  const left = luminance(a)
  const right = luminance(b)
  const [hi, lo] = left > right ? [left, right] : [right, left]
  return (hi + 0.05) / (lo + 0.05)
}

function mix(foreground: string, background: string, amount: number): string {
  const part = (index: number) => {
    const from = parseInt(foreground.slice(1 + index * 2, 3 + index * 2), 16)
    const to = parseInt(background.slice(1 + index * 2, 3 + index * 2), 16)
    return Math.round(from * amount + to * (1 - amount))
      .toString(16)
      .padStart(2, '0')
  }
  return `#${part(0)}${part(1)}${part(2)}`
}

function token(block: string, name: string): string {
  const match = block.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`))
  if (!match?.[1]) throw new Error(`Missing ${name}`)
  return match[1].toLowerCase()
}

describe('Result colors meet WCAG AA for text', () => {
  const css = fs.readFileSync(
    path.resolve(process.cwd(), 'src/ui/styles/tokens.css'),
    'utf8'
  )
  const light = css.slice(css.indexOf(':root {'), css.indexOf("[data-theme='dark']"))
  const dark = css.slice(
    css.indexOf("[data-theme='dark']"),
    css.indexOf('@media (prefers-color-scheme: dark)')
  )

  it('keeps white text on result fills and result ink on faces at 4.5:1', () => {
    for (const block of [light, dark]) {
      const surface = token(block, '--sq-bg-surface')
      const title = token(block, '--sq-ink-primary')
      const body = token(block, '--sq-ink-secondary')
      const onFill = token(block, '--sq-result-on-fill')
      for (const tone of ['correct', 'wrong'] as const) {
        const fill = token(block, `--sq-result-${tone}-fill`)
        const ink = token(block, `--sq-result-${tone}-ink`)
        const wash = token(block, `--sq-result-${tone}-wash`)
        const freshFace = mix(wash, surface, 0.28)
        const historyFace = mix(wash, surface, 0.1)
        expect(contrast(onFill, fill), `${tone} fill`).toBeGreaterThanOrEqual(4.5)
        expect(contrast(ink, surface), `${tone} ink on surface`).toBeGreaterThanOrEqual(4.5)
        expect(contrast(ink, freshFace), `${tone} ink on fresh face`).toBeGreaterThanOrEqual(4.5)
        expect(contrast(title, freshFace), `${tone} title`).toBeGreaterThanOrEqual(4.5)
        expect(contrast(body, freshFace), `${tone} explanation`).toBeGreaterThanOrEqual(4.5)
        expect(contrast(title, historyFace), `${tone} history title`).toBeGreaterThanOrEqual(4.5)
        expect(contrast(body, historyFace), `${tone} history explanation`).toBeGreaterThanOrEqual(
          4.5
        )
      }
    }
  })
})
