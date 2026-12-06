"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

export type SiteLanguage = "bn" | "en";

interface LanguageContextValue {
  lang: SiteLanguage;
  isBn: boolean;
  setLang: (next: SiteLanguage) => void;
  toggleLang: () => void;
  t: (bnText: string, enText: string) => string;
}

const STORAGE_KEY = "btc_portal_lang";

const LanguageContext = createContext<LanguageContextValue>({
  lang: "bn",
  isBn: true,
  setLang: () => {},
  toggleLang: () => {},
  t: (bnText) => bnText,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // First-time visit always starts in Bangla ("bn")
  const [lang, setLangState] = useState<SiteLanguage>("bn");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "bn") {
        setLangState(saved);
        document.documentElement.lang = saved;
      } else {
        document.documentElement.lang = "bn";
      }
    } catch {
      document.documentElement.lang = "bn";
    }
  }, []);

  const setLang = useCallback((next: SiteLanguage) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "bn" ? "en" : "bn");
  }, [lang, setLang]);

  const t = useCallback(
    (bnText: string, enText: string) => (lang === "bn" ? bnText : enText),
    [lang]
  );

  return (
    <LanguageContext.Provider
      value={{
        lang,
        isBn: lang === "bn",
        setLang,
        toggleLang,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
