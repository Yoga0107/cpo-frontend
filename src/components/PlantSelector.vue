<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { t } from '../i18n'
import Icon from './Icon.vue'

const props = defineProps({
  plants: { type: Array, required: true },
  applied: { type: Array, required: true },
})
const emit = defineEmits(['apply'])

const open = ref(false)
const draft = ref([...props.applied])
const root = ref(null)

watch(() => props.applied, (value) => { if (!open.value) draft.value = [...value] })

const summary = computed(() => {
  const picked = props.plants.filter((p) => props.applied.includes(p.id))
  if (!props.plants.length || !picked.length) return t('noPlantSummary')
  if (picked.length === 1) return picked[0].name
  if (picked.length === props.plants.length) return `${t('allPlantsPrefix')} (${picked.length})`
  return `${picked.length} ${t('selectedPlantsSuffix')}`
})

const hint = computed(
  () => `${draft.value.length} ${draft.value.length === 1 ? t('plantCountSingleSuffix') : t('plantCountSuffix')}`,
)

function toggle() {
  open.value = !open.value
  if (open.value) draft.value = [...props.applied]
}

function close() {
  open.value = false
}

function apply() {
  emit('apply', props.plants.filter((p) => draft.value.includes(p.id)).map((p) => p.id))
  close()
}

function only(id) {
  draft.value = [id]
  apply()
}

function onPointerDown(event) {
  if (open.value && root.value && !root.value.contains(event.target)) close()
}

function onKeydown(event) {
  if (event.key === 'Escape' && open.value) close()
}

onMounted(() => {
  document.addEventListener('pointerdown', onPointerDown)
  document.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div ref="root" class="relative">
    <button
      id="plant-selector-btn"
      type="button"
      aria-haspopup="dialog"
      :aria-expanded="open"
      class="inline-flex items-center gap-gutter-sm min-h-[40px] px-gutter-md py-gutter-sm bg-bg-surface border border-border-default rounded shadow-sm text-body-md text-text-primary hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus transition-colors duration-state-change ease-state-change"
      @click="toggle"
    >
      <Icon name="factory" class="text-[18px] text-brand-accent" />
      <span class="hidden sm:inline text-text-secondary font-body text-label-md">{{ t('plantLabel') }}</span>
      <span id="plant-summary-label" class="font-body text-label-lg text-text-primary">{{ summary }}</span>
      <Icon name="expand_more" class="text-[18px] text-text-secondary" />
    </button>

    <div
      v-if="open"
      id="plant-dropdown"
      role="dialog"
      :aria-label="t('plantDialogAriaLabel')"
      class="absolute right-0 mt-gutter-sm w-80 max-w-[calc(100vw-2rem)] bg-bg-surface border border-border-default rounded-md shadow-sm p-gutter-md z-40 flex flex-col gap-gutter-12"
    >
      <div class="flex items-center justify-between border-b border-border-default pb-gutter-sm">
        <div class="flex flex-col">
          <span class="font-body text-label-lg text-text-primary">{{ t('selectPlantTitle') }}</span>
          <span class="font-body text-body-sm text-text-secondary">{{ t('selectPlantSubtitle') }}</span>
        </div>
        <button
          type="button"
          class="font-body text-label-sm text-brand-accent hover:text-brand-accent-hover px-gutter-xs py-gutter-xs rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          @click="draft = plants.map((p) => p.id)"
        >{{ t('selectAll') }}</button>
      </div>

      <div class="flex flex-col gap-gutter-xs max-h-72 overflow-y-auto">
        <div
          v-for="plant in plants"
          :key="plant.id"
          class="flex items-center justify-between gap-gutter-sm px-gutter-sm py-gutter-xs rounded hover:bg-bg-subtle"
        >
          <label class="inline-flex items-center gap-gutter-sm cursor-pointer flex-1 min-h-[36px]">
            <input
              v-model="draft"
              type="checkbox"
              name="plant"
              :value="plant.id"
              class="w-4 h-4 rounded-sm border-border-default text-brand-accent focus:ring-2 focus:ring-border-focus"
            />
            <span class="font-body text-body-md text-text-primary">{{ plant.name }}</span>
          </label>
          <button
            type="button"
            class="font-body text-label-sm text-brand-accent hover:text-brand-accent-hover px-gutter-xs py-gutter-xs rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            @click="only(plant.id)"
          >{{ t('onlyThis') }}</button>
        </div>
      </div>

      <div class="flex items-center justify-between gap-gutter-sm border-t border-border-default pt-gutter-sm">
        <span class="font-body text-body-sm text-text-secondary">{{ hint }}</span>
        <button
          type="button"
          class="inline-flex items-center justify-center min-h-[36px] px-gutter-md py-gutter-xs bg-brand-accent text-on-brand-accent rounded font-body text-label-lg hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          @click="apply"
        >{{ t('applyBtn') }}</button>
      </div>
    </div>
  </div>
</template>
