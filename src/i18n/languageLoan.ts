/**
 * Object Name : languageLoan.ts
 * Description : Plays a friend's duel in its language and gives the own one back
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * A puzzle exists in one language only, so a duel has to borrow it. The player's
 * own language is remembered, also over a reload, and returns after the duel.
 */
import { ensureLangLoaded } from "../puzzles/byLang";
import { SUPPORTED_LANGS, type Lang } from "./strings";
import { getLangSync, useLangStore } from "./useLanguage";

const KEY = "foldwink:own-lang";
/** A new duel may start while the own language is still loading. */
let loans = 0;

/** Set only while a duel borrows another language. */
export function ownLanguage(): Lang | null {
  try {
    const saved = localStorage.getItem(KEY);
    return SUPPORTED_LANGS.find((lang) => lang === saved) ?? null;
  } catch {
    return null;
  }
}

/** The player chose a language or has the own one back: nothing to return. */
export function forgetLanguageLoan(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* without storage there was nothing to remember */
  }
}

export function borrowLanguage(language: Lang): void {
  loans += 1;
  const own = ownLanguage() ?? getLangSync();
  if (own === language) forgetLanguageLoan();
  else {
    try {
      localStorage.setItem(KEY, own);
    } catch {
      /* the duel matters more than the way back */
    }
  }
  if (getLangSync() !== language) useLangStore.getState().setLang(language);
}

/** Puzzles first, then the interface. Without a connection it stays for the next try. */
export async function returnLanguage(): Promise<void> {
  const own = ownLanguage();
  if (!own) return;
  const loan = loans;
  try {
    await ensureLangLoaded(own);
  } catch {
    return;
  }
  if (loan !== loans || ownLanguage() !== own) return;
  forgetLanguageLoan();
  useLangStore.getState().setLang(own);
}
