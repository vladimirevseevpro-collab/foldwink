import type { CompanionFormId } from "../progression/companion";
import { useLang } from "./useLanguage";
import type { Lang } from "./strings";

export interface ProgressionStrings {
  folds: (n: number) => string;
  forms: Record<CompanionFormId, string>;
  companionAria: (form: string, folds: number) => string;
  newForm: string;
  alreadyCounted: string;
  notCounted: string;
  foxRustle: string;
  fox: string;
  foxTurned: string;
  foxFoldsBack: string;
  foxRetry: string;
  foxBeaten: string;
  foxBeatenDetail: string;
  foxHealth: (unfolded: number, total: number) => string;
  warmth: string;
  warmthSpent: string;
  touchWord: string;
  warmthStays: string;
  toDesk: string;
  close: string;
}

/** Russian picks one of three noun forms by the last digits. */
function ruPlural(n: number, one: string, few: string, many: string): string {
  const tens = n % 100;
  const units = n % 10;
  if (tens > 10 && tens < 20) return many;
  if (units === 1) return one;
  return units > 1 && units < 5 ? few : many;
}

export const PROGRESSION_STRINGS: Record<Lang, ProgressionStrings> = {
  en: {
    folds: (n) => `${n} ${n === 1 ? "fold" : "folds"}`,
    forms: {
      sheet: "Sheet",
      fledgling: "Fledgling",
      crane: "Crane",
      flying: "Flying crane",
      painted: "Painted crane",
      lantern: "Lantern",
      thousand: "Thousand wings",
    },
    companionAria: (form, folds) => `Your paper: ${form}, ${folds} folds`,
    newForm: "A new shape",
    alreadyCounted: "These folds are already in the paper",
    notCounted: "This game leaves no folds",
    foxRustle: "Something rustles",
    fox: "Fox",
    foxTurned: "The same words. The other side.",
    foxFoldsBack: "The fox folds itself up again.",
    foxRetry: "Once more",
    foxBeaten: "The fox lies flat",
    foxBeatenDetail: "Its creases stay on your desk.",
    foxHealth: (done, total) => `Fox: ${done} of ${total} folds smoothed out`,
    warmth: "Warmth",
    warmthSpent: "Warmth, already used",
    touchWord: "Touch a word",
    warmthStays: "It leaves you its warmth.",
    toDesk: "Back to the desk",
    close: "Close",
  },
  ru: {
    folds: (n) => `${n} ${ruPlural(n, "сгиб", "сгиба", "сгибов")}`,
    forms: {
      sheet: "Лист",
      fledgling: "Птенец",
      crane: "Журавлик",
      flying: "Летящий",
      painted: "Расписной",
      lantern: "Фонарь",
      thousand: "Тысячекрылый",
    },
    companionAria: (form, folds) => `Твоя бумага: ${form}, сгибов: ${folds}`,
    newForm: "Новая форма",
    alreadyCounted: "Эти сгибы уже есть на бумаге",
    notCounted: "Эта игра не оставляет сгибов",
    foxRustle: "Что-то шуршит",
    fox: "Лиса",
    foxTurned: "Слова те же. Сторона другая.",
    foxFoldsBack: "Лиса сложилась обратно.",
    foxRetry: "Ещё раз",
    foxBeaten: "Лиса расправлена",
    foxBeatenDetail: "Её складки останутся на твоём столе.",
    foxHealth: (done, total) => `Лиса: расправлено складок ${done} из ${total}`,
    warmth: "Тепло",
    warmthSpent: "Тепло, уже потрачено",
    touchWord: "Коснись слова",
    warmthStays: "Она оставляет тебе своё тепло.",
    toDesk: "К столу",
    close: "Закрыть",
  },
  de: {
    folds: (n) => `${n} ${n === 1 ? "Falte" : "Falten"}`,
    forms: {
      sheet: "Blatt",
      fledgling: "Küken",
      crane: "Kranich",
      flying: "Fliegender Kranich",
      painted: "Bemalter Kranich",
      lantern: "Laterne",
      thousand: "Tausend Flügel",
    },
    companionAria: (form, folds) => `Dein Papier: ${form}, ${folds} Falten`,
    newForm: "Eine neue Form",
    alreadyCounted: "Diese Falten sind schon im Papier",
    notCounted: "Dieses Spiel hinterlässt keine Falten",
    foxRustle: "Etwas raschelt",
    fox: "Fuchs",
    foxTurned: "Dieselben Wörter. Die andere Seite.",
    foxFoldsBack: "Der Fuchs faltet sich wieder zusammen.",
    foxRetry: "Noch einmal",
    foxBeaten: "Der Fuchs liegt flach",
    foxBeatenDetail: "Seine Falten bleiben auf deinem Tisch.",
    foxHealth: (done, total) => `Fuchs: ${done} von ${total} Falten geglättet`,
    warmth: "Wärme",
    warmthSpent: "Wärme, schon verbraucht",
    touchWord: "Berühre ein Wort",
    warmthStays: "Er lässt dir seine Wärme.",
    toDesk: "Zum Tisch",
    close: "Schließen",
  },
};

export function useProgressionStrings(): ProgressionStrings {
  return PROGRESSION_STRINGS[useLang()];
}
