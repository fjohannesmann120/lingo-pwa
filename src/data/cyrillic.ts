export type LetterGroup = 'gleich' | 'falsch' | 'neu' | 'zeichen';

export interface CyrLetter {
  upper: string;
  lower: string;
  translit: string;
  sound: string;
  example: string;
  meaning: string;
  group: LetterGroup;
}

export const GROUP_LABEL: Record<LetterGroup, string> = {
  gleich: 'Wie im Deutschen',
  falsch: 'Falsche Freunde',
  neu: 'Neue Buchstaben',
  zeichen: 'Zeichen',
};

const l = (upper: string, lower: string, translit: string, sound: string, example: string, meaning: string, group: LetterGroup): CyrLetter =>
  ({ upper, lower, translit, sound, example, meaning, group });

export const CYRILLIC: CyrLetter[] = [
  l('А', 'а', 'a', 'wie „a“ in Mann', 'мама', 'Mama', 'gleich'),
  l('Б', 'б', 'b', 'wie „b“ in Bank', 'банк', 'Bank', 'neu'),
  l('В', 'в', 'w', 'wie „w“ in Wasser', 'вода', 'Wasser', 'falsch'),
  l('Г', 'г', 'g', 'wie „g“ in gut', 'газета', 'Zeitung', 'neu'),
  l('Д', 'д', 'd', 'wie „d“ in Dach', 'дом', 'Haus', 'neu'),
  l('Е', 'е', 'je', 'wie „je“ in jemand', 'еда', 'Essen', 'falsch'),
  l('Ё', 'ё', 'jo', 'wie „jo“ in Joghurt, immer betont', 'ёлка', 'Tannenbaum', 'neu'),
  l('Ж', 'ж', 'sch', 'stimmhaftes „sch“ wie in Journal', 'жук', 'Käfer', 'neu'),
  l('З', 'з', 's', 'stimmhaftes „s“ wie in Sonne', 'зима', 'Winter', 'neu'),
  l('И', 'и', 'i', 'wie „i“ in Igel', 'игра', 'Spiel', 'neu'),
  l('Й', 'й', 'j', 'kurzes „j“ wie in ja', 'чай', 'Tee', 'neu'),
  l('К', 'к', 'k', 'wie „k“ in Katze', 'кот', 'Kater', 'gleich'),
  l('Л', 'л', 'l', 'wie „l“, oft dunkler', 'лампа', 'Lampe', 'neu'),
  l('М', 'м', 'm', 'wie „m“ in Mond', 'молоко', 'Milch', 'gleich'),
  l('Н', 'н', 'n', 'wie „n“ in Nase', 'нос', 'Nase', 'falsch'),
  l('О', 'о', 'o', 'betont „o“, unbetont fast „a“', 'окно', 'Fenster', 'gleich'),
  l('П', 'п', 'p', 'wie „p“ in Papa', 'папа', 'Papa', 'neu'),
  l('Р', 'р', 'r', 'gerolltes Zungen-„r“', 'рыба', 'Fisch', 'falsch'),
  l('С', 'с', 's', 'stimmloses „s“ wie in Bus', 'сок', 'Saft', 'falsch'),
  l('Т', 'т', 't', 'wie „t“ in Tee', 'такси', 'Taxi', 'gleich'),
  l('У', 'у', 'u', 'wie „u“ in Uhr', 'утро', 'Morgen', 'falsch'),
  l('Ф', 'ф', 'f', 'wie „f“ in Foto', 'фото', 'Foto', 'neu'),
  l('Х', 'х', 'ch', 'wie „ch“ in Bach', 'хлеб', 'Brot', 'falsch'),
  l('Ц', 'ц', 'z', 'wie „z“ in Zahn', 'цирк', 'Zirkus', 'neu'),
  l('Ч', 'ч', 'tsch', 'wie „tsch“ in Tschüss', 'час', 'Stunde', 'neu'),
  l('Ш', 'ш', 'sch', 'hartes „sch“ wie in Schule', 'школа', 'Schule', 'neu'),
  l('Щ', 'щ', 'schtsch', 'langes, weiches „sch“', 'борщ', 'Borschtsch', 'neu'),
  l('Ъ', 'ъ', '–', 'Härtezeichen: kurze Trennpause', 'объект', 'Objekt', 'zeichen'),
  l('Ы', 'ы', 'y', 'dumpfes „i“, Zunge weit hinten', 'сыр', 'Käse', 'neu'),
  l('Ь', 'ь', '–', 'Weichzeichen: macht Konsonant weich', 'день', 'Tag', 'zeichen'),
  l('Э', 'э', 'e', 'offenes „e“ wie in echt', 'это', 'das', 'neu'),
  l('Ю', 'ю', 'ju', 'wie „ju“ in Jubel', 'юг', 'Süden', 'neu'),
  l('Я', 'я', 'ja', 'wie „ja“', 'яблоко', 'Apfel', 'neu'),
];

/** Einfache Lesewörter für den Lesetrainer */
export const READING_WORDS: { word: string; de: string }[] = [
  { word: 'такси', de: 'Taxi' },
  { word: 'кафе', de: 'Café' },
  { word: 'метро', de: 'U-Bahn' },
  { word: 'банк', de: 'Bank' },
  { word: 'фото', de: 'Foto' },
  { word: 'парк', de: 'Park' },
  { word: 'суп', de: 'Suppe' },
  { word: 'мама', de: 'Mama' },
  { word: 'папа', de: 'Papa' },
  { word: 'спорт', de: 'Sport' },
  { word: 'центр', de: 'Zentrum' },
  { word: 'музей', de: 'Museum' },
  { word: 'театр', de: 'Theater' },
  { word: 'пицца', de: 'Pizza' },
  { word: 'шоколад', de: 'Schokolade' },
  { word: 'чай', de: 'Tee' },
  { word: 'футбол', de: 'Fußball' },
  { word: 'компьютер', de: 'Computer' },
  { word: 'телефон', de: 'Telefon' },
  { word: 'Москва', de: 'Moskau' },
];
