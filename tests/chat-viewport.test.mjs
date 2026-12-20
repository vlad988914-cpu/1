import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {chatViewportProperties, watchChatViewport} from "../shared/chat-viewport.js";
const file = p => readFileSync(new URL(p, import.meta.url), "utf8");
test("mobile dimensions derive from the visible area rather than the page height",()=>{
  assert.deepEqual(chatViewportProperties({height:568.6,offsetTop:0}),{"--chat-visible-top":"0px","--chat-visible-height":"568px"});
  assert.deepEqual(chatViewportProperties({height:288,offsetTop:145.2}),{"--chat-visible-top":"145px","--chat-visible-height":"288px"});
  assert.deepEqual(chatViewportProperties({height:206,offsetTop:-12}),{"--chat-visible-top":"0px","--chat-visible-height":"206px"});
  assert.deepEqual(chatViewportProperties({height:0}),{});
  assert.deepEqual(chatViewportProperties(undefined),{});
});
test("keyboard, scrolling and rotation updates are coalesced and stop on close",()=>{
  const vp=new EventTarget();
  vp.height=720;vp.offsetTop=0;
  const updates=[];const jobs=new Map();let seq=0;
  const stop=watchChatViewport(vp, v=>updates.push(v),{
    request(fn){jobs.set(++seq,fn);return seq;},
    cancel(id){jobs.delete(id);},
  });
  assert.equal(updates[0]["--chat-visible-height"],"720px");
  vp.height=280;vp.offsetTop=80;
  vp.dispatchEvent(new Event("resize"));vp.dispatchEvent(new Event("scroll"));
  assert.equal(jobs.size,1);
  const run=jobs.get(seq);jobs.clear();run();
  assert.deepEqual(updates[1],{"--chat-visible-top":"80px","--chat-visible-height":"280px"});
  vp.dispatchEvent(new Event("resize"));
  stop();vp.dispatchEvent(new Event("scroll"));
  assert.equal(jobs.size,0);
  assert.equal(updates.length,2);
});
test("small-screen rules outrank the desktop rules and fit above the keyboard",()=>{
  const css=file("../src/liquid.css"), jsx=file("../src/EquipmentMarketplace.jsx");
  assert.match(css,/@media \(max-width: 680px\), \(max-height: 680px\)\s*\{\s*#site-assistant-panel\s*\{[^}]*top: calc\(var\(--chat-visible-top, 0px\)[^}]*bottom: auto;[^}]*height: min\(600px, max\(0px, calc\(var\(--chat-visible-height,[^}]*max-height: none;/s);
  assert.match(css,/#site-assistant-panel \.ai-panel-body\s*\{ min-height: 0/);
  assert.match(css,/#site-assistant-panel \.ai-panel-input\s*\{ flex: none/);
  assert.doesNotMatch(jsx,/\.ai-panel \{ bottom: 168px/);
  for(const [height,top,safeTop,safeBottom] of [[568,0,8,8],[640,0,44,34],[280,95,8,34],[208,27,8,8],[800,0,47,34]]) {
    const content=Math.min(600,Math.max(0,height-safeTop-safeBottom));
    assert.ok(top+safeTop+content<=top+height-safeBottom);
    assert.ok(content>=100);
  }
});
test("the panel provides a real phone link and an accessible close control",()=>{
  const jsx=file("../src/EquipmentMarketplace.jsx"), css=file("../src/liquid.css");
  assert.match(jsx,/id="site-assistant-panel"[^]*?<a href="tel:\+380981319725" className="ai-panel-call"[^]*?className="ai-panel-close" aria-label=\{closeChatLabel\}[^]*?onClick=\{closeChat\}/);
  assert.match(jsx,/event\.key === "Escape"/);
  assert.match(css,/\.visitor-ai-fab\[aria-expanded="true"\] \{ display: none; \}/);
  assert.match(css,/min-width: 44px; min-height: 44px/);
});

test("visitor assistant launcher stays round, labeled and independent from the quote button", () => {
  const jsx = readFileSync(new URL("../src/EquipmentMarketplace.jsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../src/liquid.css", import.meta.url), "utf8");
  const launcher = jsx.match(/<button type="button" ref=\{launcherRef\} className="ai-fab visitor-ai-fab"[^]*?<\/button>/)?.[0];
  assert.ok(launcher);
  assert.match(launcher, /aria-label=\{open \? closeChatLabel :/);
  assert.match(launcher, /aria-expanded=\{open\} aria-controls="site-assistant-panel"/);
  assert.match(launcher, /onClick=\{\(\) => \(open \? closeChat\(\) : setOpen\(true\)\)\}/);
  assert.match(launcher, /<circle cx="8"[^]*?<circle cx="16"/);
  assert.doesNotMatch(launcher, /<span/);
  assert.match(css, /\.ai-fab\.visitor-ai-fab \{[^}]*width: 48px;[^}]*height: 48px;[^}]*border-radius: 50%;/);
  assert.match(css, /bottom: calc\(108px \+ env\(safe-area-inset-bottom, 0px\)\)/);
});

test("starting a typed chat uses the original tap to focus without scrolling the page", () => {
  const jsx = file("../src/EquipmentMarketplace.jsx");
  assert.match(jsx, /onClick=\{\(event\) => startAssistant\("", event.currentTarget\)\}/);
  assert.match(jsx, /flushSync\(show\);\s*assistantInputRef.current\?\.focus\(\{ preventScroll: true \}\)/);
  assert.match(jsx, /ref=\{chatInputRef\}\s*enterKeyHint="send"/);
  assert.match(jsx, /openerRef.current = starter\?\.typingTrigger \|\| document.activeElement/);
});

test("header and composer do not compete with the voice and quote controls for space", () => {
  const css = file("../src/liquid.css"), jsx = file("../src/EquipmentMarketplace.jsx");
  assert.match(jsx, /className="ai-panel-scroll"[^]*?className="ai-panel-actions-below"[^]*?className="ai-panel-cta"[^]*?className="ai-voice-status"[^]*?<\/div>\s*<div className="ai-panel-input"/);
  assert.match(css, /\.ai-panel-scroll\s*\{[^}]*flex: 1 1 0;[^}]*min-height: 0;/);
  assert.match(css, /@container \(max-height: 330px\)\s*\{[^}]*\.ai-panel-scroll\s*\{[^}]*overflow-y: auto/);
  for (const height of [144, 172, 206, 234, 280, 330]) {
    const header = 52, composer = 44, safeInsets = 16;
    assert.ok(height - header - composer - safeInsets >= 0, height);
  }
});
