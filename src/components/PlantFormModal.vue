<script setup>
import { computed, reactive, ref } from 'vue'
import * as plantsApi from '../api/plants'
import { t } from '../i18n'
import AlertBanner from './AlertBanner.vue'
import Icon from './Icon.vue'
import Modal from './Modal.vue'

const props = defineProps({ plant: { type: Object, default: null } })
const emit = defineEmits(['close', 'saved'])

const editing = computed(() => !!props.plant)
const form = reactive({ code: props.plant?.code ?? '', name: props.plant?.name ?? '' })
const errors = reactive({ code: null, name: null })
const submitting = ref(false)
const failure = ref(null)

const CODE_PATTERN = /^[a-z0-9][a-z0-9_-]{1,31}$/
const input = 'w-full min-h-[44px] px-gutter-md py-gutter-sm bg-bg-surface border border-border-default rounded shadow-sm text-body-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-border-focus/20 disabled:bg-bg-subtle disabled:text-text-secondary'

async function submit() {
  failure.value = null
  const code = form.code.trim().toLowerCase()
  const name = form.name.trim()
  errors.code = editing.value ? null : !code ? 'codeRequired' : !CODE_PATTERN.test(code) ? 'codeInvalid' : null
  errors.name = name ? null : 'nameRequired'
  if (errors.code || errors.name) return

  submitting.value = true
  try {
    const saved = editing.value
      ? await plantsApi.updatePlant(props.plant.id, { name })
      : await plantsApi.createPlant(code, name)
    emit('saved', saved, editing.value ? 'updated' : 'created')
  } catch (error) {
    if (error.code === 'plant_exists') errors.code = 'codeTaken'
    else if (error.code === 'network_error') failure.value = 'errorNetwork'
    else failure.value = 'saveFailed'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <Modal :title="editing ? t('formEditTitle') : t('formCreateTitle')" @close="emit('close')">
    <form id="plant-form" novalidate class="flex flex-col gap-gutter-md" @submit.prevent="submit">
      <AlertBanner v-if="failure" tone="error">{{ t(failure) }}</AlertBanner>

      <label class="flex flex-col gap-gutter-xs">
        <span class="font-body text-label-md text-text-primary">{{ t('fieldCode') }}</span>
        <input
          id="plant-code-input"
          v-model="form.code"
          type="text"
          autocomplete="off"
          spellcheck="false"
          :disabled="editing"
          :placeholder="t('fieldCodePlaceholder')"
          :aria-invalid="errors.code ? 'true' : undefined"
          :data-autofocus="editing ? undefined : ''"
          :class="input"
        />
        <span v-if="errors.code" role="alert" class="font-body text-body-sm text-status-error flex items-center gap-gutter-xs">
          <Icon name="error" class="text-[16px]" />
          <span>{{ t(errors.code) }}</span>
        </span>
        <span v-else-if="!editing" class="font-body text-body-sm text-text-secondary">{{ t('fieldCodeHint') }}</span>
      </label>

      <label class="flex flex-col gap-gutter-xs">
        <span class="font-body text-label-md text-text-primary">{{ t('fieldName') }}</span>
        <input
          id="plant-name-input"
          v-model="form.name"
          type="text"
          autocomplete="off"
          maxlength="128"
          :placeholder="t('fieldNamePlaceholder')"
          :aria-invalid="errors.name ? 'true' : undefined"
          :data-autofocus="editing ? '' : undefined"
          :class="input"
        />
        <span v-if="errors.name" role="alert" class="font-body text-body-sm text-status-error flex items-center gap-gutter-xs">
          <Icon name="error" class="text-[16px]" />
          <span>{{ t(errors.name) }}</span>
        </span>
      </label>
    </form>

    <template #footer>
      <button
        type="button"
        class="inline-flex items-center justify-center min-h-[40px] px-gutter-md py-gutter-sm bg-bg-surface border border-border-default text-text-primary rounded font-body text-label-lg hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        @click="emit('close')"
      >{{ t('cancel') }}</button>
      <button
        type="submit"
        form="plant-form"
        :disabled="submitting"
        class="inline-flex items-center justify-center gap-gutter-sm min-h-[40px] px-gutter-md py-gutter-sm bg-brand-accent text-on-brand-accent rounded font-body text-label-lg hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-80"
      >
        <Icon v-if="submitting" name="progress_activity" class="text-[18px] animate-spin" />
        <span>{{ submitting ? t('saving') : t('save') }}</span>
      </button>
    </template>
  </Modal>
</template>
