import { ref } from 'vue'
import { readString, writeString } from '../lib/storage'
import en from './en'
import id from './id'

const messages = { en, id }
const STORAGE_KEY = 'cpo.lang'

function initialLang() {
  const saved = readString(STORAGE_KEY, null)
  if (saved && messages[saved]) return saved
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('id') ? 'id' : 'en'
}

export const lang = ref(initialLang())

export function setLang(value) {
  if (!messages[value]) return
  lang.value = value
  writeString(STORAGE_KEY, value)
  document.documentElement.lang = value
}

export function t(key, params = {}) {
  let text = messages[lang.value][key] ?? messages.en[key] ?? key
  if (text.includes(' | ')) {
    const [one, other] = text.split(' | ')
    text = Number(params.n) === 1 ? one : other
  }
  return text.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ''))
}
