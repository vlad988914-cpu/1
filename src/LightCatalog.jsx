import React from "react";
import { GROUPS } from "../shared/models-data.js";

const CARDS = [
  ["Екскаватор", "excavator", "Екскаватори", "Экскаваторы", "Excavators"],
  ["Самоскид", "dump-truck", "Самоскиди", "Самосвалы", "Dump trucks"],
  ["Навантажувач", "loader", "Навантажувачі", "Погрузчики", "Loaders"],
  ["Бульдозер", "bulldozer", "Бульдозери", "Бульдозеры", "Bulldozers"],
].map(([type, image, ...names]) => ({ slug: GROUPS.find(g => g.type === type)?.slug, image, names }));
const COPY = {
  uk: ["Каталог", "Техніка за категоріями", "Оберіть категорію, щоб подивитися моделі та характеристики.", "Переглянути моделі", "Усі категорії"],
  ru: ["Каталог", "Техника по категориям", "Выберите категорию, чтобы посмотреть модели и характеристики.", "Смотреть модели", "Все категории"],
  en: ["Catalog", "Equipment by category", "Choose a category to see models and specifications.", "View models", "All categories"],
};
export default function LightCatalog({ lang }) {
  const [tag, title, description, view, all] = COPY[lang] || COPY.uk;
  const index = lang === "en" ? 2 : lang === "ru" ? 1 : 0;
  return (
    <section className="light-catalog" aria-labelledby="light-catalog-title">
      <div className="light-catalog-intro">
        <span>{tag}</span>
        <h2 id="light-catalog-title">{title}</h2>
        <p>{description}</p>
      </div>
      <div className="light-catalog-grid">
        {CARDS.map(({ slug, image, names }) => (
          <a className="light-cat-tile" key={image} href={slug ? `/katalog/${slug}/` : "/katalog/"}>
            <img src={`/cat/${image}.jpg`} alt="" width="360" height="216" decoding="async" loading="lazy" />
            <div><h3>{names[index]}</h3><span>{view} <b aria-hidden="true">→</b></span></div>
          </a>
        ))}
      </div>
      <a className="light-catalog-all" href="/katalog/">{all} <span aria-hidden="true">→</span></a>
    </section>
  );
}
