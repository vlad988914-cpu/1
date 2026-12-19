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
