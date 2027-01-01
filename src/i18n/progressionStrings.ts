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
  owl: string;
  owlHoots: string;
  owlNightGoesOn: string;
  owlRemembers: string;
  owlWakes: string;
  owlBeaten: string;
  owlBeatenDetail: string;
  owlHealth: (done: number, total: number) => string;
  seam: string;
  seamSpent: string;
  seamShort: string;
  seamStays: string;
  duel: string;
  /** Under the title of a duel; null when the friend did not solve it. */
  duelTease: (mistakes: number | null) => string;
  /** One line for a friend who has never played. */
  duelRule: string;
  duelYou: string;
  duelFriend: string;
  duelWon: string;
  duelLost: string;
  duelTie: string;
  duelHelped: string;
  duelAnswer: string;
  duelAnswerTitle: string;
  duelMistakes: (n: number) => string;
  duelUnsolved: string;
  duelCopied: string;
  duelNoMoves: string;
  duelInvite: (title: string, mistakes: number | null) => string;
  duelReply: (title: string) => string;
  duelMove: (words: string, correct: boolean) => string;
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
    foxFoldsBack: "The fox is wide awake again.",
    foxRetry: "Once more",
    foxBeaten: "The fox is asleep",
    foxBeatenDetail: "It lives in your book now.",
    foxHealth: (done, total) => `Fox: ${done} of ${total} steps to sleep`,
    warmth: "Warmth",
    warmthSpent: "Warmth, already used",
    touchWord: "Touch a word",
    warmthStays: "It leaves you its warmth.",
    owl: "Owl",
    owlHoots: "Something hoots",
    owlNightGoesOn: "The night goes on.",
    owlRemembers: "The night goes on. So do the mistakes.",
    owlWakes: "The owl is wide awake. The night starts over.",
    owlBeaten: "The owl is asleep",
    owlBeatenDetail: "Dawn has come to your book.",
    owlHealth: (done, total) => `Owl: ${done} of ${total} steps to dawn`,
    seam: "Golden seam: mend the last mistake",
    seamSpent: "Golden seam, already used",
    seamShort: "Golden seam",
    seamStays: "It leaves you its golden seam.",
    duel: "Friend's challenge",
    duelTease: (mistakes) =>
      mistakes === null
        ? "Your friend didn’t solve it. Will you?"
        : `Your friend solved it with ${mistakes === 0 ? "no mistakes" : mistakes === 1 ? "1 mistake" : `${mistakes} mistakes`}. You?`,
    duelRule: "4 groups of 4. The fourth mistake ends the game.",
    duelYou: "You",
    duelFriend: "Friend",
    duelWon: "This one is yours",
    duelLost: "This one goes to your friend",
    duelTie: "Even",
    duelHelped: "with help",
    duelAnswer: "Send your result to your friend",
    duelAnswerTitle: "Your friend answered",
    duelMistakes: (n) => (n === 0 ? "no mistakes" : n === 1 ? "1 mistake" : `${n} mistakes`),
    duelUnsolved: "not solved",
    duelCopied: "Link copied",
    duelNoMoves: "No moves in this link",
    duelInvite: (title, mistakes) =>
      mistakes === null
        ? `“${title}” beat me. Can you solve it?`
        : `I solved “${title}” with ${mistakes === 0 ? "no mistakes" : mistakes === 1 ? "1 mistake" : `${mistakes} mistakes`}. Your turn.`,
    duelReply: (title) => `I played your “${title}”. Look how it went.`,
    duelMove: (words, correct) => `${words}: ${correct ? "correct" : "mistake"}`,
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
    foxFoldsBack: "Лиса снова проснулась.",
    foxRetry: "Ещё раз",
    foxBeaten: "Лиса уснула",
    foxBeatenDetail: "Теперь она живёт в твоей книжке.",
    foxHealth: (done, total) => `Лиса засыпает: ${done} из ${total}`,
    warmth: "Тепло",
    warmthSpent: "Тепло, уже потрачено",
    touchWord: "Коснись слова",
    warmthStays: "Она оставляет тебе своё тепло.",
    owl: "Сова",
    owlHoots: "Кто-то ухает",
    owlNightGoesOn: "Ночь продолжается.",
    owlRemembers: "Ночь продолжается. Ошибки тоже.",
    owlWakes: "Сова снова бодра. Ночь начинается сначала.",
    owlBeaten: "Сова уснула",
    owlBeatenDetail: "В твоей книжке рассвело.",
    owlHealth: (done, total) => `Сова, до рассвета: ${done} из ${total}`,
    seam: "Золотой шов: заклеить последнюю ошибку",
    seamSpent: "Золотой шов, уже потрачен",
    seamShort: "Золотой шов",
    seamStays: "Она оставляет тебе золотой шов.",
    duel: "Вызов друга",
    duelTease: (mistakes) =>
      mistakes === null
        ? "Друг не справился. А ты?"
        : mistakes === 0
          ? "Друг решил без ошибок. А ты?"
          : `Друг решил, ${mistakes} ${ruPlural(mistakes, "ошибка", "ошибки", "ошибок")}. А ты?`,
    duelRule: "4 группы по 4 слова. Четвёртая ошибка последняя.",
    duelYou: "Ты",
    duelFriend: "Друг",
    duelWon: "Эта партия твоя",
    duelLost: "Эта партия за другом",
    duelTie: "Поровну",
    duelHelped: "с помощью",
    duelAnswer: "Отправить результат другу",
    duelAnswerTitle: "Друг ответил",
    duelMistakes: (n) =>
      n === 0 ? "без ошибок" : `${n} ${ruPlural(n, "ошибка", "ошибки", "ошибок")}`,
    duelUnsolved: "не решено",
    duelCopied: "Ссылка скопирована",
    duelNoMoves: "В этой ссылке нет ходов",
    duelInvite: (title, mistakes) =>
      mistakes === null
        ? `«${title}» мне не поддался. А тебе?`
        : mistakes === 0
          ? `У меня «${title}» без единой ошибки. Твой ход.`
          : `У меня «${title}» и ${mistakes} ${ruPlural(mistakes, "ошибка", "ошибки", "ошибок")}. Твой ход.`,
    duelReply: (title) => `Твой вызов «${title}» принят. Смотри, как вышло.`,
    duelMove: (words, correct) => `${words}: ${correct ? "верно" : "ошибка"}`,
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
    foxFoldsBack: "Der Fuchs ist wieder hellwach.",
    foxRetry: "Noch einmal",
    foxBeaten: "Der Fuchs schläft",
    foxBeatenDetail: "Er wohnt jetzt in deinem Buch.",
    foxHealth: (done, total) => `Fuchs schläft ein: ${done} von ${total}`,
    warmth: "Wärme",
    warmthSpent: "Wärme, schon verbraucht",
    touchWord: "Berühre ein Wort",
    warmthStays: "Er lässt dir seine Wärme.",
    owl: "Eule",
    owlHoots: "Etwas ruft",
    owlNightGoesOn: "Die Nacht geht weiter.",
    owlRemembers: "Die Nacht geht weiter. Die Fehler auch.",
    owlWakes: "Die Eule ist hellwach. Die Nacht beginnt von vorn.",
    owlBeaten: "Die Eule schläft",
    owlBeatenDetail: "In deinem Buch wird es hell.",
    owlHealth: (done, total) => `Eule, bis zur Dämmerung: ${done} von ${total}`,
    seam: "Goldnaht: den letzten Fehler kitten",
    seamSpent: "Goldnaht, schon verbraucht",
    seamShort: "Goldnaht",
    seamStays: "Sie lässt dir ihre Goldnaht.",
    duel: "Herausforderung",
    duelTease: (mistakes) =>
      mistakes === null
        ? "Dein Freund hat es nicht geschafft. Und du?"
        : `Dein Freund hat es ${mistakes === 0 ? "fehlerfrei" : `mit ${mistakes} Fehler${mistakes === 1 ? "" : "n"}`} gelöst. Und du?`,
    duelRule: "4 Gruppen mit je 4 Wörtern. Beim 4. Fehler ist Schluss.",
    duelYou: "Du",
    duelFriend: "Freund",
    duelWon: "Dieses Spiel gehört dir",
    duelLost: "Dieses Spiel geht an deinen Freund",
    duelTie: "Gleichstand",
    duelHelped: "mit Hilfe",
    duelAnswer: "Ergebnis an den Freund senden",
    duelAnswerTitle: "Dein Freund hat geantwortet",
    duelMistakes: (n) => (n === 0 ? "fehlerfrei" : `${n} Fehler`),
    duelUnsolved: "nicht gelöst",
    duelCopied: "Link kopiert",
    duelNoMoves: "Keine Züge in diesem Link",
    duelInvite: (title, mistakes) =>
      mistakes === null
        ? `„${title}“ hat mich geschafft. Und dich?`
        : `„${title}“ gelöst, ${mistakes === 0 ? "fehlerfrei" : `mit ${mistakes} Fehler${mistakes === 1 ? "" : "n"}`}. Du bist dran.`,
    duelReply: (title) => `Ich habe dein „${title}“ gespielt. Schau, wie es lief.`,
    duelMove: (words, correct) => `${words}: ${correct ? "richtig" : "Fehler"}`,
    toDesk: "Zum Tisch",
    close: "Schließen",
  },
};

export function useProgressionStrings(): ProgressionStrings {
  return PROGRESSION_STRINGS[useLang()];
}
