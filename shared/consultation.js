import { dispatcherRegion } from "./dispatcher.js";
import { cleanTask } from "./request-brief.js";
import { asksPrice, pitVolume } from "./workKnowledge.js";
import { sameExcavation, excavationDimensions, excavationVolumeInput } from "./client-entry.js";

export const machines = [
  ["Міні-екскаватор", /(?:міні|мини|mini)[ -]?(?:[еэ]кскаватор|excavator)/iu],
  ["Екскаватор", /[еэ]кскаватор|excavator/iu],
  ["Кран", /(?:^|\s)(?:авто)?кран(?!\p{L})|\bcrane\b/iu],
  ["Самоскид", /самоскид|самосвал|dump truck/iu],
  ["Маніпулятор", /ман[іи]пулятор/iu],
  ["Навантажувач", /навантажувач|погрузчик|\bloader\b/iu],
  ["Автовишка", /автов[иы]шк|boom lift/iu],
  ["Грейдер", /грейдер|grader/iu],
  ["Гідромолот", /г[іи]дромолот|hydraulic breaker/iu],
  ["Каток", /каток|road roller/iu],
  ["Бульдозер", /бульдозер|bulldozer/iu],
];
const when = /сьогодні|сегодня|завтра|вихідн|выходн|today|tomorrow|weekend|понед|вторник|вівтор|среду|середу|четвер|пятниц|п.ятниц|суббот|субот|воскресень|неділю|\d{1,2}[:.]\d{2}(?!\d)|утра|ранку|вечера|вечора/iu;
const measure = /\d+(?:[.,]\d+)?\s*(?:м[²³23]?|см|км|метр\p{L}*|куб\p{L}*|тон\p{L}*|т|год\p{L}*|час\p{L}*|змін\p{L}*|смен\p{L}*|m[23³]?|km|hours?|tons?)(?![\p{L}\d])/iu;
const pit = /котлован|транше|trench|\bpit\b/iu;
const haul = /вив[оі]з|вывоз|вывез|вивез|haul/iu;
const job = /копа|риття|рыть|котлован|транше|планир|планув|вирівн|выровн|погрузк|завантаж|снести|демонтаж|trench|digging|grading|\bpit\b/iu;
const question = /(?:^|\s)(?:як|как|что|чому|почему|який|какой|где|де|можно|можна|сколько|скільки|чи|есть|є|how|what|can|why|which|where)(?!\p{L})|порад|посовет|розкаж|расскаж|порівн|сравн|отлич|різниц|підход|подойд|(?<!\p{L})не (?:потріб|нуж|хочу)|подтверд|підтверд|оплат|догов|гарант|[?]/iu;
const shortPlace = s => s.trim().split(/\s+/).length <= 5 && dispatcherRegion(s);
const say = lang => (uk,ru,en) => ({uk,ru,en})[lang] || uk;

export function nextQuestion(ctx, lang) {
  const line = say(lang);
  const s = ctx.text || "";
  const type = ctx.types?.[0];
  if (!type && !job.test(s)) return line("Яку роботу треба виконати?", "Какую работу нужно выполнить?", "What work do you need done?");
  if (!ctx.region) return line("У якому місті об’єкт?", "В каком городе объект?", "Which city is the site in?");
  if (!ctx.calendarDate && !when.test(s)) return line("На коли потрібна техніка?", "На какую дату нужна техника?", "When do you need the equipment?");
  if (pit.test(s) && !ctx.volume) {
    const {length,width,depth} = excavationDimensions(s);
    if (length && width && !depth) return line("Яка глибина в метрах?", "Какая глубина в метрах?", "What is the depth in metres?");
    if (length && !width && depth) return line("Яка ширина в метрах?", "Какая ширина в метрах?", "What is the width in metres?");
    if (!length && width && depth) return line("Яка довжина в метрах?", "Какая длина в метрах?", "What is the length in metres?");
  }
  if (pit.test(s) && !ctx.volume && !/м³|куб/iu.test(s))
    return line("Які довжина, ширина й глибина в метрах?", "Какие длина, ширина и глубина в метрах?", "What are the length, width and depth in metres?");
  if (/екскаватор/iu.test(type) && !job.test(s) && !haul.test(s))
    return line("Що робимо — котлован, траншею чи іншу роботу?", "Что будем делать — котлован, траншею или другую работу?", "Is it a pit, a trench or another job?");
  if (["Кран","Маніпулятор"].includes(type) && !/\d\s*(?:т|кг|kg|ton)/iu.test(s))
    return line("Що піднімаємо і скільки важить вантаж?", "Что поднимаем и сколько весит груз?", "What are we lifting and how heavy is it?");
  if (["Кран","Маніпулятор"].includes(type) && !/виліт|вылет|радиус|radius|\d\s*м(?![³²])/iu.test(s))
    return line("Яка відстань від крана до вантажу?", "Какое расстояние от крана до груза?", "How far is the load from the crane?");
  if (type === "Самоскид" && !/\d\s*(?:т|куб|м³|м3|ton|m³)/iu.test(s))
    return line("Що веземо і скільки тонн або кубів?", "Что везём и сколько тонн или кубов?", "What are we hauling and how many tonnes or cubic metres?");
  if ((ctx.haul || type === "Самоскид") && !/\d\s*(?:км|km)/iu.test(s))
    return line("Яка відстань перевезення?", "Какое расстояние перевозки?", "What is the haul distance?");
  return "";
}

// Only handle concise order details here. Route advice, safety and commercial
// questions through the existing dedicated handlers.
export function consult(text, ctx, lang) {
  const line = say(lang);
  if (/^(?:привіт|добрий день|привет|здравствуйте|добрый день|hi|hello)[.!, ]*$/iu.test(text))
    return {ctx, reply: line("Вітаю! ", "Здравствуйте! ", "Hello! ") + (nextQuestion(ctx,lang) || line("Що уточнимо?", "Что уточним?", "What would you like to clarify?"))};
  if (ctx.material || text.length > 140 || question.test(text) || asksPrice(text)) return null;
  const place = dispatcherRegion(text);
  const machine = machines.find(([,re]) => re.test(text))?.[0];
  const date = when.test(text);
  const hasTask = !!ctx.types?.length || pit.test(ctx.text || "");
  const kind = pit.test(text);
  const triple = /^\s*\d+(?:[.,]\d+)?(?:\s*(?:[xх×*]|на)\s*\d+(?:[.,]\d+)?){2}[. ]*$/iu.test(text);
  if (hasTask && pit.test(ctx.text) && triple)
    return {ctx,reply:line("Уточніть одиниці, наприклад 10 × 5 × 2 м.", "Уточните единицы, например 10 × 5 × 2 м.", "Please include units, for example 10 × 5 × 2 m.")};
  const detail = date || measure.test(text) || (place && shortPlace(text));
  const simple = /^(?:(?:мне|мені|нам|i|we|хочу|треба|потріб\p{L}*|нуж\p{L}*|взять|взяти|в|на|аренду|оренду|need|a|an|rent|please)\s+)*(?:міні|мини|mini|[еэ]кскаватор|автокран|кран|самоскид|самосвал|ман[іи]пулятор|навантажувач|погрузчик|автов[иы]шк|грейдер|г[іи]дромолот|каток|бульдозер|excavator|crane|dump truck|loader|grader|bulldozer)/iu.test(text);
  if (machine && (!simple || job.test(text) || haul.test(text) || /(?:\s[иі]\s|плюс|[+]| and )/iu.test(text))) return null;
  if (kind && (haul.test(text) || (ctx.types?.length && !/екскаватор/iu.test(ctx.types[0])))) return null;
  if (!machine && !hasTask && !place && !kind) return null;
  if (!machine && !detail && !kind) return null;
  if (!machine && (job.test(text) || haul.test(text)) && !kind) return null;
  if (pitVolume(excavationVolumeInput(ctx.text, text))) return null;
  const changed = (machine && hasTask && !ctx.types?.includes(machine)) ||
    (kind && pit.test(ctx.text) && !sameExcavation(ctx.text, text));
  const previous = changed ? {} : ctx;
  const parts = (previous.text || "").split(". ").filter(Boolean);
  if (place && previous.region && previous.region !== place) {
    // Replace a previous standalone city answer.
    for (let i=parts.length-1;i>=0;i--) if (shortPlace(parts[i]) && !when.test(parts[i]) && !machines.some(([,re])=>re.test(parts[i])) && !job.test(parts[i])) parts.splice(i,1);
  }
  const note = cleanTask(text).replace(/[.]+$/,"");
  if (date && /(?:завтра|сьогодні|сегодня|today|tomorrow)/iu.test(note)) {
    for (let i=parts.length-1;i>=0;i--) if (when.test(parts[i]) && !dispatcherRegion(parts[i]) && !machines.some(([,re])=>re.test(parts[i])) && !job.test(parts[i]) && !measure.test(parts[i])) parts.splice(i,1);
  }
  if (note && !parts.includes(note)) parts.push(note);
  const types = machine ? [machine] : previous.types || [];
  const next = {...previous, types, region: place || previous.region || null, text: parts.join(". ")};
  if (!types.length && pit.test(next.text)) next.types = ["Екскаватор"];
  const ask = nextQuestion(next,lang);
  const lead = date ? line("Бажаний час записав, його ще має підтвердити диспетчер.", "Желаемое время записал. Возможность подачи проверит диспетчер.", "I noted the requested time. The dispatcher still needs to confirm it.")
    : kind ? line("Перед копанням перевірте підземні комунікації.", "До копки проверьте подземные коммуникации.", "Check underground utilities before digging.")
    : place ? line("Місце записав.", "Место записал.", "Location noted.")
    : machine ? "" : line("Додав до чернетки.", "Добавил в черновик.", "Added to the draft.");
  return {ctx:next, ready:!ask, reply:[lead, ask || line("Відкрийте заявку й перевірте дані.", "Откройте заявку и проверьте данные.", "Open the request to review the details.")].filter(Boolean).join(" ")};
}
