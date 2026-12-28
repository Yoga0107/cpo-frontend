<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { t } from '../i18n'
import { displayName, initials } from '../lib/user'
import Icon from './Icon.vue'

defineProps({
  user: { type: Object, required: true },
  accessSummary: { type: String, default: '' },
})
const emit = defineEmits(['signout'])

const open = ref(false)
const root = ref(null)

function onPointerDown(event) {
  if (open.value && root.value && !root.value.contains(event.target)) open.value = false
}
function onKeydown(event) {
  if (event.key === 'Escape') open.value = false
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
      id="user-menu-btn"
      type="button"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-label="t('userMenuAriaLabel')"
      class="inline-flex items-center gap-gutter-12 min-h-[40px] px-gutter-sm py-gutter-xs rounded hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus transition-colors duration-state-change ease-state-change"
      @click="open = !open"
    >
      <div
        class="w-9 h-9 rounded-full bg-brand-primary text-on-brand-primary flex items-center justify-center font-headline text-label-lg shrink-0"
        aria-hidden="true"
      >{{ initials(user) }}</div>
      <div class="hidden md:flex flex-col items-start text-left max-w-[180px]">
        <span class="font-body text-label-lg text-text-primary leading-tight truncate max-w-full">{{ displayName(user) }}</span>
        <span class="font-body text-body-sm text-text-secondary leading-tight truncate max-w-full">{{ user.email }}</span>
      </div>
      <Icon name="expand_more" class="hidden md:inline-block text-[18px] text-text-secondary" />
    </button>

    <div
      v-if="open"
      id="user-dropdown"
      role="menu"
      class="absolute right-0 mt-gutter-sm w-60 max-w-[calc(100vw-2rem)] bg-bg-surface border border-border-default rounded-md shadow-sm p-gutter-sm z-40 flex flex-col gap-gutter-xs"
    >
      <div class="px-gutter-sm py-gutter-xs border-b border-border-default">
        <p class="font-body text-label-md text-text-primary break-all">{{ user.email }}</p>
        <p v-if="accessSummary" class="font-body text-body-sm text-text-secondary">{{ accessSummary }}</p>
      </div>
      <button
        type="button"
        role="menuitem"
        class="w-full inline-flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded text-left font-body text-body-md text-status-error hover:bg-status-error-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        @click="emit('signout')"
      >
        <Icon name="logout" class="text-[18px]" />
        <span>{{ t('signOut') }}</span>
      </button>
    </div>
  </div>
</template>
