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
