// Deterministic parsing and first-line advice. Nothing here checks live inventory,
// calculates a quote, books equipment, or submits a request.
export function replyLanguage(text, fallback = "uk") {
  const cyr = /[а-яіїєґ]/iu.test(text);
  if (!cyr) return /[a-z]/i.test(text) ? "en" : fallback;
  if (/[іїєґ]/iu.test(text)) return "uk";
  if (/[ыэёъ]/iu.test(text) || /\b(?:the|please)\b|(?:^|[^\p{L}])(?:человек\p{L}*|поговорить|соедините|что делать|застрянет|заезд|узкий|есть ли)(?!\p{L})|сколько|скока|скок|извините|расскажи|где|как\s+приготовить|как\s+сделать|что\s+такое|нужно|нужен|нужна|нужны|подойд|хочу сдать|ворота|работы|в наличии|экскаватор|погрузчик|блоков|подскаж|заказ|размер|что лучше|разгрузить|выгрузить|демонтировать|снести|здани[ея]/iu.test(text)) return "ru";
  return fallback;
}

const CITIES = {
  "Київ": "київ|києв|киев|kyiv|kiev", "Харків": "харків|харков|харьков|kharkiv",
  "Дніпро": "дніпр|днепр|dnipro", "Одеса": "одес|odesa|odessa", "Львів": "львів|львов|lviv",
  "Запоріжжя": "запоріж|запорож|zaporizh", "Вінниця": "вінниц|винниц|vinnyts", "Житомир": "житомир|zhytomyr",
  "Івано-Франківськ": "івано[- ]франків|ивано[- ]франков|ivano[- ]frankiv", "Кропивницький": "кропивниц|kropyvnyts",
  "Луцьк": "луцьк|луцк|lutsk", "Миколаїв": "миколаїв|миколає|николаев|mykolaiv|nikolaev",
  "Полтава": "полтав|poltav", "Рівне": "рівне|рівном|рівному|ровно|rivne", "Суми": "суми|сумах|сумы|sumy",
  "Тернопіль": "тернопіл|тернопол|ternopil", "Ужгород": "ужгород|uzhhorod", "Хмельницький": "хмельниц|khmelnyts",
  "Черкаси": "черкас|cherkasy", "Чернігів": "черніг|черниг|chernihiv", "Чернівці": "чернівц|черновц|chernivtsi",
  "Мукачево": "мукачев|мукачів|mukachevo", "Вознесенськ": "вознесен|voznesensk",
  "Первомайськ": "первомайськ(?:[уа]|ові)?(?!\\p{L})|первомайск(?:[аеу])?(?!\\p{L})|pervomaisk|pervomaysk", "Південноукраїнськ": "південноукраїн|южноукраин|pivdennoukrainsk|yuzhnoukrainsk",
  "Очаків": "очаків|очаков|ochakiv",
};
const AREAS = [
  ["Миколаївська область", /(?:миколаївськ|николаевск)\p{L}*\s+обл|mykolaiv\s+(?:oblast|region)/iu],
  ["Одеська область", /(?:одеськ|одесск)\p{L}*\s+обл|odes[sa]+\s+(?:oblast|region)/iu],
  ["Дніпропетровська область", /дн[іе]пропетровс[ь]?к\p{L}*\s+обл|dnipropetrovsk\s+(?:oblast|region)/iu],
  ["Київська область", /(?:київськ|киевск)\p{L}*\s+обл|kyiv\s+(?:oblast|region)/iu],
  ["Львівська область", /(?:львівськ|львовск)\p{L}*\s+обл|lviv\s+(?:oblast|region)/iu],
];
export function dispatcherRegion(text) {
  const area = AREAS.find(([, re]) => re.test(text))?.[0];
  // A named delivery city is more useful than a separate oblast mention.
  const cities = Object.entries(CITIES).map(([city, match]) => [city, text.search(new RegExp(`(?:^|[^\\p{L}])(?:${match})`, "iu"))]).filter(([, i]) => i >= 0);
  cities.sort((a, b) => a[1] - b[1]);
  return (area && cities.find(([city]) => !area.startsWith(city.slice(0, 4)))?.[0]) || area || cities[0]?.[0] || null;
}

const USED = /(?:б\s*\/?\s*у)(?!\p{L})|вживан|уживан|бывш\p{L}*\s+в\s+употреблении|\b(?:used|second.hand|recycled)\b|вторин|вторич/iu;
const NEW = /(?:^|[^\p{L}])(?:нов[іиыйо]|\bnew\b)/iu;
const JOB_WITH_MATERIAL = /підн[яі]|подн[яи]|вивез|вывез|копа|навантаж|завантаж|погруз|landscap|(?:для|for).{0,24}(?:під.їзд|дорог|площ)|дроблен|подрібн|раздроб|haul\s+away/iu;
export function materialDetails(text, materialMode = false) {
  if (!materialMode && (JOB_WITH_MATERIAL.test(text) || /(?:візьму|орендую|найму|арендую|i need|rent a)\s+(?:кран|автокран|маніпулятор|манипулятор|самоскид|самосвал|truck|crane)/iu.test(text))) return null;
  const material = /щеб|грав[іи]|gravel|crushed (?:stone|concrete)/iu.test(text) ? (USED.test(text) || /crushed concrete/i.test(text) ? "rubble" : "gravel")
    : /пісок|піску|піском|песок|песк[ау]|\bsand\b/iu.test(text) ? "sand"
    : /фбс|фундаментн\p{L}*\s+блок|foundation blocks|\bfbs\b/iu.test(text) ? "blocks"
    : /дорожн\p{L}*\s+плит|road slabs/iu.test(text) ? "road"
    : /плит\p{L}*\s+перекр|floor slabs|hollow.core/iu.test(text) ? "slab"
    : /^(будматеріали|стройматериалы|building materials)$/iu.test(text.trim()) ? "choose" : null;
  if (!material) return null;
  const conditions = ["blocks", "road", "slab"].includes(material);
  const state = conditions ? (USED.test(text) === NEW.test(text) ? null : USED.test(text) ? "used" : "new")
    : material === "rubble" ? "used" : ["sand", "gravel"].includes(material) ? "new" : null;
  const unit = text.match(/(\d+(?:[.,]\d+)?)\s*(тонн?\p{L}*|т(?!\p{L})|tons?\b|tonnes?\b|м[³3]|m[³3]|куб\p{L}*|шт\.?|штук\p{L}*|pcs\b|pieces?\b)/iu);
  const count = conditions ? text.match(/(?:^|[^\p{L}\d.,-])(\d+)\s+(?:(?:б\s*\/?\s*у|вживан\p{L}*|уживан\p{L}*|нов\p{L}*|стар\p{L}*|дорожн\p{L}*|фундаментн\p{L}*|used|new|road|foundation|floor|hollow.core)\s+){0,4}(?:блок\p{L}*|плит\p{L}*|slabs?|blocks?|фбс|fbs)(?!\p{L})/iu) : null;
  const wordCount = conditions ? text.match(/(?:^|[^\p{L}])(?<word>два|дві|три|чотири|четыре|п[’'ʼ]?ять|пять|шість|шесть|сім|семь|вісім|восемь|дев[’'ʼ]?ять|десять|two|three|four|five|six|seven|eight|nine|ten)\s+(?:(?:нов\p{L}*|вживан\p{L}*|уживан\p{L}*|дорожн\p{L}*|фундаментн\p{L}*|used|new|road|foundation|floor|hollow.core|б\s*\/?\s*у)\s+){0,4}(?:блок\p{L}*|плит\p{L}*|slabs?|blocks?|фбс|fbs)(?!\p{L})/iu)?.groups?.word : null;
  const spelled = [
    ["два", "дві", "two"], ["три", "three"], ["чотири", "четыре", "four"],
    ["пять", "five"], ["шість", "шесть", "six"], ["сім", "семь", "seven"],
    ["вісім", "восемь", "eight"], ["девять", "nine"], ["десять", "ten"]
  ].findIndex(group => group.includes(wordCount?.toLowerCase().replace(/[’'ʼ]/gu, "")));
  // Uncertain alternatives ("six or eight") should be clarified, not filled in.
  const uncertain = /(?:або|чи|или|\bor\b)/iu.test(text);
  return { material, condition: state, quantity: unit ? unit[1] + " " + unit[2] : count ? count[1] : spelled >= 0 && !uncertain ? String(spelled + 2) : "" };
}

export const requestsAvailability = text => /(?:вільн|наявн|в наличии|свободн|доступн|заброньовано|забронирова|забронюва|брон[ьюі]|availability|available|guarantee|reserve|booking|\bbook\b|(?:чи\s+)?є\s+(?:машин|технік|кран|екскават|самоскид|маніпулятор)|\b(?:booked|free tomorrow)\b)/iu.test(text);
export const availabilityText = {
  uk: "Наявність, дату й бронювання ще не підтверджено. Це перевірить диспетчер після заявки.",
  ru: "Наличие, дата и бронирование пока не подтверждены. Диспетчер проверит их после заявки.",
  en: "Availability, timing and any booking are not confirmed. The dispatcher will check after you submit the request.",
};

// Short approved responses for ordinary jobs. More detailed Ukrainian guides
// remain available on the existing category buttons.
const GUIDES = [
  [/(?:відмін|відрізн|різниц|отлич|разниц|difference|compare).{0,45}(?:екскават|экскават|excavator).{0,30}(?:навантажувач|погрузчик|loader)|(?:відмін|відрізн|різниц|отлич|разниц|difference|compare).{0,45}(?:навантажувач|погрузчик|loader).{0,30}(?:екскават|экскават|excavator)/iu, ["Екскаватор", "Навантажувач"], [
    "Екскаватор копає вниз: ями, траншеї, котловани. Навантажувач працює з поверхні: набирає пісок, щебінь чи ґрунт, вантажить у самоскид і розрівнює. Вам треба копати чи вантажити?",
    "Экскаватор копает вниз: ямы, траншеи, котлованы. Погрузчик работает с поверхности: набирает песок, щебень или грунт, грузит в самосвал и разравнивает. Вам нужно копать или грузить?",
    "An excavator digs down: pits, trenches, foundations. A loader works from the surface: it scoops sand, gravel or soil, loads trucks and spreads material. Do you need to dig or to load?"
  ]],
  [/(?=.*(?:септик|вигрібн|выгребн|septic|cesspit))(?=.*(?:вузьк|узк|narrow|міні|мини|mini))/iu, ["Міні-екскаватор"], [
    "Для ями під септик із вузьким заїздом розгляньте міні-екскаватор: звірте його ширину з найвужчим місцем проїзду. До копання перевірте підземні комунікації. Які довжина, ширина й глибина ями?",
    "Для ямы под септик с узким заездом рассмотрите мини-экскаватор: сверьте его ширину с самым узким местом проезда. До копки проверьте подземные коммуникации. Какие длина, ширина и глубина ямы?",
    "For a septic pit with narrow access, consider a mini excavator and check its width against the narrowest point. Check underground utilities before digging. What are the pit length, width and depth?"
  ]],
  [/септик|вигрібн|выгребн|septic|cesspit/iu, ["Екскаватор"], [
    "Яму під септик копає екскаватор, а якщо заїзд вузький — міні-екскаватор. До копання перевірте підземні комунікації. Які довжина, ширина й глибина ями?",
    "Яму под септик копает экскаватор, а если заезд узкий — мини-экскаватор. До копки проверьте подземные коммуникации. Какие длина, ширина и глубина ямы?",
    "An excavator digs a septic pit; use a mini excavator if access is narrow. Check underground utilities before digging. What are the pit length, width and depth?"
  ]],
  [/болот|багнюк|загруз(?:не|ла|ти)|застряг|застрян|трясовин|\b(?:swamp|bog|muddy)\b/iu, [], [
    "На болоті чи в багнюці зазвичай працює гусенична техніка, а під колеса кладуть настил або дорожні плити. Заїзд оцінюють на місці, тому надішліть диспетчеру фото. Яку роботу там треба зробити?",
    "На болоте или в грязи обычно работает гусеничная техника, а под колёса кладут настил или дорожные плиты. Заезд оценивают на месте, поэтому отправьте диспетчеру фото. Какую работу там нужно сделать?",
    "Tracked machines usually suit boggy ground; wheeled ones need mats or road slabs. Access must be assessed on site, so send the dispatcher photos. What work is needed there?"
  ]],
  [/сніг|снег|\bsnow\b/iu, ["Навантажувач", "Самоскид"], [
    "Для прибирання снігу потрібен навантажувач із відвалом або ковшем. Якщо сніг не можна скласти поруч, окремо потрібен самоскид. Яка площа й чи потрібне вивезення?",
    "Для уборки снега подойдёт погрузчик с отвалом или ковшом. Для вывоза отдельно нужен самосвал. Какова площадь и есть ли место для складирования?",
    "A loader with a blade or bucket can clear the snow. Add a dump truck if it must be hauled away. What area needs clearing and can the snow be stockpiled on site?"
  ]],
  [/засипк|засыпк|ущільнен|уплотнен|backfill|compact(?:ion|ing)/iu, ["Навантажувач", "Каток"], [
    "Для зворотної засипки матеріал розподіляють і ущільнюють шарами. У вузькій траншеї розгляньте віброплиту або трамбівку, на відкритій площі — каток. Яка ширина траншеї та який матеріал?",
    "Для обратной засыпки материал распределяют и уплотняют слоями. В узкой траншее рассматривают виброплиту или трамбовку, на открытой площадке — каток. Какая ширина траншеи и какой материал?",
    "Backfill is spread and compacted in layers. A plate compactor or rammer may suit a narrow trench; a roller may suit an open area. What are the trench width and fill material?"
  ]],
  [/маніпулятор|манипулятор|loader crane|truck.mounted crane/iu, ["Маніпулятор"], [
    "Маніпулятор може привезти й розвантажити плити однією машиною. Власник має звірити вагу однієї плити, загальну вагу та вантажну таблицю на фактичному вильоті. Скільки важить одна плита?",
    "Манипулятор может привезти и разгрузить плиты одной машиной. Владелец проверит вес одной плиты, общий вес и грузовую таблицу на фактическом вылете. Сколько весит одна плита?",
    "A truck-mounted loader crane can transport and unload the slabs. The owner must check the weight per slab, total payload and capacity at the working radius. How heavy is each slab?"
  ]],
  [/(?:відмін|відрізн|різниц|отлич|разниц|difference|compare).{0,45}(?:самоскид|самосвал|dump truck).{0,30}(?:екскават|экскават|excavator)|(?:відмін|відрізн|різниц|отлич|разниц|difference|compare).{0,45}(?:екскават|экскават|excavator).{0,30}(?:самоскид|самосвал|dump truck)/iu, ["Екскаватор", "Самоскид"], [
    "Екскаватор копає й завантажує, самоскид перевозить. Для котловану з вивезенням зазвичай потрібні обидва. У вас уже є чим завантажувати машину?",
    "Экскаватор копает и загружает, самосвал перевозит грунт. Для котлована с вывозом обычно нужны оба. На объекте уже есть чем загружать?",
    "An excavator digs and loads; a dump truck carries the spoil. Digging with haulage usually needs both. Is loading equipment already available on site?"
  ]],

  [/міні.?екскават|мини.?экскават|mini.excavator/iu, ["Міні-екскаватор"], [
    "Для вузького проїзду розгляньте міні-екскаватор. Звірте паспортну ширину машини з найвужчим місцем проходу; перед копанням перевірте комунікації. Яка потрібна глибина траншеї?",
    "Для узкого проезда рассмотрите мини-экскаватор. Сверьте ширину машины по паспорту с самым узким местом; до копки проверьте подземные коммуникации. Какой глубины траншея?",
    "Consider a mini excavator and check the machine width against the narrowest part of the access. Check for underground utilities before digging. How deep is the trench?"
  ]],
  [/автовиш|автовыш|асфальтоуклад|boom lift|asphalt paver/iu, [], [
    "Таку техніку треба перевірити окремо. Укажіть місто, робочу висоту для автовишки або площу покриття для асфальтоукладача. Диспетчер уточнить, чи є потрібна машина.",
    "Такую технику нужно проверить отдельно. Укажите город, рабочую высоту для автовышки или площадь покрытия для асфальтоукладчика. Диспетчер уточнит наличие.",
    "This equipment needs a separate availability check. Share the city and working height for a lift, or the paving area for a paver."
  ]],
  [/дробл|подріб|розбити бетон|разбить бетон|crush\p{L}*\s+(?:the\s+)?concrete|залізобетон|железобетон/iu, ["Екскаватор", "Гідромолот"], [
    "Для цілої плити може знадобитися гідромолот; для переробки уламків на щебінь потрібна дробарка, а для арматури — окреме відділення металу. Що на об’єкті: ціла конструкція чи вже розібраний бетон?",
    "Целую плиту может потребоваться разбить гидромолотом; для переработки обломков в щебень нужна дробилка, арматуру отделяют отдельно. На объекте целая конструкция или уже разобранный бетон?",
    "An intact slab may need breaking first; producing aggregate requires crushing, and rebar needs separating. Is the concrete intact or already broken up?"
  ]],
  [/навантажувач|завантаж|погруз|load\p{L}*.{0,22}(?:gravel|stone|aggregate)/iu, ["Навантажувач"], [
    "Для завантаження щебеню в самоскид зазвичай зручніший фронтальний навантажувач. Трактор із ковшем доречний для меншого обсягу, якщо дістає до борта. Яка висота борта?",
    "Для загрузки щебня в самосвал обычно удобнее фронтальный погрузчик. Трактор с ковшом подходит для небольшого объёма, если достаёт до борта. Какова высота борта?",
    "A front-end loader is usually better for loading aggregate into a truck. A tractor with a bucket may work for small volumes if it can reach the truck bed. How high is the side?"
  ]],
  [/(?:^|[^\p{L}])(?:автокран|кран\p{L}*|crane\b|маніпулятор|манипулятор)|підняти вантаж/iu, ["Кран"], [
    "Для підйому важлива вантажопідйомність на фактичному вильоті за вантажною таблицею конкретного крана. Остаточний підбір підтвердить фахівець. Яка висота підйому й чи є місце для опор?",
    "Для подъёма важна грузоподъёмность на фактическом вылете по таблице конкретного крана. Окончательный выбор подтвердит специалист. Какая высота подъёма и есть ли место для опор?",
    "A qualified operator should check the crane’s load chart at the actual working radius. What lift height and outrigger space are available?"
  ]],
  [/дорог|під[’'ʼ]?їзд|под[ъь]?езд|driveway|road access/iu, ["Бульдозер", "Каток"], [
    "Для мокрого під’їзду спочатку перевірте, куди відводиться вода. Далі зазвичай планують основу, додають потрібний матеріал і ущільнюють його. Який транспорт має їздити цією дорогою?",
    "Для мокрого подъезда сначала проверьте отвод воды. Затем обычно планируют основание, подсыпают нужный материал и уплотняют. Какой транспорт будет ездить?",
    "Check drainage first, then consider grading, suitable base material and compaction. What vehicles need to use the access road?"
  ]],
  [/знести|знесенн|демонтаж|снести|снос|demoli/iu, ["Екскаватор", "Самоскид"], [
    "Для демонтажу з вивезенням попередньо розглядають екскаватор із відповідним навісом і самоскид. До початку перевірте комунікації й небезпечні матеріали. З чого стіни та дах?",
    "Для демонтажа с вывозом предварительно рассматривают экскаватор с подходящим навесным оборудованием и самосвал. До работ проверяют коммуникации и опасные материалы. Из чего стены и кровля?",
    "Demolition and removal may need an excavator with the right attachment and a dump truck. Check utilities and hazardous materials first. What are the walls and roof made of?"
  ]],
  [/пн[іеё]|stump|вирівн|выровн|плануван|планиров|grading|levell?ing/iu, ["Екскаватор", "Бульдозер"], [
    "Пні зазвичай виймають екскаватором, а ділянку планують відвалом. Для вузького доступу може підійти компактна техніка. Пні та зайвий ґрунт залишаються на місці чи їх треба вивезти?",
    "Пни обычно вынимают экскаватором, а участок планируют отвалом. Для тесного доступа может подойти компактная техника. Пни и лишний грунт нужно вывезти?",
    "An excavator usually removes stumps; grading is a separate step. Compact equipment may be needed for tight access. Should the stumps and soil be hauled away?"
  ]],
  [/транше|trench|котлован|foundation pit/iu, ["Екскаватор"], [
    "Для копання потрібен екскаватор із відповідним ковшем; самоскид додають, якщо ґрунт треба вивозити. До робіт перевірте підземні комунікації. Які розміри та глибина?",
    "Для копки нужен экскаватор с подходящим ковшом; самосвал нужен, если грунт вывозят. До начала проверьте подземные коммуникации. Какие размеры и глубина?",
    "Consider an excavator with a suitable bucket, plus a dump truck if spoil must be hauled away. Check underground utilities before digging. What dimensions and depth are needed?"
  ]],
  [/вивез|вывоз|завез|самоскид|самосвал|dump truck|haul/iu, ["Самоскид"], [
    "Для перевезення потрібен самоскид; навантажувач або екскаватор додають, якщо на об’єкті немає чим завантажити. Який приблизний обсяг та відстань?",
    "Для перевозки нужен самосвал; погрузчик или экскаватор добавляют, если на объекте нечем загрузить. Каковы примерный объём и расстояние?",
    "Use a dump truck, plus loading equipment if none is on site. What is the approximate volume and haul distance?"
  ]],
  [/залити.{0,18}бетон|заливк|pour\p{L}*.{0,12}concrete/iu, [], [
    "Для заливки уточніть об’єм бетону, під’їзд для міксера й відстань до опалубки. Якщо міксер не під’їде, диспетчер може перевірити варіант із бетононасосом. Який потрібен об’єм?",
    "Для заливки уточните объём бетона, подъезд для миксера и расстояние до опалубки. Если миксер не подъедет, диспетчер проверит возможность подачи насосом. Какой объём нужен?",
    "Check the concrete volume, mixer access and distance to the formwork. If a mixer cannot reach it, the dispatcher can check pump options. What volume do you need?"
  ]],
];
export function jobAdvice(text, lang) {
  const match = GUIDES.find(([re]) => re.test(text));
  if (!match) return null;
  const [, types, copy] = match;
  return { types: [...types], reply: copy[{uk:0,ru:1,en:2}[lang] ?? 0] };
}

// High-priority answers that should never go through an equipment suggestion or chatbot model.
export function supportReply(text, lang, phone) {
  const line = (uk, ru, en) => ({uk, ru, en})[lang] || uk;
  const safety = /(?:невідом|невидом|невідома|неизвест|unknown|unmarked|непознач)\p{L}*.{0,22}(?:труб|кабел|pipe|cable)|(?:газ|кабел|труб|pipe|cable).{0,20}(?:пошкод|повред|damage)|запах.{0,12}(?:газ|gas)|smell.{0,6}gas/iu.test(text);
  if (safety) return { urgent: true, text: line(
    "Зупиніть роботи. Не торкайтеся труби чи кабелю, відійдіть і не підпускайте людей. Зв’яжіться з аварійною службою або власником мережі. Якщо є витік, запах газу чи негайна небезпека, телефонуйте 112 з безпечного місця. Не відновлюйте копання до дозволу фахівця.",
    "Остановите работы. Не трогайте трубу или кабель, отойдите и не подпускайте людей. Свяжитесь с аварийной службой или владельцем сети. При утечке, запахе газа или немедленной опасности звоните 112 из безопасного места. Не продолжайте копать без разрешения специалиста.",
    "Stop work. Do not touch the pipe or cable; move away and keep others clear. Contact the utility owner or emergency service. If there is a leak, a smell of gas or immediate danger, call 112 from a safe place. Do not resume digging without professional clearance."
  ) };
  if (/(?:поговор|розмов|поспілк|соедин|з[’'ʼ]?єдна|покли[чк]|позов|talk|speak|жив\p{L}*).{0,24}(?:людин|человек|менеджер|оператором\s*$|диспетчер|human|person|manager)|^(?:оператор|менеджер|людина|человек|human)[.!? ]*$/iu.test(text)) return { first: true, text: line(
    "Зателефонуйте диспетчеру: " + phone + " або натисніть «Подзвонити» вгорі чату. Можна й залишити заявку — вам передзвонять.",
    "Позвоните диспетчеру: " + phone + " или нажмите кнопку звонка вверху чата. Можно и оставить заявку — вам перезвонят.",
    "Call the dispatcher at " + phone + " or use the call button at the top of the chat. You can also leave a request and we will call you back."
  ), forRequest: true };
  if (text.length < 70 && /(?:^|[^\p{L}])(?:працює(?:те|ш)|ви\s+(?:є|їздите)|приїжджаєте|виїжджаєте|обслуговуєте|работаете|приезжаете|выезжаете|do you (?:work|operate|cover|serve))\s+(?:і\s+|и\s+|also\s+)?(?:у|в|во|на|по|до|in|across)?\s*\p{L}{3,}/iu.test(text) && !/технік|техник|екскават|экскават|кран|вихідн|выходн|ноч|ніч|свят|празд|недiл|неділ|воскрес|субот|суббот|зим|дощ|дожд|weekend|sunday|saturday|night|готівк|налич|ндс|пдв|оплат|догов/iu.test(text)) return { first: true, forRequest: true, text: line(
    "Приймаємо заявки по всій Україні, основна робота — Миколаїв та область. Чи є вільна техніка поруч із вашим об’єктом, перевірить диспетчер. Яку роботу треба зробити?",
    "Принимаем заявки по всей Украине, основная работа — Николаев и область. Есть ли свободная техника рядом с вашим объектом, проверит диспетчер. Какую работу нужно сделать?",
    "We take requests across Ukraine and work mainly in Mykolaiv and its region. The dispatcher will check whether equipment is free near your site. What work do you need done?"
  ) };
  if (/(?:без|не|обов.язк|потріб|нуж|without|must|have to|need to).{0,26}(?:реєстр|регистр|register|sign up)|(?:реєстр|регистр|register|sign up).{0,30}(?:заявк|оренд|аренд|rent|hire)/iu.test(text) && !/власник|владелец|зда[тю]|сда[тю]|rent out|list my|сво[ює]/iu.test(text)) return { forRequest: true, text: line(
    "Початкову заявку на підбір можна залишити без реєстрації. Для відстеження в кабінеті потрібен акаунт. Якщо хочете лише залишити заявку, натисніть «Оформити заявку».",
    "Первичную заявку на подбор можно оставить без регистрации. Для отслеживания в кабинете нужен аккаунт. Чтобы просто оставить заявку, нажмите «Оформить заявку».",
    "You can submit an initial equipment request without creating an account. You need an account to track requests in the dashboard. To start, choose “Submit request”."
  ) };
  if (/(?:статус|відстеж|отслеж|track|where is|де.{0,14}(?:моя|подив)|где.{0,14}(?:моя|посмотр)).{0,32}(?:заявк|замовлен|заказ|request|booking)|(?:заявк|request).{0,20}(?:статус|відстеж|отслеж|status)/iu.test(text)) return { text: line(
    "Статус дивіться в особистому кабінеті, якщо маєте акаунт. Якщо подавали заявку без входу, зверніться до диспетчера: " + phone + ". Я не бачу вашої приватної заявки в чаті.",
    "Статус смотрите в личном кабинете, если у вас есть аккаунт. Если подали заявку без входа, обратитесь к диспетчеру: " + phone + ". В чате я не вижу вашу заявку.",
    "Check your account dashboard for the status. If you submitted as a guest, call the dispatcher at " + phone + ". I cannot see your private request in this chat."
  ) };
  if (/(?:телефон|зателефон|дзвон|позвон|звонить|номер|call|contact).{0,35}(?:диспетчер|dispatcher)|(?:диспетчер|dispatcher).{0,35}(?:телефон|номер|phone)/iu.test(text)) return { text: line(
    "Телефон диспетчера: " + phone + ". На сайті також є кнопка «Подзвонити диспетчеру».",
    "Телефон диспетчера: " + phone + ". Можно нажать кнопку звонка на сайте.",
    "Call the dispatcher at " + phone + ". You can also use the call button on the site."
  ) };
  if (/(?:відгук|отклик|відповіс|respond|reply).{0,37}(?:оголош|объявл|заявк|listing|request)|комісі|комисси|commission/iu.test(text)) return { text: line(
    "Увійдіть як власник і відкрийте потрібне оголошення на «Дошці оголошень», щоб відгукнутися своєю технікою. За інформацією сайту, платформа не бере комісію з угоди.",
    "Войдите как владелец и откройте нужное объявление на доске, чтобы откликнуться своей техникой. По информации сайта, платформа не берёт комиссию со сделки.",
    "Sign in as an equipment owner and open the request on the listing board to respond with your machine. The site states that the platform does not charge a transaction commission."
  ) };
  if (/(?:змінити|редагув|изменить|редактир|edit|update).{0,35}(?:оголош|объявл|listing)|(?:оголош|объявл|listing).{0,27}(?:змінити|редагув|edit)/iu.test(text)) return { text: line(
    "Увійдіть у кабінет власника, знайдіть свою машину і натисніть «Редагувати». Я не змінюю оголошення з чату.",
    "Войдите в кабинет владельца, найдите свою машину и нажмите «Редактировать». Из чата я объявления не меняю.",
    "Sign in to the owner dashboard, find your machine and choose Edit. I cannot change listings from this chat."
  ) };
  if (/оплат|заплат|аванс|реквізит|реквизит|договір|договор|payment|pay (?:now|by|with)|contract|deposit/iu.test(text)) return { text: line(
    "Я не приймаю оплату, не надаю реквізити й не укладаю договори. Вартість, оплату та документи узгоджує Володимир після заявки.",
    "Я не принимаю оплату, не выдаю реквизиты и не заключаю договоры. Стоимость, оплату и документы согласует Владимир после заявки.",
    "I cannot accept payments, share payment instructions or sign contracts. Confirm price, payment and paperwork with Vladimir after submitting a request."
  ) };
  return null;
}

// Keep unclear requests separate from clearly unrelated ones. Neither should
// erase a draft or force a visitor to register. Match the task, not one noun.
const WORK_WORDS = /ґрунт|грунт|копа|копн|викоп|выкоп|засип|засып|щеб|пісок|піску|песок|песк[ау]|грав[іи]|екскават|экскават|эксковатор|екскаватр|котлован|котлаван|транше|трактор|навантаж|погруз|достав|самоскид|самосвал|кран|бульдоз|каток|грейдер|бурін|бурени|бурит|фундам|фбс|плит|будматеріал|стройматериал|бетон|сніг|снег|дренаж|канав|під[’'ʼ]?їзд|под[ъь]?езд|дорог|демонтаж|знес|снос|знести|вивез|вывез|вивоз|вывоз|ділянк|участок|маніпулятор|манипулятор|гі?дромолот|гидромолот|ущільнен|уплотнен|комунікац|кабел|труб|опалуб|заявк|оренд|аренд|диспетчер|реєстр|регистри|оголошен|користувач|власник|комісі|комисси|оплат[аиу]|реквізит|реквизит|брон[ьюі]|догов[іо]р|\b(?:excavator|construction|contractor|crane|tractor|loader|dumper|dump truck|equipment|backfill|compaction|grade|grading|skid steer|snow|driveway|drainage|trench|pit|concrete|aggregate|gravel|sand|asphalt|demolition|soil|earthworks|foundation|slabs?|quote|dispatcher|bookings?|rent|rental|hire|contract|payments?|listings?|register|request)\b/iu;
const CLEAR_OFFTOPIC = /борщ|рецепт|(?:футбол|матч|чемпионат|чемпіонат)|турист|готел|отел|авіаквит|авиабил|погода|weather|bitcoin|біткоїн|биткоин|фільм|фильм|youtube|ютуб|кросівк|кроссовк|столиц[аяу]|президент|психолог|лікува|лечени|ресторан|доставка їжі|доставка еды|курс валют|гороскоп|вірш|стих(?:и|отворен)|анекдот|жарт|шутк|пісн[яюі]|песн[яюи]|\b(?:recipe|football|hotel|horoscope|poem|song|joke|movie|bitcoin|sneakers|restaurant|medical advice|capital of)\b/iu;
const CREATIVE_OFFTOPIC = /(?:напиши|склади|придумай|розкажи|расскажи|write|compose|tell).{0,28}(?:вірш|стихотвор|анекдот|жарт|шутк|пісн[яюі]|песн[яюи]|\bpoem\b|\bsong\b|\bjoke\b)/iu;
const QUICK_MORE = /^(?:показати ще|show more|ещ[её] вариант|інша задача|друга задача|другая задача|new task|опишу свою задачу)/iu;
const SOCIAL = /^(?:привіт|вітаю|доброго дня|доброго ранку|добрий день|здрасте|здравствуйте|привет|добрый день|доброе утро|hi|hello|hey|дякую|спасибо|thanks|thank you)[!.\s]*$/iu;
const VAGUE = /^(?:треба|потрібно|потрібен|потрібна|нужно|нужен|нужна|хочу|допоможіть|помогите|help(?: me)?|need (?:it|this)|оце|це|таке|это|такое|робота|работа|щось|что-то)(?:\s+(?:таке|це|оце|такое|это|терміново|срочно|щось|на завтра|завтра|мені|мне)){0,4}[!?.\s]*$/iu;
const PRICE_SHORT = /^(?:а\s+)?(?:скільки|сколько|ціна|цена|шо по ціні|ціна питання|поч[еоё]м|how much|price|cost|скока)[?! .]*$/iu;
const AREA_ONLY = /^(?:(?:а\s+)?(?:місто\s+)?(?:в|у|in)\s+)?[\p{L}’'\- ]{3,34}[?! .]*$/iu;
const SHORT_TIME = /^(?:а\s+|і\s+|а на\s+|на\s+|and\s+|how about\s+|for\s+)?(?:сьогодні|завтра|післязавтра|сегодня|послезавтра|today|tomorrow|this weekend|на вихідних|на выходных)[?! .]*$/iu;

export function briefQuestion(kind, lang = "uk") {
  const scripts = {
    outside: [
      "Перепрошую, це поза темою ТехМайданчика. Що вам потрібно: підібрати техніку, замовити роботи чи знайти будматеріали?",
      "Извините, это не по теме ТехМайданчика. Что вам нужно: подобрать технику, заказать работы или найти стройматериалы?",
      "Sorry, that’s outside TechMaydan’s scope. Do you need equipment, construction work or building materials?",
    ],
    clarify: [
      "Підкажіть, яку роботу потрібно зробити або що треба привезти?",
      "Подскажите, какую работу нужно сделать или что привезти?",
      "What work do you need done, or what would you like delivered?",
    ],
    earth: [
      "Вам потрібно привезти ґрунт, вивезти його чи розрівняти на ділянці?",
      "Нужно привезти грунт, вывезти его или разровнять на участке?",
      "Do you need soil delivered, removed or levelled on site?",
    ],
    unit: [
      "Це тонни, кубометри чи штуки?",
      "Это тонны, кубометры или штуки?",
      "Is that in tonnes, cubic metres or individual pieces?",
    ],
  };
  return (scripts[kind] || scripts.clarify)[({uk:0,ru:1,en:2})[lang] ?? 0];
}

export function conversationKind(input, ctx = {}) {
  const text = input.trim().replace(/\s+/g," ");
  const hasContext = Boolean(ctx.text || ctx.types?.length || (ctx.material && ctx.material !== "choose"));
  const matter = WORK_WORDS.test(text);
  if (!text || QUICK_MORE.test(text) || SOCIAL.test(text)) return "normal";
  if (!/[\p{L}\p{N}]/u.test(text)) return "clarify";
  const directJob = /^(?:привіт[,. ]+|hello[,. ]+)?(?:мені\s+|мне\s+)?(?:потріб\p{L}*|треба|нуж\p{L}*|замов\p{L}*|закаж\p{L}*|we need|i need).{0,100}(?:котл|транш|кран|екскават|экскават|бетон|робот|самоскид|щеб|trench|crane|excavator|equipment|concrete)/iu.test(text);
  if (!directJob && (CREATIVE_OFFTOPIC.test(text) || /(?:заброню|заброниру|book|reserve).{0,28}(?:готел|отел|hotel)/iu.test(text))) return "outside";
  if (CLEAR_OFFTOPIC.test(text) && !matter) return "outside";
  if (/^(?:\s*(?:треба|потрібна|нужна|need))?\s*(?:землю|земля|ґрунт|грунт|soil|earth)[?! .]*$/iu.test(text)) return "earth";
  if (/^[0-9]+(?:[.,][0-9]+)?[?! .]*$/.test(text)) return ctx.material && ctx.material !== "choose" ? "unit" : "clarify";
  if (SHORT_TIME.test(text)) return hasContext ? "availability-followup" : "clarify";
  if (VAGUE.test(text) || (!hasContext && PRICE_SHORT.test(text))) return "clarify";
  const place = dispatcherRegion(text);
  if (place && AREA_ONLY.test(text) && (!matter || /^(?:[ву]|in)\s/iu.test(text) || text.replace(/[?! .]+$/u, "").toLowerCase() === place.toLowerCase())) return "clarify";
  return matter || hasContext ? "normal" : "unclear";
}

export function normalizeJobWords(text) {
  return text
    .replace(/(?:^|[^\p{L}])(?<bad>скока|скок)(?=$|[^\p{L}])/giu, (m,bad) => m.slice(0,m.length-bad.length) + "сколько стоит")
    .replace(/екскаватр|эксковатор|ексковатор/giu,"екскаватор")
    .replace(/котлаван/giu,"котлован")
    .replace(/миколаев/giu,"Миколаїв")
    // «фундамент 10 на 12», «котлован 10х8х2»: розміри ділянки без одиниць — це метри.
    .replace(/^(?=.*(?:фундамент|котлован|транше|стяжк|майданчик|площадк|ділянк|участ))(?!.*\d\s*(?:см|мм|cm|mm)).*$/iu, line =>
      line.replace(/(?<![\d.,])(\d{1,2}(?:[.,]\d+)?(?:\s*(?:[xх×*]|на)\s*\d{1,2}(?:[.,]\d+)?){1,2})(?!\s*(?:м|m|[xх×*\d.]|,\d|на\s*\d))/giu, "$1 м"));
}

// A known task can often be clarified without asking for information already given.
export function readyAdvice(text, lang) {
  const standard = jobAdvice(text,lang);
  const tank = text.match(/(\d+(?:[.,]\d+)?)\s*(?:м[³3]|m[³3]|куб(?:ов|ів)?)(?!\p{L})/iu);
  if (standard && tank && /залити.{0,18}бетон|заливк|pour\p{L}*.{0,12}concrete/iu.test(text)) {
    const v = tank[1];
    return { ...standard, reply: ({
      uk: `Об’єм записав: ${v} м³. Якщо міксер не під’їде, диспетчер перевірить можливість подачі бетононасосом. Яка відстань від місця для міксера до опалубки?`,
      ru: `Объём записал: ${v} м³. Если миксер не подъедет, диспетчер проверит возможность подачи бетононасосом. Какое расстояние до опалубки?`,
      en: `I noted ${v} m³. If the mixer cannot reach the pour, the dispatcher can check a concrete pump. How far is the mixer parking point from the formwork?`,
    })[lang] };
  }
  if (standard && /вив[оі]з|вивез|вывоз|вывез|haul away/iu.test(text) && /котлован|транше|знес|знести|снести|демонтаж|пн[іеё]|stump|trench|foundation pit|demoli/iu.test(text) &&
      !/(?:без|не потріб\p{L}*|не нужен)\s+(?:вив[оі]з|вывоз)|no haul/iu.test(text)) {
    return { ...standard, types: [...new Set([...standard.types,"Самоскид"])] };
  }
  return standard;
}
