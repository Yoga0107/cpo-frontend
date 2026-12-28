import { request } from './http'

export const myPlants = (signal) => request('plants', 'GET', '/plants/me', { signal })
