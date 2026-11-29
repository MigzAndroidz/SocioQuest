import {
  closestCenter,
  pointerWithin,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core'

export const timelineCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args)
  if (pointerCollisions.length > 0) {
    return pointerCollisions
  }

  const activeCenterY =
    args.collisionRect.top + args.collisionRect.height / 2
  const nearbyDroppables = args.droppableContainers.filter((container) => {
    const rect = args.droppableRects.get(container.id)
    if (!rect) return false
    const slotCenterY = rect.top + rect.height / 2
    return Math.abs(activeCenterY - slotCenterY) <= 84
  })

  if (nearbyDroppables.length === 0) return []
  return closestCenter({ ...args, droppableContainers: nearbyDroppables })
}

export const timelineKeyboardCoordinates: KeyboardCoordinateGetter = (
  event,
  { currentCoordinates, context }
) => {
  const { active, collisionRect, droppableRects } = context
  if (!active || !collisionRect) return undefined

  const slots = Array.from(droppableRects.entries())
    .filter(([id]) => String(id).startsWith('slot-'))
    .sort(([, a], [, b]) => a.left - b.left)

  if (slots.length === 0) return undefined

  const currentCenterX = currentCoordinates.x + collisionRect.width / 2
  const currentCenterY = currentCoordinates.y + collisionRect.height / 2

  let nearestIdx = 0
  let bestDist = Infinity
  slots.forEach(([, rect], idx) => {
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const d = Math.hypot(cx - currentCenterX, cy - currentCenterY)
    if (d < bestDist) {
      bestDist = d
      nearestIdx = idx
    }
  })

  const onTrackAlready =
    Math.abs(
      currentCenterY -
        (slots[nearestIdx][1].top + slots[nearestIdx][1].height / 2)
    ) < 70

  let targetIdx = nearestIdx
  if (!onTrackAlready) {
    if (
      event.key === 'ArrowUp' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight'
    ) {
      targetIdx = Math.floor(slots.length / 2)
    } else {
      return undefined
    }
  } else if (event.key === 'ArrowLeft') {
    targetIdx = Math.max(0, nearestIdx - 1)
  } else if (event.key === 'ArrowRight') {
    targetIdx = Math.min(slots.length - 1, nearestIdx + 1)
  } else {
    return undefined
  }

  event.preventDefault()
  const targetRect = slots[targetIdx][1]
  const targetCenterX = targetRect.left + targetRect.width / 2
  const targetCenterY = targetRect.top + targetRect.height / 2

  return {
    x: targetCenterX - collisionRect.width / 2,
    y: targetCenterY - collisionRect.height / 2,
  }
}
