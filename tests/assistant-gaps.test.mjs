import test from "node:test";
import assert from "node:assert/strict";
import { supportReply, jobAdvice, materialDetails, normalizeJobWords, replyLanguage } from "../shared/dispatcher.js";
import { pitVolume } from "../shared/workKnowledge.js";

const phone = "+380 98 131 97 25";
test("asking for a person gives the phone number in the visitor's language", () => {
  for (const q of ["поговорить с человеком", "покличте менеджера", "хочу поговорити з людиною", "оператор", "I want to talk to a human"]) {
    const r = supportReply(q, replyLanguage(q), phone);
    assert.ok(r?.first && r.text.includes(phone), q);
  }
  assert.equal(replyLanguage("поговорить с человеком"), "ru");
  for (const q of ["оренда крана з оператором", "потрібен екскаватор з оператором", "потрібна жива огорожа"]) assert.ok(!supportReply(q, "uk", phone)?.first, q);
});
test("coverage questions are answered, but schedule and machine questions are not mistaken for them", () => {
  for (const q of ["працюєте у Херсоні?", "Ви працюєте в Одесі?", "вы работаете в Киеве?"]) assert.ok(supportReply(q, "uk", phone)?.first, q);
  for (const q of ["працюєте на вихідних?", "працюєте в неділю?", "працюєте без ПДВ?"]) assert.ok(!supportReply(q, "uk", phone)?.first, q);
});
test("common jobs get the right machine", () => {
  assert.match(jobAdvice("чем отличается экскаватор от погрузчика", "ru").reply, /копает вниз/);
  assert.deepEqual(jobAdvice("копнуть яму под септик, заезд узкий 2 метра", "ru").types, ["Міні-екскаватор"]);
  assert.deepEqual(jobAdvice("викопати яму під септик", "uk").types, ["Екскаватор"]);
  assert.match(jobAdvice("у меня болото, техника застрянет", "ru").reply, /гусеничная/);
});
test("lifting slabs is a crane job, buying slabs is still a material order", () => {
  const lift = "Нужно поднять плиты перекрытия на второй этаж, какой кран?";
  assert.equal(materialDetails(lift), null);
  assert.deepEqual(jobAdvice(lift, "ru").types, ["Кран"]);
  assert.equal(materialDetails("плити перекриття б/у 10 шт")?.material, "slab");
});
test("site dimensions without units are metres", () => {
  assert.match(pitVolume(normalizeJobWords("скільки м3 котлован 10х8х2 і скільки рейсів самоскида")), /= 160 м³/);
  assert.match(normalizeJobWords("залити фундамент 10 на 12, що потрібно"), /10 на 12 м,/);
  assert.equal(normalizeJobWords("котлован 10 на 5 на 2 м"), "котлован 10 на 5 на 2 м");
  assert.equal(normalizeJobWords("траншея 30 м х 40 см"), "траншея 30 м х 40 см");
  assert.equal(normalizeJobWords("котлован на 25 грудня"), "котлован на 25 грудня");
});
