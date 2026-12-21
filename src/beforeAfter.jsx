// Повзунок «Було / стало». Блок з’являється, щойно в BEFORE_AFTER є хоча б одна пара власних фото.
import React, { useState } from "react";
import { BEFORE_AFTER } from "../shared/works-data.js";
import "./beforeAfter.css";

const UI = {
  uk: { title: "Було — стало", lead: "Потягніть повзунок: так змінюється ділянка після демонтажу й планування.", before: "Було", after: "Стало", range: "Порівняння до і після робіт", alt: "до робіт", alt2: "після робіт" },
  ru: { title: "Было — стало", lead: "Потяните ползунок: так меняется участок после демонтажа и планировки.", before: "Было", after: "Стало", range: "Сравнение до и после работ", alt: "до работ", alt2: "после работ" },
  en: { title: "Before and after", lead: "Drag the slider to see how a plot changes after demolition and grading.", before: "Before", after: "After", range: "Compare before and after", alt: "before the work", alt2: "after the work" },
};

function Pair({ item, ui }) {
  const [pos, setPos] = useState(50);
  return (
    <figure className="ba-item">
      <div className="ba-frame" style={{ "--ba": `${pos}%` }}>
        <div className="ba-layer"><img src={item.after} alt={`${item.caption}: ${ui.alt2}`} loading="lazy" /></div>
        <div className="ba-layer ba-top"><img src={item.before} alt={`${item.caption}: ${ui.alt}`} loading="lazy" /></div>
        <span className="ba-tag ba-l" aria-hidden="true">{ui.before}</span>
        <span className="ba-tag ba-r" aria-hidden="true">{ui.after}</span>
        <span className="ba-line" aria-hidden="true"><i>‹ ›</i></span>
        <input type="range" min="0" max="100" value={pos} aria-label={ui.range} onChange={(e) => setPos(Number(e.target.value))} />
      </div>
      <figcaption>{item.caption}</figcaption>
    </figure>
  );
}

export function BeforeAfter({ lang }) {
  if (!BEFORE_AFTER.length) return null;
  const ui = UI[lang] || UI.uk;
  return (
    <section className="ba" data-scene aria-labelledby="ba-title">
      <h2 id="ba-title" className="ba-title">{ui.title}</h2>
      <p className="ba-lead">{ui.lead}</p>
      {BEFORE_AFTER.map((item) => <Pair key={item.before} item={item} ui={ui} />)}
    </section>
  );
}
