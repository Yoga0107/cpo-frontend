export function openModuleEntry(entryPath, plantIds, origin = window.location.origin) {
  const url = new URL(entryPath, origin)
  url.searchParams.set('plants', plantIds.join(','))
  window.location.assign(url.toString())
}
