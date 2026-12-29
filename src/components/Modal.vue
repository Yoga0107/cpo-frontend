<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { t } from '../i18n'
import Icon from './Icon.vue'

defineProps({ title: { type: String, required: true }, wide: { type: Boolean, default: false } })
const emit = defineEmits(['close'])

const panel = ref(null)
let previous = null

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

function onKeydown(event) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    emit('close')
    return
  }
  if (event.key !== 'Tab' || !panel.value) return
  const items = [...panel.value.querySelectorAll(FOCUSABLE)]
  if (!items.length) return
  const first = items[0]
  const last = items[items.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

onMounted(async () => {
  previous = document.activeElement
  document.addEventListener('keydown', onKeydown)
  await nextTick()
  const target = panel.value?.querySelector('[data-autofocus]') || panel.value?.querySelector(FOCUSABLE)
  target?.focus()
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  previous?.focus?.()
})
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-brand-primary/50"
    @mousedown.self="emit('close')"
  >
    <div
      ref="panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      class="w-full bg-bg-surface border border-border-default rounded-md shadow-sm flex flex-col max-h-[90vh]"
      :class="wide ? 'max-w-2xl' : 'max-w-md'"
    >
      <header class="flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md border-b border-border-default">
        <h2 id="modal-title" class="font-headline text-title-lg text-text-primary">{{ title }}</h2>
        <button
          type="button"
          :aria-label="t('closeDialog')"
          class="inline-flex items-center justify-center w-9 h-9 rounded text-text-secondary hover:text-text-primary hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          @click="emit('close')"
        >
          <Icon name="close" class="text-[20px]" />
        </button>
      </header>
      <div class="px-gutter-lg py-gutter-lg overflow-y-auto"><slot /></div>
      <footer v-if="$slots.footer" class="flex items-center justify-end gap-gutter-sm px-gutter-lg py-gutter-md border-t border-border-default">
        <slot name="footer" />
      </footer>
    </div>
  </div>
</template>
