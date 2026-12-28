import { request } from './http'

export const login = (identifier, password, rememberMe) =>
  request('auth', 'POST', '/auth/login', {
    body: { identifier, password, remember_me: rememberMe },
    skipUnauthorized: true,
  })

export const me = () => request('auth', 'GET', '/auth/me', { skipUnauthorized: true })

export const logout = () => request('auth', 'POST', '/auth/logout', { skipUnauthorized: true })

export const forgotPassword = (identifier) =>
  request('auth', 'POST', '/auth/password/forgot', { body: { identifier }, skipUnauthorized: true })
