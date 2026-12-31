import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from '../src/router'
import { can, clearSession, ensureSession, session, signIn } from '../src/stores/session'

vi.mock('../src/api/auth', () => ({ login: vi.fn(), me: vi.fn(), logout: vi.fn(), forgotPassword: vi.fn() }))
vi.mock('../src/api/rbac', () => ({ myPermissions: vi.fn() }))
vi.mock('../src/api/plants', () => ({ myPlants: vi.fn().mockResolvedValue([]), listPlants: vi.fn().mockResolvedValue([]) }))
vi.mock('../src/api/modules', () => ({ review: vi.fn().mockResolvedValue([]) }))
import * as authApi from '../src/api/auth'
import * as rbacApi from '../src/api/rbac'

const user = { id: 'u1', email: 'a@x.co', username: 'a', full_name: 'A' }

beforeEach(() => {
  vi.clearAllMocks()
  session.user = null
  session.permissions = []
  session.status = 'unknown'
})

async function navigate(path) {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  await router.isReady()
  return router.currentRoute.value
}

describe('session permissions', () => {
  it('loads permissions together with the user', async () => {
    authApi.me.mockResolvedValue(user)
    rbacApi.myPermissions.mockResolvedValue({ permissions: ['plant_management.access'] })
    await ensureSession()
    expect(session.status).toBe('authed')
    expect(can('plant_management.access')).toBe(true)
    expect(can('rbac.manage')).toBe(false)
  })

  it('stays signed in with no permissions when they cannot be loaded', async () => {
    authApi.me.mockResolvedValue(user)
    rbacApi.myPermissions.mockRejectedValue(new Error('down'))
    await ensureSession()
    expect(session.status).toBe('authed')
    expect(session.permissions).toEqual([])
  })

  it('loads permissions on sign in and clears them on sign out', async () => {
    authApi.login.mockResolvedValue(user)
    rbacApi.myPermissions.mockResolvedValue({ permissions: ['plant_management.access'] })
    await signIn('a', 'pw', false)
    expect(can('plant_management.access')).toBe(true)
    clearSession()
    expect(can('plant_management.access')).toBe(false)
    expect(session.status).toBe('guest')
  })
})

describe('route guards', () => {
  it('sends anonymous visitors to login and remembers the target', async () => {
    authApi.me.mockRejectedValue(new Error('401'))
    const route = await navigate('/plants')
    expect(route.name).toBe('login')
    expect(route.query.redirect).toBe('/plants')
  })

  it('lets plant managers open Plant Management', async () => {
    authApi.me.mockResolvedValue(user)
    rbacApi.myPermissions.mockResolvedValue({ permissions: ['plant_management.access'] })
    expect((await navigate('/plants')).name).toBe('plants')
  })

  it('redirects users without the permission to Module Review', async () => {
    authApi.me.mockResolvedValue(user)
    rbacApi.myPermissions.mockResolvedValue({ permissions: [] })
    expect((await navigate('/plants')).name).toBe('modules')
  })

  it('keeps signed-in users away from the login page', async () => {
    authApi.me.mockResolvedValue(user)
    rbacApi.myPermissions.mockResolvedValue({ permissions: [] })
    expect((await navigate('/login')).name).toBe('modules')
  })
})
