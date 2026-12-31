<script setup>
import { computed } from 'vue'
import { t } from '../i18n'
import Icon from './Icon.vue'
import { moduleIcon } from './icons'

const props = defineProps({ module: { type: Object, required: true } })
const emit = defineEmits(['open'])

const active = computed(() => props.module.status === 'active')
const badge = computed(() => (props.module.status === 'in_development' ? t('statusInDev') : t('comingSoon')))
</script>

<template>
  <article
    :data-module="module.key"
    class="h-full bg-bg-surface border border-border-default rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-lg"
    :class="active ? 'hover:border-brand-accent transition-colors duration-state-change ease-state-change' : ''"
  >
    <div class="flex flex-col gap-gutter-md">
      <div class="flex items-start justify-between gap-gutter-sm">
        <div
          class="w-11 h-11 rounded bg-bg-subtle border border-border-default flex items-center justify-center shrink-0"
          :class="active ? 'text-brand-primary' : 'text-text-secondary'"
          aria-hidden="true"
        >
          <Icon :name="moduleIcon(module.key)" class="text-[24px]" />
        </div>
        <span
          v-if="active"
          class="font-body text-label-sm text-text-primary bg-status-success-bg border border-status-success/40 px-gutter-12 py-gutter-xs rounded-full inline-flex items-center gap-gutter-xs"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-status-success" aria-hidden="true"></span>
          <span>{{ t('statusActive') }}</span>
        </span>
        <span
          v-else
          class="font-body text-label-sm text-text-primary bg-bg-subtle border border-border-default px-gutter-12 py-gutter-xs rounded-full"
        >{{ badge }}</span>
      </div>
      <h2 class="font-headline text-title-lg text-text-primary">{{ module.name }}</h2>
    </div>

    <div class="pt-gutter-md border-t border-border-default flex items-center justify-between gap-gutter-sm">
      <span class="font-body text-body-sm text-text-secondary tabular-nums">
        <template v-if="active && module.scope === 'global'">{{ t('globalModuleNote') }}</template>
        <template v-else-if="active">{{ t('availableIn', { n: module.plantIds.length }) }}</template>
        <template v-else>{{ module.description }}</template>
      </span>
      <button
        v-if="active"
        type="button"
        class="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-sm bg-brand-accent text-on-brand-accent rounded font-body text-label-lg hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus transition-colors duration-state-change ease-state-change"
        @click="emit('open', module)"
      >
        <span>{{ t('openModule') }}</span>
        <Icon name="arrow_forward" class="text-[18px]" />
      </button>
      <button
        v-else
        type="button"
        disabled
        class="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-sm bg-bg-subtle border border-border-default text-text-secondary rounded font-body text-label-lg cursor-not-allowed"
      >
        <span>{{ t('comingSoon') }}</span>
      </button>
    </div>
  </article>
</template>
