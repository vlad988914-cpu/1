import { dispatcherRegion } from "./dispatcher.js";

const SLABS = /(?:^|[^\p{L}])(?:плит(?:а|ы|и|у|е|ою|ой|ам|ами|ах)?|плити|slabs?|фбс|fbs)(?!\p{L})/iu;
const HANDLING = /розвантаж\p{L}*|вивантаж\p{L}*|разгруз\p{L}*|выгруз\p{L}*|зняти.{0,36}(?:машин|фур)|снять.{0,36}(?:машин|фур)|\bunload\w*\b/iu;
const DELIVERY = /достав\p{L}*|привез\p{L}*|\bdeliver\w*\b/iu;
const NON_JOB = /(?:не\s+(?:потріб\p{L}*|треба|нуж\p{L}*|надо)\s+|не\s+)(?:розвантаж|вивантаж|разгруз|выгруз)|(?:без|without|no)\s+(?:розвантаж|разгруз|unload)|\b(?:don.t|not)\s+(?:need\s+to\s+)?unload|(?:леп|лэп)(?!\p{L})|ліні[яєї].{0,12}електр|провод[аов]|power lines|небезп|опасн|газопров|^(?:продам|продаю|продати)(?!\p{L})/iu;
const SLAB_NAMES = {uk:"Розвантаження плит", ru:"Разгрузка плит", en:"Slab unloading"};
const DELIVER_NAMES = {uk:"Доставка й розвантаження плит", ru:"Доставка и разгрузка плит", en:"Slab delivery and unloading"};

export function slabHandlingTurn(text, ctx = {}, lang = "uk") {
  if (!SLABS.test(text) || !HANDLING.test(text) || NON_JOB.test(text)) return null;
  const deliver = DELIVERY.test(text) && !/(?:без|without|no)\s+(?:достав|deliver)|\b(?:already on site|already here)\b|вже на об’єкт|уже на объект/iu.test(text);
  const say = (uk, ru, en) => ({uk, ru, en})[lang] || uk;
  const lead = deliver ? say(
    "Для доставки й розвантаження плит можна розглянути маніпулятор.",
    "Для доставки и разгрузки плит можно рассмотреть манипулятор.",
    "A truck-mounted loader crane may suit slab delivery and unloading."
  ) : say(
    "Якщо плити вже на об’єкті, для розвантаження можна розглянути автокран.",
    "Если плиты уже на объекте, для разгрузки можно рассмотреть автокран.",
    "If the slabs are already on site, a mobile crane may suit unloading."
  );
  const check = say(
    "Техніку підберуть за масою найважчої плити та робочим вильотом стріли.",
    "Технику подберут по весу самой тяжёлой плиты и рабочему вылету стрелы.",
    "The dispatcher will check the heaviest slab and the working radius before selecting equipment."
  );
  const kind = deliver ? "slab-delivery" : "slab-unload";
  const previous = ctx.order?.slabHandling === kind ? ctx.order : null;
  const rawWeight = text.match(/(?:ваг[аиу]|вес|важить|весит|weighs?)\s*(?:до\s*)?([\d]+(?:[.,]\d+)?)\s*(кг|kg|т|t|тонн?\p{L}*|tonnes?|tons?)(?!\p{L})/iu);
  const value = rawWeight && Number(rawWeight[1].replace(",", ".")) / (/^(?:кг|kg)$/iu.test(rawWeight[2]) ? 1000 : 1);
  const total = value > 0 ? {value, unit:"т"} : previous?.total;
  const rawRadius = text.match(/(?:виліт|вылет|радиус|радіус|radius)\s*(?:до\s*)?(\d+(?:[.,]\d+)?)\s*(?:м|m)(?!\p{L})/iu);
  const radius = (rawRadius && Number(rawRadius[1].replace(",", "."))) || previous?.radius;
  const region = dispatcherRegion(text) || previous?.region || (!ctx.material && !ctx.types?.length && ctx.region) || null;
  const ask = !total ? say("Скільки важить найважча плита?","Сколько весит самая тяжёлая плита?","How heavy is the heaviest slab?")
    : !radius ? say("На яку відстань від крана потрібно подати плиту?","На какое расстояние от крана нужно подать плиту?","How far from the crane must the slab be placed?")
    : !region ? say("У якому місті об’єкт?","В каком городе объект?","Which city is the site in?")
    : say("На яку дату потрібне розвантаження?","На какую дату нужна разгрузка?","When is the unloading needed?");
  const names = deliver ? DELIVER_NAMES : SLAB_NAMES;
  const types = [deliver ? "Маніпулятор" : "Кран"];
  const order = {...previous,kind:"lift",slabHandling:kind,name:names.uk,types,region,lang,total,radius,cargo:"Плити"};
  return {ctx:{order,types,region,text:[previous && ctx.text,text].filter(Boolean).join(". ").slice(0,500)}, reply:[lead,check,ask].join(" ")};
}
