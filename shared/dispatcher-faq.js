import entries from "./dispatcher-faq-data.js";

export function normalizeFaq(text) {
  return text.normalize("NFKC").toLowerCase().replace(/[’'ʼ]/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const byQuery = new Map(Object.entries(entries).map(([id, {q}]) => [normalizeFaq(q), Number(id)]));
const languages = { uk: 0, ru: 1, en: 2 };

// Narrow matches for paraphrases. Broad requests are left to the existing
// dispatcher; in particular, comparing materials must not create a sales draft.
const variants = [
  [41, /^(?=.*(?:людин|человек|person|people))(?=.*(?:ківш|ковш|гак|крюк|bucket|hook))(?=.*(?:підня|піднім|подня|подним|lift|raise))/iu,
   "Нет. Не поднимайте человека ковшом или на крюке. Для высотной работы требуется предназначенное для людей оборудование и оценка условий.",
   "No. Do not lift a person with a bucket or hook. Use personnel-rated equipment and have the site assessed."],
  [24, /^(?=.*(?:котлован|транше|excavation|trench))(?=.*(?:тріщин|трещин|обвал|crack|collapse))(?=.*(?:край|краю|стінк|стенк|копа|edge|wall|dig))/iu,
   "Остановите работы. Не спускайтесь в выемку и не подводите технику к краю. Работы можно возобновить только после осмотра ответственным специалистом.",
   "Stop work. Keep people out of the excavation and equipment away from the edge. Have the site assessed before work resumes."],
  [22, /^(?=.*(?:котлован|транше|excavation|trench))(?=.*(?:вода|вод[уы]|підтоп|затоп|water|flood))(?=.*(?:на дні|на дне|набрал|прибува|продовж|продолж|flood|water in|continue|keep digging))/iu,
   "Приостановите работы и не спускайтесь в выемку. Ответственный специалист должен оценить устойчивость стенок и согласовать водоотвод.",
   "Stop work and keep people out of the excavation. A competent professional must assess stability and approve a dewatering plan."],
  [38, /^(?=.*(?:кран|crane))(?=.*(?:біля транше|возле транше|у края|біля краю|під л[еэ]п|под л[еэ]п|під краном л[еэ]п|поруч з л[еэ]п|power lines?|near (?:a |the )?(?:trench|excavation)))/iu,
   "Не устанавливайте кран и не начинайте подъём без оценки площадки специалистом. Нужно проверить грунт, препятствия и требования безопасности.",
   "Do not set up or lift until a competent specialist has checked the ground, obstructions and site safety requirements."],
  [21, /^(?=.*(?:викоп|копа|выкоп|excavat|dig))(?=.*(?:сусідн|соседн|neighbou?r|adjacent))(?=.*(?:фундамент|foundation))/iu,
   "Не начинайте копать рядом с соседним фундаментом до оценки инженера. Подбор машины сам по себе не является допуском к работам.",
   "Do not excavate beside the adjacent foundation until an engineer assesses it. Equipment selection is not permission to start."],
  [53, /^(?=.*(?:азбест|асбест|asbestos|стар\p{L}*\s+шифер))(?=.*(?:дроб|лам|лом|знес|снос|crush|break|demoli))/iu,
   "При подозрении на асбест не ломайте, не дробите и не смешивайте материал. Нужны идентификация и специализированный подрядчик.",
   "If asbestos is suspected, do not break, crush or mix it. Have the material identified and handled by a specialist contractor."],
  [51, /^(?=.*(?:розбит|демонт|разби|снос|demolish|break))(?=.*(?:плит|бетон|slab))(?=.*(?:впритул|вплотную|against the (?:house|building)))/iu,
   "Не начинайте демонтаж до осмотра: важны связь плиты с конструкцией, коммуникации и ограничения по вибрации. Плита отдельная или связана с фундаментом?",
   "Have the slab inspected before demolition. The connection to the building, utilities and vibration limits matter. Is it separate from the foundation?"],
  [34, /^(?=.*(?:кран|crane))(?=.*(?:піднім|подним|lift))(?=.*\d\s*(?:тон|т(?!\p{L})|tons?\b|tonnes?\b))(?=.*\d\s*(?:м(?!\p{L})|метр|m\b|met(?:re|er)))/iu,
   "По номиналу крана это не определить. Нужны масса груза вместе с оснасткой, рабочий вылет, высота, конфигурация и условия установки. Вес груза подтверждён?",
   "The crane’s nominal capacity is not enough. Check the load and rigging weight, working radius, height, configuration and setup against the specific load chart. Is the load weight confirmed?"],
  [35, /(?:що таке|что такое|what (?:is|does)).{0,40}(?:виліт|вылет|working radius|lifting radius)/iu,
   "Рабочий вылет — горизонтальное расстояние от оси вращения крана до вертикали груза, а не длина стрелы. Какой максимальный вылет по пути груза?",
   "Working radius is the horizontal distance from the crane’s rotation axis to the load line, not the boom length. What is the largest radius along the lift path?"],
  [39, /(?:не знаю|невідом|не відома|unknown|don.t know).{0,24}(?:ваг|вес|weight).{0,36}(?:на око|на глаз|підня|подня|lift|guess)/iu,
   "Не поднимайте груз с неизвестной массой. Нужны паспорт, накладная или результат взвешивания; оснастку тоже учитывают.",
   "Do not lift until the load weight is confirmed. Confirm the weight from documentation or weighing, and include the rigging."],
  [36, /^(?=.*(?:кран|crane))(?=.*(?:маніпулятор|манипулятор|truck.mounted))(?=.*(?:чи|или|краще|лучше|compare|better|versus|difference))/iu,
   "Манипулятор обычно выбирают для доставки и разгрузки одной машиной. Для монтажа на большом вылете может понадобиться отдельный кран. Нужно сложить плиты или смонтировать их?",
   "A truck-mounted crane can deliver and unload in one trip. Installation at a longer radius may need a separate crane. Is this unloading or installation?"],
  [1, /^(?=.*(?:колісн|колесн|колёсн|wheeled))(?=.*(?:гусенич|tracked|crawler))(?=.*(?:екскават|экскават|excavator))/iu,
   "Колёсный удобен для переездов по твёрдому покрытию. Гусеничный чаще рассматривают для больших земляных работ и слабого грунта, но площадку нужно оценить. Какой грунт и подъезд?",
   "A wheeled excavator suits moves between points on firm surfaces. A tracked excavator is often considered for major earthworks or softer ground, subject to a site check. What are the ground and access conditions?"],
  [2, /^(?=.*(?:ворота|проїзд|заїзд|gate|access))(?=.*(?:пройд|проліз|вліз|пролез|fit|narrow))(?=.*\d\s*(?:(?:[.,]\d+)\s*)?(?:м|см|m|cm)(?![a-zа-яіїє\d]))/iu,
   "Сверьте чистый проём в самом узком месте с паспортной шириной и высотой машины; за воротами нужно место для поворота. Что предстоит сделать на участке?",
   "Compare the narrowest clear opening with the machine’s transport width and height, and check turning space. What work is needed inside?"],
  [26, /^(?=.*(?:скільки|сколько|how many))(?=.*(?:рейс|ходок|trips?|loads?))(?=.*(?:земл|ґрунт|грунт|soil|spoil))/iu,
   "Нужен объём после рыхления и допустимая загрузка машины по массе и вместимости. Грунт уже в куче или его ещё предстоит выкопать?",
   "Trip count needs the loose volume and the truck’s allowed load by mass and capacity. Is the soil stockpiled or still in place?"],
  [28, /^(?=.*\d\s*[-–]?\s*(?:тон|т(?!\p{L})|tons?|tonnes?))(?=.*(?:куб|м[³3]|m[³3]|cubic))(?=.*(?:самос|тонк|truck|payload|повез|вліз|влез))/iu,
   "Тонны и кубометры не взаимозаменяемы. Проверьте вместимость кузова, допустимую массу и фактическую плотность груза. Что везём?",
   "Tonnes and cubic metres are not interchangeable. Check body volume, legal payload and actual material density. What are you hauling?"],
  [27, /^(?=.*(?:тонн|tonnes?|tons?))(?=.*(?:куб|cubic))(?=.*(?:різниц|разниц|відрізн|отлич|difference|перевес|перевест|convert|перерах))/iu,
   "Тонна — это масса, кубометр — объём. Для перевода нужна фактическая насыпная плотность. Какой материал вы считаете?",
   "A tonne is mass; a cubic metre is volume. Conversion needs the material’s actual bulk density. What material are you estimating?"],
  [43, /^(?=.*(?:бульдозер|bulldozer))(?=.*(?:грейдер|grader))(?=.*(?:чи|или|або|кращ|лучш|better|versus|difference))/iu,
   "Бульдозер распределяет и срезает грунт грубо, грейдер точнее формирует профиль дороги. Что нужно: выровнять участок или сформировать профиль дороги?",
   "A dozer is for rough spreading and cutting; a grader shapes road profiles more precisely. Is this site leveling or a road profile?"],
  [45, /^(?=.*(?:каток|катка|roller))(?=.*(?:проход|прох[іо]д|passes))(?=.*(?:скільки|сколько|how many))/iu,
   "Универсального числа проходов нет: влияют материал, влажность, слой, машина и требуемая плотность. Есть заданная плотность по проекту?",
   "There is no universal pass count. Material, moisture, layer, equipment and specified density matter. Is there a density target in the design?"],
  [49, /^(?=.*(?:г[іи]дромолот|breaker))(?=.*(?:дробарк|дробилк|crusher))(?=.*(?:чи|или|або|різниц|разниц|відрізн|отлич|better|difference|versus))/iu,
   "Гидромолот разбивает конструкцию на куски, а дробилка измельчает подготовленные куски. Бетон ещё в конструкции или уже сложен в кучу?",
   "A breaker breaks up the structure; a crusher reduces prepared pieces to smaller material. Is the concrete still in place or already stockpiled?"],
  [58, /^(?=.*(?:дорожн\p{L}*\s+плит|road slab))(?=.*(?:перекрит|перекрыт|floor slab))(?=.*(?:те саме|то же|заміни|замен|різниц|отлич|difference|same|substitut))/iu,
   "Это разные изделия по назначению и расчётным нагрузкам. Не заменяйте одно другим без согласования проектировщика. Плита нужна для проезда или перекрытия?",
   "They are different products with different intended loads. Do not substitute without design approval. Is this for a road or a floor structure?"],
  [67, /^(?=.*(?:залишив|оставил|submitte[d]?|sent))(?=.*(?:заявк|request))(?=.*(?:брон|book|reserved))/iu,
   "Нет. Отправленная заявка ещё не бронь. Машина закрепляется только после отдельного подтверждения.",
   "No. Submitting a request does not reserve equipment. Wait for a separate booking confirmation."],
];

export function technicalFaq(text, language = "uk") {
  const query = normalizeFaq(text);
  if (!query) return null;
  const exact = byQuery.get(query);
  // Match hazards even when the customer combines them with a pricing question.
  const variant = variants.find(([id, re]) => entries[id].urgent && re.test(text))
    || variants.find(([id, re]) => (!exact || id === exact) && re.test(text));
  const id = variant?.[0] ?? exact;
  if (!id) return null;
  const entry = entries[id];
  const choice = languages[language] ?? 0;
  const answer = choice === 0 || exact === id ? entry.a : variant?.[choice + 1];
  return answer ? { id, text: answer, urgent: !!entry.urgent } : null;
}
