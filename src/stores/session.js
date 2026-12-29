import { reactive } from 'vue'
import * as authApi from '../api/auth'
import * as rbacApi from '../api/rbac'

export const session = reactive({ user: null, permissions: [], status: 'unknown' })

export const can = (permission) => session.permissions.includes(permission)

async function loadPermissions() {
  try {
    session.permissions = (await rbacApi.myPermissions()).permissions
  } catch {
    session.permissions = []
  }
}

export async function ensureSession() {
  if (session.status !== 'unknown') return
  try {
    session.user = await authApi.me()
    await loadPermissions()
    session.status = 'authed'
  } catch {
    session.user = null
    session.permissions = []
    session.status = 'guest'
  }
}

export async function signIn(identifier, password, rememberMe) {
  session.user = await authApi.login(identifier, password, rememberMe)
  await loadPermissions()
  session.status = 'authed'
}

export async function signOut() {
  try {
    await authApi.logout()
  } finally {
    clearSession()
  }
}

export function clearSession() {
  session.user = null
  session.permissions = []
  session.status = 'guest'
}
