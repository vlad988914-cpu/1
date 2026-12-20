import test from "node:test";
import assert from "node:assert/strict";
import {calendarReply} from "../shared/order-dates.js";
import {orderTurn} from "../shared/order-memory.js";
import {consult} from "../shared/consultation.js";

test("dictation loop: retain day list, clarify noisy speech, then take the month",()=>{
  let ctx={types:[],text:""};
  function send(text){
    const result=orderTurn(text,ctx,"ru");
    assert.ok(result,text);
    ctx=result.ctx;
    return result.reply;
  }
  send("Мне нужен экскаватор");
  send("В Николаеве");
  assert.match(send("21 22 23 число"),/21–23.*месяца/);
  assert.match(send("21 это стоит 23"),/даты.*стоимость/);
  assert.equal(ctx.order.date,undefined);
  assert.match(send("декабря"),/21–23 декабря.*не подтверждены/);
  send("на 8 часов");
  assert.match(ctx.text,/Екскаватор.*Миколаїв.*21–23 декабря.*8 часов/);
  assert.equal(ctx.pendingDays,undefined);
  send("с 24 по 26 декабря");
  assert.equal(ctx.order.date,"24–26 декабря");
  assert.doesNotMatch(ctx.text,/21–23/);
});

for (const [q,date] of [
  ["21, 22 и 23 декабря","21–23 декабря"],["21, 23, 26 декабря","21, 23, 26 декабря"],
  ["с 21-го по 23-е декабря","21–23 декабря"],["21–23.12.2026","21–23 декабря 2026"],
  ["21.12","21 декабря"],["на 21 число декабря","21 декабря"],["29 февраля 2028","29 февраля 2028"]
]) test(q,()=>assert.equal(calendarReply(q,null,true,true).date,date));

test("month in a separate Ukrainian follow-up, with excavation details",()=>{
  const ctx=consult("Потрібен котлован у Миколаєві",{types:[],text:""},"uk").ctx;
  const days=orderTurn("з 21 по 23",ctx,"uk");
  assert.match(days.reply,/якого місяця/);
  const next=orderTurn("грудня",days.ctx,"uk");
  assert.match(next.reply,/21–23 грудня.*глибина/);
  assert.match(consult("10 на 5 м",next.ctx,"uk").reply,/глибина/);
});

test("no booking or invented dates for ambiguous speech, invalid days or units",()=>{
  for (const q of ["31 апреля","29 февраля 2027","25-21","00 число","32 число","21 это стоит 23","21.13"]) {
    const r=calendarReply(q,null,true,true);
    assert.ok(r.ask,q);
    assert.equal(r.date,undefined);
  }
  for(const q of ["5 тонн","21 м³","10 на 5 м","21:30","на 20 км","21 22 23 м","1,5 т/м³","на 8 часов","10.50 м","21 или 23"]) {
    assert.equal(calendarReply(q,null,true,true),null,q);
  }
  assert.equal(calendarReply("21",null,false,true),null);
  assert.equal(calendarReply("21",null,true,true).pending.days[0],21);
});
