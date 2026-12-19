import test from "node:test";
import assert from "node:assert/strict";
import {consult} from "../shared/consultation.js";
import {excavationVolumeInput} from "../shared/client-entry.js";
import {pitVolume} from "../shared/workKnowledge.js";
import handler from "../api/chat.js";

function turns(list, language="ru") {
  let ctx={types:[],text:""}, result;
  for(const text of list) {
    result=consult(text,ctx,language);
    assert.ok(result,text);
    assert.ok((result.reply.match(/\?/g)||[]).length<=1);
    ctx=result.ctx;
  }
  return result;
}
test("separate turns retain the excavator, city, time and job",()=>{
  const lines=["Нужен экскаватор","В Николаеве","На завтра на восемь утра","Котлован"];
  const {ctx,reply}=turns(lines);
  assert.equal(ctx.region,"Миколаїв");
  assert.deepEqual(ctx.types,["Екскаватор"]);
  for(const line of lines) assert.ok(ctx.text.includes(line));
  assert.match(reply,/глубина/);
  assert.equal(consult("10 на 5 на 2 м",ctx,"ru"),null);
  assert.match(pitVolume(excavationVolumeInput(ctx.text,"10 на 5 на 2 м")),/100 м³/);
  assert.match(consult("10 на 5 на 2",ctx,"ru").reply,/единицы/);
  assert.equal(pitVolume(excavationVolumeInput("Кран","10 на 5 на 2 м")),null);
});
test("a correction replaces a standalone city and date",()=>{
  const {ctx,reply}=turns(["Нужен кран","В Николаеве","в Одессе","сегодня","завтра","5 тонн"]);
  assert.equal(ctx.region,"Одеса");
  assert.doesNotMatch(ctx.text,/Николаеве|сегодня/);
  assert.match(reply,/расстояние/);
});
test("short local answers in Ukrainian and English keep the conversation going",()=>{
  assert.match(turns(["Потрібен екскаватор","У Миколаєві","Завтра"],"uk").reply,/траншею/);
  assert.match(turns(["I need an excavator","in Kyiv","tomorrow"],"en").reply,/trench/);
});
test("truck haulage collects the payload and distance",()=>{
  const seq=["Нужен самосвал","В Николаеве","сегодня","20 тонн грунта"];
  assert.match(turns(seq).reply,/расстояние/);
  assert.ok(turns([...seq,"на 10 км"]).ready);
});
test("advice, price and material orders do not enter short order handling",()=>{
  const {ctx}=turns(["Нужен кран"]);
  for(const q of ["Какая цена на завтра?", "Гарантируете на завтра", "Нужен кран со скидкой","Как поднять 5 тонн?","Что лучше в Николаеве?"])
    assert.equal(consult(q,ctx,"ru"),null,q);
  assert.equal(consult("завтра",{material:"sand",types:[]},"ru"),null);
});
test("external replies have a deadline and a short response budget",async t=>{
  const key=process.env.ANTHROPIC_API_KEY;
  process.env.ANTHROPIC_API_KEY="test-only";
  t.after(()=>{if(key==null) delete process.env.ANTHROPIC_API_KEY;else process.env.ANTHROPIC_API_KEY=key});
  let args;
  t.mock.method(globalThis,"fetch",async (_,init)=>{
    args=init;
    return {ok:true,json:async()=>({content:[{text:JSON.stringify({reply:"Уточніть ширину проїзду."})}]})};
  });
  let result;
  await handler({method:"POST",body:{messages:[{role:"user",content:"Вузький двір"}]}},{status(){return this},json(x){result=x}});
  assert.ok(args.signal instanceof AbortSignal);
  assert.equal(JSON.parse(args.body).max_tokens,450);
  assert.match(result.content[0].text,/ширину/);
});

test("pit, footprint and depth in three messages retain city and date",()=>{
  for (const [lang,first,second,last] of [
    ["uk","Потрібно викопати котлован у Миколаєві","На завтра, розміри 10 на 6 метрів","Глибина 2 метри. Який об’єм ґрунту?"],
    ["ru","Нужен котлован в Николаеве","На завтра, размер 10×6 м","Глубина 2 метра, какой объём?"]
  ]) {
    const {ctx,reply}=turns([first,second],lang);
    assert.equal(ctx.region,"Миколаїв");
    assert.deepEqual(ctx.types,["Екскаватор"]);
    assert.match(ctx.text,/завтра/);
    assert.match(reply,/гл[иу]бин/);
    assert.equal(consult(last,ctx,lang),null);
    assert.equal(pitVolume(excavationVolumeInput(ctx.text,last)),"10 × 6 × 2 м = 120 м³");
  }
});
test("split measurements require excavation, metric units and a labelled depth",()=>{
  const prev="Котлован. 10 × 6 м";
  for(const [a,b] of [["Кран 10 × 6 м","Глибина 2 м"],["Котлован 10 на 6","Глибина 2 м"],[prev,"Глибина 2"],[prev,"Глибина 2 м³"],[prev,"Відстань 2 м"],[prev,"Інша траншея глибина 2 м"]])
    assert.equal(pitVolume(excavationVolumeInput(a,b)),null);
  assert.match(pitVolume(excavationVolumeInput("Траншея. 10 на 0,6 м","Глибина 150 см")),/9 м³/);
});
test("a revised dimension supersedes the earlier calculation",()=>{
  const draft = "Котлован. 10 на 6 метрів. Глибина 2 м · 10 × 6 × 2 м = 120 м³";
  assert.match(pitVolume(excavationVolumeInput(draft,"А если глубина 1,5 м?")),/90 м³/);
  assert.match(pitVolume(excavationVolumeInput(draft,"А ширина 4 м?")),/80 м³/);
  assert.equal(pitVolume(excavationVolumeInput(draft,"Нужен кран, ширина 4 м")),null);
});
test("individual measurements and a change of task",()=>{
  const seq=["Потрібна траншея у Миколаєві","Завтра","Довжина 20 м","Ширина 60 см"];
  const {ctx,reply}=turns(seq,"uk");
  assert.match(reply,/глибина/);
  assert.match(pitVolume(excavationVolumeInput(ctx.text,"Глибина 1,5 м")),/18 м³/);
  for(const task of ["Інший котлован","Потрібен кран"]) {
    const changed=consult(task,ctx,"uk").ctx;
    assert.doesNotMatch(changed.text,/20 м|60 см/);
    assert.equal(pitVolume(excavationVolumeInput(changed.text,"Глибина 2 м")),null);
  }
});
test("repeat the volume only for the current excavation",()=>{
  const draft = "Котлован. 10 на 6 метрів. Глибина 2 м · 10 × 6 × 2 м = 120 м³";
  for(const q of ["Сколько кубов?","Який об’єм ґрунту?","А какой объём?","Скільки кубів?"])
    assert.match(pitVolume(excavationVolumeInput(draft,q)),/120 м³/);
  assert.equal(pitVolume(excavationVolumeInput(draft,"Сколько кубов в самосвале?")),null);
});
