import { readFileSync } from 'node:fs'
import { validateCardsDataset } from '../src/data/cards.schema.ts'

const cardsUrl = new URL('../src/data/cards.json', import.meta.url)
const rawText = readFileSync(cardsUrl, 'utf8')
const parsed: unknown = JSON.parse(rawText)
const result = validateCardsDataset(parsed)

console.log(
  `SocioQuest Card Validator: ${result.stats.total} cards ` +
    `(Ch1:${result.stats.perChapter[1]}, Ch2:${result.stats.perChapter[2]}, ` +
    `Ch3:${result.stats.perChapter[3]}, Ch4:${result.stats.perChapter[4]})`
)
console.log(
  `Verification status: ${result.stats.verifiedCount} verified, ${result.stats.unverifiedCount} pending review`
)

if (result.warnings.length > 0) {
  console.log('\nWarnings:')
  for (const w of result.warnings) {
    console.log(`  - ${w}`)
  }
}

if (!result.valid) {
  console.error('\nErrors:')
  for (const err of result.errors) {
    console.error(`  - ${err}`)
  }
  process.exit(1)
}

console.log('\nAll schema & ambiguity checks passed.')
