export const API_PREFIX = '/api/v1'

export const SERVICES = {
  auth: 'VITE_API_AUTH_URL',
  plants: 'VITE_API_PLANTS_URL',
  modules: 'VITE_API_MODULES_URL',
  rbac: 'VITE_API_RBAC_URL',
  userManagement: 'VITE_API_USER_MANAGEMENT_URL',
}

export function getServiceBase(service, env = import.meta.env) {
  const key = SERVICES[service]
  if (!key) throw new Error(`Unknown service: ${service}`)
  const value = env[key] || env.VITE_API_BASE_URL || ''
  return value.replace(/\/+$/, '')
}

export function ssoEnabled(env = import.meta.env) {
  return String(env.VITE_SSO_ENABLED).toLowerCase() === 'true'
}
