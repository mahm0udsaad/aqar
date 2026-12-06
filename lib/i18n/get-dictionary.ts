import "server-only"
import type { Locale } from "./config"
import type { Dictionary } from "./types"

const mainDictionaries = {
  en: () => import("./dictionaries/en.json").then((module) => module.default),
  ar: () => import("./dictionaries/ar.json").then((module) => module.default),
}

const adminDictionaries = {
  en: () => import("./dictionaries/en-admin.json").then((module) => module.default),
  ar: () => import("./dictionaries/ar-admin.json").then((module) => module.default),
}

const legalDictionaries = {
  en: () => import("./dictionaries/en/legal.json").then((module) => module.default),
  ar: () => import("./dictionaries/ar/legal.json").then((module) => module.default),
}

export const getDictionary = async (locale: Locale): Promise<Dictionary> => {
  const [mainDict, adminDict, legalDict] = await Promise.all([
    mainDictionaries[locale] ? mainDictionaries[locale]() : mainDictionaries.en(),
    adminDictionaries[locale] ? adminDictionaries[locale]() : adminDictionaries.en(),
    legalDictionaries[locale] ? legalDictionaries[locale]() : legalDictionaries.en(),
  ])

  return { ...mainDict, ...adminDict, ...legalDict } as unknown as Dictionary
}
