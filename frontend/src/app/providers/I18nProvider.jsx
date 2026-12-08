import { useState } from 'react';
import { en, am } from '../../shared/i18n';
import { I18nContext } from '../../shared/hooks/useI18n';

const dictionaries = { en, am, om: en, ti: en };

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
