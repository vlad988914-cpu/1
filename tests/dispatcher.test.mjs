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

import { supportReply } from "../shared/dispatcher.js";
test("free text selects snow clearing, compaction, comparison, pump or manipulator", () => {
  for (const [q, lang, match] of [
    ["What equipment do I need to clear snow?", "en", /loader/],
    ["Прибрати сніг і вивезти його", "uk", /відвалом/],
    ["Для засипки траншеї й ущільнення що потрібно?", "uk", /віброплиту/],
    ["Чем отличается самосвал от экскаватора?", "ru", /копает и загружает/],
    ["Як залити 6 м³ бетону, якщо міксер не під’їде?", "uk", /бетононасос/],
    ["Візьму маніпулятор для доставки 6 дорожніх плит", "uk", /вагу однієї плити/]
  ]) assert.match(jobAdvice(q,lang).reply,match,q);
  assert.equal(materialDetails("Візьму маніпулятор для доставки 6 дорожніх плит"), null);
});
test("material quantity preserves translated and multiword names", () => {
  for (const [q, qty] of [
    ["6 нових дорожніх плит", "6"], ["20 used foundation blocks", "20"],
    ["10 б/у блоков ФБС", "10"], ["10 т гравію", "10 т"]
  ]) assert.equal(materialDetails(q,true).quantity,qty,q);
  assert.equal(replyLanguage("Нужно 2,5 т песка в Николаеве"), "ru");
  assert.equal(requestsAvailability("Є кран на завтра?"),true);
  assert.equal(requestsAvailability("Is the crane booked for tomorrow?"),true);
});
test("stop-work, guest route and business FAQ take precedence", () => {
  assert.match(supportReply("Знайшли невідому трубу десь у траншеї. Чи продовжувати копати?", "uk", "123").text, /^Зупиніть роботи/);
  assert.equal(supportReply("Can I rent a mini excavator without registering?", "en", "123").forRequest,true);
  assert.match(supportReply("Де подивитись статус моєї заявки?", "uk", "123").text,/кабінеті/);
  assert.match(supportReply("Куди телефонувати диспетчеру?", "uk", "123").text,/123/);
  assert.match(supportReply("Як відгукнутися на оголошення клієнта?", "uk", "123").text,/Дошці оголошень/);
  assert.match(supportReply("Як змінити оголошення власника?", "uk", "123").text,/Редагувати/);
  assert.match(supportReply("Чи можна оплатити зараз картою і отримати договір?", "uk", "123").text,/не приймаю оплату/);
});

import { conversationKind, briefQuestion, normalizeJobWords, readyAdvice } from "../shared/dispatcher.js";
const chatCases = [
  ["outside", "Напиши рецепт борщу"], ["outside","Как приготовить борщ?"],
  ["outside","Give me a pancake recipe"], ["outside","Яка сьогодні погода в Миколаєві?"],
  ["outside","What is the weather in Odesa?"], ["outside","Покажи матч чемпіонату"],
  ["outside","Забронюй готель у Львові"], ["outside","Курс валют і біткоїна"],
  ["outside","Напиши пісню про екскаватор"], ["outside","Write a poem about a crane"],
  ["outside","Розкажи анекдот про самоскид"], ["outside","Що подивитись на YouTube?"],
  ["outside","Яка столиця Франції?"], ["outside","Де купити кросівки?"],
  ["outside","Tell me the capital of Japan"], ["outside","Порадь ресторан у Миколаєві"],
  ["normal","Потрібен екскаватор на завтра, а ще напиши пісню"],
  ["normal","Потрібне планування ділянки після дощу"],
  ["normal","Погода зіпсувалася, як підготувати під’їзд?"],
  ["normal","Рецепт бетонної суміші для фундаменту"],
  ["normal","Самоскид на завтра, 6 рейсів"], ["normal","6 нових плит в Очаків"],
  ["normal","Чим відрізняються екскаватори?"], ["normal","Можна відгукнутися на заявку?"],
  ["normal","Де подивитись статус моєї заявки?"], ["normal","Чи приймаєте оплату картою?"],
  ["normal","Куди телефонувати диспетчеру?"], ["normal","Є кран на завтра?"],
  ["normal","Мені потрібен котлаван в миколаеве"], ["normal","скока коштує екскаватр?"],
  ["normal","Can I hire a mini excavator without registering?"], ["normal","Знайшли невідому трубу"],
  ["normal","Привіт"], ["normal","Спасибо!"], ["normal","Інша задача"],
  ["earth","Треба землю"], ["earth","ґрунт?"], ["earth","soil"],
  ["clarify","треба таке"], ["clarify","Хочу"], ["clarify","??"],
  ["clarify","скока?"], ["clarify","ціна?"], ["clarify","на завтра?"],
  ["clarify","Миколаїв"], ["clarify","у Вознесенську"], ["clarify","10"],
  ["availability-followup","а завтра?",{text:"Потрібен кран"}],
  ["availability-followup","tomorrow?",{types:["Міні-екскаватор"]}],
  ["unit","10",{material:"blocks"}],
  ["normal","Скільки?",{text:"Потрібен кран",types:["Кран"]}],
  ["unclear","Мені таке як було минулого разу"],
];
for(const [kind,q,context] of chatCases) test(`dialog ${kind}: ${q}`,()=>{
  const actual=conversationKind(q,context);
  assert.equal(actual,kind,q);
});
test("off-topic replies apologize once and end on one practical site question", ()=>{
  for (const [lang,sorry,subject] of [["uk",/Перепрошую/,/техніку/],["ru",/Извините/,/технику/],["en",/Sorry/,/equipment/]]) {
    const reply=briefQuestion("outside",lang);
    assert.match(reply,sorry);
    assert.match(reply,subject);
    assert.equal((reply.match(/\?/g)||[]).length,1);
  }
});
test("typos are normalized for matching, and facts are not re-requested", ()=>{
  assert.match(normalizeJobWords("скока ексковатор"), /сколько стоит екскаватор/);
  assert.match(normalizeJobWords("котлаван миколаев"), /котлован Миколаїв/);
  const a=readyAdvice("Хочу залити 6 м³ бетону, міксер не під’їде","uk");
  assert.match(a.reply,/6 м³/);
  assert.doesNotMatch(a.reply,/Який потрібен об’єм/);
  assert.deepEqual(readyAdvice("Треба викопати траншею міні-екскаватором і вивезти землю","uk").types,["Міні-екскаватор","Самоскид"]);
});

test("Russian off-topic question and Ukrainian comparison get localized first-line answers", ()=>{
  const question="Как приготовить борщ?";
  assert.equal(replyLanguage(question, "uk"),"ru");
  assert.match(briefQuestion(conversationKind(question), replyLanguage(question,"uk")),/^Извините/);
  const truckAndExcavator=readyAdvice("А в чому різниця між екскаватором і самоскидом?","uk");
  assert.match(truckAndExcavator.reply, /Екскаватор копає й завантажує, самоскид перевозить/);
});
