// Indexes correspond to the labelled WORK_BY_MACHINE choices in the form.
// Only infer an unambiguous task, never infer it from the machine alone.
const jobs = {
  "Екскаватор": [/котлован|транше|trench|\bpit\b/u, /плануван|планиров|рівняти ділян|ровнять участ|grading/u, /(?:завантаж|погруз|load).{0,16}(?:ґрунт|грунт|soil)/u],
  "Міні-екскаватор": [/обмежен|стеснен|вузьк|тесн|tight space/u, /транше|trench/u],
  "Кран": [/підн(яти|ім)|підйом|подня|подъ[её]м|lift/u, /монтаж|встановити плити|установить плит|install/u, /розвантаж|разгруз|unload/u],
  "Маніпулятор": [/розвантаж|разгруз|unload/u, /перевез.{0,20}техн|equipment transport/u, /завантаж|погруз|\bload/u],
  "Самоскид": [/(?:ґрунт|грунт|soil)/u,/піск|пісок|пес[ко]|щеб|sand|gravel/u,/смітт|мусор|debris/u],
  "Автовишка": [/монтаж|install/u,/дерев|tree/u],
  "Гідромолот": [/дроб|бетон|concrete/u,/фундамент|foundation/u],
  "Навантажувач": [/завантаж|погруз|\bload/u,/переміщ|перемещ|moving/u],
  "Бульдозер": [/планув|планир|рівня|ровня|grading/u,/розчист|расчист|clear/u],
  "Грейдер": [/профіл|профил|дорог|road/u,/основ|base/u],
  "Каток": [/ґрунт|грунт|soil/u,/асфальт|asphalt/u],
};

export function inferWork(type, description = "") {
  const text = description.toLowerCase();
  const list = jobs[type] || [];
  const hits = list.flatMap((rule, i) => rule.test(text) ? [i] : []);
  return hits.length === 1 ? type + "-" + hits[0] : "";
}

// Remove chat-only clauses, keeping dimensions, the requested date and distance.
export function cleanTask(raw = "") {
  return String(raw ?? "")
    .replace(/(?:скільки коштує|сколько стоит|яка (?:ціна|вартість)|какая цена|how much(?: does it cost)?|what is the price)[?:, ]*/giu, "")
    .replace(/(?:дайте|зробіть|сделайте|можна|можно|give me)?\s*(?:знижк[ауи]|скидк[ауи]|discount)\s*(?:на |в )?(?:\d+(?:[.,]\d+)?\s*%)?/giu, "")
    .replace(/(?:^|[?!.,]\s*|\s+)(?:і |и |and )?(?:підтвердіть|підтвердьте|подтвердите|confirm)(?:\s+(?:бронь|бронювання|заказ))?/giu, " ")
    .replace(/(?:^|[.!?]\s*)(?:дякую|спасибо|добрий день|добрый день|вітаю|здравствуйте|привіт|привет|hello|thanks|нова задача|новая задача|new task|створити заявку|оформить заявку|оформити заявку)(?=[.,!?\s]|$)[.,!? ]*/giu, " ")
    .replace(/\s+/g, " ").replace(/^[,.:;!?\s]+|[,;!?\s]+$/g, "").trim();
}

export const briefHeader = "AI · На погодження";
export function requestBrief({ type, region, address, task }, work) {
  // The phone is transmitted separately. Never include it in the public description.
  return [
    "Техніка: " + (type || "уточнити"),
    "Роботи: " + (work || "уточнити"),
    "Об’єкт: " + [region === "Інше" ? "" : region, address.trim()].filter(Boolean).join(", "),
    "Завдання: " + task.trim(),
  ].join("\n");
}
