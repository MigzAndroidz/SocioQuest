import React, { createContext, useContext, useEffect, useState } from "react";

export type Prefs = {
  bgm: boolean;
  sfx: boolean;
  lang: "en" | "fil";
  reducedMotion: boolean;
};

const DEFAULT_PREFS: Prefs = {
  bgm: true,
  sfx: true,
  lang: "en",
  reducedMotion: false,
};

const PREFS_KEY = "sq:prefs:v1";

type PrefsContextValue = {
  prefs: Prefs;
  setPrefs: React.Dispatch<React.SetStateAction<Prefs>>;
  toggleBgm: () => void;
  toggleLang: () => void;
};

const PrefsContext = createContext<PrefsContextValue>({
  prefs: DEFAULT_PREFS,
  setPrefs: () => {},
  toggleBgm: () => {},
  toggleLang: () => {},
});

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(() => {
    try {
      const stored = localStorage.getItem(PREFS_KEY);
      return stored ? { ...DEFAULT_PREFS, ...JSON.parse(stored) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {}
  }, [prefs]);

  const toggleBgm = () => setPrefs((p) => ({ ...p, bgm: !p.bgm }));
  const toggleLang = () => setPrefs((p) => ({ ...p, lang: p.lang === "en" ? "fil" : "en" }));

  return (
    <PrefsContext.Provider value={{ prefs, setPrefs, toggleBgm, toggleLang }}>
      {children}
    </PrefsContext.Provider>
  );
}

export function usePrefs() {
  return useContext(PrefsContext);
}
