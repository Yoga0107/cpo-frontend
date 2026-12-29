import { request } from './http'

export const myPermissions = () => request('rbac', 'GET', '/rbac/me/permissions')
