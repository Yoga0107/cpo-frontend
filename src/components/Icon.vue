<script setup>
import { computed } from 'vue'
import { icons } from './icons'

const props = defineProps({ name: { type: String, required: true } })
const svg = computed(() => icons[props.name] || icons.apps)
</script>

<template>
  <span class="icon" aria-hidden="true" v-html="svg"></span>
</template>
