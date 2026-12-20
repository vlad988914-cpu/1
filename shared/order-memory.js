import { calendarReply } from "./order-dates.js";
import { orderAdvice } from "./order-advice.js";
import { machines, nextQuestion } from "./consultation.js";
import { dispatcherRegion, materialDetails, requestsAvailability, availabilityText } from "./dispatcher.js";
import { asksPrice } from "./workKnowledge.js";
import { excavationDimensions } from "./client-entry.js";

const jobs = [
  ["clearing", /розчист|расчист|корчув|корчев|пні|пни(?!\p{L})/iu, "Розчищення", ["Екскаватор"]],
  ["snow", /прибрати сніг|убрать снег|уборка снега/iu, "Прибирання снігу", ["Навантажувач"]],
  ["drilling", /буріння|бурение|ями під стовпи|ямы под столбы/iu, "Буріння", []],
  ["drainage", /ставок|канава|дренаж/iu, "Дренаж / водойма", ["Екскаватор"]],
  ["grading", /засипка|засыпка|ущільнення|уплотнение/iu, "Засипка й ущільнення", ["Каток"]],
  ["demolition", /розбити бетон|разбить бетон|демонтаж|знести|снести|знесення|снос(?!и)/iu, "Демонтаж", ["Екскаватор"]],
  ["concrete", /бетонув|бетонир|залив|залить|залити|^бетон$|бетонн.{0,6}(?:плит|майдан|площад|робот|работ|стяж)/iu, "Бетонні роботи", []],
  ["road", /дорог(?:у|а|и|і|е|ою|ой)(?!\p{L})|під[’'ʼ]?їзд|подъезд|асфальтув|асфальтир|парковк/iu, "Дорога / майданчик", ["Грейдер","Каток"]],
  ["grading", /плануван|планиров|вирівн|выровн|розрівн|снять слой|зняти шар/iu, "Планування ділянки", ["Бульдозер"]],
  ["haul", /вивез|вывез|вив[іо]з|вывоз|перевез|завез/iu, "Перевезення", ["Самоскид"]],
];
const dates = /післязавтра|послезавтра|сьогодні|сегодня|завтра|понеділок|понедельник|вівторок|вторник|середу|среду|четверг?|п[’'ʼ]?ятницю|пятницу|суботу|субботу|неділю|воскресенье|вихідні|выходные|\d{1,2}\.\d{2}(?:\.\d{4})?(?!\d)/iu;
const num = x => Number(x.replace(",","."));
const fmt = n => Number(n.toFixed(5));
const metres = s => num(s.split(" ")[0]) / (/мм|mm/u.test(s)?1000:/см|cm/u.test(s)?100:1);
const units = {length:"Довжина",width:"Ширина",depth:"Товщина",height:"Висота",radius:"Виліт"};
const trip = /рейс|ходок|ходк/iu;
const materialNames = {blocks:"ФБС",sand:"Пісок",gravel:"Щебінь",rubble:"Вторинний щебінь",road:"Дорожні плити",slab:"Плити перекриття"};
const measure = /(\d+(?:[.,]\d+)?)\s*(м[³3]|куб\p{L}*|тон\p{L}*|т|кг|шт\p{L}*)(?![\p{L}\d])/giu;
function amount(n,u) {
  const unit = /^шт/iu.test(u)?"шт":/^(м|куб)/iu.test(u)?"м³":"т";
  return {value:num(n)/(/^кг$/iu.test(u)?1000:1),unit};
}
const show = a => a.value+" "+a.unit;

function calculations(d, ru, text) {
  const out = [];
  let volume = d.total?.unit==="м³" ? d.total.value : null;
  if (["road","concrete","grading","demolition"].includes(d.kind) && d.length && d.width) {
    const area = d.length*d.width;
    out.push(fmt(area)+" м²");
    if (d.depth && d.kind!=="demolition") {
      volume = area*d.depth;
      out.push(fmt(volume)+" м³ "+(ru?"по геометрии, без запаса":"за геометрією, без запасу"));
    }
  }
  let mass = d.total?.unit==="т" ? d.total.value : null;
  if (volume && d.density) {
    mass = volume*d.density;
    out.push("≈ "+fmt(mass)+" т");
  } else if (mass && d.density) {
    volume = mass/d.density;
    out.push("≈ "+fmt(volume)+" м³");
  }
  const wantMass = /тонн|тон[аиіу]|тоннаж/iu.test(text) && /скільки|сколько|переведи|перевести|вага|вес/iu.test(text);
  if (volume && !mass && wantMass) return [out,ru?"Какая плотность в т/м³?":"Яка густина в т/м³?"];
  if (d.trips) {
    if (!volume && !mass) return [out,ru?"Сколько всего тонн или кубометров?":"Скільки всього тонн або кубометрів?"];
    if (!d.capacity) return [out,ru?"Сколько тонн или м³ за рейс?":"Скільки тонн або м³ за рейс?"];
    const total = d.capacity.unit==="т" ? mass : volume;
    if (!total) return [out,ru?"Какая плотность в т/м³?":"Яка густина в т/м³?"];
    const count = Math.ceil(Number((total/d.capacity.value).toPrecision(14)));
    out.push((ru?"Рейсов по указанной вместимости":"Рейсів за вказаною місткістю")+" ("+show(d.capacity)+"): "+count);
  }
  return [out,null];
}

function prompt(d,ru) {
  const say = (uk,rs)=>ru?rs:uk;
  if (["blocks","road","slab"].includes(d.material) && !d.condition) return say("Нові чи вживані?","Новые или б/у?");
  if (d.material && !d.total) return say("Яка кількість і одиниця виміру?","Какое количество и единица измерения?");
  if (d.types[0]==="Автовишка" && !d.height) return say("Яка робоча висота?","Какая рабочая высота?");
  if (d.kind==="lift") {
    if (d.demolition && !d.structure) return say("З якого матеріалу будівля?","Из чего построено здание?");
    if (d.total?.unit!=="т") return say("Яка маса вантажу?","Сколько весит груз?");
    if (!d.radius) return say("Який потрібен виліт стріли?","Какой нужен вылет стрелы?");
  }
  if (["road","concrete","grading"].includes(d.kind)) {
    if (!d.length || !d.width) return say("Які розміри ділянки в метрах?","Какие размеры участка в метрах?");
    if (!d.depth && d.kind!=="grading" && !d.profiling) return say("Яка товщина шару?","Какая толщина слоя?");
  }
  if (d.kind==="demolition" && d.cargo && !d.structure) return say("З якого матеріалу конструкція?", "Из какого материала конструкция?");
  if (d.kind==="demolition" && (!d.structure || !d.cargo)) return say("Що демонтуємо і з якого матеріалу?","Что сносим и из какого материала?");
  if (d.kind==="haul" && !d.total) return say("Скільки тонн або м³ веземо?","Сколько тонн или м³ везём?");
  if (d.kind==="haul" && !d.distance) return say("Яка відстань перевезення?","Какое расстояние перевозки?");
  if (d.kind==="soil") return "";
  if (!d.region) return say("У якому місті об’єкт?","В каком городе объект?");
  if (!d.date) return say("На яку дату?","На какую дату?");
  if (d.kind==="rental" && !d.duration) return say("На скільки годин або змін?","На сколько часов или смен?");
  return "";
}

const namesRu = {"Екскаватор":"Экскаватор","Міні-екскаватор":"Мини-экскаватор","Гідромолот":"Гидромолот","Самоскид":"Самосвал","Навантажувач":"Погрузчик","Автовишка":"Автовышка","Маніпулятор":"Манипулятор","Перевезення":"Перевозка","Планування ділянки":"Планировка участка","Засипка й ущільнення":"Засыпка и уплотнение","Дорога / майданчик":"Дорога / площадка","Бетонні роботи":"Бетонные работы","Пісок":"Песок","Щебінь":"Щебень","Миколаїв":"Николаев","Одеса":"Одесса","Київ":"Киев"};
const unitsRu = {length:"Длина",width:"Ширина",depth:"Толщина",height:"Высота",radius:"Вылет"};
function description(d,results,ru=false) {
  const locale=value=>ru && value ? value.split(" · ").map(x=>namesRu[x]||x).join(" · ") : value;
  return [locale(d.name),d.condition==="used" && "б/у",d.structure,locale(d.cargo),locale(d.region),d.date,d.time,d.duration,d.clearance,d.distance,
    ...Object.entries(ru?unitsRu:units).map(([key,label])=>d[key] && label+" "+d[key]+" м"),
    d.total && show(d.total),d.density && d.density+" т/м³", ...results].filter(Boolean).join(". ");
}

// One draft per chat. Never derive a booking, price or density from defaults.
export function orderTurn(text,ctx,lang) {
  if (lang==="en" || text.length>200 || /(?:^|[^\p{L}])не (?:хочу|треба|нуж|потріб)|без вивоз|без вывоз|знижк|скидк|догов|оплат|гарант|небезп|опасн|газопров|електр|электр|порівн|сравн|відрізн|отлич|як краще|как лучше/iu.test(text)) return null;
  if (/[їєіґ]|потріб|скільки|вартість/iu.test(text)) lang="uk";
  else if (/[ыёэъ]|можно|послезавтра|сегодня|нужен|нужна|сколько|какая|весит|толщина|снести|песка|песок|кирпич/iu.test(text)) lang="ru";
  else lang=ctx.calendarLang || ctx.order?.lang || lang;
  const ru=lang==="ru", say=(uk,rs)=>ru?rs:uk;
  let old=ctx.order;
  // A button can open a guide first. Recover its subject on the next typed turn.
  if (!old && ctx.text && !ctx.material && !ctx.volume && !/котлован|транше/iu.test(ctx.text)) {
    const prior=jobs.find(([,re])=>re.test(ctx.text));
    if (prior) old={kind:prior[0],name:prior[2],types:ctx.types?.length?ctx.types:prior[3],region:ctx.region};
    else if (/підняти вантаж/iu.test(ctx.text)) old={kind:"lift",name:"Кран",types:["Кран"],region:ctx.region};
  }
  const type=old?.types?.[0] || ctx.types?.[0];
  const waiting=ctx.order ? prompt(ctx.order,ru)===say("На яку дату?","На какую дату?")
    : !!ctx.region && /на яку дату|на коли|на какую дату/iu.test(nextQuestion(ctx,lang));
  const calendar=(type || ctx.material || ctx.text) && calendarReply(text,ctx.pendingDays,waiting,ru);
  if (calendar?.ask) return {ctx:{...ctx,pendingDays:calendar.pending,calendarLang:lang}, reply:calendar.ask};
  // Older excavation and guide flows use a free-text draft without order fields.
  if (calendar?.date && !ctx.order) {
    const note=(ctx.text||"").split(". ").filter(x=>x && x!==ctx.calendarDate);
    const next={...ctx,calendarDate:calendar.date,pendingDays:undefined,calendarLang:undefined,text:[...note,calendar.date].join(". ")};
    const follow=nextQuestion(next,lang);
    return {ctx:next,reply:[say("Бажані дати — ","Желаемые даты — ")+calendar.date+".",availabilityText[lang],follow].filter(Boolean).join(" ")};
  }
  const machine=machines.find(([,re])=>re.test(text))?.[0];
  const price=asksPrice(text);
  const available=requestsAvailability(text) || /свободен|вільний|вільна/iu.test(text);
  if (type && (!machine || machine===type) && !/авар|кабел|дрот|провод|леп(?!\p{L})|безпек|опасност|обвал|тріщин|трещин/iu.test(text)) {
    const advice=orderAdvice(text,type,ru,price);
    if (advice) return {ctx,reply:advice};
  }
  if (/порад|посовет/iu.test(text)) return null;
  if (/(?:^|\s)(?:или|або)(?!\p{L})/iu.test(text) && /\d/.test(text)) return null;
  if (/яка різниця|какая разница|підходить|подойд[её]т|можно ли|чи можна|підтверд|подтверд|чи витримає|выдержит/iu.test(text)) return null;
  const mat=materialDetails(text,false);
  const job=old?.kind==="demolition" && /^бетон[.! ]*$/iu.test(text) ? null : jobs.find(([,re])=>re.test(text));
  if (/транше|котлован/iu.test(text) || mat?.material==="choose") return null;

  const correction=old && ((old.trips && /по\s*\d/iu.test(text)) ||
    (/\d/iu.test(text) && /высота|висота|дальність|расстояние|годин|час|смен|змін/iu.test(text)) ||
    /^(?:можно|можна|а якщо|а если)\s+(?:на\s+)?/iu.test(text) && dates.test(text));
  const calc=trip.test(text)||/об[’'ʼъ]?[єеё]м|куб|тонн|площа|площадь|перерах|пересчит/iu.test(text);
  if (!calendar?.date && /(?:[-−]\s*\d|\d\s*[-–]\s*\d)/u.test(text)) return null;
  if (!calendar?.date && /[?]|^(?:як|как|що|что|чому|почему|можна|можно|який|какой)\s/iu.test(text) && !price && !available && !calc && !correction && !/товщин|толщин|длин|довжин|ширин|вылет|виліт/iu.test(text)) return null;
  let spec;
  const buying=/достав|купити|купить|замов|заказ|привез|придбати|покуп/iu.test(text);
  const cargoOnly=mat && ["gravel","sand","rubble"].includes(mat.material) && !buying;
  if (old && !old.material && !machine && cargoOnly && ["Навантажувач","Каток","Самоскид","Грейдер","Бульдозер"].includes(type) && !job) {
    spec=old;
  } else if (old?.kind==="lift" && mat && /плит|блок/iu.test(text) && !/достав|заказ|замов|куп/iu.test(text)) {
    spec=old;
  } else if (old && !machine && !job && mat && ["road","concrete","haul"].includes(old.kind) && !/достав|купити|купить|замов|заказ/iu.test(text)) {
    spec=old;
  } else if (machine) {
    const kind=["Кран","Маніпулятор"].includes(machine)?"lift":machine==="Самоскид"?"haul":"rental";
    spec={name:machine,types:[machine],kind};
  } else if (job) spec={kind:job[0],name:job[2],types:job[3]};
  else if (mat && materialNames[mat.material]) spec={kind:"material",material:mat.material,name:materialNames[mat.material],types:[]};
  if (!old && !spec && ctx.volume && (trip.test(text) || /сколько тонн|скільки тонн/iu.test(text))) {
    const volume=ctx.text.match(/= (\d+(?:\.\d+)?) м³/u)?.[1];
    if (volume) old={kind:"soil",name:ctx.text,types:ctx.types,region:ctx.region,total:{value:num(volume),unit:"м³"}};
  }
  if (!old && !spec) return null;
  if (old && !spec && /новая задача|нова задача|замість|вместо/iu.test(text)) return null;
  if (!old && ctx.text && /котлован|транше/iu.test(ctx.text) && !machine && (!spec || spec.kind==="haul")) return null;
  const reset=/(?:^|\s)(?:інша|інший|другая|другой|новая задача|нова задача)(?!\p{L})/iu.test(text);
  // A job that describes the selected machine keeps the original booking details.
  if (old && job && !machine && !reset && !old.material && ["rental","haul",job[0]].includes(old.kind) &&
      (job[3].includes(type) || (type==="Гідромолот" && job[0]==="demolition"))) {
    spec={...old,kind:job[0],name:type+" · "+job[2]};
  }
  const fresh=spec && (!old || old.name!==spec.name || reset);
  const d=fresh?{...spec}:{...old};
  if (fresh && !old && !ctx.types?.length && !ctx.material && ctx.region && !ctx.volume) d.region=ctx.region;
  d.lang=lang;
  const before=JSON.stringify(d);
  if (spec===old && mat) d.cargo=materialNames[mat.material];
  if (d.types[0]==="Грейдер" && /профілю|профилир/iu.test(text)) d.profiling=true;
  if (d.material && ["blocks","road","slab"].includes(d.material)) {
    if (/вживан|б\s*\/?у|уживан/iu.test(text)) d.condition="used";
    else if (/нов[аіые]/iu.test(text)) d.condition="new";
  }
  const scalar=text.trim().match(/^(\d+(?:[.,]\d+)?)\s*(мм|см|м|метр\p{L}*)[.!]?$/iu);
  if (scalar && num(scalar[1])>0) {
    const size=metres(scalar[1]+" "+scalar[2]);
    if (["road","concrete","grading"].includes(d.kind) && d.length && d.width) d.depth=size;
    if (d.kind==="lift") d.radius=size;
    if (d.types[0]==="Автовишка") d.height=size;
  }
  const region=dispatcherRegion(text);
  if (region) d.region=region;
  const date=calendar?.date || text.replace(/\d+[.,]\d+\s*(?:м|т|кг|см|куб)/giu,"").match(dates)?.[0];
  if (date) d.date=date;
  const spelled=text.match(/(?:^|\s)(одну|две|дві|три|четыре|чотири|пять|п’ять)\s+(смен\p{L}*|змін\p{L}*|час\p{L}*|годин\p{L}*)/iu);
  if (spelled) d.duration=spelled[0].trim();
  const clearance=text.match(/(?:проїзд|проезд|ворота)\s*\d+(?:[.,]\d+)?\s*(?:м|см)(?!\p{L})/iu);
  if (clearance) d.clearance=clearance[0];
  for(const [key,re] of [
    ["time",/\d{1,2}:\d{2}|\d{1,2}\s*(?:ранку|утра|вечора|вечера)/iu],
    ["duration",/\d+\s*(?:годин\p{L}*|час\p{L}*|смен\p{L}*|змін\p{L}*|дн\p{L}*|день)/iu],
    ["distance",/\d+(?:[.,]\d+)?\s*км/iu],
    ["structure",/цегл\p{L}*|кирпич\p{L}*|залізобетон\p{L}*|железобетон\p{L}*|ракуш\p{L}*|бетон\p{L}*/iu],
    ["cargo",/[гґ]рунт\p{L}*|песок|пісок|смітт\p{L}*|мусор\p{L}*|щеб\p{L}*|контейнер\p{L}*|фундамент\p{L}*|гараж|будинок|будівл\p{L}*|дома?(?!\p{L})|склад/iu]
  ]) {
    const hit=text.match(re);
    if(hit && (key!=="structure" || d.kind==="demolition" || d.demolition)) d[key]=hit[0];
  }
  if (d.material && mat?.condition) d.condition=mat.condition;
  if (d.material && /^\d+$/.test(mat?.quantity||"")) d.total=amount(mat.quantity,"шт");
  const dims=excavationDimensions(text.replace(/товщина|толщина|шар(?!\p{L})|слой/giu,"depth"));
  for(const [k,v] of Object.entries(dims)) if(metres(v)>0) d[k]=metres(v);
  for(const [key,re] of [["radius",/(?:виліт|вылет|радиус|радіус)\s*(\d+(?:[.,]\d+)?)\s*м/iu],["height",/(?:висота|высота)\s*(\d+(?:[.,]\d+)?)\s*м/iu]]) {
    const hit=text.match(re);
    if(hit && num(hit[1])>0) d[key]=num(hit[1]);
  }
  const payload=text.replace(/(\d+(?:[.,]\d+)?)\s*т\s*\/\s*м[³3]/giu,(_,n)=>{if(num(n)>0)d.density=num(n);return " "});
  if(trip.test(text)) d.trips=true;
  for(const m of payload.matchAll(measure)) {
    const a=amount(m[1],m[2]);
    if(!a.value || /[-−.,\d]$/.test(payload.slice(0,m.index))) continue;
    const cap=(d.awaitCapacity && /^\d/.test(payload.trim())) || /(?:по|місткість|вместимость|грузоподъемность|вантажопідйомність)\s*$/iu.test(payload.slice(0,m.index)) ||
      /^\s*(?:за|на)\s*(?:один\s*)?рейс/iu.test(payload.slice(m.index+m[0].length));
    if (cap && a.unit!=="шт") { d.capacity=a; d.trips=true; }
    else if (!(d.kind==="lift" && a.unit==="шт")) d.total=a;
  }
  if (d.kind==="lift" && /плит/iu.test(text)) d.cargo="Плити";
  if (!fresh && !spec && before===JSON.stringify(d) && !price && !available && !calc && !region && !date && !correction) return null;
  const [results,missing]=calculations(d,ru,text);
  d.awaitCapacity=!!(d.trips && !d.capacity && missing && /за рейс/iu.test(missing));
  const ask=missing || prompt(d,ru);
  const changed=["height","radius","duration","clearance","date","region","distance"].find(k=>d[k] && d[k]!==old?.[k] && old?.[k]);
  const summary=changed ? (units[changed] ? (ru ? unitsRu[changed] : units[changed])+" "+d[changed]+" м" : (ru && namesRu[d[changed]] || d[changed])) : "";
  const reply=[calendar?.date && !summary && say("Бажані дати — ","Желаемые даты — ")+calendar.date+".",summary && say("Оновив у чернетці — ","Обновил в черновике — ")+summary+".",price && say("Вартість розрахує Володимир.","Стоимость рассчитает Владимир."),
    (available || date) && availabilityText[lang],...results,
    ask || (!price && !available && !summary && !results.length && say("У чернетці — ","В черновике — ")+description(d,[],ru)+".")].filter(Boolean).join(" ");
  return {ctx:{...(d.kind==="soil"?ctx:{}),pendingDays:!fresh && !date ? ctx.pendingDays : undefined,order:d,types:d.types,region:d.region||null,text:description(d,results),
    material:d.material,condition:d.condition,quantity:d.material && d.total?show(d.total):""},reply,ready:!ask};
}
