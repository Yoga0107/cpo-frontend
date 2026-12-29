import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ApiError } from '../src/api/http'
import { setLang } from '../src/i18n'
import { session } from '../src/stores/session'
import LoginView from '../src/views/LoginView.vue'

vi.mock('../src/api/auth', () => ({
  login: vi.fn(), me: vi.fn(), logout: vi.fn(), forgotPassword: vi.fn(),
}))
vi.mock('../src/api/rbac', () => ({ myPermissions: vi.fn().mockResolvedValue({ permissions: [] }) }))
import * as authApi from '../src/api/auth'

const user = { id: 'u1', email: 'a@x.co', username: 'andi', full_name: 'Andi', is_active: true }

const mounted = []

async function mountLogin(path = '/login') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', name: 'login', component: LoginView },
      { path: '/', name: 'modules', component: { template: '<div id="home">home</div>' } },
      { path: '/reports', name: 'reports', component: { template: '<div id="reports">reports</div>' } },
    ],
  })
  router.push(path)
  await router.isReady()
  const wrapper = mount(LoginView, { global: { plugins: [router] } })
  mounted.push(wrapper)
  return { wrapper, router }
}

async function fill(wrapper, identifier, password) {
  await wrapper.get('#username-input').setValue(identifier)
  await wrapper.get('#password-input').setValue(password)
}

afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
})

beforeEach(() => {
  vi.clearAllMocks()
  setLang('en')
  session.user = null
  session.status = 'guest'
})

describe('LoginView', () => {
  it('validates empty fields without calling the API', async () => {
    const { wrapper } = await mountLogin()
    await wrapper.get('#login-form').trigger('submit')
    expect(wrapper.text()).toContain('Email or username is required.')
    expect(wrapper.text()).toContain('Password is required.')
    expect(wrapper.get('#username-input').attributes('aria-invalid')).toBe('true')
    expect(authApi.login).not.toHaveBeenCalled()
  })

  it('signs in, trims the identifier, passes remember me and goes home', async () => {
    authApi.login.mockResolvedValue(user)
    const { wrapper, router } = await mountLogin()
    await fill(wrapper, '  andi  ', 'secret-password')
    await wrapper.get('#remember-me').setValue(true)
    await wrapper.get('#login-form').trigger('submit')
    await flushPromises()
    expect(authApi.login).toHaveBeenCalledWith('andi', 'secret-password', true)
    expect(session.status).toBe('authed')
    expect(router.currentRoute.value.name).toBe('modules')
  })

  it('returns to the page that required sign-in, ignoring external redirects', async () => {
    authApi.login.mockResolvedValue(user)
    const first = await mountLogin('/login?redirect=/reports')
    await fill(first.wrapper, 'andi', 'pw')
    await first.wrapper.get('#login-form').trigger('submit')
    await flushPromises()
    expect(first.router.currentRoute.value.name).toBe('reports')

    const second = await mountLogin('/login?redirect=//evil.example.com')
    await fill(second.wrapper, 'andi', 'pw')
    await second.wrapper.get('#login-form').trigger('submit')
    await flushPromises()
    expect(second.router.currentRoute.value.name).toBe('modules')
  })

  it('shows the invalid credentials alert on 401 and stays on the page', async () => {
    authApi.login.mockRejectedValue(new ApiError(401, 'invalid_credentials', 'Invalid credentials'))
    const { wrapper, router } = await mountLogin()
    await fill(wrapper, 'andi', 'wrong')
    await wrapper.get('#login-form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toBe('Invalid email/username or password.')
    expect(router.currentRoute.value.name).toBe('login')
    expect(wrapper.get('#submit-login-btn').attributes('disabled')).toBeUndefined()
  })

  it('distinguishes network and server failures from bad credentials', async () => {
    authApi.login.mockRejectedValueOnce(new ApiError(0, 'network_error', 'x'))
    const { wrapper } = await mountLogin()
    await fill(wrapper, 'andi', 'pw')
    await wrapper.get('#login-form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('Cannot reach the server')
    authApi.login.mockRejectedValueOnce(new ApiError(502, 'remote_error', 'x'))
    await wrapper.get('#login-form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('server could not complete')
  })

  it('disables the button while signing in', async () => {
    let release
    authApi.login.mockReturnValue(new Promise((resolve) => { release = resolve }))
    const { wrapper } = await mountLogin()
    await fill(wrapper, 'andi', 'pw')
    await wrapper.get('#login-form').trigger('submit')
    expect(wrapper.get('#submit-login-btn').attributes('disabled')).toBeDefined()
    expect(wrapper.get('#submit-login-btn').text()).toContain('Signing in...')
    release(user)
    await flushPromises()
  })

  it('toggles password visibility', async () => {
    const { wrapper } = await mountLogin()
    expect(wrapper.get('#password-input').attributes('type')).toBe('password')
    await wrapper.get('#toggle-password-btn').trigger('click')
    expect(wrapper.get('#password-input').attributes('type')).toBe('text')
    expect(wrapper.get('#toggle-password-btn').attributes('aria-label')).toBe('Hide password')
  })

  it('requests a password reset with a non-enumerating success message', async () => {
    authApi.forgotPassword.mockResolvedValue({ accepted: true })
    const { wrapper } = await mountLogin()
    await wrapper.get('#forgot-password-link').trigger('click')
    expect(wrapper.text()).toContain('Reset Password')
    await wrapper.get('#reset-email-input').setValue('not-an-email')
    await wrapper.get('#reset-form').trigger('submit')
    expect(wrapper.text()).toContain('Enter a valid corporate email address.')
    expect(authApi.forgotPassword).not.toHaveBeenCalled()
    await wrapper.get('#reset-email-input').setValue('andi@company.co.id')
    await wrapper.get('#reset-form').trigger('submit')
    await flushPromises()
    expect(authApi.forgotPassword).toHaveBeenCalledWith('andi@company.co.id')
    expect(wrapper.text()).toContain('If that email is registered')
    await wrapper.get('#back-to-login-btn').trigger('click')
    expect(wrapper.text()).toContain('Sign in to CPO System')
  })

  it('reports a failed reset request', async () => {
    authApi.forgotPassword.mockRejectedValue(new ApiError(0, 'network_error', 'x'))
    const { wrapper } = await mountLogin()
    await wrapper.get('#forgot-password-link').trigger('click')
    await wrapper.get('#reset-email-input').setValue('andi@company.co.id')
    await wrapper.get('#reset-form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('could not be sent')
    expect(wrapper.text()).not.toContain('If that email is registered')
  })

  it('switches the whole form to Indonesian', async () => {
    const { wrapper } = await mountLogin()
    await wrapper.get('[data-lang="id"]').trigger('click')
    expect(wrapper.text()).toContain('Masuk ke CPO System')
    expect(wrapper.get('#username-input').attributes('placeholder')).toBe('Masukkan email atau username')
    expect(document.title).toBe('Masuk — CPO System')
  })

  it('hides the SSO button unless the feature flag is on', async () => {
    const { wrapper } = await mountLogin()
    expect(wrapper.find('#sso-login-btn').exists()).toBe(false)
  })
})
