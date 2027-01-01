/**
 * Object Name : motifs
 * Description : Picks a paper figure for a solved group
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * A solved group turns into a figure that fits its theme. The theme is read from
 * the group's id and label in English, German or Russian, so new puzzles get a
 * figure without extra authoring. Unclear themes become the classic crane.
 * Kept free of imports: the content build runs this file directly in Node.
 */

/** Every figure with the one letter that stands for it in the published map. */
export const MOTIF_CODES = {
  crane: "c",
  bird: "b",
  fish: "f",
  butterfly: "i",
  cat: "a",
  flower: "r",
  leaf: "l",
  apple: "p",
  cup: "u",
  boat: "w",
  balloon: "o",
  car: "v",
  star: "s",
  note: "n",
  book: "t",
  house: "h",
  crown: "k",
  ball: "g",
  heart: "e",
  shirt: "d",
  mill: "m",
  umbrella: "q",
} as const;

export type Motif = keyof typeof MOTIF_CODES;

const MOTIF_BY_CODE = new Map(
  Object.entries(MOTIF_CODES).map(([motif, code]) => [code as string, motif as Motif]),
);

export const motifFromCode = (code: string): Motif => MOTIF_BY_CODE.get(code) ?? "crane";

/**
 * Beginnings of words, first match wins, so narrow themes stand before wide
 * ones. A trailing "." asks for the whole word, "+" joins the words of a phrase.
 */
const THEMES: readonly (readonly [Motif, string])[] = [
  ["fish", "sea+mammal sea+animal sea+creatur tiere+im+meer морские+живот морские+млеко"],
  ["mill", "инструменты+мастера"],
  [
    "book",
    "word verb. verbs noun adjectiv synonym anagram palindrom rhym homophon prefix suffix letter. letters alphabet spelling language idiom phrase proverb saying before. after. ___ hidden novel book author writer poet poem litera librar fairy tale punctuat grammar " +
      "wort wörter verben reim sprich redens buchstab alphabet sprach vorsilb nachsilb umlaut teekessel spiegelwort rückwärts doppel buch bücher dichter märchen schriftstell roman. romane literatur " +
      "слов глагол синоним антоним рифм приставк суффикс буква буквы алфавит язык. языки поговор пословиц фразеолог крылат палиндром омоним начинаются книг книж писател поэт стихи. стихов стихотв роман. романы сказк литератур пушкин гогол персонажи bibliothek библиотек",
  ],
  [
    "butterfly",
    "insect butterfl moth. moths bee. bees beetle bug. bugs spider insekt käfer schmetterling biene spinne насеком бабочк жуки жук. пчел паук",
  ],
  [
    "fish",
    "fish salmon tuna trout herring shark ocean. marine aquari seafood whale coral reef shellfish crustacean mollus fisch haie meerestier meeresfr aquarium wale. рыб акул аквариум морепродукт дары киты обитатели angeln рыбал",
  ],
  [
    "bird",
    "bird songbird wader waterfowl heron hawk falcon robin. goose lark. swan eagle sparrow pigeon owl. owls parrot duck. ducks wildfowl raptor poultry penguin feather schwan falke. adler spatz taube. vogel vögel voegel eule gans gänse ente. enten greifvög птиц орел. лебед воробе голуб соловь совы попуга пернат утки крылья wings. flügel. flugtier",
  ],
  [
    "cat",
    "animal mammal dog. dogs cat. cats horse farm. zoo. safari wildlife predator rodent dinosaur pet. pets creature beast livestock bear. bears monkey tier. tiere tierart säugetier hund katze pferd nagetier dinosaur haustier waldtier raubtier bauernhof животн звер собак собач кошк кошач лошад млекопит динозавр грызун хищник питомц ферм скот. любимц копытн звери",
  ],
  [
    "flower",
    "flower floral blossom bloom rose. roses orchid succulent spring. blume blüte blüh rosen orchidee frühling цвет. цветы цветов цветк цветоч роз розы орхиде весн букет",
  ],
  [
    "apple",
    "fruit berr citrus vegetabl veg. nut. nuts apple salad orchard obst früchte frucht beere gemüse gemuese nüsse nuesse äpfel apfel salat фрукт ягод цитрус овощ орех яблок салат",
  ],
  [
    "leaf",
    "plant. plants tree. trees herb leaf. leaves garden forest wood. woods mushroom fern. grass moss seed root. roots crop houseplant pflanz baum bäume kräuter kraeuter blatt garten gärtner wald pilz holz getreide gräser растен дерев трав лист. листь сад. сады садов лес. лесн гриб злак огород кустарник",
  ],
  [
    "umbrella",
    "weather rain storm cloud snow wind. winds winter ice. cold. season climate thunder wetter regen gewitter wolke schnee wind. winde eis. kälte jahreszeit klima sturm погод дожд гроз облак снег ветр ветер зим лед. ледян мороз времен климат осадк",
  ],
  [
    "note",
    "music violin trumpet flute song. songs instrument percussion sound dance dancing concert band. guitar piano opera singer jazz drum choir ballet genre melod composer rhythm musik lied. lieder instrument tanz tänze konzert gitarre klavier oper. opern chor. chöre geräusch klang komponist музык песн инструменты. муз танц концерт гитар фортепиан опер. оперы хор. звук композитор балет рок. ритм жанр orchestr strings. singing orchester noten. notenschr нотн нотная оркестр",
  ],
  [
    "star",
    "star. stars planet moon. moons space. galax constell astro cosm orbit god. gods goddess myth legend magic wizard fantas zodiac night. christmas stern. sterne sterntyp planet mond. monde weltraum weltall astro kosm gott. götter mytholog sagen zauber magie fantasy nacht. weihnacht silvester звезд планет лун. луны космос космич созвезд астро бог боги мифолог миф. мифы маги волшеб фантаст ночь. новогодн рождеств зодиак",
  ],
  [
    "boat",
    "boat ship. ships sail nautical naval harbour harbor port. river lake sea. seas ocean water. pirate beach swim canoe island boot. boote schiff segel hafen flüsse fluss fluesse seen. meer. meere ozean wasser. pirat strand schwimm insel корабл корабел судн лодк парус морск моря. море. порт. реки рек. озер океан пират пляж плав остров водоем впадают суда. воду",
  ],
  [
    "car",
    "car. cars vehicle truck motor. motorcycle driv road traffic train. trains railway bus. bike bicycle cycl wheel transport garage auto. autos fahrzeug lkw motorrad straße verkehr zug. züge bahn. bahnhof fahrrad fahrbahn reifen führersch машин автомоб мотоцикл дорог дорож поезд железнодор велосипед транспорт колес колёс водител automotor laufrad",
  ],
  [
    "balloon",
    "travel airport aircraft plane. planes flight flying aviat holiday vacation touris camping hotel luggage mountain volcano desert countr capital. capitals cit. cities city. town. continent geograph landmark currenc national reise flughafen flugzeug fliegen urlaub touris zelt koffer berg. berge gebirge vulkan länder land. städte stadt. staedte hauptstä kontinent bundesl währung путешеств аэропорт самолет самолёт полет полёт отпуск турист туриз поход гор. горы горн вулкан пустын стран столиц город. города регион материк валют област",
  ],
  [
    "cup",
    "coffee tea. teas drink beverage breakfast food cook baking bakery bread pastr cake dessert ice-cream cream chees pasta noodle soup sauce spice dish. dishes kitchen snack sandwich pizza meat. meats sausage cuisine dairy candy chocolat wine. wines beer. cocktail cafe café restaurant egg. eggs lunch dinner meal. juice recipe sweet. sweets condiment barbecue breakfast tableware cutlery " +
      "kaffee tee. getränk getraenk frühstück fruehstueck essen. speise koch back. backen bäck brot gebäck kuchen torte eissort käse kaese nudel suppe soße sauce gewürz küche kueche wurst fleisch süß schokolad wein. bier. restaurant imbiss beilage mittag geschirr besteck " +
      "кофе чай. чая напит завтрак еда. блюд кухн кухон готов выпеч хлеб торт пирог десерт мороженое сыр. сыры макарон паста. суп. супы суповые супа соус спец. специ приправ колбас мясо. мяса сладост шоколад вино. вина пиво. обед ужин посуд каш каши конфет молочн crockery milch grill tisch. nachtisch brot.",
  ],
  [
    "shirt",
    "cloth wear. garment fashion shoe. shoes hat. hats coat. fabric textil sew knit jewel laundry costume uniform sock. wardrobe stitch accessor kleid schuh mode. hut. hüte mantel stoff. stoffe näh naeh strick schmuck wäsche kostüm одежд обув шляп головные ткан шить шит. вяз украш стирк костюм наряд носят аксессуар мода. моды",
  ],
  [
    "ball",
    "sport ball. football soccer tennis golf basketball baseball hockey game. games chess toy. toys playground gym. fitness athlet olymp card. cards puzzle circus bowling boxing skiing play. fußball spiel. spiele schach spielzeug spielplatz turnen athlet karten. zirkus boxen спорт мяч футбол теннис хокке баскет игр игруш шахмат фитнес олимп карты. цирк бокс гимнаст kartenfarb",
  ],
  [
    "heart",
    "love wedding family emotion feeling heart body hair. baby birthday party friend mood care. beauty makeup medic hospital doctor dental health face. hand. hands skin. bone. gefühl liebe hochzeit familie geburtstag freund körper koerper haar. haare frisur baby pflege kranken arzt ärzt zahn gesund gesicht hand. knochen stimmung любов любви свадьб семь семей эмоц чувств сердц тело. тела причес причёс волос малыш день. друж уход. макияж медиц больниц врач зуб. зубы здоров лицо. лица кость кости настроен organ. organs organe органы",
  ],
  [
    "crown",
    "king. kings queen royal emperor empire dynast castle knight ancient medieval history histor president. leader ruler politic war. battle egypt greek roman. nobl könig kaiser reich. burg ritter antik mittelalter geschicht präsident politik krieg herrscher kanzler regier корол цар. цари царск импер династ замок замки рыцар древн средневек истор президент правител политик войн битв полковод египет",
  ],
  [
    "house",
    "house home. room. rooms furnitur building. buildings architect bathroom bedroom kitchen roof. door. window. bridge office school. shop. shops store. museum church hotel living haus. häuser wohn zimmer möbel moebel gebäude gebaeude architekt bad. schlafzimmer dach. tür fenster brücke büro schule geschäft museum kirche дом. дома домаш комнат мебел здан архитект ванн спальн крыш двер окн мост. мосты офис школ магазин музей храм построй интерьер bauten haustür kindergart квартир",
  ],
  [
    "mill",
    "tool machine equipment device gadget applianc electr computer softwar tech engine. energy power. physic chemi scien math. math element. elements metal mineral rock. rocks gem. gems stone. material unit. units measur number colour color shape pattern geometr clock. time. factory construct workshop hardware repair clean fasten wheels paint camera photo film. movie theatre theater stage. werkzeug maschin gerät geraet elektr computer software technik energie physik chemi wissenschaft mathe element. elemente metall mineral gestein edelstein stein. einheit messen zahl farb form. formen geometr uhr. zeit. fabrik bau. reparatur putzen reinig schraub kamera foto film. theater инструмент станк прибор техник техно электр компьют програм энерг физик хими наук математ элемент металл минерал пород камн камни единиц измер числ цвет оттен фигур узор геометр час. часы врем. завод строит ремонт уборк чист крепеж камер фото кино фильм театр",
  ],
];

const normal = (text: string) =>
  ` ${text
    .normalize("NFC")
    .toLowerCase()
    .replace(/ё/gu, "е")
    .replace(/_{2,}/gu, " ___ ")
    .replace(/(?<!_)_(?!_)|[^\p{L}_]+/gu, " ")} `;

const RULES = THEMES.map(([motif, words]) => {
  const stems = words
    .replace(/ё/gu, "е")
    .split(/\s+/u)
    .map((stem) => (stem.endsWith(".") ? `${stem.slice(0, -1)} ` : stem))
    .map((stem) => stem.replaceAll("+", " "));
  return { motif, test: new RegExp(` (?:${stems.join("|")})`, "u") };
});

const themeOf = (text: string): Motif | undefined => {
  const clean = normal(text);
  return RULES.find(({ test }) => test.test(clean))?.motif;
};

/**
 * The label says more than the id, so the id only decides when the label is
 * unclear. After that two of the four cards must agree on a theme.
 */
export function motifForGroup(group: {
  id?: string;
  label: string;
  items?: readonly string[];
}): Motif {
  const named = themeOf(group.label) ?? themeOf(group.id ?? "");
  if (named) return named;
  const found = (group.items ?? []).map(themeOf);
  return found.find((motif, i) => motif && found.indexOf(motif) !== i) ?? "crane";
}
