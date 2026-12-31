const ORDER = { active: 0, in_development: 1, coming_soon: 2 }

export function mergeModules(results) {
  const byKey = new Map()
  for (const { plantId, items } of results) {
    for (const item of items) {
      const current = byKey.get(item.key) || {
        key: item.key,
        name: item.name,
        description: item.description,
        entryPath: null,
        scope: item.scope || 'plant',
        status: item.status,
        plantIds: [],
      }
      if (ORDER[item.status] < ORDER[current.status]) current.status = item.status
      if (item.status === 'active') {
        current.entryPath = current.entryPath || item.entry_path
        if (plantId) current.plantIds.push(plantId)
      }
      byKey.set(item.key, current)
    }
  }
  return [...byKey.values()].sort(
    (a, b) => ORDER[a.status] - ORDER[b.status] || a.name.localeCompare(b.name),
  )
}
