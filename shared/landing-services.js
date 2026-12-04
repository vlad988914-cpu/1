// Послуги посадкової сторінки екскаватора: спільний список для сторінки та форми заявки.
// type — внутрішній тип техніки (має бути в TYPES і в таблиці equipment_types).
export const LANDING_PAGE = "ekskavator-mykolaiv";
export const SERVICES = [
  { key: "earth", name: "Земляні роботи", type: "Екскаватор", text: "Котловани, траншеї, планування ділянки екскаватором з оператором." },
  { key: "haul", name: "Вивезення ґрунту", type: "Самоскид", text: "Завантаження та вивезення ґрунту самоскидом. Обсяг і відстань уточнює диспетчер." },
  { key: "crush", name: "Дроблення бетону", type: "Екскаватор", text: "Дроблення на об’єкті. Вивезення залишків — окремо, за погодженням." },
  { key: "lift", name: "Кран та маніпулятор", type: "Кран", text: "Вантажні та монтажні роботи, доставка й розвантаження матеріалів." },
  { key: "mini", name: "Мініекскаватор для тісних ділянок", type: "Міні-екскаватор", text: "Траншеї у дворах і там, де великій машині не заїхати." },
  { key: "tractor", name: "Трактор і навантажувач", type: "Навантажувач", text: "Навантаження, переміщення матеріалів, прибирання ділянки." },
];
export const UNSURE = { key: "unsure", name: "Не знаю, підберіть техніку", type: "Екскаватор" };

const ATTRIBUTION = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "gclid", "gbraid", "wbraid"];

// Коментар заявки (база обрізає до 500 символів). Мітки реклами додаються лише цілими й лише якщо вміщаються.
export function buildComment({ services, place, task, volume }, source = {}) {
  let text = [
    services.length ? `Послуги: ${services.join(", ")}` : "",
    `Об’єкт: ${place}`,
    task,
    volume ? `Обсяг: ${volume}` : "",
  ].filter(Boolean).join("\n").slice(0, 500);
  let first = true;
  for (const key of ATTRIBUTION) {
    if (!source[key]) continue;
    const part = `${first ? "\nДжерело: " : "; "}${key}=${source[key]}`;
    if (text.length + part.length > 500) continue;
    text += part;
    first = false;
  }
  return text;
}
