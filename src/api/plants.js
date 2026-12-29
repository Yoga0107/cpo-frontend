import { request } from './http'

export const myPlants = (signal) => request('plants', 'GET', '/plants/me', { signal })

export const listPlants = ({ q, status = 'all' } = {}, signal) =>
  request('plants', 'GET', '/plants', { query: { q: q || undefined, status }, signal })

export const createPlant = (code, name) => request('plants', 'POST', '/plants', { body: { code, name } })

export const updatePlant = (id, changes) => request('plants', 'PATCH', `/plants/${id}`, { body: changes })

export const plantMembers = (id, signal) => request('plants', 'GET', `/plants/${id}/members`, { signal })
