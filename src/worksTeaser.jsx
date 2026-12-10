// Блок на головній, що веде на сторінку «Наші роботи» (/roboty/ — окрема статична SEO-сторінка).
import React from "react";
import { WORKS, MEDIA } from "../shared/works-data.js";
import "./worksTeaser.css";

const UI = {
  uk: { label: "НАШІ РОБОТИ", title: "Техніка в роботі: фото, відео та відгуки", lead: "Подивіться, як працюють екскаватор, маніпулятор, трактор і дробарка, та оберіть потрібний вид робіт.", all: "Дивитися всі роботи", rev: "Відгуки клієнтів", soon: "Оберіть вид робіт: що вміє техніка та як її замовити. Фото й відео з об’єктів додамо незабаром." },
  ru: { label: "НАШИ РАБОТЫ", title: "Техника в работе: фото, видео и отзывы", lead: "Посмотрите, как работают экскаватор, манипулятор, трактор и дробилка, и выберите нужный вид работ.", all: "Смотреть все работы", rev: "Отзывы клиентов", soon: "Выберите вид работ: что умеет техника и как её заказать. Фото и видео с объектов добавим скоро." },
  en: { label: "OUR WORK", title: "Machines at work: photos, videos and reviews", lead: "See the excavator, loader crane, tractor and crusher in action and pick the job you need.", all: "See all our work", rev: "Client reviews", soon: "Pick a job type to see what the machine does and how to order it. Site photos and videos are coming soon." },
};

export const worksLabel = (lang) => (UI[lang] || UI.uk).label;

export function WorksTeaser({ lang }) {
  const ui = UI[lang] || UI.uk;
  return (
    <section id="nashi-roboty" className="wt" data-scene aria-labelledby="wt-title">
      <h2 id="wt-title" className="wt-title">{ui.title}</h2>
      <p className="wt-lead">{MEDIA.length ? ui.lead : ui.soon}</p>
      <ul className="wt-grid">
        {WORKS.map((w, i) => (
          <li key={w.slug}>
            <a href={`/roboty/#${w.slug}`}>
              <small aria-hidden="true">{String(i + 1).padStart(2, "0")}</small>
              <span>{(lang === "ru" && w.ru) || (lang === "en" && w.en) || w.name}</span>
              <i aria-hidden="true">→</i>
            </a>
          </li>
        ))}
        <li>
          <a href="/roboty/#vidhuky">
            <small aria-hidden="true">★</small>
            <span>{ui.rev}</span>
            <i aria-hidden="true">→</i>
          </a>
        </li>
      </ul>
      <a className="wt-all" href="/roboty/">{ui.all} <span aria-hidden="true">→</span></a>
    </section>
  );
}
