// Повзунок «Було / стало». Поки немає власних пар фото — показуємо намальовану схему й так і підписуємо.
import React, { useState } from "react";
import { BEFORE_AFTER } from "../shared/works-data.js";
import "./beforeAfter.css";

const UI = {
  uk: { title: "Було — стало", lead: "Потягніть повзунок: так змінюється ділянка після демонтажу й планування.", before: "Було", after: "Стало", range: "Порівняння до і після робіт", demo: "Намальована схема для прикладу. Фото з наших об’єктів додамо незабаром.", alt: "до робіт", alt2: "після робіт" },
  ru: { title: "Было — стало", lead: "Потяните ползунок: так меняется участок после демонтажа и планировки.", before: "Было", after: "Стало", range: "Сравнение до и после работ", demo: "Нарисованная схема для примера. Фото с наших объектов добавим скоро.", alt: "до работ", alt2: "после работ" },
  en: { title: "Before and after", lead: "Drag the slider to see how a plot changes after demolition and grading.", before: "Before", after: "After", range: "Compare before and after", demo: "A drawn example. Photos from our own sites are coming soon.", alt: "before the work", alt2: "after the work" },
};

const Sky = () => (
  <>
    <rect width="1000" height="520" fill="#dfe8f2" />
    <circle cx="820" cy="95" r="42" fill="#ffd668" />
    <path d="M0 300 160 235 330 285 520 220 720 280 880 240 1000 275V360H0Z" fill="#bccbd9" />
  </>
);
const Weed = ({ x, y, s = 1 }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 0C-4-18-14-26-22-30M0 0C-2-24-4-36-2-48M0 0C6-18 14-26 24-28M0 0C10-10 22-12 32-10M0 0C-10-8-22-10-30-6" fill="none" stroke="#5f7a35" strokeWidth="5" strokeLinecap="round" />
);
const Before = () => (
  <svg viewBox="0 0 1000 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <Sky />
    <path d="M0 345C90 300 150 362 240 338S400 372 500 345 650 300 740 345 900 372 1000 325V520H0Z" fill="#8a6a47" />
    <path d="M0 420C120 385 210 440 330 412S560 450 690 415 890 440 1000 405V520H0Z" fill="#74573a" />
    <g>
      <path d="M345 215h290v150H345Z" fill="#b9a48c" />
      <path d="M320 222 470 140l110 48 18-22 62 62-16 10-60-40-110 34-138 14Z" fill="#7b4a36" />
      <path d="M385 262h52v58h-52Z" fill="#3d3a38" /><path d="M510 250h64v115h-64Z" fill="#51453b" />
      <path d="m345 300 38 18-14 24 26 23M635 240l-34 32 18 30-22 26" fill="none" stroke="#7c6a57" strokeWidth="5" />
    </g>
    <g fill="#a7a9ab" stroke="#7f8285" strokeWidth="3">
      <path d="m660 398 48-40 52 14 10 32-46 14Z" /><path d="m742 412 30-44 58 6 22 38-54 14Z" /><path d="m612 420 34-26 42 16-10 26-44 6Z" />
    </g>
    <path d="m700 372 26-46m44 48 20-52" stroke="#8c4b2c" strokeWidth="5" strokeLinecap="round" />
    <Weed x={90} y={390} s={1.4} /><Weed x={185} y={440} s={1.7} /><Weed x={285} y={385} /><Weed x={905} y={395} s={1.5} /><Weed x={520} y={475} s={1.5} /><Weed x={840} y={480} s={1.8} /><Weed x={330} y={490} s={1.3} />
  </svg>
);
const After = () => (
  <svg viewBox="0 0 1000 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <Sky />
    <path d="M0 340H1000V520H0Z" fill="#c9a676" />
    <path d="M0 340H1000V352H0Z" fill="#ddbf92" />
    <path d="M0 520 330 352h110L250 520Z" fill="#a9adb3" /><path d="M118 520 384 352h12L144 520Z" fill="#c5c9ce" />
    <path d="M520 385h340l70 95H470Z" fill="#8d6a43" /><path d="M548 400h286l46 66H512Z" fill="#6d4f31" /><path d="M512 466h368l8 14H470Z" fill="#a37d52" />
    <g stroke="#f2f2ee" strokeWidth="5"><path d="M505 385v-40M875 385v-40M455 482v-46M946 482v-46" stroke="#e66b2e" /><path d="M505 352h370M455 444h491M505 352l-50 92M875 352l71 92" strokeWidth="2.5" /></g>
    <g transform="translate(610 218)">
      <path d="M0 96h118a16 16 0 0 1 0 32H0a16 16 0 0 1 0-32Z" fill="#2c3036" /><path d="M10 56h112v36H10Z" fill="#ffb515" /><path d="M62 8h48l10 48H62Z" fill="#ffc83d" /><path d="M70 16h34l7 34H70Z" fill="#53687a" />
      <path d="M24 60-64-18l-62 58" fill="none" stroke="#f0a30a" strokeWidth="17" strokeLinejoin="round" /><path d="m-140 34 34 8-6 34-40 6Z" fill="#2c3036" />
    </g>
  </svg>
);

function Pair({ item, ui }) {
  const [pos, setPos] = useState(50);
  return (
    <figure className="ba-item">
      <div className="ba-frame" style={{ "--ba": `${pos}%` }}>
        <div className="ba-layer">{item ? <img src={item.after} alt={`${item.caption}: ${ui.alt2}`} loading="lazy" /> : <After />}</div>
        <div className="ba-layer ba-top">{item ? <img src={item.before} alt={`${item.caption}: ${ui.alt}`} loading="lazy" /> : <Before />}</div>
        <span className="ba-tag ba-l" aria-hidden="true">{ui.before}</span>
        <span className="ba-tag ba-r" aria-hidden="true">{ui.after}</span>
        <span className="ba-line" aria-hidden="true"><i>‹ ›</i></span>
        <input type="range" min="0" max="100" value={pos} aria-label={ui.range} onChange={(e) => setPos(Number(e.target.value))} />
      </div>
      <figcaption>{item ? item.caption : ui.demo}</figcaption>
    </figure>
  );
}

export function BeforeAfter({ lang }) {
  const ui = UI[lang] || UI.uk;
  return (
    <section className="ba" data-scene aria-labelledby="ba-title">
      <h2 id="ba-title" className="ba-title">{ui.title}</h2>
      <p className="ba-lead">{ui.lead}</p>
      {BEFORE_AFTER.length ? BEFORE_AFTER.map((item) => <Pair key={item.before} item={item} ui={ui} />) : <Pair ui={ui} />}
    </section>
  );
}
