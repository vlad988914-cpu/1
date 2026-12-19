import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { startChatDictation, startChatSpeech, voiceStatusText } from "../shared/chat-voice.js";

function fixture() {
  const timers = new Map(), states = [], drafts = [];
  let sequence = 0, mic, voice, cancelCalls = 0;
  class Recognition {
    constructor() { mic=this; }
    start() { this.started=true; }
    stop() { this.stopped=true; }
    abort() { this.aborted=true; }
  }
  class Utterance { constructor(text) { this.text=text; } }
  const browser = {
    webkitSpeechRecognition:Recognition, SpeechSynthesisUtterance:Utterance,
    speechSynthesis: { speak(utterance){voice=utterance;}, cancel(){cancelCalls++;}, getVoices(){return [{lang:"en-US"},{lang:"uk-UA"}];} },
    setTimeout(fn,ms){const id=++sequence;timers.set(id,{fn,ms});return id;},
    clearTimeout(id){timers.delete(id);},
  };
  return { browser, states, drafts, timers, status:s=>states.push(s), update:t=>drafts.push(t),
    mic:()=>mic, voice:()=>voice, cancelCalls:()=>cancelCalls,
    tick:()=>{const [id, {fn}] = [...timers][0];timers.delete(id);fn();} };
}
test("WebKit microphone visibly starts, transcribes into a draft and releases normally after a final result",()=>{
  const f=fixture(), s=startChatDictation(f.browser,"uk",f.status,f.update);
  assert.equal(f.mic().lang,"uk-UA");
  assert.equal(f.mic().started,true);
  f.mic().onstart();
  f.mic().onresult({results:[{isFinal:false,0:{transcript:"тимчасовий"}}]});
  assert.deepEqual(f.drafts,[]);
  f.mic().onresult({results:[{isFinal:true,0:{transcript:"  Потрібен самоскид  "}}]});
  f.mic().onend();
  assert.deepEqual(f.states,["mic-starting","mic-listening","mic-processing","mic-ready"]);
  assert.deepEqual(f.drafts,["Потрібен самоскид"]);
  assert.equal(s.isActive(),false);
  assert.equal(f.mic().stopped,true);
  assert.ok(!f.mic().aborted);
  assert.equal(f.timers.size,0);
});
test("a tap on Stop keeps waiting for a final transcript; closing cancels without changing draft",()=>{
  const f=fixture(), s=startChatDictation(f.browser,"ru",f.status,f.update);
  f.mic().onstart();s.stop();
  assert.equal(f.mic().stopped,true);
  assert.equal(f.states.at(-1),"mic-processing");
  f.mic().onresult({results:[{0:{transcript:"Нужен экскаватор"}}]});
  assert.deepEqual(f.drafts,["Нужен экскаватор"]);
  f.mic().onend();
  assert.equal(f.states.at(-1),"mic-ready");
  const after=startChatDictation(f.browser,"en",f.status,f.update);
  const late=f.mic().onresult;after.cancel();
  late({results:[{0:{transcript:"ignored"}}]});
  assert.equal(f.drafts.length,1);
});
test("denial, network, no speech, missing mic, API absence and empty callbacks get distinct visible feedback",()=>{
  for(const [code,key] of [
    ["not-allowed","mic-denied"],["service-not-allowed","mic-service"],["no-speech","mic-silence"],
    ["audio-capture","mic-device"],["network","mic-network"]
  ]){
    const f=fixture();startChatDictation(f.browser,"uk",f.status,f.update);
    f.mic().onerror({error:code});
    assert.equal(f.states.at(-1),key);
    for(const lang of ["uk","ru","en"])assert.ok(voiceStatusText(key,lang).length>12,key);
  }
  const f=fixture();
  assert.equal(startChatDictation({}, "uk",f.status,f.update),null);
  assert.equal(f.states.at(-1),"mic-unsupported");
  startChatDictation(f.browser,"uk",f.status,f.update);f.tick();
  assert.equal(f.states.at(-1),"mic-timeout");
  const startThrows=class {start(){throw new DOMException("","NotAllowedError");}abort(){}};
  startChatDictation({...f.browser,SpeechRecognition:startThrows},"uk",f.status,f.update);
  assert.equal(f.states.at(-1),"mic-denied");
});
test("speaker plays the current answer synchronously and handles restrictions, missing voice and silence",()=>{
  const f=fixture();
  startChatSpeech(f.browser,"Екскаватор копає.","uk",f.status);
  assert.equal(f.voice().text,"Екскаватор копає.");
  assert.equal(f.voice().voice.lang,"uk-UA");
  f.voice().onstart(); f.voice().onend();
  assert.deepEqual(f.states,["voice-starting","voice-playing","voice-ready"]);
  const denied=startChatSpeech(f.browser,"test","en",f.status);
  f.voice().onerror({error:"not-allowed"});
  assert.equal(denied.isActive(),false);
  assert.equal(f.states.at(-1),"voice-denied");
  startChatSpeech(f.browser,"test","uk",f.status);f.tick();
  assert.equal(f.states.at(-1),"voice-timeout");
  assert.equal(f.cancelCalls(),1);
  assert.equal(startChatSpeech({},"test","uk",f.status),null);
  assert.equal(f.states.at(-1),"voice-unsupported");
});
test("voice events stay in the draft/rendering layer, not the form submission",()=>{
  const s=readFileSync(new URL("../src/EquipmentMarketplace.jsx",import.meta.url),"utf8");
  assert.match(s,/startChatDictation\(window, dialogLanguage, setVoiceStatus,[^]*?\(text\) => setInput/);
  assert.match(s,/speak\(messages\.findLast\(message => message\.role === "assistant"\)/);
  assert.match(s,/className="ai-voice-status" role="status"/);
  assert.doesNotMatch(s.slice(s.indexOf("function AiAssistant(")),/speechSupported &&/);
});

test("interim words appear before the final text and are replaced, never appended twice", () => {
  const f = fixture(), preview = [];
  const session = startChatDictation(f.browser, "ru", f.status, f.update, t => preview.push(t));
  const recognition = f.mic();
  const result = (transcript, isFinal = false) => ({isFinal, 0:{transcript}});
  assert.equal(recognition.interimResults, true);
  recognition.onstart();
  recognition.onresult({resultIndex:0, results:[result("Нужен"), result("экскаватор")]});
  recognition.onresult({resultIndex:1, results:[result("Нужен"), result("мини-экскаватор")]});
  assert.deepEqual(preview, ["Нужен экскаватор", "Нужен мини-экскаватор"]);
  assert.deepEqual(f.drafts, []);
  session.stop();
  recognition.onresult({resultIndex:0, results:[result("Нужен мини-экскаватор.", true)]});
  assert.deepEqual(f.drafts, ["Нужен мини-экскаватор."]);
  assert.equal(preview.at(-1), "");
  recognition.onend();
  assert.equal(f.states.at(-1), "mic-ready");
});

test("withdrawn, cancelled, and unconfirmed hypotheses never change the editable draft", () => {
  for (const end of ["withdraw", "cancel", "end", "error", "timeout"]) {
    const f = fixture(), preview = [];
    const session = startChatDictation(f.browser, "uk", f.status, f.update, t => preview.push(t));
    const recognition = f.mic();
    recognition.onstart();
    const late = recognition.onresult;
    late({results:[{isFinal:false,0:{transcript:"Грунт"}}]});
    if (end === "withdraw") late({results:[]});
    if (end === "cancel") session.cancel();
    if (end === "end") recognition.onend();
    if (end === "error") recognition.onerror({error:"network"});
    if (end === "timeout") f.tick();
    if (end !== "withdraw") late({results:[{isFinal:true,0:{transcript:"ignored"}}]});
    assert.deepEqual(preview, ["Грунт", ""], end);
    assert.deepEqual(f.drafts, [], end);
  }
  const source = readFileSync(new URL("../src/EquipmentMarketplace.jsx",import.meta.url),"utf8");
  assert.match(source, /listening && dictationPreview && <p className="ai-dictation-preview"/);
});

test("three independent WebKit messages with send, late callbacks and missing end",()=>{
  const f=fixture(), sent=[];
  let stale;
  for(const phrase of ["Нужен кран","В Николаеве","На завтра"]){
    const session=startChatDictation(f.browser,"ru",f.status,f.update);
    const mic=f.mic();
    mic.onstart();
    stale?.();
    assert.equal(f.states.at(-1),"mic-listening");
    const result=mic.onresult, end=mic.onend;
    stale=()=>{result({results:[{0:{transcript:"old"}}]});end()};
    result({results:[{0:{transcript:phrase},isFinal:true}]});
    result({results:[{0:{transcript:phrase},isFinal:true}]});
    if(sent.length===1) f.tick(); else end();
    assert.equal(f.states.at(-1),"mic-ready");
    session.cancel();
    assert.deepEqual(f.drafts,[phrase]);
    sent.push(f.drafts.pop());
  }
  assert.equal(f.timers.size,0);
});
test("normal mic is usable while waiting for a reply and speech cannot interrupt it",()=>{
  const s=readFileSync(new URL("../src/EquipmentMarketplace.jsx",import.meta.url),"utf8");
  assert.ok(s.includes('disabled={(handsFree && loading) || voiceStatus === "mic-processing"}'));
  assert.ok(s.includes('if (micSession.current?.isActive() || !voiceEnabled.current'));
});

test("sending before WebKit end releases the old mic and ignores stale results",()=>{
  const f=fixture();
  const first=startChatDictation(f.browser,"uk",f.status,f.update);
  const old=f.mic(), end=old.onend;
  old.onresult({results:[{isFinal:true,0:{transcript:"Раз"}}]});
  first.cancel();
  assert.equal(old.aborted,true);
  startChatDictation(f.browser,"uk",f.status,f.update);
  f.mic().onstart();
  end();
  assert.equal(f.states.at(-1),"mic-listening");
  f.mic().onresult({results:[{isFinal:true,0:{transcript:"Два"}}]});
  f.mic().onend();
  assert.deepEqual(f.drafts,["Раз","Два"]);
});
