export function displayName(user) {
  return user?.full_name || user?.username || ''
}

export function initials(user) {
  const parts = displayName(user).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  const letters = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]
  return letters.toUpperCase()
}
