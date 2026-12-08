import { createContext, useContext, useState } from 'react';
import { en, am } from '../../shared/i18n';

const dictionaries = { en, am, om: en, ti: en };
const I18nContext = createContext(null);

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

export default function I18nProvider({ children }) {
  const [language, setLangState] = useState(
    () => localStorage.getItem('lang') || 'en',
  );
  const [currency, setCurrencyState] = useState(
    () => localStorage.getItem('currency') || 'USD',
  );

  const setLanguage = (lang) => {
    setLangState(lang);
    localStorage.setItem('lang', lang);
  };

  const setCurrency = (curr) => {
    setCurrencyState(curr);
    localStorage.setItem('currency', curr);
  };

  const t = (path) => {
    const dict = dictionaries[language] || en;
    return path.split('.').reduce((acc, part) => acc?.[part], dict) || path;
  };

  return (
    <I18nContext.Provider
      value={{ language, setLanguage, currency, setCurrency, t }}
    >
      {children}
    </I18nContext.Provider>
  );
}
