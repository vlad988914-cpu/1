// Посадкова сторінка /orenda/ekskavator-mykolaiv/.
// Фото й кейси додаються тут і ЛИШЕ справжні, з наших об’єктів.
import { SERVICES, UNSURE, LANDING_PAGE } from "../shared/landing-services.js";

const HERO_PHOTO = null; // { src: "/service/….jpg", alt: "…", width: 1600, height: 900 }
const CASES = [null, null]; // { title, task, machines, volume, term, before: "/…", after: "/…" }

export const landingCss = `.lead{font-size:18px}.hero img{width:100%;height:auto;border-radius:20px;margin-top:18px}
.acts{display:flex;gap:10px;flex-wrap:wrap;margin:20px 0}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px;padding:0;list-style:none}.cards li{margin:0;display:flex}
.cards a{display:flex;flex-direction:column;gap:6px;width:100%;padding:18px;border:1px solid rgba(255,170,90,.42);border-radius:18px;text-decoration:none;background:rgba(22,12,8,.8);color:#FFF1E3}
.cards a:hover{border-color:#FFB81C}.cards b{color:#fff;font-size:17px}.cards i{font-style:normal;color:#FFB81C;font-weight:800;margin-top:auto}
.steps li{margin:14px 0}.case{border:1px dashed rgba(255,170,90,.55);border-radius:18px;padding:16px 20px;margin:12px 0}.case img{width:48%;height:auto;border-radius:12px;margin-right:2%}
.bar{display:none}
@media(max-width:700px){.bar{display:flex;gap:8px;position:fixed;left:0;right:0;bottom:0;z-index:30;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:rgba(12,8,7,.94);border-top:1px solid rgba(255,160,90,.35)}.bar .btn{flex:1;padding:14px 8px}body{padding-bottom:calc(80px + env(safe-area-inset-bottom))}header .btn{display:none}}`;

export function landing({ esc, rentRequest, phone, faqHtml, faq }) {
  const request = (services) => rentRequest({ type: "Екскаватор", city: "Миколаїв", page: LANDING_PAGE, services });
  const requestHref = request();
  const actions = `<p class="acts"><a class="btn" href="${esc(requestHref)}">Розрахувати вартість</a> <a class="btn o" href="tel:${phone}">Подзвонити</a></p>`;
  const hero = HERO_PHOTO ? `<div class="hero"><img src="${HERO_PHOTO.src}" alt="${esc(HERO_PHOTO.alt)}" width="${HERO_PHOTO.width}" height="${HERO_PHOTO.height}" fetchpriority="high"></div>` : "";
  const card = (s) => `<li><a href="${esc(request(s.key))}"><b>${esc(s.name)}</b><span>${esc(s.text)}</span><i>Додати в заявку →</i></a></li>`;
  const caseCard = (c, n) => c
    ? `<div class="case"><h3>${esc(c.title)}</h3><p>Задача: ${esc(c.task)}<br>Техніка: ${esc(c.machines)}<br>Обсяг: ${esc(c.volume)}<br>Термін: ${esc(c.term)}</p><img src="${c.before}" alt="До робіт" loading="lazy"><img src="${c.after}" alt="Після робіт" loading="lazy"></div>`
    : `<div class="case"><h3>Приклад об’єкта ${n}</h3><p>Задача, техніка, обсяг, термін і фото «до / після» з’являться тут після того, як ми додамо матеріали з реального об’єкта.</p></div>`;

  const body = `<p class="lead">Котловани, траншеї та планування ділянок. За потреби підберемо техніку для вивезення ґрунту, дроблення бетону й вантажних робіт.</p>
${actions}<p>Миколаїв і Миколаївська область. Можливість подачі на ваш об’єкт підтверджує диспетчер.</p>${hero}
<h2>Одна машина або комплекс робіт</h2><p>Замовте одну машину з оператором або всі роботи на об’єкті однією заявкою. Диспетчер уточнить обсяг, наявність техніки та порядок робіт. Вибір послуги нічого не бронює.</p>
<ul class="cards">${SERVICES.map(card).join("")}</ul><p><a href="${esc(request(UNSURE.key))}">${esc(UNSURE.name)} →</a></p>
<h2>Як виглядає повний цикл</h2><p>Приклад: <strong>розчистили ділянку → розробили котлован → завантажили й вивезли ґрунт → спланували майданчик</strong>.</p>
<ol class="steps"><li><strong>Розчищення ділянки.</strong> Навантажувач, трактор або екскаватор. Ви отримуєте вільне місце для робіт і заїзду техніки.</li><li><strong>Котлован.</strong> Екскаватор з оператором, у тісних місцях — мініекскаватор. Ви отримуєте котлован за погодженими розмірами.</li><li><strong>Завантаження та вивезення ґрунту.</strong> Екскаватор і самоскиди. Ґрунт забирають з ділянки в погоджене місце.</li><li><strong>Планування майданчика.</strong> Екскаватор, бульдозер або навантажувач. Ви отримуєте вирівняну ділянку для наступних робіт.</li></ol>
<h3>За потреби</h3><ul><li><strong>Кран або маніпулятор</strong> — підняти, привезти чи розвантажити матеріали.</li><li><strong>Мала техніка</strong> — коли великій машині не вистачає місця.</li><li><strong>Дроблення бетону</strong> — якщо на ділянці є плити чи старі конструкції.</li></ul>
<h3>Що робити з бетоном</h3><ul><li><strong>Дробимо на об’єкті:</strong> роторна дробарка на екскаваторі перетворює бетон на щебінь, який залишається у вас. <a href="/orenda/droblennya-betonu/">Докладніше про дроблення бетону</a>.</li><li><strong>Вивозимо залишки:</strong> самоскидом, за окремим погодженням обсягу, відстані та вартості.</li></ul>
<h2>Приклади робіт</h2>${CASES.map((c, i) => caseCard(c, i + 1)).join("")}
<h2>Швидкий розрахунок без реєстрації</h2><p>Досить телефону, населеного пункту та короткого опису. Дати, обсяг і перелік послуг — за бажанням.</p>
<p>У розрахунку диспетчер окремими рядками вкаже, що застосовується: обсяг робіт, мінімальну зміну, оператора, подачу техніки, вивезення та ПДВ. Ціна й час подачі діють лише після підтвердження.</p>${actions}
${faqHtml(faq)}`;
  const bar = `<nav class="bar" aria-label="Швидкі дії"><a class="btn" href="${esc(requestHref)}">Розрахувати вартість</a><a class="btn o" href="tel:${phone}">Подзвонити</a></nav>`;
  return { requestHref, body, bar };
}
