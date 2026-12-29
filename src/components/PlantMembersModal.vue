<script setup>
import { onMounted, ref } from 'vue'
import * as plantsApi from '../api/plants'
import { t } from '../i18n'
import { displayName, initials } from '../lib/user'
import AlertBanner from './AlertBanner.vue'
import Icon from './Icon.vue'
import Modal from './Modal.vue'

const props = defineProps({ plant: { type: Object, required: true } })
const emit = defineEmits(['close'])

const members = ref([])
const status = ref('loading')

async function load() {
  status.value = 'loading'
  try {
    members.value = await plantsApi.plantMembers(props.plant.id)
    status.value = 'ready'
  } catch {
    status.value = 'error'
  }
}

onMounted(load)
</script>

<template>
  <Modal :title="t('membersTitle', { name: plant.name })" wide @close="emit('close')">
    <div v-if="status === 'loading'" class="flex items-center gap-gutter-sm text-text-secondary font-body text-body-md" role="status">
      <Icon name="progress_activity" class="text-[20px] animate-spin" />
      <span>{{ t('loading') }}</span>
    </div>

    <AlertBanner v-else-if="status === 'error'" tone="error">
      {{ t('membersLoadError') }}
      <template #action>
        <button type="button" class="font-body text-label-lg text-brand-accent hover:text-brand-accent-hover rounded px-gutter-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" @click="load">
          {{ t('retry') }}
        </button>
      </template>
    </AlertBanner>

    <p v-else-if="!members.length" class="font-body text-body-md text-text-secondary text-center py-gutter-lg">
      {{ t('membersEmpty') }}
    </p>

    <ul v-else class="flex flex-col divide-y divide-border-default" data-testid="members">
      <li v-for="member in members" :key="member.user.id" class="flex items-start gap-gutter-12 py-gutter-12">
        <div class="w-9 h-9 rounded-full bg-brand-primary text-on-brand-primary flex items-center justify-center font-headline text-label-lg shrink-0" aria-hidden="true">
          {{ initials(member.user) }}
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-gutter-sm">
            <span class="font-body text-label-lg text-text-primary">{{ displayName(member.user) }}</span>
            <span v-if="!member.user.is_active" class="font-body text-label-sm text-text-secondary bg-bg-subtle border border-border-default px-gutter-sm py-gutter-xs rounded-full">{{ t('inactiveUser') }}</span>
          </div>
          <p class="font-body text-body-sm text-text-secondary truncate">{{ member.user.email }}</p>
          <div class="flex flex-wrap gap-gutter-xs pt-gutter-xs">
            <span
              v-for="key in member.modules"
              :key="key"
              class="font-body text-label-sm uppercase text-brand-primary bg-bg-subtle border border-border-default px-gutter-sm py-gutter-xs rounded-full"
            >{{ key }}</span>
            <span v-if="!member.modules.length" class="font-body text-body-sm text-text-secondary">{{ t('noModulesGranted') }}</span>
          </div>
        </div>
      </li>
    </ul>

    <template #footer>
      <button type="button" class="inline-flex items-center justify-center min-h-[40px] px-gutter-md py-gutter-sm bg-bg-surface border border-border-default text-text-primary rounded font-body text-label-lg hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus" @click="emit('close')">
        {{ t('closeDialog') }}
      </button>
    </template>
  </Modal>
</template>
