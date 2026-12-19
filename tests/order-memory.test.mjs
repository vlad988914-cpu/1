import test from "node:test";
import assert from "node:assert/strict";
import { orderTurn } from "../shared/order-memory.js";
import { GROUPS } from "../shared/models-data.js";
import { conversationKind, supportReply, normalizeJobWords } from "../shared/dispatcher.js";
import { technicalFaq } from "../shared/dispatcher-faq.js";

function chat(lang="ru") {
  let ctx={types:[],text:""};
  return (...lines)=>{
    let r;
    for(const text of lines){
      assert.ok(!["outside","earth","unit"].includes(conversationKind(text,ctx)),text);
      assert.ok(!supportReply(text,lang) && !technicalFaq(text,lang),text);
      r=orderTurn(normalizeJobWords(text),ctx,lang);
      assert.ok(r,text);
      ctx=r.ctx;
    }
    return r;
  };
}
for (const {type} of GROUPS) test(type+" retains time, location and corrections",()=>{
  const ask=chat("uk");
  const {ctx}=ask("Потрібен "+type,"у Миколаєві","завтра","на 8 годин","в Одесі","сьогодні");
  assert.equal(ctx.types[0],type);
  assert.equal(ctx.region,"Одеса");
  assert.doesNotMatch(ctx.text,/Миколаїв|завтра/);
  assert.match(ctx.text,/8 годин/);
  assert.match(ctx.text,/сьогодні/);
});
test("layer volume, density, mixed units and corrected thickness",()=>{
  const ask=chat();
  assert.match(ask("Нужна дорога в Николаеве","100 на 6 м","Толщина 20 см","Сколько тонн?").reply,/плотност/);
  assert.match(ask("1,6 т/м³","Сколько рейсов по 20 т?").reply,/192 т.*: 10/);
  const changed=ask("А если толщина 10 см?");
  assert.match(changed.reply,/60 м³.*96 т.*: 5/);
  assert.doesNotMatch(changed.ctx.text,/192 т/);
});
test("bare thickness and pricing do not erase concrete area",()=>{
  const ask=chat();
  const r=ask("Бетонная площадка","10 на 5 м","15 см","Сколько стоит?");
  assert.match(r.reply,/Владимир.*7.5 м³/);
  assert.match(ask("Ширина 4 м").reply,/6 м³/);
});
test("aggregate delivery keeps material, unit, date and corrected quantity",()=>{
  const ask=chat();
  const {ctx}=ask("Доставка песка","40 тонн","в Одессе","завтра","Теперь 50 тонн","Какая цена?");
  assert.equal(ctx.material,"sand");
  assert.equal(ctx.quantity,"50 т");
  assert.doesNotMatch(ctx.text,/40 т/);
  assert.equal(ctx.region,"Одеса");
  assert.match(ask("Свободны завтра?").reply,/не подтверждены/);
});
test("lift and job switch clear the previous measurements",()=>{
  const ask=chat();
  const r=ask("Манипулятор","5000 кг","Вылет 10 м","В Николаеве","Завтра");
  assert.match(r.ctx.text,/10 м.*5 т/);
  const demolition=ask("Демонтаж дома","кирпич","12 на 6 м");
  assert.match(demolition.reply,/72 м²/);
  assert.doesNotMatch(demolition.ctx.text,/5 т|Маніпулятор|Виліт|Миколаїв/);
  assert.doesNotMatch(demolition.reply,/м³/);
});
test("soil haulage asks for capacity, rounds up and never guesses density",()=>{
  const ask=chat("uk");
  assert.match(ask("Вивезти ґрунт","101 м³","на 10 км","Скільки рейсів?").reply,/за рейс/);
  assert.match(ask("20 т").reply,/густина/);
  assert.match(ask("1,5 т/м³").reply,/: 8/);
});
test("grading area and slab condition",()=>{
  const ask=chat("uk");
  assert.match(ask("Вирівняти ділянку","20 на 30 м").reply,/600 м²/);
  const {ctx}=ask("Дорожні плити","б/у","10 шт");
  assert.equal(ctx.material,"road");
  assert.equal(ctx.condition,"used");
  assert.equal(ctx.quantity,"10 шт");
  assert.doesNotMatch(ctx.text,/600 м²/);
});
test("advice and excavation remain in dedicated handlers",()=>{
  for(const text of ["Котлован 3 на 2 м","Який кран обрати?","Гарантируете кран?","Сравни каток и грейдер","Как лучше залить бетон?"])
    assert.equal(orderTurn(text,{},"ru"),null,text);
});
test("a guide button retains the subject for a typed follow-up",()=>{
  const r=orderTurn("50 на 4 м",{text:"Дорога чи під'їзд",types:["Грейдер"],region:"Одеса"},"uk");
  assert.match(r.reply,/200 м²/);
  assert.equal(r.ctx.region,"Одеса");
});
test("computed pit volume can be used in a haulage question",()=>{
  const pit={types:["Екскаватор"],text:"Котлован · 10 × 6 × 2 м = 120 м³",volume:true};
  const r=orderTurn("Сколько рейсов по 20 т?",pit,"ru");
  assert.match(r.reply,/плотность/);
  assert.match(orderTurn("1,6 т/м³",r.ctx,"ru").reply,/: 10/);
});

test("Russian pronoun is not a negative instruction",()=>{
  for (const [request,type] of [["Мне нужен экскаватор","Екскаватор"],["Мне нужна автовышка","Автовишка"],["Мне нужен каток","Каток"]]) {
    assert.equal(chat()(request).ctx.types[0],type);
  }
  assert.equal(orderTurn("Мне не нужен кран",{},"ru"),null);
});

test("revising capacity preserves payload, haul distance, location and date",()=>{
  const ask=chat();
  const r=ask("Нужен самосвал","В Николаеве","Завтра","Вывезти грунт","Объём 101 м³","Везти 12 км","Сколько рейсов по 20 т?","Плотность 1,5 т/м³");
  assert.match(r.reply,/20 т.*: 8/);
  assert.match(ask("А если по 15 т?").reply,/15 т.*: 11/);
  const after=ask("Какая цена?");
  assert.match(after.reply,/Владимир.*15 т.*: 11/);
  assert.equal(after.ctx.region,"Миколаїв");
  assert.match(after.ctx.text,/завтра.*12 км.*101 м³/iu);
});

for (const [type,job] of [["Каток","Ущільнення ґрунту"],["Бульдозер","Вирівняти ділянку"],["Грейдер","Профілювати дорогу"],["Гідромолот","Демонтаж фундаменту"],["Навантажувач","Пісок"]]) {
  test(type+" keeps the rental when the job is clarified",()=>{
    const ask=chat("uk");
    const {ctx}=ask("Потрібен "+type,"У Миколаєві","Завтра","на 8 годин",job);
    assert.equal(ctx.types[0],type);
    assert.equal(ctx.region,"Миколаїв");
    assert.match(ctx.text,/завтра.*8 годин/iu);
    assert.ok(!ctx.material);
    if(type==="Гідромолот") assert.match(ask("Бетон").ctx.text,/Гідромолот.*Бетон.*фундамент/);
  });
}

test("technical questions preserve the rental and explicit purchases open a new draft",()=>{
  const ask=chat("uk");
  const {ctx}=ask("Потрібен каток у Миколаєві на завтра");
  const r=ask("Мене цікавить ущільнення щебеню. Що треба уточнити?");
  assert.match(r.reply,/катка.*шару/);
  assert.deepEqual(r.ctx,ctx);
  assert.equal(ask("Хочу купити щебінь 20 т").ctx.material,"gravel");
});
test("day and height corrections are visible and never confirm bookings",()=>{
  const ask=chat("uk");
  const r=ask("Потрібна автовишка","У Миколаєві","Висота 18 м","завтра","на 3 години","А якщо висота 22 м?");
  assert.match(r.reply,/22 м/);
  assert.doesNotMatch(r.ctx.text,/18 м/);
  assert.match(ask("Можно на послезавтра?").reply,/послезавтра.*не подтверждены/);
});
test("operator contact and quote factors leave the draft unchanged",()=>{
  const ask=chat("uk");
  const {ctx}=ask("Потрібен грейдер","В Одесі","Завтра");
  for (const q of ["Як оформити оренду?","Як зв’язатися з диспетчером?","Що входить у ціну?","Чи можна перенести дату?"]) {
    const result=ask(q);
    assert.deepEqual(result.ctx,ctx);
    assert.ok(result.reply.length>25);
  }
});
