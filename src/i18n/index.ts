import { en } from './en'
import { ru } from './ru'
import { uz, type Messages } from './uz'

export type Language = 'uz' | 'ru' | 'en'
export const languages: Record<Language, string> = { uz: "O'zbekcha", ru: 'Русский', en: 'English' }

const STORAGE_KEY = 'prohome-language'

function readLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && saved in languages) return saved as Language
  } catch {
    // Storage can be blocked; the default still works.
  }
  return 'uz'
}

export const language = readLanguage()
document.documentElement.lang = language

/** Texts of the chosen language. Fixed until the page reloads, so it is safe to use in module constants. */
export const t: Messages = { uz, ru, en }[language]

export function setLanguage(next: Language) {
  if (next === language) return
  localStorage.setItem(STORAGE_KEY, next)
  document.documentElement.dataset.leaving = ''
  setTimeout(() => window.location.reload(), 220)
}
