import { onBeforeUnmount, ref, watch } from 'vue'
import * as plantsApi from '../api/plants'

export const SEARCH_DEBOUNCE_MS = 250

export function usePlantAdmin() {
  const plants = ref([])
  const status = ref('loading')
  const q = ref('')
  const filter = ref('all')
  let run = 0
  let timer = null

  async function load() {
    const runId = ++run
    status.value = 'loading'
    try {
      const rows = await plantsApi.listPlants({ q: q.value.trim(), status: filter.value })
      if (runId !== run) return
      plants.value = rows
      status.value = 'ready'
    } catch {
      if (runId !== run) return
      status.value = 'error'
    }
  }

  watch(filter, load)
  watch(q, () => {
    clearTimeout(timer)
    timer = setTimeout(load, SEARCH_DEBOUNCE_MS)
  })
  onBeforeUnmount(() => clearTimeout(timer))

  return { plants, status, q, filter, load }
}
