import { API_PREFIX, getServiceBase } from '../config/services'

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

let unauthorizedHandler = null

export function onUnauthorized(handler) {
  unauthorizedHandler = handler
}

function buildUrl(service, path, query) {
  const params = new URLSearchParams()
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null) params.set(k, String(v))
  })
  const qs = params.toString()
  return `${getServiceBase(service)}${API_PREFIX}${path}${qs ? `?${qs}` : ''}`
}

export async function request(service, method, path, { query, body, signal, skipUnauthorized = false } = {}) {
  let response
  try {
    response = await fetch(buildUrl(service, path, query), {
      method,
      credentials: 'include',
      signal,
      headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError(0, 'network_error', 'Network request failed')
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const err = payload?.error || {}
    if (response.status === 401 && !skipUnauthorized && unauthorizedHandler) unauthorizedHandler()
    throw new ApiError(response.status, err.code || 'http_error', err.message || response.statusText, err.details)
  }
  return payload?.data ?? null
}
