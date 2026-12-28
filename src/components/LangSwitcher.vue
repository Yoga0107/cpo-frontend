<script setup>
import { lang, setLang, t } from '../i18n'
import Icon from './Icon.vue'

const active = 'min-h-[32px] px-gutter-sm py-gutter-xs rounded-sm bg-bg-surface text-text-primary shadow-sm font-body text-label-sm font-semibold transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'
const inactive = 'min-h-[32px] px-gutter-sm py-gutter-xs rounded-sm text-text-primary/80 hover:text-text-primary font-body text-label-sm transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'
</script>

<template>
  <div
    role="group"
    :aria-label="t('langGroupAriaLabel')"
    class="inline-flex items-center gap-gutter-xs p-0.5 rounded bg-bg-subtle border border-border-default"
  >
    <Icon name="language" class="text-[16px] text-text-primary/80 pl-gutter-sm pr-gutter-xs box-content" />
    <button
      v-for="code in ['en', 'id']"
      :key="code"
      type="button"
      :data-lang="code"
      :aria-pressed="lang === code"
      :class="lang === code ? active : inactive"
      @click="setLang(code)"
    >{{ code.toUpperCase() }}</button>
  </div>
</template>
