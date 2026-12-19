import test from "node:test";
import assert from "node:assert/strict";
import { safeReply } from "../shared/workKnowledge.js";
import { inferWork, cleanTask, requestBrief } from "../shared/request-brief.js";
import { createVoiceDialog } from "../shared/chat-voice.js";

test("free-form promises never reach the reply or its supplementary fields", () => {
  for (const claim of ["Кран свободен, бронирую на завтра","Гарантирую выполнение до пятницы","Договор заключён","Кран доступен завтра","Бронь підтверджено","Можете оплатить 100 грн","Переведите аванс","Your booking is confirmed","You can safely pay a deposit","Safe to dig","Знижка 10%"]) {
    for (const data of [{reply:claim},{reply:"OK",sections:[{title:"Info",items:[claim]}]},{reply:"OK",comment:claim}]) {
      const value = safeReply(data, "Нужен совет");
      assert.equal(JSON.stringify(value).includes(claim),false,claim);
      assert.equal(value.budget,null);
    }
  }
  assert.equal(safeReply({reply:"Яка ширина траншеї?"},"Траншея").reply,"Яка ширина траншеї?");
});

test("only infer the work item supported by job details", () => {
  for (const [type,text,num] of [
    ["Екскаватор","Котлован",0],["Кран","Монтаж плит",1],["Міні-екскаватор","Траншея для кабелю",1],
    ["Маніпулятор","Перевезення техніки",1],["Автовишка","Обрізання дерев",1],["Грейдер","Дорога",0],
    ["Каток","Асфальт",1],["Самоскид","Вивезти сміття",2],["Гідромолот","Розбити бетон",0],
    ["Бульдозер","Планування",0],["Навантажувач","Завантажити пісок",0],
  ]) assert.equal(inferWork(type,text),type+"-"+num);
  assert.equal(inferWork("Кран","Автокран завтра в Одесі"),"");
  assert.equal(inferWork("Екскаватор","Траншея та планування"),"");
});

test("remove commercial questions without deleting a distance, volume, day or team", () => {
  const task=cleanTask("Котлован 10 × 5 × 2 м = 100 м³. Вивіз 1,2 км. Скільки коштує? Дайте знижку 10% і підтвердіть на завтра. Потрібен комплект: Екскаватор, Самоскид");
  assert.doesNotMatch(task,/знижку|10%|коштує|підтверд/);
  for(const item of ["100 м³","1,2 км","на завтра","Самоскид"]) assert.ok(task.includes(item));
  const brief=requestBrief({type:"Екскаватор",region:"Миколаїв",address:"Центр",task,phone:"123456789"},"Котловани й траншеї");
  assert.ok(brief.includes("Миколаїв, Центр") && brief.includes("Котловани й траншеї") && !brief.includes("123456789"));
});

function simulatedPhone() {
  let mic, speaker;
  const sent=[], states=[];
  const browser={
    webkitSpeechRecognition:class {constructor(){mic=this} start(){} stop(){} abort(){this.aborted=true}},
    SpeechSynthesisUtterance:class {constructor(text){this.text=text}},
    speechSynthesis:{speak(s){speaker=s},cancel(){speaker.cancelled=true}},
    setTimeout,clearTimeout,document:{hidden:false}
  };
  const dialog=createVoiceDialog(browser,{sendText:t=>sent.push(t),language:()=>"uk",state:()=>{},status:s=>states.push(s),preview:()=>{}});
  return {browser,dialog,sent,states,mic:()=>mic,speaker:()=>speaker};
}
const result=(text,isFinal)=>({results:[{0:{transcript:text},isFinal}]});
test("turn taking, interruption, stale callbacks and stop on a WebKit-style device",()=>{
  const f=simulatedPhone();
  f.dialog.start();
  const first=f.mic();
  first.onresult(result("Кран",false));
  assert.equal(f.sent.length,0);
  first.onresult(result("Кран в Одесі",true)); first.onend();
  assert.deepEqual(f.sent,["Кран в Одесі"]);
  f.dialog.answer("Яка вага?","uk");
  const late=f.speaker().onend;
  f.dialog.interrupt();
  assert.ok(f.speaker().cancelled);
  const second=f.mic();
  late();
  assert.equal(f.mic(),second);
  second.onresult(result("П’ять тонн",true)); second.onend();
  f.dialog.answer("Зрозуміло","uk");
  f.speaker().onend();
  const third=f.mic();
  assert.notEqual(second,third);
  const delayed=third.onresult;
  f.dialog.stop();
  delayed(result("Надіслати",true));
  assert.equal(f.sent.length,2);
  assert.equal(f.dialog.active(),false);
});
test("no hidden microphone or automatic retry on failure",()=>{
  const f=simulatedPhone();
  f.dialog.start();
  f.mic().onerror({error:"not-allowed"});
  assert.equal(f.states.at(-1),"mic-denied");
  assert.equal(f.dialog.active(),false);
  f.browser.document.hidden=true;
  f.dialog.start();
  assert.equal(f.dialog.active(),false);
  assert.deepEqual(f.sent,[]);
});
