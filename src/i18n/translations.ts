import { useEffect, useState } from 'react';
import { AppLanguage, useSettingsStore } from '../stores/useSettings';
import { en } from './locales/en';
import type { TranslationSchema, TranslationKey } from './types';

export type { TranslationSchema, TranslationKey };

const localeCache: Partial<Record<AppLanguage, TranslationSchema>> = {
  en,
};

const pendingLoads: Partial<Record<AppLanguage, Promise<TranslationSchema>>> = {};

const localeLoaders: Record<Exclude<AppLanguage, 'en'>, () => Promise<TranslationSchema>> = {
  es: () => import('./locales/es').then((m) => m.es),
  fr: () => import('./locales/fr').then((m) => m.fr),
  it: () => import('./locales/it').then((m) => m.it),
  pt: () => import('./locales/pt').then((m) => m.pt),
};

const VALID_LANGUAGES: AppLanguage[] = ['en', 'es', 'fr', 'it', 'pt'];

export async function loadLocale(lang: AppLanguage): Promise<TranslationSchema> {
  const cached = localeCache[lang];
  if (cached) return cached;

  if (lang === 'en') {
    localeCache.en = en;
    return en;
  }

  const inflight = pendingLoads[lang];
  if (inflight) return inflight;

  const loader = localeLoaders[lang];
  const promise = loader()
    .then((schema) => {
      localeCache[lang] = schema;
      delete pendingLoads[lang];
      return schema;
    })
    .catch(() => {
      delete pendingLoads[lang];
      return en;
    });

  pendingLoads[lang] = promise;
  return promise;
}

export function pickLocale<T>(
  lang: AppLanguage,
  map: { en: T; es: T; fr?: T; it?: T; pt?: T }
): T {
  return (map[lang] ?? map.en) as T;
}

export function useTranslation(overrideLang?: AppLanguage) {
  const storeLanguage = useSettingsStore((s) => s.settings.language);
  const rawLang = overrideLang ?? storeLanguage;
  const lang: AppLanguage = VALID_LANGUAGES.includes(rawLang) ? rawLang : 'en';
  const [, setTick] = useState(0);

  useEffect(() => {
    if (localeCache[lang]) return;
    let cancelled = false;
    void loadLocale(lang).then(() => {
      if (!cancelled) {
        setTick((n) => n + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  const t = localeCache[lang] ?? en;

  return {
    t,
    lang,
    language: lang,
    isLoaded: Boolean(localeCache[lang]),
  };
}
