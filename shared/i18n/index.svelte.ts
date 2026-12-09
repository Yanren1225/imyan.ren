export type GetLocale<T> = keyof T;

export function createI18n<T extends Record<string, any>>(
  dictionaries: T,
  defaultLocale: keyof T,
) {
  let locale = $state<keyof T>(defaultLocale);

  return {
    get locale() {
      return locale;
    },
    setLocale(l: keyof T) {
      if (!Object.hasOwn(dictionaries, l)) return;
      locale = l;
      if (typeof document !== 'undefined') {
        document.documentElement.lang = String(l);
      }
    },
    get t(): T[keyof T] {
      return dictionaries[locale];
    },
  };
}
