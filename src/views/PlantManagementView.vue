<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import * as plantsApi from '../api/plants'
import AlertBanner from '../components/AlertBanner.vue'
import AppHeader from '../components/AppHeader.vue'
import Icon from '../components/Icon.vue'
import Modal from '../components/Modal.vue'
import PlantFormModal from '../components/PlantFormModal.vue'
import PlantMembersModal from '../components/PlantMembersModal.vue'
import { usePlantAdmin } from '../composables/usePlantAdmin'
import { lang, t } from '../i18n'
import { session } from '../stores/session'

const { plants, status, q, filter, load } = usePlantAdmin()

const formFor = ref(undefined)
const membersFor = ref(null)
const confirmFor = ref(null)
const notice = ref(null)
const busy = ref(new Set())
const confirming = ref(false)

onMounted(load)
watch(lang, () => { document.title = t('pageTitlePlants') }, { immediate: true })

const filters = [
  { value: 'all', label: 'filterAll' },
  { value: 'active', label: 'filterActive' },
  { value: 'inactive', label: 'filterInactive' },
]

const filtered = computed(() => q.value.trim() !== '' || filter.value !== 'all')

const input = 'w-full min-h-[40px] pl-10 pr-gutter-md py-gutter-sm bg-bg-surface border border-border-default rounded shadow-sm text-body-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-border-focus/20'
const rowButton = 'inline-flex items-center gap-gutter-xs min-h-[36px] px-gutter-sm py-gutter-xs rounded font-body text-label-md hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus transition-colors duration-state-change ease-state-change'

function say(tone, key, name) {
  notice.value = { tone, text: t(key, { name }) }
}

async function onSaved(saved, kind) {
  formFor.value = undefined
  say('success', kind === 'created' ? 'plantCreated' : 'plantUpdated', saved.name)
  await load()
}

async function setActive(plant, active) {
  notice.value = null
  busy.value = new Set(busy.value).add(plant.id)
  try {
    await plantsApi.updatePlant(plant.id, { is_active: active })
    say('success', active ? 'plantActivated' : 'plantDeactivated', plant.name)
    await load()
  } catch {
    notice.value = { tone: 'error', text: t('toggleFailed') }
  } finally {
    const next = new Set(busy.value)
    next.delete(plant.id)
    busy.value = next
  }
}

async function confirmDeactivate() {
  const plant = confirmFor.value
  confirming.value = true
  await setActive(plant, false)
  confirming.value = false
  confirmFor.value = null
}
</script>

<template>
  <div class="min-h-screen flex flex-col bg-bg-subtle">
    <AppHeader v-if="session.user" :user="session.user" />

    <main class="flex-1 px-gutter-md sm:px-gutter-xl py-gutter-lg sm:py-gutter-xl">
      <div class="max-w-7xl mx-auto flex flex-col gap-gutter-lg">
        <section class="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div class="flex flex-col gap-gutter-xs">
            <h1 class="font-headline text-headline-lg text-brand-primary">{{ t('plantMgmtTitle') }}</h1>
            <p class="font-body text-body-md text-text-primary/80 max-w-prose text-pretty">{{ t('plantMgmtSubtitle') }}</p>
          </div>
          <button
            id="add-plant-btn"
            type="button"
            class="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-lg py-gutter-sm bg-brand-accent text-on-brand-accent rounded shadow-sm font-body text-label-lg hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change"
            @click="formFor = null"
          >
            <Icon name="add" class="text-[20px]" />
            <span>{{ t('addPlant') }}</span>
          </button>
        </section>

        <AlertBanner v-if="notice" :tone="notice.tone">{{ notice.text }}</AlertBanner>

        <section class="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <label class="relative block w-full sm:max-w-sm">
            <span class="sr-only">{{ t('searchLabel') }}</span>
            <Icon name="search" class="text-[20px] text-text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input id="plant-search" v-model="q" type="search" autocomplete="off" :placeholder="t('searchPlaceholder')" :class="input" />
          </label>
          <div role="group" :aria-label="t('filterAriaLabel')" class="inline-flex items-center gap-gutter-xs p-0.5 rounded bg-bg-surface border border-border-default self-start">
            <button
              v-for="option in filters"
              :key="option.value"
              type="button"
              :data-filter="option.value"
              :aria-pressed="filter === option.value"
              class="min-h-[32px] px-gutter-12 py-gutter-xs rounded-sm font-body text-label-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              :class="filter === option.value ? 'bg-brand-primary text-on-brand-primary' : 'text-text-secondary hover:text-text-primary hover:bg-bg-subtle'"
              @click="filter = option.value"
            >{{ t(option.label) }}</button>
          </div>
        </section>

        <div v-if="status === 'loading' && !plants.length" class="flex items-center gap-gutter-sm text-text-secondary font-body text-body-md" role="status">
          <Icon name="progress_activity" class="text-[20px] animate-spin" />
          <span>{{ t('loading') }}</span>
        </div>

        <AlertBanner v-else-if="status === 'error'" tone="error">
          {{ t('plantsLoadError') }}
          <template #action>
            <button type="button" class="inline-flex items-center gap-gutter-xs font-body text-label-lg text-brand-accent hover:text-brand-accent-hover rounded px-gutter-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" @click="load">
              <Icon name="refresh" class="text-[18px]" />
              <span>{{ t('retry') }}</span>
            </button>
          </template>
        </AlertBanner>

        <section v-else-if="!plants.length" class="bg-bg-surface border border-border-default rounded-md p-section flex flex-col items-center text-center gap-gutter-sm">
          <h2 class="font-headline text-title-lg text-text-primary">{{ filtered ? t('plantsNoMatchTitle') : t('plantsEmptyTitle') }}</h2>
          <p class="font-body text-body-md text-text-secondary max-w-prose">{{ filtered ? t('plantsNoMatchBody') : t('plantsEmptyBody') }}</p>
        </section>

        <section v-else class="bg-bg-surface border border-border-default rounded-md overflow-x-auto">
          <table class="w-full min-w-[720px] text-left">
            <thead>
              <tr class="border-b border-border-default bg-bg-subtle">
                <th scope="col" class="px-gutter-lg py-gutter-12 font-body text-label-md text-text-secondary">{{ t('colCode') }}</th>
                <th scope="col" class="px-gutter-lg py-gutter-12 font-body text-label-md text-text-secondary">{{ t('colName') }}</th>
                <th scope="col" class="px-gutter-lg py-gutter-12 font-body text-label-md text-text-secondary">{{ t('colStatus') }}</th>
                <th scope="col" class="px-gutter-lg py-gutter-12 font-body text-label-md text-text-secondary">{{ t('colMembers') }}</th>
                <th scope="col" class="px-gutter-lg py-gutter-12 font-body text-label-md text-text-secondary text-right">{{ t('colActions') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border-default">
              <tr v-for="plant in plants" :key="plant.id" :data-plant="plant.code" :class="plant.is_active ? '' : 'bg-bg-subtle/60'">
                <td class="px-gutter-lg py-gutter-12 font-body text-label-lg text-text-primary">{{ plant.code }}</td>
                <td class="px-gutter-lg py-gutter-12 font-body text-body-md" :class="plant.is_active ? 'text-text-primary' : 'text-text-secondary'">{{ plant.name }}</td>
                <td class="px-gutter-lg py-gutter-12">
                  <span
                    v-if="plant.is_active"
                    class="font-body text-label-sm text-text-primary bg-status-success-bg border border-status-success/40 px-gutter-12 py-gutter-xs rounded-full inline-flex items-center gap-gutter-xs"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-status-success" aria-hidden="true"></span>
                    <span>{{ t('statusActive') }}</span>
                  </span>
                  <span v-else class="font-body text-label-sm text-text-primary bg-bg-subtle border border-border-default px-gutter-12 py-gutter-xs rounded-full">{{ t('statusInactive') }}</span>
                </td>
                <td class="px-gutter-lg py-gutter-12 font-body text-body-md text-text-primary tabular-nums">{{ t('membersCount', { n: plant.member_count }) }}</td>
                <td class="px-gutter-lg py-gutter-12">
                  <div class="flex items-center justify-end gap-gutter-xs">
                    <button type="button" data-action="members" :class="[rowButton, 'text-text-primary']" @click="membersFor = plant">
                      <Icon name="group" class="text-[18px]" /><span>{{ t('viewMembers') }}</span>
                    </button>
                    <button type="button" data-action="edit" :class="[rowButton, 'text-text-primary']" @click="formFor = plant">
                      <Icon name="edit" class="text-[18px]" /><span>{{ t('edit') }}</span>
                    </button>
                    <button
                      v-if="plant.is_active"
                      type="button"
                      data-action="deactivate"
                      :disabled="busy.has(plant.id)"
                      :class="[rowButton, 'text-status-error hover:!bg-status-error-bg']"
                      @click="confirmFor = plant"
                    >
                      <Icon name="block" class="text-[18px]" /><span>{{ t('deactivate') }}</span>
                    </button>
                    <button
                      v-else
                      type="button"
                      data-action="activate"
                      :disabled="busy.has(plant.id)"
                      :class="[rowButton, 'text-brand-accent']"
                      @click="setActive(plant, true)"
                    >
                      <Icon name="check_circle" class="text-[18px]" /><span>{{ t('activate') }}</span>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </main>

    <PlantFormModal v-if="formFor !== undefined" :plant="formFor" @close="formFor = undefined" @saved="onSaved" />
    <PlantMembersModal v-if="membersFor" :plant="membersFor" @close="membersFor = null" />

    <Modal v-if="confirmFor" :title="t('confirmDeactivateTitle', { name: confirmFor.name })" @close="confirmFor = null">
      <p class="font-body text-body-md text-text-primary">{{ t('confirmDeactivateBody', { n: confirmFor.member_count }) }}</p>
      <template #footer>
        <button type="button" class="inline-flex items-center justify-center min-h-[40px] px-gutter-md py-gutter-sm bg-bg-surface border border-border-default text-text-primary rounded font-body text-label-lg hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" @click="confirmFor = null">{{ t('cancel') }}</button>
        <button
          id="confirm-deactivate-btn"
          type="button"
          :disabled="confirming"
          class="inline-flex items-center justify-center min-h-[40px] px-gutter-md py-gutter-sm bg-status-error text-on-brand-accent rounded font-body text-label-lg hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-80"
          @click="confirmDeactivate"
        >{{ t('deactivate') }}</button>
      </template>
    </Modal>
  </div>
</template>
