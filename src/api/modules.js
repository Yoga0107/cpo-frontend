import { request } from './http'

export const review = (plantId = undefined, { includeUpcoming = true, signal } = {}) =>
  request('modules', 'GET', '/modules/review', {
    query: { plant_id: plantId, include_upcoming: includeUpcoming },
    signal,
  })
