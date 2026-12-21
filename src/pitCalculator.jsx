// Калькулятор котловану на головній: розміри → кубометри й рейси → заявка з готовим описом.
import React, { useState } from "react";
import { SOILS, TRUCKS, pitEstimate, pitNote } from "../shared/pit-calc.js";
import "./pitCalculator.css";

const UI = {
  uk: { title: "Порахуйте котлован", lead: "Введіть розміри — побачите обсяг ґрунту й кількість рейсів.", length: "Довжина, м", width: "Ширина, м", depth: "Глибина, м", soil: "Ґрунт", truck: "Самоскид", ton: "т", haul: "Потрібен вивіз ґрунту", volume: "об’єм котловану", loose: "ґрунту до вивозу", trips: "кількість рейсів", empty: "Вкажіть усі три розміри, від 0 до 1000 м.", note: "Розрахунок орієнтовний: прямі стінки, без укосів, середня густина ґрунту. Точний обсяг і ціну підтвердить диспетчер.", cta: "Залишити заявку з цими розмірами" },
  ru: { title: "Посчитайте котлован", lead: "Введите размеры — увидите объём грунта и количество рейсов.", length: "Длина, м", width: "Ширина, м", depth: "Глубина, м", soil: "Грунт", truck: "Самосвал", ton: "т", haul: "Нужен вывоз грунта", volume: "объём котлована", loose: "грунта к вывозу", trips: "количество рейсов", empty: "Укажите все три размера, от 0 до 1000 м.", note: "Расчёт ориентировочный: прямые стенки, без откосов, средняя плотность грунта. Точный объём и цену подтвердит диспетчер.", cta: "Оставить заявку с этими размерами" },
  en: { title: "Estimate your pit", lead: "Enter the dimensions to see the soil volume and truck trips.", length: "Length, m", width: "Width, m", depth: "Depth, m", soil: "Soil", truck: "Dump truck", ton: "t", haul: "Haul the soil away", volume: "pit volume", loose: "loose soil to haul", trips: "truck trips", empty: "Enter all three dimensions, 0 to 1000 m.", note: "A rough estimate: vertical walls, no slopes, average soil density. The dispatcher will confirm the exact volume and price.", cta: "Send a request with these dimensions" },
};

// довге число зменшуємо, щоб воно не вилазило за коло
const fit = (text) => ({ "--len": text.length });

export function PitCalculator({ lang, onOrder }) {
  const ui = UI[lang] || UI.uk;
  const [f, setF] = useState({ length: "10", width: "8", depth: "2", soil: "loam", truck: "20" });
  const [haul, setHaul] = useState(true);
  const set = (key) => (e) => { const value = e.target.value; setF((cur) => ({ ...cur, [key]: value })); };
  const r = pitEstimate(f);
  const num = (n) => n.toLocaleString(lang === "en" ? "en-GB" : "uk-UA");
  return (
    <section id="kalkulyator" className="pc" data-scene aria-labelledby="pc-title">
      <div className="pc-card">
        <div className="pc-form">
          <h2 id="pc-title" className="pc-title">{ui.title}</h2>
          <p className="pc-lead">{ui.lead}</p>
          <div className="pc-row pc-sizes">
            {["length", "width", "depth"].map((key) => (
              <label key={key}><span>{ui[key]}</span>
                <input type="text" inputMode="decimal" maxLength={7} value={f[key]} onChange={set(key)} />
              </label>
            ))}
          </div>
          <div className="pc-row pc-opts">
            <label><span>{ui.soil}</span>
              <select value={f.soil} onChange={set("soil")}>{SOILS.map((s) => <option key={s.id} value={s.id}>{s.name[lang] || s.name.uk}</option>)}</select>
            </label>
            <label><span>{ui.truck}</span>
              <select value={f.truck} onChange={set("truck")} disabled={!haul}>{TRUCKS.map((x) => <option key={x.t} value={x.t}>{x.t} {ui.ton}</option>)}</select>
            </label>
          </div>
          <label className="pc-check"><input type="checkbox" checked={haul} onChange={(e) => setHaul(e.target.checked)} /><span>{ui.haul}</span></label>
        </div>
        <div className="pc-result">
          <div aria-live="polite">
            {r ? (
              <dl>
                <div className="pc-main"><dd style={fit(num(r.volume))}><i key={r.volume} className="pc-glow" aria-hidden="true" />{num(r.volume)} <small>м³</small></dd><dt>{ui.volume}</dt></div>
                {haul && <div><dd style={fit(num(r.loose))}>≈ {num(r.loose)} <small>м³</small></dd><dt>{ui.loose}</dt></div>}
                {haul && <div><dd style={fit(num(r.trips))}>≈ {num(r.trips)}</dd><dt>{ui.trips}</dt></div>}
              </dl>
            ) : <p className="pc-empty">{ui.empty}</p>}
          </div>
          <button type="button" className="pc-cta" disabled={!r} onClick={() => onOrder(pitNote(r, haul))}>{ui.cta}</button>
          <p className="pc-note">{ui.note}</p>
        </div>
      </div>
    </section>
  );
}
