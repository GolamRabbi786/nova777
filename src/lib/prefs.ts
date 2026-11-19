import { useEffect, useState } from "react";

export type Lang = "en" | "bn";
const KEY = "site_lang";
const listeners = new Set<(l: Lang) => void>();

export function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    if (saved === "bn" || saved === "en") setLangState(saved);
    const fn = (l: Lang) => setLangState(l);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  const setLang = (l: Lang) => {
    window.localStorage.setItem(KEY, l);
    listeners.forEach((fn) => fn(l));
  };
  return [lang, setLang];
}
