<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as authApi from '../api/auth'
import AlertBanner from '../components/AlertBanner.vue'
import BrandMark from '../components/BrandMark.vue'
import Icon from '../components/Icon.vue'
import LangSwitcher from '../components/LangSwitcher.vue'
import { ssoEnabled } from '../config/services'
import { lang, t } from '../i18n'
import { signIn } from '../stores/session'

const router = useRouter()
const route = useRoute()

const view = ref('login')
const form = reactive({ identifier: '', password: '', remember: false })
const errors = reactive({ identifier: false, password: false })
const showPassword = ref(false)
const submitting = ref(false)
const alertKey = ref(null)

const reset = reactive({ email: '', invalid: false, success: false, failed: false, sending: false })
const sso = ssoEnabled()

watch(lang, () => { document.title = t('pageTitleLogin') }, { immediate: true })

const inputBase = 'w-full min-h-[44px] bg-bg-surface border border-border-default rounded shadow-sm text-body-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-2 focus:ring-border-focus/20 transition-colors duration-state-change ease-state-change'
const primaryButton = 'w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm bg-brand-accent text-on-brand-accent rounded shadow-sm font-body text-label-lg transition-colors duration-state-change ease-state-change hover:bg-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 active:bg-brand-primary disabled:opacity-80'

const alertMessage = computed(() => (alertKey.value ? t(alertKey.value) : ''))

function safeRedirect(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/'
}

async function submit() {
  const identifier = form.identifier.trim()
  form.identifier = identifier
  errors.identifier = !identifier
  errors.password = !form.password
  if (errors.identifier || errors.password) return

  submitting.value = true
  alertKey.value = null
  try {
    await signIn(identifier, form.password, form.remember)
    await router.replace(safeRedirect(route.query.redirect))
  } catch (error) {
    if (error.status === 401 || error.status === 422) alertKey.value = 'loginAlertError'
    else if (error.code === 'network_error') alertKey.value = 'errorNetwork'
    else alertKey.value = 'errorServer'
  } finally {
    submitting.value = false
  }
}

function openReset() {
  view.value = 'reset'
  reset.success = false
  reset.failed = false
  reset.invalid = false
}

function backToLogin() {
  view.value = 'login'
  alertKey.value = null
}

async function submitReset() {
  const email = reset.email.trim()
  reset.email = email
  reset.success = false
  reset.failed = false
  reset.invalid = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
  if (reset.invalid) return
  reset.sending = true
  try {
    await authApi.forgotPassword(email)
    reset.success = true
  } catch {
    reset.failed = true
  } finally {
    reset.sending = false
  }
}

function startSso() {
  window.location.assign('/api/v1/auth/sso/login')
}
</script>

<template>
  <main class="min-h-screen grid grid-cols-1 lg:grid-cols-[55%_45%] bg-bg-surface">
    <section
      :aria-label="t('brandAriaLabel')"
      class="relative overflow-hidden bg-brand-primary text-on-brand-primary p-gutter-xl lg:p-section flex flex-col justify-between"
    >
      <svg aria-hidden="true" viewBox="0 0 800 900" fill="none" class="pointer-events-none absolute inset-0 w-full h-full opacity-15" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="cpo-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" stroke="currentColor" stroke-width="1" stroke-opacity="0.35" />
          </pattern>
        </defs>
        <rect width="800" height="900" fill="url(#cpo-grid)" />
        <circle cx="640" cy="180" r="180" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.4" />
        <circle cx="640" cy="180" r="110" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.55" />
        <path d="M 80 680 L 220 560 L 360 610 L 520 430 L 720 490" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.7" />
        <circle cx="220" cy="560" r="6" fill="currentColor" />
        <circle cx="360" cy="610" r="6" fill="currentColor" />
        <circle cx="520" cy="430" r="6" fill="currentColor" />
        <rect x="76" y="720" width="56" height="96" rx="4" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45" />
        <rect x="148" y="670" width="56" height="146" rx="4" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.45" />
        <rect x="220" y="620" width="56" height="196" rx="4" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.6" />
      </svg>

      <header class="relative z-10"><BrandMark tone="accent" badge-tone="dark" /></header>

      <div class="relative z-10 my-auto py-section max-w-lg flex flex-col gap-gutter-lg">
        <h2 class="font-headline text-display-lg-mobile lg:text-display-lg text-on-brand-primary text-balance">{{ t('brandHeadline') }}</h2>
        <p class="font-body text-body-lg text-on-brand-primary/85 text-pretty">{{ t('brandSubtitle') }}</p>
        <div class="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm">
          <span
            v-for="name in ['OEE', 'Productivity', 'IPMANS']"
            :key="name"
            class="font-body text-label-sm text-on-brand-primary bg-on-brand-primary/10 border border-on-brand-primary/20 px-gutter-12 py-gutter-xs rounded-full"
          >{{ name }}</span>
        </div>
      </div>

      <footer class="relative z-10 flex items-center justify-between text-on-brand-primary/70">
        <span class="font-body text-body-sm">Internal Operations Platform</span>
        <span class="font-body text-body-sm">v0.2</span>
      </footer>
    </section>

    <section :aria-label="t('formAriaLabel')" class="bg-bg-surface flex items-center justify-center p-gutter-md sm:p-gutter-xl">
      <div class="w-full max-w-[420px] flex flex-col gap-gutter-lg">
        <div class="flex items-center justify-end"><LangSwitcher /></div>

        <div v-if="view === 'login'" class="flex flex-col gap-gutter-lg">
          <header class="flex flex-col gap-gutter-sm">
            <h1 class="font-headline text-headline-lg text-brand-primary">{{ t('loginTitle') }}</h1>
            <p class="font-body text-body-md text-text-secondary">{{ t('loginSubtitle') }}</p>
          </header>

          <AlertBanner v-if="alertKey" tone="error">{{ alertMessage }}</AlertBanner>

          <form id="login-form" novalidate class="flex flex-col gap-gutter-20" @submit.prevent="submit">
            <label class="flex flex-col gap-gutter-xs w-full">
              <span class="font-body text-label-md text-text-primary">{{ t('usernameLabel') }}</span>
              <input
                id="username-input"
                v-model="form.identifier"
                name="username"
                type="text"
                autocomplete="username"
                required
                :placeholder="t('usernamePlaceholder')"
                :aria-invalid="errors.identifier || undefined"
                aria-describedby="username-error"
                :class="[inputBase, 'px-gutter-md py-gutter-sm']"
              />
              <span v-if="errors.identifier" id="username-error" role="alert" class="font-body text-body-sm text-status-error flex items-center gap-gutter-xs">
                <Icon name="error" class="text-[16px]" />
                <span>{{ t('usernameError') }}</span>
              </span>
            </label>

            <div class="flex flex-col gap-gutter-xs w-full">
              <label for="password-input" class="font-body text-label-md text-text-primary">{{ t('passwordLabel') }}</label>
              <div class="relative flex items-center">
                <input
                  id="password-input"
                  v-model="form.password"
                  name="password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  required
                  :placeholder="t('passwordPlaceholder')"
                  :aria-invalid="errors.password || undefined"
                  aria-describedby="password-error"
                  :class="[inputBase, 'pl-gutter-md pr-11 py-gutter-sm']"
                />
                <button
                  id="toggle-password-btn"
                  type="button"
                  :aria-label="showPassword ? t('hidePassword') : t('showPassword')"
                  :aria-pressed="showPassword"
                  class="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded text-text-secondary hover:text-text-primary hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  @click="showPassword = !showPassword"
                >
                  <Icon :name="showPassword ? 'visibility_off' : 'visibility'" class="text-[20px]" />
                </button>
              </div>
              <span v-if="errors.password" id="password-error" role="alert" class="font-body text-body-sm text-status-error flex items-center gap-gutter-xs">
                <Icon name="error" class="text-[16px]" />
                <span>{{ t('passwordError') }}</span>
              </span>
            </div>

            <div class="flex items-center justify-between gap-gutter-md">
              <label class="inline-flex items-center gap-gutter-sm cursor-pointer select-none min-h-[44px]">
                <input
                  id="remember-me"
                  v-model="form.remember"
                  type="checkbox"
                  name="remember_me"
                  class="w-4 h-4 rounded-sm border-border-default text-brand-accent focus:ring-2 focus:ring-border-focus focus:ring-offset-2 transition-colors duration-state-change ease-state-change"
                />
                <span class="font-body text-body-md text-text-primary">{{ t('rememberMe') }}</span>
              </label>
              <button
                id="forgot-password-link"
                type="button"
                class="font-body text-label-lg text-brand-accent hover:text-brand-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded px-gutter-xs py-gutter-xs transition-colors duration-state-change ease-state-change"
                @click="openReset"
              >{{ t('forgotPassword') }}</button>
            </div>

            <button id="submit-login-btn" type="submit" :disabled="submitting" :aria-busy="submitting" :class="primaryButton">
              <Icon v-if="submitting" name="progress_activity" class="text-[18px] animate-spin" />
              <span>{{ submitting ? t('submitSigningIn') : t('submitSignIn') }}</span>
            </button>
          </form>

          <div v-if="sso" class="flex flex-col gap-gutter-md pt-gutter-xs">
            <div class="flex items-center gap-gutter-12">
              <div class="h-px flex-1 bg-border-default"></div>
              <span class="font-body text-body-sm text-text-secondary">{{ t('dividerOr') }}</span>
              <div class="h-px flex-1 bg-border-default"></div>
            </div>
            <button
              id="sso-login-btn"
              type="button"
              class="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm bg-bg-surface border border-border-default text-text-primary rounded shadow-sm font-body text-label-lg hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change"
              @click="startSso"
            >
              <Icon name="corporate_fare" class="text-[18px] text-brand-primary" />
              <span>{{ t('ssoButton') }}</span>
            </button>
          </div>
        </div>

        <div v-else class="flex flex-col gap-gutter-lg">
          <header class="flex flex-col gap-gutter-sm">
            <h1 class="font-headline text-headline-lg text-brand-primary">{{ t('resetTitle') }}</h1>
            <p class="font-body text-body-md text-text-secondary">{{ t('resetSubtitle') }}</p>
          </header>

          <AlertBanner v-if="reset.success" tone="success">{{ t('resetSuccessAlert') }}</AlertBanner>
          <AlertBanner v-if="reset.failed" tone="error">{{ t('resetError') }}</AlertBanner>

          <form id="reset-form" novalidate class="flex flex-col gap-gutter-20" @submit.prevent="submitReset">
            <label class="flex flex-col gap-gutter-xs w-full">
              <span class="font-body text-label-md text-text-primary">{{ t('emailLabel') }}</span>
              <div class="relative flex items-center">
                <Icon name="mail" class="text-[20px] text-text-secondary absolute left-3 pointer-events-none" />
                <input
                  id="reset-email-input"
                  v-model="reset.email"
                  name="email"
                  type="email"
                  required
                  inputmode="email"
                  :placeholder="t('emailPlaceholder')"
                  :aria-invalid="reset.invalid || undefined"
                  aria-describedby="reset-email-error"
                  :class="[inputBase, 'pl-10 pr-gutter-md py-gutter-sm']"
                />
              </div>
              <span v-if="reset.invalid" id="reset-email-error" role="alert" class="font-body text-body-sm text-status-error flex items-center gap-gutter-xs">
                <Icon name="error" class="text-[16px]" />
                <span>{{ t('emailError') }}</span>
              </span>
            </label>

            <button type="submit" :disabled="reset.sending" :class="primaryButton">
              <Icon v-if="reset.sending" name="progress_activity" class="text-[18px] animate-spin" />
              <span>{{ reset.sending ? t('resetSubmitting') : t('resetSubmit') }}</span>
            </button>
          </form>

          <button
            id="back-to-login-btn"
            type="button"
            class="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-md py-gutter-sm bg-bg-surface text-brand-accent rounded font-body text-label-lg hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus transition-colors duration-state-change ease-state-change"
            @click="backToLogin"
          >
            <Icon name="arrow_back" class="text-[18px]" />
            <span>{{ t('backToLogin') }}</span>
          </button>
        </div>
      </div>
    </section>
  </main>
</template>
