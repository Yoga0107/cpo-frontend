import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, onUnauthorized, request } from '../src/api/http'
import { getServiceBase } from '../src/config/services'

function respond(status, body) {
  return vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }))
}

afterEach(() => {
  vi.unstubAllGlobals()
  onUnauthorized(null)
})

describe('request', () => {
  it('returns the envelope data and sends cookies', async () => {
    const fetchMock = respond(200, { success: true, data: [{ id: 'p1' }], error: null })
    vi.stubGlobal('fetch', fetchMock)
    expect(await request('plants', 'GET', '/plants/me')).toEqual([{ id: 'p1' }])
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/plants/me')
    expect(init.credentials).toBe('include')
  })

  it('serialises the query and skips empty values', async () => {
    const fetchMock = respond(200, { data: [] })
    vi.stubGlobal('fetch', fetchMock)
    await request('modules', 'GET', '/modules/review', { query: { plant_id: 'x', include_upcoming: true, skip: undefined } })
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/modules/review?plant_id=x&include_upcoming=true')
  })

  it('sends JSON bodies', async () => {
    const fetchMock = respond(200, { data: {} })
    vi.stubGlobal('fetch', fetchMock)
    await request('auth', 'POST', '/auth/login', { body: { identifier: 'a' } })
    const init = fetchMock.mock.calls[0][1]
    expect(init.headers['Content-Type']).toBe('application/json')
    expect(init.body).toBe('{"identifier":"a"}')
  })

  it('maps error envelopes to ApiError', async () => {
    vi.stubGlobal('fetch', respond(403, { success: false, error: { code: 'plant_forbidden', message: 'Not assigned', details: null } }))
    await expect(request('modules', 'GET', '/x')).rejects.toMatchObject({
      name: 'ApiError', status: 403, code: 'plant_forbidden', message: 'Not assigned',
    })
  })

  it('maps a dropped connection to network_error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const error = await request('auth', 'GET', '/auth/me').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 0, code: 'network_error' })
  })

  it('handles non-JSON error bodies', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>bad gateway</html>', { status: 502 })))
    await expect(request('auth', 'GET', '/x')).rejects.toMatchObject({ status: 502, code: 'http_error' })
  })

  it('notifies on 401 unless skipped', async () => {
    const handler = vi.fn()
    onUnauthorized(handler)
    vi.stubGlobal('fetch', respond(401, { error: { code: 'session_invalid', message: 'x' } }))
    await request('plants', 'GET', '/plants/me').catch(() => {})
    expect(handler).toHaveBeenCalledTimes(1)
    await request('auth', 'GET', '/auth/me', { skipUnauthorized: true }).catch(() => {})
    expect(handler).toHaveBeenCalledTimes(1)
  })
})

describe('service map', () => {
  it('falls back from the service URL to the shared base URL to same-origin', () => {
    expect(getServiceBase('auth', {})).toBe('')
    expect(getServiceBase('auth', { VITE_API_BASE_URL: 'https://gw.example.com/' })).toBe('https://gw.example.com')
    expect(
      getServiceBase('plants', { VITE_API_BASE_URL: 'https://gw', VITE_API_PLANTS_URL: 'https://plant-svc:8000' }),
    ).toBe('https://plant-svc:8000')
    expect(getServiceBase('modules', { VITE_API_PLANTS_URL: 'https://plant-svc' })).toBe('')
  })

  it('rejects unknown services', () => {
    expect(() => getServiceBase('billing', {})).toThrow('Unknown service')
  })
})
