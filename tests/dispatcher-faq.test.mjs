import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { technicalFaq } from "../shared/dispatcher-faq.js";
import entries from "../shared/dispatcher-faq-data.js";
import { materialDetails, supportReply, conversationKind } from "../shared/dispatcher.js";
import { pitVolume } from "../shared/workKnowledge.js";

test("the knowledge document retains the complete 81-question acceptance matrix", () => {
  const docs = readFileSync(new URL("../docs/dispatcher-faq.md", import.meta.url), "utf8");
  assert.equal([...docs.matchAll(/^### \d+\. /gm)].length, 81);
});
for (const [id, {q, a, urgent}] of Object.entries(entries)) {
  test("curated answer " + id + " survives ordinary punctuation and capitalization", () => {
    const text = q.toUpperCase().replace(/[?!.]+$/g,"") + "??";
    assert.deepEqual(technicalFaq(text, "uk"),{id: Number(id), text:a, urgent: !!urgent});
    assert.doesNotMatch(a,/\d\s*(?:грн|₴|долар|USD)|гарантуємо|заброньовано/iu);
  });
}
const variants = [
  ["У 20-тонний самоскид влізе 20 кубів?", "uk", 28, /не взаємозамінні/],
  ["Поднимет ли кран 25 тонн груз в 5 т на 15 метрах?", "ru", 34, /номиналу/],
  ["Can a 25 ton crane lift 5 tons at 15 m?", "en", 34, /load chart/],
  ["Что такое вылет стрелы крана?", "ru", 35, /горизонтальное расстояние/],
  ["Можно ставить кран под ЛЭП, сколько стоит?", "ru", 38, /Не устанавливайте/],
  ["Can we lift a person using the bucket?", "en", 41, /Do not lift a person/],
  ["Тріщина на краю траншеї, можна ще копати?", "uk", 24, /Зупиніть роботи/],
  ["Can we keep digging with water in the trench?", "en", 22, /Stop work/],
  ["Чим відрізняється гідромолот від дробарки для бетону?", "uk", 49, /Молот розбиває/],
  ["What is the difference between a crawler and wheeled excavator?", "en", 1, /tracked excavator/],
  ["Сколько рейсов надо для вывоза грунта?", "ru", 26, /после рыхления/],
  ["Можна замінити плити перекриття на дорожні плити?", "uk", 58, /різні вироби/],
  ["I submitted the request. Is it booked?", "en", 67, /does not reserve/],
  ["Чи пролізе машина у вузький проїзд 1,1 м?", "uk", 2, /транспортну ширину/]
];
for (const [q, language, id, expected] of variants) test("paraphrase: " + q, () => {
  const answer = technicalFaq(q, language);
  assert.equal(answer?.id,id);
  assert.match(answer.text,expected);
});
test("real job, inventory, off-topic and request state are not absorbed by the advisory matcher", () => {
  for (const q of [
    "Залишити заявку",
    "Потрібен кран на завтра, ціна?",
    "20 вживаних блоків ФБС у Первомайськ",
    "Рецепт борщу",
    "Потрібен мініекскаватор для траншеї 1,2 м",
    "Потрібен кран і маніпулятор для роботи",
    "Знайшли невідому трубу. Можна копати?"
  ]) assert.equal(technicalFaq(q,"uk"), null, q);
  assert.equal(conversationKind("Как приготовить борщ?"), "outside");
  assert.equal(supportReply("Знайшли невідому трубу. Можна копати?", "uk","")?.urgent,true);
  assert.equal(technicalFaq("Під краном ЛЕП, ціна?", "uk")?.urgent, true);
});
test("explicit units are converted; unclear lengths are not fabricated", () => {
  assert.match(pitVolume("Траншея 50 м, ширина 40 см, глибина 1,2 м"), /24 м³/);
  assert.match(pitVolume("Trench length 20 m, width 500 mm, depth 1 m"), /10 м³/);
  assert.equal(pitVolume("Траншея 50 м, ширина 40, глибина 1,2 м"), null);
  assert.equal(pitVolume("Траншея 50 м, ширина 0 см, глибина 1,2 м"), null);
  assert.match(pitVolume("Котлован 10×8×2 м"), /160 м³/);
});
test("explicitly spelled item counts keep their unit and do not choose alternatives", () => {
  assert.equal(materialDetails("Шість нових дорожніх плит в Очаків")?.quantity, "6");
  assert.equal(materialDetails("six used foundation blocks")?.quantity, "6");
  assert.equal(materialDetails("шесть б/у блоков ФБС")?.quantity, "6");
  assert.equal(materialDetails("шість або вісім дорожніх плит")?.quantity, "");
});
