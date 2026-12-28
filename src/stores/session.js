import { reactive } from 'vue'
import * as authApi from '../api/auth'

export const session = reactive({ user: null, status: 'unknown' })

export async function ensureSession() {
  if (session.status !== 'unknown') return
  try {
    session.user = await authApi.me()
    session.status = 'authed'
  } catch {
    session.user = null
    session.status = 'guest'
  }
}

export async function signIn(identifier, password, rememberMe) {
  session.user = await authApi.login(identifier, password, rememberMe)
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
  session.status = 'guest'
}
