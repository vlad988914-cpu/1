import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {slabHandlingTurn} from "../shared/slab-handling.js";
import {conversationKind, replyLanguage} from "../shared/dispatcher.js";
import {technicalFaq} from "../shared/dispatcher-faq.js";
const blank = {types: [], text: "", region: null};
test("typed and prompted slab unloading bypass generic clarification in three languages", () => {
 for (const [query,lang,type,answer] of [
   ["Нужно разгрузить плиты","ru","Кран",/автокран.*Сколько весит/u],
   ["Разгрузить 8 дорожных плит","ru","Кран",/автокран.*Сколько весит/u],
   ["Треба розвантажити плити перекриття","uk","Кран",/автокран.*Скільки важить/u],
   ["Доставити й розвантажити плити","uk","Маніпулятор",/маніпулятор.*Скільки важить/u],
   ["Привезти и выгрузить плиты","ru","Маніпулятор",/манипулятор.*Сколько весит/u],
   ["Unload the concrete slabs","en","Кран",/mobile crane.*How heavy/u]
 ]) {
   assert.equal(conversationKind(query,blank),"normal",query);
   assert.equal(technicalFaq(query,lang),null,query);
   const turn=slabHandlingTurn(query,blank,lang);
   assert.equal(turn?.ctx.types[0],type,query);
   assert.match(turn.reply,answer,query);
   assert.equal(turn.ctx.order.kind,"lift");
   assert.equal(turn.ctx.material,undefined);
 }
 assert.equal(replyLanguage("Нужно разгрузить плиты"),"ru");
});
test("lifting preserves supplied weight and refuses to infer a transport requirement, buying or an unsafe lift", () => {
 const t=slabHandlingTurn("Нужно разгрузить плиты без доставки, вес 1800 кг",blank, "ru");
 assert.equal(t.ctx.types[0],"Кран");
 assert.equal(t.ctx.order.total.value,1.8);
 assert.match(t.reply,/На какое расстояние/u);
 for(const query of ["Купить плиты перекрытия","Разгрузить плитку","Не нужно разгружать плиты","Разгрузить плиты под ЛЭП"])
   assert.equal(slabHandlingTurn(query,blank,"ru"),null,query);
 const src=readFileSync(new URL("../src/EquipmentMarketplace.jsx",import.meta.url),"utf8");
 assert.ok(src.indexOf("slabHandlingTurn(matchingText") < src.indexOf("orderTurn(matchingText"));
});

test("a customer can request demolition and slab unloading in one turn", async () => {
 const {orderTurn}=await import("../shared/order-memory.js");
 for (const [text,lang,demolition,lift] of [
  ["Демонтировать здание и разгрузить плита","ru",/демонтаж здания/u,/разгрузка плит/u],
  ["Знести будівлю й розвантажити плити","uk",/демонтаж будівлі/u,/розвантаження плит/u],
  ["Demolish a building and unload the slabs","en",/building demolition/u,/slab unloading/u],
 ]) {
  const t=slabHandlingTurn(text,blank,lang);
  assert.match(t.reply,demolition);
  assert.match(t.reply,lift);
  assert.deepEqual(t.ctx.types,["Кран","Екскаватор"]);
  assert.match(t.ctx.order.name,/Демонтаж будівлі · Розвантаження плит/u);
  if(lang==="ru"){
   assert.match(t.reply,/Из чего построено здание/u);
   const second=orderTurn("Из кирпича",t.ctx,"ru");
   assert.match(second?.reply,/весит/u);
   assert.deepEqual(second?.ctx.types,["Кран","Екскаватор"]);
   assert.match(second?.ctx.text,/Демонтаж будівлі · Розвантаження плит/u);
   const third=orderTurn("2 тонны",second.ctx,"ru");
   assert.match(third?.reply,/вылет/u);
   assert.deepEqual(third?.ctx.types,["Кран","Екскаватор"]);
  }
 }
 const only=slabHandlingTurn("Не нужно демонтировать здание, нужно разгрузить плиты",blank,"ru");
 assert.deepEqual(only.ctx.types,["Кран"]);
 const mixed=slabHandlingTurn("Демонтировать кирпичное здание и доставить и разгрузить плиты",blank,"ru");
 assert.deepEqual(mixed.ctx.types,["Маніпулятор","Екскаватор"]);
 assert.match(mixed.ctx.order.structure,/кирпич/u);
});
