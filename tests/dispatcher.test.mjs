import test from "node:test";
import assert from "node:assert/strict";
import { dispatcherRegion, materialDetails, replyLanguage, jobAdvice, requestsAvailability, availabilityText } from "../shared/dispatcher.js";
import { pitVolume, asksPrice } from "../shared/workKnowledge.js";

const blocks = "Шукаю 20 вживаних блоків ФБС із доставкою в Первомайськ. Хочу залишити заявку.";
test("used foundation blocks retain requested city, condition and quantity", () => {
  assert.equal(dispatcherRegion(blocks), "Первомайськ");
  assert.deepEqual(materialDetails(blocks, true), {material:"blocks", condition:"used", quantity:"20"});
  assert.equal(dispatcherRegion("Привезіть в Первомайському"), null);
});
test("used condition variants and missing or mixed conditions are not guessed", () => {
  for (const text of ["ФБС б/у", "ФБС бу", "used foundation blocks"]) assert.equal(materialDetails(text).condition,"used");
  assert.equal(materialDetails("ФБС нові").condition, "new");
  assert.equal(materialDetails("Хочу ФБС").condition, null);
  assert.equal(materialDetails("ФБС нові або б/у").condition, null);
});
test("sand quantity works in all three languages", () => {
  for (const [q, qty] of [["Потрібно 5 тонн піску", "5 тонн"],["Нужно 2,5 т песка", "2,5 т"],["5 tonnes of sand", "5 tonnes"]])
    assert.deepEqual(materialDetails(q), {material:"sand", condition:"new", quantity:qty}, q);
});
test("loading a truck is a work task, not a material sale", () => {
  assert.equal(materialDetails("Трактор або навантажувач для завантаження щебеню"),null);
  assert.equal(materialDetails("Щебінь вторинний").material,"rubble");
});
test("cities with inflection, transliteration and oblast routes", () => {
  for (const [q, city] of [["в Очакові","Очаків"],["у Вознесенську","Вознесенськ"],["in Mykolaiv","Миколаїв"],["в Николаевской области","Миколаївська область"],["у Миколаївській області","Миколаївська область"],["з Первомайська","Первомайськ"],["на об’єкті",""]])
    assert.equal(dispatcherRegion(q) || "",city,q);
});
test("select language by message, not interface language alone", () => {
  assert.equal(replyLanguage("Нужен мини-экскаватор для траншеи, ворота 1,2 м.", "uk"),"ru");
  assert.equal(replyLanguage("We need a crane in Mykolaiv.","uk"),"en");
  assert.equal(replyLanguage("Потрібно вирівняти ділянку","ru"),"uk");
});
test("equipment and job-specific guidance stays ahead of opening the form", () => {
  for (const [q, language, types, clue] of [
    ["Нужен мини-экскаватор, ворота 1,2 м","ru",["Міні-екскаватор"],/ширину машины/],
    ["We need a crane for a slab","en",["Кран"],/load chart/],
    ["Потрібно подрібнити 40 тонн залізобетону на об’єкті та вивезти метал","uk",["Екскаватор","Гідромолот"],/арматури/],
    ["Потрібен під’їзд до ділянки після дощів","uk",["Бульдозер","Каток"],/відводиться вода/],
    ["Потрібно знести старий гараж","uk",["Екскаватор","Самоскид"],/З чого стіни та дах/],
    ["Потрібно вирівняти ділянку і прибрати пні","uk",["Екскаватор","Бульдозер"],/Пні/],
    ["Трактор або навантажувач для щебеню","uk",["Навантажувач"],/висота борта/],
    ["Потрібні автовишка та асфальтоукладач","uk",[],/окремо/],
    ["Залити бетон","uk",[],/під’їзд для міксера/]
  ]) {
    const a=jobAdvice(q,language);
    assert.deepEqual(a.types,types,q);
    assert.match(a.reply,clue,q);
    assert.doesNotMatch(a.reply,/\d\s*(?:грн|USD|€|\$)/u,q);
  }
});
test("pit numbers and commercial commitments remain separate", () => {
  assert.match(pitVolume("Потрібен котлован 10 × 8 × 2 м"), /160 м³/);
  assert.equal(asksPrice("Заявка: вивезти 20 тонн"),false);
  assert.equal(asksPrice("Ціна, знижка або кошторис"),true);
  assert.equal(requestsAvailability("чи вже заброньовано?"),true);
  assert.equal(requestsAvailability("Can you guarantee availability tomorrow?"),true);
  assert.match(availabilityText.en,/not confirmed/);
});
