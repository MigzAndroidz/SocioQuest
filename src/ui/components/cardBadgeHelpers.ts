import type { CardCategory } from '../../engine'

const SHORT_CATEGORY_LABELS: Record<CardCategory, string> = {
  'Colonial Policy': 'Policy',
  'Uprising & Conflict': 'Uprising',
  'Propaganda & Literature': 'Literature',
  'Katipunan & Republic': 'Katipunan',
}

export function getShortCategoryLabel(category: CardCategory): string {
  return SHORT_CATEGORY_LABELS[category] ?? category
}

export function formatCardStatusBadge(
  category: CardCategory,
  isSeed: boolean,
  wasCorrect: boolean
): string {
  const shortCategory = getShortCategoryLabel(category)
  const status = isSeed ? 'SEED' : wasCorrect ? 'OK' : 'MISS'
  return `${shortCategory} · ${status}`
}
