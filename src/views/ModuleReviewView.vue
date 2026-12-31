<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import AlertBanner from '../components/AlertBanner.vue'
import Icon from '../components/Icon.vue'
import ModuleCard from '../components/ModuleCard.vue'
import AppHeader from '../components/AppHeader.vue'
import PlantSelector from '../components/PlantSelector.vue'
import { useRouter } from 'vue-router'
import { useModuleReview } from '../composables/useModuleReview'
import { lang, t } from '../i18n'
import { openModuleEntry } from '../lib/navigation'
import { session } from '../stores/session'

const { plants, applied, modules, status, errorKey, init, apply, retry } = useModuleReview(session.user?.id)
const router = useRouter()
const entryNotice = ref(null)

onMounted(init)
watch(lang, () => { document.title = t('pageTitleModules') }, { immediate: true })

const activeModules = computed(() => modules.value.filter((m) => m.status === 'active'))

const accessSummary = computed(() =>
  t('userAccess', {
    plants: t('plantsCount', { n: applied.value.length }),
    modules: t('modulesCount', { n: activeModules.value.length }),
  }),
)

const scopeText = computed(() => {
  const names = plants.value.filter((p) => applied.value.includes(p.id)).map((p) => p.name)
  return names.length ? names.join(', ') : t('noPlantScope')
})

const emptyState = computed(() => {
  if (status.value !== 'ready' || modules.value.length) return null
  if (!plants.value.length) return { title: t('noPlantsTitle'), body: t('noPlantsBody') }
  if (!applied.value.length) return { title: t('noPlantScope'), body: t('noPlantSelectedBody') }
  return { title: t('noModulesTitle'), body: t('noModulesBody') }
})

function openModule(module) {
  if (!module.entryPath) {
    entryNotice.value = t('entryMissing', { name: module.name })
    return
  }
  entryNotice.value = null
  if (router.resolve(module.entryPath).name) {
    router.push(module.entryPath)
    return
  }
  openModuleEntry(module.entryPath, module.plantIds)
}
</script>

<template>
  <div class="min-h-screen flex flex-col bg-bg-subtle">
    <AppHeader v-if="session.user" :user="session.user" :access-summary="accessSummary">
      <template #controls>
        <div class="hidden sm:block h-6 w-px bg-border-default" aria-hidden="true"></div>
        <PlantSelector :plants="plants" :applied="applied" @apply="apply" />
      </template>
    </AppHeader>

    <main class="flex-1 px-gutter-md sm:px-gutter-xl py-gutter-lg sm:py-gutter-xl">
      <div class="max-w-7xl mx-auto flex flex-col gap-gutter-xl">
        <section class="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div class="flex flex-col gap-gutter-xs">
            <h1 class="font-headline text-headline-lg text-brand-primary">{{ t('moduleReviewTitle') }}</h1>
            <p class="font-body text-body-md text-text-primary/80 max-w-prose text-pretty">{{ t('pageSubtitle') }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-gutter-sm bg-bg-surface border border-border-default rounded px-gutter-md py-gutter-sm">
            <Icon name="location_on" class="text-[18px] text-brand-accent" />
            <span class="font-body text-body-sm text-text-secondary">{{ t('activeScopeLabel') }}</span>
            <span id="active-scope-pills" class="font-body text-label-md text-brand-primary">{{ scopeText }}</span>
          </div>
        </section>

        <AlertBanner v-if="entryNotice" tone="error">{{ entryNotice }}</AlertBanner>

        <div v-if="status === 'loading'" class="flex items-center gap-gutter-sm text-text-secondary font-body text-body-md" role="status">
          <Icon name="progress_activity" class="text-[20px] animate-spin" />
          <span>{{ t('loading') }}</span>
        </div>

        <AlertBanner v-else-if="status === 'error'" tone="error">
          {{ t(errorKey) }}
          <template #action>
            <button
              type="button"
              class="inline-flex items-center gap-gutter-xs font-body text-label-lg text-brand-accent hover:text-brand-accent-hover rounded px-gutter-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              @click="retry"
            >
              <Icon name="refresh" class="text-[18px]" />
              <span>{{ t('retry') }}</span>
            </button>
          </template>
        </AlertBanner>

        <section
          v-else-if="emptyState"
          class="bg-bg-surface border border-border-default rounded-md p-section flex flex-col items-center text-center gap-gutter-sm"
        >
          <h2 class="font-headline text-title-lg text-text-primary">{{ emptyState.title }}</h2>
          <p class="font-body text-body-md text-text-secondary max-w-prose">{{ emptyState.body }}</p>
        </section>

        <section
          v-else
          :aria-label="t('modulesGridAriaLabel')"
          class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch"
        >
          <ModuleCard v-for="module in modules" :key="module.key" :module="module" @open="openModule" />
        </section>
      </div>
    </main>
  </div>
</template>
