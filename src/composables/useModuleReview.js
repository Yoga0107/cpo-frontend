import { ref } from 'vue'
import * as modulesApi from '../api/modules'
import * as plantsApi from '../api/plants'
import { mergeModules } from '../lib/mergeModules'
import { readJson, writeJson } from '../lib/storage'

export const scopeKey = (userId) => `cpo.scope.plants.${userId}`

function initialScope(saved, plants) {
  const all = plants.map((p) => p.id)
  if (!Array.isArray(saved)) return all
  if (saved.length === 0) return []
  const valid = all.filter((id) => saved.includes(id))
  return valid.length ? valid : all
}

export function useModuleReview(userId) {
  const plants = ref([])
  const applied = ref([])
  const modules = ref([])
  const status = ref('loading')
  const errorKey = ref('loadError')
  let run = 0

  async function loadModules(runId) {
    if (!applied.value.length) {
      const items = await modulesApi.review(undefined)
      if (runId !== run) return
      modules.value = mergeModules([{ plantId: null, items }])
      status.value = 'ready'
      return
    }
    const results = await Promise.all(
      applied.value.map(async (plantId) => ({ plantId, items: await modulesApi.review(plantId) })),
    )
    if (runId !== run) return
    modules.value = mergeModules(results)
    status.value = 'ready'
  }

  async function guarded(runId, work) {
    try {
      await work()
    } catch (error) {
      if (runId !== run) return
      errorKey.value = error?.code === 'network_error' ? 'errorNetwork' : 'loadError'
      status.value = 'error'
    }
  }

  async function init() {
    const runId = ++run
    status.value = 'loading'
    await guarded(runId, async () => {
      const list = await plantsApi.myPlants()
      if (runId !== run) return
      plants.value = list
      applied.value = initialScope(readJson(scopeKey(userId), null), list)
      await loadModules(runId)
    })
  }

  async function apply(ids) {
    applied.value = ids
    writeJson(scopeKey(userId), ids)
    const runId = ++run
    status.value = 'loading'
    await guarded(runId, () => loadModules(runId))
  }

  async function retry() {
    return plants.value.length ? apply(applied.value) : init()
  }

  return { plants, applied, modules, status, errorKey, init, apply, retry }
}
