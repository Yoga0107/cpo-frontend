import { beforeEach, describe, expect, it } from 'vitest'
import { lang, setLang, t } from '../src/i18n'
import { mergeModules } from '../src/lib/mergeModules'
import { displayName, initials } from '../src/lib/user'

const item = (key, name, status, entry_path = null) => ({ key, name, description: null, entry_path, status })

describe('mergeModules', () => {
  it('merges per module across plants and orders by status then name', () => {
    const merged = mergeModules([
      { plantId: 'p1', items: [item('oee', 'OEE', 'active', '/oee'), item('qms', 'Quality', 'in_development'), item('energy', 'Energy', 'coming_soon')] },
      { plantId: 'p2', items: [item('oee', 'OEE', 'active', '/oee'), item('ipmans', 'IPMANS', 'active', '/ipmans'), item('qms', 'Quality', 'in_development'), item('energy', 'Energy', 'coming_soon')] },
    ])
    expect(merged.map((m) => [m.key, m.status])).toEqual([
      ['ipmans', 'active'], ['oee', 'active'], ['qms', 'in_development'], ['energy', 'coming_soon'],
    ])
    expect(merged.find((m) => m.key === 'oee').plantIds).toEqual(['p1', 'p2'])
    expect(merged.find((m) => m.key === 'ipmans').plantIds).toEqual(['p2'])
    expect(merged.find((m) => m.key === 'qms').plantIds).toEqual([])
  })

  it('upgrades a module to active when any plant grants it', () => {
    const merged = mergeModules([
      { plantId: 'p1', items: [item('oee', 'OEE', 'in_development')] },
      { plantId: 'p2', items: [item('oee', 'OEE', 'active', '/oee')] },
    ])
    expect(merged).toHaveLength(1)
    expect(merged[0]).toMatchObject({ status: 'active', entryPath: '/oee', plantIds: ['p2'] })
  })

  it('returns an empty list without results', () => {
    expect(mergeModules([])).toEqual([])
  })
})

describe('i18n', () => {
  beforeEach(() => setLang('en'))

  it('switches language and persists the choice', () => {
    expect(t('signOut')).toBe('Sign Out')
    setLang('id')
    expect(lang.value).toBe('id')
    expect(t('signOut')).toBe('Keluar')
    expect(window.localStorage.getItem('cpo.lang')).toBe('id')
    expect(document.documentElement.lang).toBe('id')
  })

  it('ignores unsupported languages and falls back to the key', () => {
    setLang('fr')
    expect(lang.value).toBe('en')
    expect(t('does.not.exist')).toBe('does.not.exist')
  })

  it('interpolates and pluralises', () => {
    expect(t('plantsCount', { n: 1 })).toBe('1 Plant')
    expect(t('plantsCount', { n: 3 })).toBe('3 Plants')
    expect(t('entryMissing', { name: 'OEE' })).toContain('OEE')
  })
})

describe('user helpers', () => {
  it('derives initials and display name', () => {
    expect(initials({ full_name: 'Andi Rahmat Putra', username: 'andi' })).toBe('AP')
    expect(initials({ full_name: null, username: 'andi' })).toBe('AN')
    expect(initials({})).toBe('?')
    expect(displayName({ full_name: null, username: 'andi' })).toBe('andi')
  })
})

describe('mergeModules scope', () => {
  it('keeps the scope and ignores a missing plant id', () => {
    const merged = mergeModules([
      { plantId: null, items: [{ key: 'plant_management', name: 'Plant Management', description: null, entry_path: '/plants', status: 'active', scope: 'global' }] },
    ])
    expect(merged[0]).toMatchObject({ scope: 'global', status: 'active', entryPath: '/plants', plantIds: [] })
  })

  it('defaults to plant scope', () => {
    const merged = mergeModules([{ plantId: 'p1', items: [item('oee', 'OEE', 'active', '/oee')] }])
    expect(merged[0].scope).toBe('plant')
  })
})
