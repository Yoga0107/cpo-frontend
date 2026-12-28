import { request } from './http'

export const review = (plantId, { includeUpcoming = true, signal } = {}) =>
  request('modules', 'GET', '/modules/review', {
    query: { plant_id: plantId, include_upcoming: includeUpcoming },
    signal,
  })
