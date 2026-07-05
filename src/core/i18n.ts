import { readFileSync } from 'fs';
import { join } from 'path';
import { getGuildLanguage } from './database';

type TranslationData = Record<string, unknown>;

const translations = new Map<string, TranslationData>();
const SUPPORTED_LANGUAGES = ['en', 'es'] as const;

export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export function loadLocales(): void {
  for (const lang of SUPPORTED_LANGUAGES) {
    const filePath = join(__dirname, '..', 'locales', `${lang}.json`);
    const data = JSON.parse(readFileSync(filePath, 'utf-8')) as TranslationData;
    translations.set(lang, data);
  }
}

function getNestedValue(obj: TranslationData, path: string): string | undefined {
  const keys = path.split('.');
  let current: unknown = obj;

  for (const key of keys) {
    if (current === null || current === undefined || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }

  return typeof current === 'string' ? current : undefined;
}

function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    return vars[key] !== undefined ? String(vars[key]) : `{${key}}`;
  });
}

export function t(
  lang: Language,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const data = translations.get(lang) ?? translations.get('en');
  if (!data) return key;

  const value = getNestedValue(data, key);
  if (!value) {
    const fallback = translations.get('en');
    const fallbackValue = fallback ? getNestedValue(fallback, key) : undefined;
    const result = fallbackValue ?? key;
    return vars ? interpolate(result, vars) : result;
  }

  return vars ? interpolate(value, vars) : value;
}

export async function tGuild(
  guildId: string | null,
  key: string,
  vars?: Record<string, string | number>,
): Promise<string> {
  const lang = guildId ? (await getGuildLanguage(guildId)) as Language : 'en';
  return t(lang, key, vars);
}

export function isValidLanguage(lang: string): lang is Language {
  return SUPPORTED_LANGUAGES.includes(lang as Language);
}

export { SUPPORTED_LANGUAGES };
