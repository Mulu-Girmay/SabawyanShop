import { createContext, useContext } from 'react';

export const I18nContext = createContext(null);

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      language: 'en',
      setLanguage: () => {},
      currency: 'USD',
      setCurrency: () => {},
      t: (path) => path,
    };
  }
  return ctx;
}
