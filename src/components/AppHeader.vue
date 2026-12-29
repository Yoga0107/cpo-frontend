<script setup>
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { t } from '../i18n'
import { can, session, signOut } from '../stores/session'
import BrandMark from './BrandMark.vue'
import LangSwitcher from './LangSwitcher.vue'
import UserMenu from './UserMenu.vue'

defineProps({
  user: { type: Object, required: true },
  accessSummary: { type: String, default: '' },
})

const router = useRouter()

const links = computed(() => {
  const items = [{ name: 'modules', label: t('navModules') }]
  if (can('plant.manage')) items.push({ name: 'plants', label: t('navPlants') })
  return session.status === 'authed' ? items : []
})

async function leave() {
  try {
    await signOut()
  } catch {
    // session is cleared in finally; continue to the login page
  }
  return router.replace({ name: 'login' })
}
</script>

<template>
  <header class="sticky top-0 z-30 bg-bg-surface border-b border-border-default px-gutter-md sm:px-gutter-xl py-gutter-12">
    <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-x-gutter-lg gap-y-gutter-12">
      <div class="flex flex-wrap items-center gap-x-gutter-xl gap-y-gutter-sm">
        <BrandMark tone="primary" badge-tone="light" compact />
        <nav v-if="links.length > 1" :aria-label="t('navAriaLabel')" class="flex items-center gap-gutter-xs">
          <RouterLink
            v-for="link in links"
            :key="link.name"
            :to="{ name: link.name }"
            :data-nav="link.name"
            class="inline-flex items-center min-h-[40px] px-gutter-12 rounded font-body text-label-lg text-text-secondary hover:text-text-primary hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus transition-colors duration-state-change ease-state-change"
            active-class="!text-brand-accent bg-bg-subtle"
          >{{ link.label }}</RouterLink>
        </nav>
      </div>
      <div class="flex flex-wrap items-center justify-end gap-gutter-sm sm:gap-gutter-md">
        <LangSwitcher />
        <slot name="controls" />
        <div class="hidden sm:block h-6 w-px bg-border-default" aria-hidden="true"></div>
        <UserMenu :user="user" :access-summary="accessSummary" @signout="leave" />
      </div>
    </div>
  </header>
</template>
