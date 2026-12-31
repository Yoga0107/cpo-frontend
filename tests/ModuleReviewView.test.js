import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ApiError } from '../src/api/http'
import { setLang } from '../src/i18n'
import { session } from '../src/stores/session'
import ModuleReviewView from '../src/views/ModuleReviewView.vue'

vi.mock('../src/api/auth', () => ({ login: vi.fn(), me: vi.fn(), logout: vi.fn(), forgotPassword: vi.fn() }))
vi.mock('../src/api/plants', () => ({ myPlants: vi.fn() }))
vi.mock('../src/api/rbac', () => ({ myPermissions: vi.fn() }))
vi.mock('../src/api/modules', () => ({ review: vi.fn() }))
vi.mock('../src/lib/navigation', () => ({ openModuleEntry: vi.fn() }))
import * as authApi from '../src/api/auth'
import * as modulesApi from '../src/api/modules'
import * as plantsApi from '../src/api/plants'
import { openModuleEntry } from '../src/lib/navigation'

const plants = [
  { id: 'p1', code: 'cikarang', name: 'Plant Cikarang', is_active: true },
  { id: 'p2', code: 'karawang', name: 'Plant Karawang', is_active: true },
]

const item = (key, name, status, entry_path = null) => ({ key, name, description: `${name} desc`, entry_path, status })

const catalogue = {
  p1: [item('oee', 'OEE', 'active', '/oee'), item('productivity', 'Productivity', 'active', '/productivity'),
    item('qms', 'Quality Management', 'in_development'), item('energy', 'Energy & Utilities', 'coming_soon')],
  p2: [item('ipmans', 'IPMANS', 'active', '/ipmans'), item('qms', 'Quality Management', 'in_development'),
    item('energy', 'Energy & Utilities', 'coming_soon')],
}

const mounted = []

async function mountView() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'modules', component: ModuleReviewView },
      { path: '/login', name: 'login', component: { template: '<div id="login">login</div>' } },
      { path: '/plants', name: 'plants', component: { template: '<div id="plants">plants</div>' } },
    ],
  })
  router.push('/')
  await router.isReady()
  const wrapper = mount(ModuleReviewView, { global: { plugins: [router] } })
  mounted.push(wrapper)
  await flushPromises()
  return { wrapper, router }
}

const cards = (wrapper) => wrapper.findAll('article').map((a) => a.attributes('data-module'))

afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
})

beforeEach(() => {
  vi.clearAllMocks()
  window.localStorage.clear()
  setLang('en')
  session.user = { id: 'u1', email: 'andi.rahmat@company.co.id', username: 'andi', full_name: 'Andi Rahmat' }
  session.status = 'authed'
  session.permissions = []
  plantsApi.myPlants.mockResolvedValue(plants)
  modulesApi.review.mockImplementation(async (plantId) => catalogue[plantId] ?? [])
})

describe('ModuleReviewView', () => {
  it('loads every assigned plant, merges modules and orders them by status', async () => {
    const { wrapper } = await mountView()
    expect(modulesApi.review).toHaveBeenCalledTimes(2)
    expect(cards(wrapper)).toEqual(['ipmans', 'oee', 'productivity', 'qms', 'energy'])
    expect(wrapper.get('[data-module="oee"]').text()).toContain('Active')
    expect(wrapper.get('[data-module="oee"]').text()).toContain('Available in 1 plant')
    expect(wrapper.get('[data-module="qms"]').text()).toContain('In Development')
    expect(wrapper.get('[data-module="energy"] button').attributes('disabled')).toBeDefined()
    expect(wrapper.get('#plant-summary-label').text()).toBe('All Plants (2)')
    expect(wrapper.get('#active-scope-pills').text()).toBe('Plant Cikarang, Plant Karawang')
  })

  it('shows the signed-in user and access summary', async () => {
    const { wrapper } = await mountView()
    expect(wrapper.get('#user-menu-btn').text()).toContain('AR')
    expect(wrapper.get('#user-menu-btn').text()).toContain('Andi Rahmat')
    await wrapper.get('#user-menu-btn').trigger('click')
    expect(wrapper.get('#user-dropdown').text()).toContain('Access: 2 Plants • 3 Modules')
  })

  it('narrows the scope with "Only this", reloads and remembers the choice', async () => {
    const { wrapper } = await mountView()
    modulesApi.review.mockClear()
    await wrapper.get('#plant-selector-btn').trigger('click')
    const only = wrapper.findAll('#plant-dropdown button').filter((b) => b.text() === 'Only this')
    await only[1].trigger('click')
    await flushPromises()
    expect(modulesApi.review).toHaveBeenCalledTimes(1)
    expect(modulesApi.review).toHaveBeenCalledWith('p2')
    expect(cards(wrapper)).toEqual(['ipmans', 'qms', 'energy'])
    expect(wrapper.get('#plant-summary-label').text()).toBe('Plant Karawang')
    expect(JSON.parse(window.localStorage.getItem('cpo.scope.plants.u1'))).toEqual(['p2'])
    expect(wrapper.find('#plant-dropdown').exists()).toBe(false)
  })

  it('applies a multi-selection from the checkboxes', async () => {
    window.localStorage.setItem('cpo.scope.plants.u1', JSON.stringify(['p1']))
    const { wrapper } = await mountView()
    expect(wrapper.get('#plant-summary-label').text()).toBe('Plant Cikarang')
    await wrapper.get('#plant-selector-btn').trigger('click')
    const boxes = wrapper.findAll('#plant-dropdown input[type="checkbox"]')
    await boxes[1].setValue(true)
    expect(wrapper.get('#plant-dropdown').text()).toContain('2 plants selected')
    await wrapper.findAll('#plant-dropdown button').find((b) => b.text() === 'Apply').trigger('click')
    await flushPromises()
    expect(wrapper.get('#plant-summary-label').text()).toBe('All Plants (2)')
    expect(cards(wrapper)).toContain('ipmans')
  })

  it('names the plant for users who belong to a single plant', async () => {
    plantsApi.myPlants.mockResolvedValue([plants[0]])
    const { wrapper } = await mountView()
    expect(wrapper.get('#plant-summary-label').text()).toBe('Plant Cikarang')
  })

  it('keeps the remembered scope per user', async () => {
    window.localStorage.setItem('cpo.scope.plants.someone-else', JSON.stringify(['p1']))
    const { wrapper } = await mountView()
    expect(wrapper.get('#plant-summary-label').text()).toBe('All Plants (2)')
  })

  it('handles clearing every plant', async () => {
    const { wrapper } = await mountView()
    await wrapper.get('#plant-selector-btn').trigger('click')
    for (const box of wrapper.findAll('#plant-dropdown input[type="checkbox"]')) await box.setValue(false)
    await wrapper.findAll('#plant-dropdown button').find((b) => b.text() === 'Apply').trigger('click')
    await flushPromises()
    expect(wrapper.get('#plant-summary-label').text()).toBe('No plant')
    expect(wrapper.text()).toContain('Select at least one plant')
    expect(cards(wrapper)).toEqual([])
  })

  it('tells users without a plant what to do', async () => {
    plantsApi.myPlants.mockResolvedValue([])
    const { wrapper } = await mountView()
    expect(wrapper.text()).toContain('You are not assigned to a plant yet')
    expect(modulesApi.review).toHaveBeenCalledTimes(1)
    expect(modulesApi.review).toHaveBeenCalledWith(undefined)
  })

  it('explains when no module is available for the selected plants', async () => {
    modulesApi.review.mockResolvedValue([])
    const { wrapper } = await mountView()
    expect(wrapper.text()).toContain('No modules available')
  })

  it('shows a retryable error when loading fails', async () => {
    modulesApi.review.mockRejectedValueOnce(new ApiError(500, 'internal_error', 'x'))
    const { wrapper } = await mountView()
    expect(wrapper.get('[role="alert"]').text()).toContain('Modules could not be loaded.')
    await wrapper.findAll('button').find((b) => b.text().includes('Try again')).trigger('click')
    await flushPromises()
    expect(cards(wrapper)).toContain('oee')
  })

  it('opens a module with the selected plants and warns when no entry point exists', async () => {
    const { wrapper } = await mountView()
    await wrapper.get('[data-module="oee"] button').trigger('click')
    expect(openModuleEntry).toHaveBeenCalledWith('/oee', ['p1'])

    modulesApi.review.mockResolvedValue([item('oee', 'OEE', 'active', null)])
    await wrapper.get('#plant-selector-btn').trigger('click')
    await wrapper.findAll('#plant-dropdown button').filter((b) => b.text() === 'Only this')[0].trigger('click')
    await flushPromises()
    openModuleEntry.mockClear()
    await wrapper.get('[data-module="oee"] button').trigger('click')
    expect(openModuleEntry).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('OEE has no entry point configured yet')
  })

  it('signs out and returns to the login page', async () => {
    authApi.logout.mockResolvedValue({ logged_out: true })
    const { wrapper, router } = await mountView()
    await wrapper.get('#user-menu-btn').trigger('click')
    await wrapper.findAll('#user-dropdown button').find((b) => b.text().includes('Sign Out')).trigger('click')
    await flushPromises()
    expect(authApi.logout).toHaveBeenCalled()
    expect(session.status).toBe('guest')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('lists a global module even when the user has no plant and opens it inside the app', async () => {
    plantsApi.myPlants.mockResolvedValue([])
    modulesApi.review.mockResolvedValue([
      { key: 'plant_management', name: 'Plant Management', description: null, entry_path: '/plants', status: 'active', scope: 'global' },
    ])
    const { wrapper, router } = await mountView()
    expect(cards(wrapper)).toEqual(['plant_management'])
    expect(wrapper.get('[data-module="plant_management"]').text()).toContain('Administration · all plants')
    expect(wrapper.text()).not.toContain('You are not assigned to a plant yet')
    await wrapper.get('[data-module="plant_management"] button').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('plants')
    expect(openModuleEntry).not.toHaveBeenCalled()
  })

  it('keeps global modules visible when every plant is deselected', async () => {
    modulesApi.review.mockImplementation(async (plantId) =>
      plantId
        ? catalogue[plantId]
        : [{ key: 'plant_management', name: 'Plant Management', description: null, entry_path: '/plants', status: 'active', scope: 'global' }],
    )
    const { wrapper } = await mountView()
    await wrapper.get('#plant-selector-btn').trigger('click')
    for (const box of wrapper.findAll('#plant-dropdown input[type="checkbox"]')) await box.setValue(false)
    await wrapper.findAll('#plant-dropdown button').find((b) => b.text() === 'Apply').trigger('click')
    await flushPromises()
    expect(cards(wrapper)).toEqual(['plant_management'])
  })

  it('has no Plant Management navigation link; it is a module card', async () => {
    session.permissions = ['plant_management.access']
    const { wrapper } = await mountView()
    expect(wrapper.find('[data-nav]').exists()).toBe(false)
  })

  it('switches language in place', async () => {
    const { wrapper } = await mountView()
    await wrapper.get('[data-lang="id"]').trigger('click')
    expect(wrapper.get('[data-module="oee"]').text()).toContain('Aktif')
    expect(wrapper.get('[data-module="qms"]').text()).toContain('Dalam Pengembangan')
    expect(wrapper.get('#plant-summary-label').text()).toBe('Semua Plant (2)')
  })
})
