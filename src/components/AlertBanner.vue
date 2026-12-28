<script setup>
import Icon from './Icon.vue'

defineProps({ tone: { type: String, default: 'error' } })
</script>

<template>
  <div
    :role="tone === 'error' ? 'alert' : 'status'"
    class="flex items-start gap-gutter-sm p-gutter-md rounded text-text-primary border"
    :class="tone === 'error' ? 'bg-status-error-bg border-status-error/30' : 'bg-status-success-bg border-status-success/30'"
  >
    <Icon
      :name="tone === 'error' ? 'error' : 'check_circle'"
      class="text-[20px] shrink-0 mt-0.5"
      :class="tone === 'error' ? 'text-status-error' : 'text-status-success'"
    />
    <span class="font-body text-body-md flex-1"><slot /></span>
    <slot name="action" />
  </div>
</template>
