/**
 * Object Name : owlNight.ts
 * Description : The boards of the Owl fight
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Three puzzles that belong together, per language. Each later board has words
 * that seem to fit a second group; only one split of all sixteen works.
 */
export interface OwlGroup {
  id: string;
  label: string;
  items: readonly [string, string, string, string];
}

export interface OwlBoard {
  groups: readonly OwlGroup[];
}

export interface OwlNight {
  id: string;
  boards: readonly OwlBoard[];
}

export const OWL_NIGHTS: Record<"en" | "ru" | "de", OwlNight> = {
  en: {
    id: "owl_en_01",
    boards: [
      {
        groups: [
          {
            id: "en_owl_1_1",
            label: "Up all night",
            items: ["Bat", "Badger", "Moth", "Firefly"],
          },
          {
            id: "en_owl_1_2",
            label: "Lights in the dark",
            items: ["Lantern", "Candle", "Beacon", "Torch"],
          },
          { id: "en_owl_1_3", label: "___night", items: ["Fort", "Mid", "Over", "Good"] },
          {
            id: "en_owl_1_4",
            label: "Evening music",
            items: ["Nocturne", "Lullaby", "Serenade", "Ballad"],
          },
        ],
      },
      {
        groups: [
          { id: "en_owl_2_1", label: "___ owl", items: ["Barn", "Snowy", "Tawny", "Screech"] },
          {
            id: "en_owl_2_2",
            label: "Farm buildings",
            items: ["Stable", "Silo", "Shed", "Coop"],
          },
          {
            id: "en_owl_2_3",
            label: "Signs of the zodiac",
            items: ["Scales", "Twins", "Archer", "Crab"],
          },
          {
            id: "en_owl_2_4",
            label: "Parts of a fish",
            items: ["Fin", "Gill", "Tail", "Bone"],
          },
        ],
      },
      {
        groups: [
          {
            id: "en_owl_3_1",
            label: "On a cuckoo clock",
            items: ["Hand", "Pendulum", "Dial", "Cuckoo"],
          },
          {
            id: "en_owl_3_2",
            label: "Birds of the dawn",
            items: ["Robin", "Wren", "Lark", "Thrush"],
          },
          {
            id: "en_owl_3_3",
            label: "From shoulder down",
            items: ["Shoulder", "Elbow", "Wrist", "Palm"],
          },
          {
            id: "en_owl_3_4",
            label: "For mending",
            items: ["Needle", "Thimble", "Thread", "Patch"],
          },
        ],
      },
    ],
  },
  ru: {
    id: "owl_ru_01",
    boards: [
      {
        groups: [
          {
            id: "ru_owl_1_1",
            label: "Не спят по ночам",
            items: ["Ёж", "Мотылёк", "Светлячок", "Летучая мышь"],
          },
          {
            id: "ru_owl_1_2",
            label: "Светят в темноте",
            items: ["Фонарь", "Свеча", "Маяк", "Костёр"],
          },
          {
            id: "ru_owl_1_3",
            label: "Белая ___",
            items: ["Ворона", "Зависть", "Магия", "Гвардия"],
          },
          {
            id: "ru_owl_1_4",
            label: "Вечерняя музыка",
            items: ["Ноктюрн", "Колыбельная", "Серенада", "Романс"],
          },
        ],
      },
      {
        groups: [
          { id: "ru_owl_2_1", label: "Совы", items: ["Филин", "Сипуха", "Неясыть", "Сыч"] },
          { id: "ru_owl_2_2", label: "Созвездия", items: ["Лира", "Весы", "Лебедь", "Орёл"] },
          {
            id: "ru_owl_2_3",
            label: "Музыкальные инструменты",
            items: ["Арфа", "Лютня", "Флейта", "Виолончель"],
          },
          {
            id: "ru_owl_2_4",
            label: "Постель",
            items: ["Подушка", "Одеяло", "Матрас", "Простыня"],
          },
        ],
      },
      {
        groups: [
          {
            id: "ru_owl_3_1",
            label: "Часы с боем",
            items: ["Стрелка", "Маятник", "Циферблат", "Кукушка"],
          },
          {
            id: "ru_owl_3_2",
            label: "Птицы рассвета",
            items: ["Сорока", "Соловей", "Жаворонок", "Ласточка"],
          },
          {
            id: "ru_owl_3_3",
            label: "Железная дорога",
            items: ["Вагон", "Купе", "Перрон", "Шпала"],
          },
          {
            id: "ru_owl_3_4",
            label: "Для шва",
            items: ["Стежок", "Напёрсток", "Булавка", "Игла"],
          },
        ],
      },
    ],
  },
  de: {
    id: "owl_de_01",
    boards: [
      {
        groups: [
          {
            id: "de_owl_1_1",
            label: "Nachts wach",
            items: ["Igel", "Motte", "Glühwürmchen", "Fledermaus"],
          },
          {
            id: "de_owl_1_2",
            label: "Licht im Dunkeln",
            items: ["Laterne", "Taschenlampe", "Leuchtturm", "Fackel"],
          },
          { id: "de_owl_1_3", label: "Nacht___", items: ["Tisch", "Hemd", "Schicht", "Creme"] },
          {
            id: "de_owl_1_4",
            label: "Abendmusik",
            items: ["Nocturne", "Wiegenlied", "Serenade", "Ballade"],
          },
        ],
      },
      {
        groups: [
          {
            id: "de_owl_2_1",
            label: "Eulen",
            items: ["Uhu", "Waldkauz", "Steinkauz", "Schleiereule"],
          },
          {
            id: "de_owl_2_2",
            label: "Tierkreiszeichen",
            items: ["Waage", "Krebs", "Schütze", "Zwillinge"],
          },
          {
            id: "de_owl_2_3",
            label: "In der Küche",
            items: ["Mixer", "Toaster", "Reibe", "Sieb"],
          },
          {
            id: "de_owl_2_4",
            label: "Im Meer",
            items: ["Hummer", "Garnele", "Auster", "Qualle"],
          },
        ],
      },
      {
        groups: [
          {
            id: "de_owl_3_1",
            label: "An der Kuckucksuhr",
            items: ["Zeiger", "Pendel", "Zifferblatt", "Kuckuck"],
          },
          {
            id: "de_owl_3_2",
            label: "Vögel der Dämmerung",
            items: ["Amsel", "Lerche", "Drossel", "Star"],
          },
          {
            id: "de_owl_3_3",
            label: "Am Nadelbaum",
            items: ["Rinde", "Zapfen", "Ast", "Harz"],
          },
          {
            id: "de_owl_3_4",
            label: "Zum Nähen",
            items: ["Nadel", "Fingerhut", "Faden", "Knopf"],
          },
        ],
      },
    ],
  },
};
