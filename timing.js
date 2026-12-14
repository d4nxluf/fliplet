// Normalized time for a lift, a braking vehicle and a spring-loaded canopy.
export function glide(progress) {
  if (progress <= 0) return 0
  if (progress >= 1) return 1
  return Math.sin(progress * Math.PI / 2) ** 2
}

export function brake(progress) {
  return Math.sin(Math.min(1, Math.max(0, progress)) * Math.PI / 2)
}

export function unfold(progress) {
  if (progress < 0.72) return 1.055 * glide(progress / 0.72)
  return 1 + 0.055 * (1 - glide((progress - 0.72) / 0.28))
}
