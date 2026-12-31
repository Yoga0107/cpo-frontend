import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ApiError } from '../src/api/http'
import { setLang } from '../src/i18n'
import { session } from '../src/stores/session'
import PlantManagementView from '../src/views/PlantManagementView.vue'

vi.mock('../src/api/auth', () => ({ login: vi.fn(), me: vi.fn(), logout: vi.fn(), forgotPassword: vi.fn() }))
vi.mock('../src/api/rbac', () => ({ myPermissions: vi.fn() }))
vi.mock('../src/api/plants', () => ({
  myPlants: vi.fn(), listPlants: vi.fn(), createPlant: vi.fn(), updatePlant: vi.fn(), plantMembers: vi.fn(),
}))
import * as authApi from '../src/api/auth'
import * as plantsApi from '../src/api/plants'

const rows = () => [
  { id: 'p1', code: 'cikarang', name: 'Plant Cikarang', is_active: true, member_count: 3 },
  { id: 'p2', code: 'karawang', name: 'Plant Karawang', is_active: false, member_count: 1 },
]

const mounted = []

async function mountView() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'modules', component: { template: '<div />' } },
      { path: '/plants', name: 'plants', component: PlantManagementView },
      { path: '/login', name: 'login', component: { template: '<div id="login" />' } },
    ],
  })
  router.push('/plants')
  await router.isReady()
  const wrapper = mount(PlantManagementView, { global: { plugins: [router] } })
  mounted.push(wrapper)
  await flushPromises()
  return { wrapper, router }
}

const rowFor = (wrapper, code) => wrapper.get(`[data-plant="${code}"]`)
const clickText = (wrapper, selector, text) => wrapper.findAll(selector).find((b) => b.text().includes(text)).trigger('click')

afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

beforeEach(() => {
  vi.clearAllMocks()
  setLang('en')
  session.user = { id: 'u1', email: 'admin@company.co.id', username: 'admin', full_name: 'Admin User' }
  session.permissions = ['plant_management.access']
  session.status = 'authed'
  plantsApi.listPlants.mockImplementation(async () => rows())
})

describe('PlantManagementView', () => {
  it('lists plants with status and user counts and links back to Module Review', async () => {
    const { wrapper } = await mountView()
    expect(plantsApi.listPlants).toHaveBeenCalledWith({ q: '', status: 'all' })
    expect(rowFor(wrapper, 'cikarang').text()).toContain('Plant Cikarang')
    expect(rowFor(wrapper, 'cikarang').text()).toContain('Active')
    expect(rowFor(wrapper, 'cikarang').text()).toContain('3 users')
    expect(rowFor(wrapper, 'karawang').text()).toContain('Inactive')
    expect(rowFor(wrapper, 'karawang').text()).toContain('1 user')
    expect(wrapper.find('[data-nav="plants"]').exists()).toBe(false)
    expect(wrapper.get('[data-nav="modules"]').text()).toBe('Module Review')
  })

  it('reloads with the chosen status filter', async () => {
    const { wrapper } = await mountView()
    await wrapper.get('[data-filter="inactive"]').trigger('click')
    await flushPromises()
    expect(plantsApi.listPlants).toHaveBeenLastCalledWith({ q: '', status: 'inactive' })
    expect(wrapper.get('[data-filter="inactive"]').attributes('aria-pressed')).toBe('true')
  })

  it('debounces the search box', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const { wrapper } = await mountView()
    plantsApi.listPlants.mockClear()
    await wrapper.get('#plant-search').setValue('kara')
    await wrapper.get('#plant-search').setValue('karaw')
    await vi.advanceTimersByTimeAsync(100)
    expect(plantsApi.listPlants).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(200)
    await flushPromises()
    expect(plantsApi.listPlants).toHaveBeenCalledTimes(1)
    expect(plantsApi.listPlants).toHaveBeenCalledWith({ q: 'karaw', status: 'all' })
  })

  it('validates and creates a plant, then refreshes the list', async () => {
    plantsApi.createPlant.mockResolvedValue({ id: 'p3', code: 'medan', name: 'Plant Medan' })
    const { wrapper } = await mountView()
    await wrapper.get('#add-plant-btn').trigger('click')
    expect(wrapper.get('[role="dialog"]').text()).toContain('Add Plant')
    await wrapper.get('#plant-form').trigger('submit')
    expect(wrapper.text()).toContain('Plant code is required.')
    expect(wrapper.text()).toContain('Plant name is required.')
    await wrapper.get('#plant-code-input').setValue('Bad Code!')
    await wrapper.get('#plant-name-input').setValue('Plant Medan')
    await wrapper.get('#plant-form').trigger('submit')
    expect(wrapper.text()).toContain('Use 2-32 lowercase letters')
    expect(plantsApi.createPlant).not.toHaveBeenCalled()

    await wrapper.get('#plant-code-input').setValue(' MEDAN ')
    plantsApi.listPlants.mockClear()
    await wrapper.get('#plant-form').trigger('submit')
    await flushPromises()
    expect(plantsApi.createPlant).toHaveBeenCalledWith('medan', 'Plant Medan')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Plant "Plant Medan" was added.')
    expect(plantsApi.listPlants).toHaveBeenCalledTimes(1)
  })

  it('keeps the dialog open and explains a duplicate code', async () => {
    plantsApi.createPlant.mockRejectedValue(new ApiError(409, 'plant_exists', 'exists'))
    const { wrapper } = await mountView()
    await wrapper.get('#add-plant-btn').trigger('click')
    await wrapper.get('#plant-code-input').setValue('cikarang')
    await wrapper.get('#plant-name-input').setValue('Another')
    await wrapper.get('#plant-form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="dialog"]').text()).toContain('This plant code is already in use.')
    expect(wrapper.get('#plant-code-input').attributes('aria-invalid')).toBe('true')
  })

  it('distinguishes network failures when saving', async () => {
    plantsApi.createPlant.mockRejectedValue(new ApiError(0, 'network_error', 'x'))
    const { wrapper } = await mountView()
    await wrapper.get('#add-plant-btn').trigger('click')
    await wrapper.get('#plant-code-input').setValue('medan')
    await wrapper.get('#plant-name-input').setValue('Plant Medan')
    await wrapper.get('#plant-form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="dialog"]').text()).toContain('Cannot reach the server')
  })

  it('edits only the name; the code is read-only', async () => {
    plantsApi.updatePlant.mockResolvedValue({ id: 'p1', code: 'cikarang', name: 'Cikarang Plant', is_active: true })
    const { wrapper } = await mountView()
    await rowFor(wrapper, 'cikarang').get('[data-action="edit"]').trigger('click')
    expect(wrapper.get('#plant-code-input').attributes('disabled')).toBeDefined()
    expect(wrapper.get('#plant-code-input').element.value).toBe('cikarang')
    await wrapper.get('#plant-name-input').setValue('Cikarang Plant')
    await wrapper.get('#plant-form').trigger('submit')
    await flushPromises()
    expect(plantsApi.updatePlant).toHaveBeenCalledWith('p1', { name: 'Cikarang Plant' })
    expect(wrapper.text()).toContain('Plant "Cikarang Plant" was updated.')
  })

  it('asks for confirmation before deactivating and mentions the affected users', async () => {
    plantsApi.updatePlant.mockResolvedValue({})
    const { wrapper } = await mountView()
    await rowFor(wrapper, 'cikarang').get('[data-action="deactivate"]').trigger('click')
    expect(wrapper.get('[role="dialog"]').text()).toContain('Deactivate Plant Cikarang?')
    expect(wrapper.get('[role="dialog"]').text()).toContain('The 3 user(s) assigned')
    await clickText(wrapper, '[role="dialog"] button', 'Cancel')
    expect(plantsApi.updatePlant).not.toHaveBeenCalled()

    await rowFor(wrapper, 'cikarang').get('[data-action="deactivate"]').trigger('click')
    await wrapper.get('#confirm-deactivate-btn').trigger('click')
    await flushPromises()
    expect(plantsApi.updatePlant).toHaveBeenCalledWith('p1', { is_active: false })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Plant "Plant Cikarang" was deactivated.')
  })

  it('activates an inactive plant immediately', async () => {
    plantsApi.updatePlant.mockResolvedValue({})
    const { wrapper } = await mountView()
    expect(rowFor(wrapper, 'karawang').find('[data-action="deactivate"]').exists()).toBe(false)
    await rowFor(wrapper, 'karawang').get('[data-action="activate"]').trigger('click')
    await flushPromises()
    expect(plantsApi.updatePlant).toHaveBeenCalledWith('p2', { is_active: true })
    expect(wrapper.text()).toContain('Plant "Plant Karawang" was activated.')
  })

  it('reports a failed status change', async () => {
    plantsApi.updatePlant.mockRejectedValue(new ApiError(500, 'internal_error', 'x'))
    const { wrapper } = await mountView()
    await rowFor(wrapper, 'karawang').get('[data-action="activate"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('The status could not be changed.')
  })

  it('shows the users of a plant with their modules', async () => {
    plantsApi.plantMembers.mockResolvedValue([
      { user: { id: 'u1', email: 'andi@x.co', username: 'andi', full_name: 'Andi Rahmat', is_active: true }, modules: ['ipmans', 'oee'] },
      { user: { id: 'u2', email: 'siti@x.co', username: 'siti', full_name: null, is_active: false }, modules: [] },
    ])
    const { wrapper } = await mountView()
    await rowFor(wrapper, 'cikarang').get('[data-action="members"]').trigger('click')
    await flushPromises()
    expect(plantsApi.plantMembers).toHaveBeenCalledWith('p1')
    const dialog = wrapper.get('[role="dialog"]').text()
    expect(dialog).toContain('Users in Plant Cikarang')
    expect(dialog).toContain('Andi Rahmat')
    expect(dialog).toContain('ipmans')
    expect(dialog).toContain('siti')
    expect(dialog).toContain('Inactive')
    expect(dialog).toContain('No modules granted')
  })

  it('handles an empty or failing member list', async () => {
    plantsApi.plantMembers.mockResolvedValueOnce([]).mockRejectedValueOnce(new ApiError(500, 'x', 'x'))
    const { wrapper } = await mountView()
    await rowFor(wrapper, 'cikarang').get('[data-action="members"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="dialog"]').text()).toContain('No users are assigned to this plant yet.')
    await clickText(wrapper, '[role="dialog"] footer button', 'Close')
    await rowFor(wrapper, 'karawang').get('[data-action="members"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="dialog"]').text()).toContain('Users could not be loaded.')
  })

  it('closes dialogs with Escape', async () => {
    const { wrapper } = await mountView()
    await wrapper.get('#add-plant-btn').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('shows distinct empty states for no plants and no matches', async () => {
    plantsApi.listPlants.mockResolvedValue([])
    const { wrapper } = await mountView()
    expect(wrapper.text()).toContain('No plants yet')
    await wrapper.get('[data-filter="active"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('No plants match your filters')
  })

  it('offers a retry when the list fails to load', async () => {
    plantsApi.listPlants.mockRejectedValueOnce(new ApiError(500, 'x', 'x'))
    const { wrapper } = await mountView()
    expect(wrapper.get('[role="alert"]').text()).toContain('Plants could not be loaded.')
    await clickText(wrapper, 'button', 'Try again')
    await flushPromises()
    expect(rowFor(wrapper, 'cikarang').exists()).toBe(true)
  })

  it('renders in Indonesian', async () => {
    const { wrapper } = await mountView()
    await wrapper.get('[data-lang="id"]').trigger('click')
    expect(wrapper.get('h1').text()).toBe('Manajemen Plant')
    expect(rowFor(wrapper, 'karawang').text()).toContain('Nonaktif')
    expect(document.title).toBe('Manajemen Plant — CPO System')
  })

  it('signs out from the shared header', async () => {
    authApi.logout.mockResolvedValue({ logged_out: true })
    const { wrapper, router } = await mountView()
    await wrapper.get('#user-menu-btn').trigger('click')
    await clickText(wrapper, '#user-dropdown button', 'Sign Out')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('login')
    expect(session.permissions).toEqual([])
  })
})
