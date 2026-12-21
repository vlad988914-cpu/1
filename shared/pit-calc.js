// Орієнтовний розрахунок котловану/траншеї: прямі стінки, без укосів.
// swell — розпушення після виймання, density — т/м³ у природному заляганні (усереднено).
export const SOILS = [
  { id: "sand", swell: 1.12, density: 1.6, name: { uk: "Пісок", ru: "Песок", en: "Sand" } },
  { id: "loam", swell: 1.25, density: 1.7, name: { uk: "Суглинок", ru: "Суглинок", en: "Loam" } },
  { id: "clay", swell: 1.3, density: 1.8, name: { uk: "Глина", ru: "Глина", en: "Clay" } },
];
// Рейс обмежує те, що закінчиться раніше: кузов чи вантажопідйомність.
export const TRUCKS = [
  { t: 10, m3: 7 },
  { t: 20, m3: 14 },
  { t: 25, m3: 18 },
];

export const parseSize = (value) => {
  const text = String(value ?? "").trim().replace(",", ".");
  const n = /^\d+(?:\.\d+)?$/.test(text) ? Number(text) : NaN;
  return n > 0 && n <= 1000 ? n : null;
};

export function pitEstimate({ length, width, depth, soil = "loam", truck = 20 }) {
  const [l, w, d] = [length, width, depth].map(parseSize);
  const s = SOILS.find((x) => x.id === soil);
  const tr = TRUCKS.find((x) => x.t === Number(truck));
  if (!l || !w || !d || !s || !tr) return null;
  const volume = l * w * d;
  const loose = volume * s.swell;
  const mass = volume * s.density;
  const trips = Math.ceil(Number(Math.max(loose / tr.m3, mass / tr.t).toFixed(6)));
  const round = (n) => (n < 10 ? Math.round(n * 10) / 10 : Math.round(n));
  return { l, w, d, volume: round(volume), loose: round(loose), mass: round(mass), trips, truck: tr.t, soil: s };
}

// Опис для диспетчера — завжди українською.
export const pitNote = (r, haul) =>
  `Котлован ${r.l} × ${r.w} × ${r.d} м, ≈ ${r.volume} м³ (${r.soil.name.uk.toLowerCase()}).` +
  (haul ? ` Вивіз ґрунту: ≈ ${r.loose} м³, рейсів по ${r.truck} т: ≈ ${r.trips}.` : " Без вивозу ґрунту.");
