// Accept only a complete date reply. Never infer a month or a booking.
const months = [
  /^(?:январ[ьяе]|січ(?:ень|ня|ні))$/u, /^(?:феврал[ьяе]|лют(?:ий|ого|ому))$/u,
  /^(?:март[ае]?|берез(?:ень|ня|ні))$/u, /^(?:апрел[ьяе]|квіт(?:ень|ня|ні))$/u,
  /^(?:ма[йяе]|трав(?:ень|ня|ні))$/u, /^(?:июн[ьяе]|черв(?:ень|ня|ні))$/u,
  /^(?:июл[ьяе]|лип(?:ень|ня|ні))$/u, /^(?:август[ае]?|серп(?:ень|ня|ні))$/u,
  /^(?:сентябр[ьяе]|верес(?:ень|ня|ні))$/u, /^(?:октябр[ьяе]|жовт(?:ень|ня|ні))$/u,
  /^(?:ноябр[ьяе]|листопад[аі]?)$/u, /^(?:декабр[ьяе]|груд(?:ень|ня|ні))$/u
];
const names = [
  "січня лютого березня квітня травня червня липня серпня вересня жовтня листопада грудня",
  "января февраля марта апреля мая июня июля августа сентября октября ноября декабря"
].map(x=>x.split(" "));

function dayLabel(days,range) {
  if (days.length>1 && (range || days.every((d,i)=>!i || days[i-1]+1===d)))
    return days[0]+"–"+days.at(-1);
  return days.join(", ");
}

export function calendarReply(input,pending,waiting,ru) {
  const say=(uk,rs)=>ru?rs:uk;
  let s=input.toLowerCase().trim().replace(/[?!.]+$/u,"").replace(/\s+/gu," ");
  const noisy=s.match(/^(\d{1,2}) (?:это стоит|це коштує) (\d{1,2})$/u);
  if (noisy && (waiting || pending)) {
    const [,a,b]=noisy;
    if (!pending || pending.days[0]!==Number(a) || pending.days.at(-1)!==Number(b))
      return {ask:say("Ви про дати чи вартість? Якщо про дати, назвіть дні разом із місяцем.","Вы про даты или стоимость? Если про даты, назовите дни вместе с месяцем.")};
    return {pending,ask:say("Ви про дати "+a+"–"+b+" чи про вартість? Якщо про дати, уточніть місяць.",
      "Вы про даты "+a+"–"+b+" или про стоимость? Если про даты, уточните месяц.")};
  }
  const ordinal=/\d-?(?:го|е|є|ое)(?!\p{L})/u.test(s);
  s=s.replace(/^(?:на|с|з|із|в|у) /u,"").replace(/(\d)-?(?:го|е|є|ое)(?!\p{L})/gu,"$1");
  s=s.replace(/,\s*(?:и|і|та) /gu," ").replace(/ (?:числа|число) (?=\p{L})/u," ");
  let month,year;
  const numeric=s.match(/^(\d{1,2}(?:\s*[-–—]\s*\d{1,2})?)[./](\d{1,2})(?:[./](20\d{2}))?$/u);
  if(numeric) {
    s=numeric[1];month=Number(numeric[2]);year=numeric[3];
  } else {
    const tail=s.match(/(?:^| )(\p{L}+)(?: (20\d{2}))?$/u);
    const idx=tail ? months.findIndex(re=>re.test(tail[1])) : -1;
    if(idx>=0) { month=idx+1;year=tail[2];s=s.slice(0,tail.index).trim(); }
  }
  const marked=/(?:^| )числ(?:о|а|ах|і)$/u.test(s);
  s=s.replace(/ числ(?:о|а|ах|і)$/u,"");
  let days,range;
  if (!s && pending && month) ({days,range}=pending);
  else {
    const span=s.match(/^(\d{1,2})\s*(?:[-–—]|по|до)\s*(\d{1,2})$/u);
    if (!span && !/^\d{1,2}(?:(?:,\s*| (?:и |і |та )?)\d{1,2}){0,6}$/u.test(s)) return null;
    if (!waiting && !pending && !marked && !ordinal && month===undefined && !/^(?:с|з|із) /iu.test(input)) return null;
    days=s.match(/\d+/gu).map(Number);
    range=!!span;
  }
  const limit=month ? new Date(Date.UTC(Number(year||2000),month,0)).getUTCDate() : 31;
  if ((month!==undefined && (month<1 || month>12)) || days.some(n=>n<1 || n>limit) ||
      (range && days[1]<=days[0]) || new Set(days).size!==days.length)
    return {ask:say("Перевірте дати. Напишіть, наприклад, «з 21 по 23 грудня».","Проверьте даты. Например, «с 21 по 23 декабря».")};
  const label=dayLabel(days,range);
  if (month===undefined) return {pending:{days,range},ask:say(label+" — якого місяця?",label+" — какого месяца?")};
  return {date:label+" "+names[Number(ru)][month-1]+(year?" "+year:"")};
}
