// Public entry points share the same URL contract. Leave unknown details blank.
export function catalogRequestHref(type) {
  return "/?request=1&quote=1&requestType=" + encodeURIComponent(type);
}

export function quotePrefill(params, types, cities, areas) {
  if (params.get("request") !== "1" || params.get("quote") !== "1" || params.has("model") || params.has("tech")) return null;
  const type = params.get("requestType");
  const city = params.get("requestCity");
  const area = params.get("requestArea");
  return {
    quickQuote: true,
    type: types.includes(type) ? type : "",
    region: areas.includes(area) ? area : cities.includes(city) ? city : "",
    service: params.get("requestService") === "concrete-crushing" ? "Дроблення бетону" : "",
  };
}

const normalize = (text) => text.trim().toLowerCase().replace(/[-–—\s]+/g," ").replace(/[!?.]+$/g,"").trim();
const names = {
  "экскаватор":"Екскаватор", "excavator":"Екскаватор", "екскаватр":"Екскаватор",
  "мини экскаватор":"Міні-екскаватор", "mini excavator":"Міні-екскаватор", "мініекскаватор":"Міні-екскаватор",
  "самосвал":"Самоскид", "dump truck":"Самоскид", "погрузчик":"Навантажувач", "loader":"Навантажувач",
  "автокран":"Кран", "crane":"Кран", "манипулятор":"Маніпулятор", "truck mounted crane":"Маніпулятор",
  "автовышка":"Автовишка", "boom lift":"Автовишка", "гидромолот":"Гідромолот", "breaker":"Гідромолот",
  "grader":"Грейдер", "bulldozer":"Бульдозер", "roller":"Каток"
};
export function heroRoute(raw, types) {
  const text = raw.trim();
  if (!text) return {kind:"catalog"};
  const query = normalize(text);
  const type = types.find((item) => normalize(item) === query) || names[query];
  return types.includes(type) ? {kind:"catalog",type} : {kind:"assistant",text};
}

export function draftNote(previous, next, end = "", limit = 280) {
  const tail = [next, end].map(s => (s || "").trim()).filter(Boolean).join(" · ");
  const begin = (previous || "").trim();
  if (!begin || normalize(begin) === normalize(next || "")) return tail.slice(0,limit);
  const size = limit - tail.length - 2;
  return size > 0 ? begin.slice(0,size).trimEnd() + ". " + tail : tail.slice(0,limit);
}
const family = (text) => /транше|trench/iu.test(text) ? "trench" : /котлован|foundation pit|excavation pit/iu.test(text) ? "pit" : null;
export function sameExcavation(previous, next) {
  const left = family(previous || "");
  return !!left && left === family(next || "") && !/(?:інша|інший|другая|другой|another|instead|замість|вместо)/iu.test(next || "");
}

// Collect only explicit linear measurements from the current excavation.
export function excavationDimensions(text) {
  let dims = {};
  const number = String.raw`\d+(?:[.,]\d+)?`;
  const unit = String.raw`(мм|см|mm|cm|метр(?:а|ів|ов|и|ы)?|metres?|meters?|[мm])(?![\p{L}\d²³])`;
  const pair = new RegExp(String.raw`(?:^|[\s,:])(${number})\s*(м|m)?\s*(?:[хx×*]|на|by)\s*(${number})\s*${unit}`,"giu");
  const labelled = new RegExp(String.raw`(?:^|[^\p{L}])(довжин[ау]|длин[ау]|length|ширин[ау]|width|глибин[ау]|глубин[ау]|depth)\s*[:=]?\s*(${number})\s*${unit}`,"giu");
  const value = (n,u) => n + " " + (/^(см|cm|мм|mm)$/iu.test(u) ? u : "м");
  for (const part of text.split(". ")) {
    if (family(part)) dims = {};
    // The draft includes the last calculated dimensions after the user's text.
    const computed = part.match(/· (\d+(?:\.\d+)?) × (\d+(?:\.\d+)?) × (\d+(?:\.\d+)?) м = /u);
    if (computed) {
      dims = {length: computed[1]+" м", width: computed[2]+" м", depth: computed[3]+" м"};
      continue;
    }
    for (const m of part.matchAll(pair)) {
      if (/\d\s*(?:[хx×*]|на|by)\s*$/iu.test(part.slice(0,m.index))) continue;
      dims.length=value(m[1],m[2] || m[4]);
      dims.width=value(m[3],m[4]);
    }
    for (const [,label,n,u] of part.matchAll(labelled)) {
      const key = /^(гл|depth)/iu.test(label) ? "depth" : /^(ш|width)/iu.test(label) ? "width" : "length";
      dims[key]=value(n,u);
    }
  }
  return dims;
}

// Measurements alone can refine the last excavation without asking the client
// to repeat its name. Require explicit labels; other text is left unchanged.
export function excavationVolumeInput(previous, next) {
  if (family(next) || !family(previous || "")) return next;
  const prefix = family(previous) === "trench" ? "Траншея. " : "Котлован. ";
  if (!/(?:інша|інший|другая|другой|another|instead|замість|вместо|кран|фундамент|басейн|бассейн|дорог|труб|колодяз|колодец)/iu.test(next)) {
    const update = excavationDimensions(next);
    const repeat = /^(?:а\s+)?(?:(?:скільки|сколько)\s+куб\p{L}*|(?:який|какой)\s+об[’'ъʼ]?[еєё]м)(?:\s+[гґ]рунт[ау])?[?!. ]*$/iu.test(next.trim());
    if (repeat || Object.keys(update).length) {
      const {length,width,depth} = {...excavationDimensions(previous), ...update};
      if (length && width && depth) return prefix + `length ${length} width ${width} depth ${depth}`;
    }
  }
  // A dictated triple is meaningful only after a pit/trench and with explicit metres.
  const triple = /^\s*\d+(?:[.,]\d+)?(?:\s*(?:[xх×*]|на)\s*\d+(?:[.,]\d+)?){2}\s*(?:м|m|метр(?:а|ов|ів|и)?)\.?\s*$/iu.test(next);
  if (!triple && (!/(?:довжина|длина|length)/iu.test(next) || !/(?:ширина|width)/iu.test(next) || !/(?:глибина|глубина|depth)/iu.test(next))) return next;
  return prefix + next;
}
