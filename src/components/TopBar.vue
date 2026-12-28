<script setup>
import BrandMark from './BrandMark.vue'
import LangSwitcher from './LangSwitcher.vue'
import PlantSelector from './PlantSelector.vue'
import UserMenu from './UserMenu.vue'

defineProps({
  user: { type: Object, required: true },
  plants: { type: Array, required: true },
  appliedPlants: { type: Array, required: true },
  accessSummary: { type: String, default: '' },
})
const emit = defineEmits(['apply-plants', 'signout'])
</script>

<template>
  <header class="sticky top-0 z-30 bg-bg-surface border-b border-border-default px-gutter-md sm:px-gutter-xl py-gutter-12">
    <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-x-gutter-lg gap-y-gutter-12">
      <BrandMark tone="primary" badge-tone="light" compact />
      <div class="flex flex-wrap items-center justify-end gap-gutter-sm sm:gap-gutter-md">
        <LangSwitcher />
        <div class="hidden sm:block h-6 w-px bg-border-default" aria-hidden="true"></div>
        <PlantSelector :plants="plants" :applied="appliedPlants" @apply="emit('apply-plants', $event)" />
        <div class="h-6 w-px bg-border-default" aria-hidden="true"></div>
        <UserMenu :user="user" :access-summary="accessSummary" @signout="emit('signout')" />
      </div>
    </div>
  </header>
</template>
