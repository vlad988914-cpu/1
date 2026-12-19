import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {clickId,conversionCsv} from '../src/adOutcomes.js';
const example={request_id:8,gclid:'FakeId_12',stage:'paid',qualified_at:'2026-12-15T09:30:00+02:00',paid_at:'2026-12-15T10:00:00+02:00',revenue:785.24,contact:'secret'};
test('reject malformed, absent and duplicate clicks',()=>{
  for(const s of ['','?gclid=x','?gclid=FakeId_12&gclid=FakeId_13','?gclid=%3DFakeId'])assert.equal(clickId(s),'');
  assert.equal(clickId('?gclid=FakeId_12'),'FakeId_12');
});
test('new and rejected requests and invalid keys have no conversion',()=>{
  for(const stage of ['new','invalid'])assert.equal(conversionCsv([{...example,stage}]),conversionCsv([]));
  for(const patch of [{gclid:'=bad'},{request_id:0},{request_id:'=1'}])assert.equal(conversionCsv([{...example,...patch}]),conversionCsv([]));
});
test('deduplicate each stage and never include contacts',()=>{
 const csv=conversionCsv([example,example]);
 assert.equal(csv.split('\n').length,3);
 assert.ok(csv.includes('2026-12-15 07:30:00+00:00,0.00,UAH,tm-lead-8'));
 assert.ok(csv.includes('785.24,UAH,tm-order-8'));
 assert.ok(!csv.includes('secret'));
});
test('no fictitious revenue',()=>{
 for(const patch of [{stage:'qualified'},{revenue:0},{revenue:-1},{revenue:'NaN'},{paid_at:'2026-01-01'}])
 assert.ok(!conversionCsv([{...example,...patch}]).includes('tm-order'));
});
test('request links only, same origin, keep form parameters',()=>{
 const origin='https://example.org';
 const location={origin,hostname:'example.org',search:'?gclid=FakeId_12&phone=secret'};
 const links=[origin+'/?request=1&quote=1&material=sand',origin+'/?request=1','https://example.net/?request=1',origin+'/?request=10'].map(href=>({href}));
 vm.runInNewContext(fs.readFileSync(new URL('../public/request-attribution.js',import.meta.url),'utf8'),{URL,URLSearchParams,location,window:{location},document:{querySelectorAll:()=>links,querySelector:()=>null}});
 assert.ok(links[0].href.includes('material=sand&gclid=FakeId_12'));
 assert.ok(links[1].href.includes('gclid=FakeId_12'));
 assert.ok(!JSON.stringify(links).includes('secret'));
 assert.ok(links.slice(2).every(l=>!l.href.includes('gclid')));
});
test('assistant link retains permitted campaign parameters only',()=>{
 const origin='https://example.org';
 const location={origin,hostname:'example.org',pathname:'/budmaterialy/',search:'?utm_source=test&phone=secret'};
 const request={href:origin+'/?request=1&quote=1',origin,pathname:'/',search:'?request=1&quote=1'};
 let assistant;
 const heading={after:link=>{assistant=link;}};
 const document={querySelectorAll:()=>[request],querySelector:()=>heading,links:[request],createElement:()=>({style:{}})};
 vm.runInNewContext(fs.readFileSync(new URL('../public/request-attribution.js',import.meta.url),'utf8'),{URL,URLSearchParams,location,window:{location},document});
 const params=new URL(assistant.href).searchParams;
 assert.equal(params.get('assistant'),'materials');
 assert.equal(params.get('utm_source'),'test');
 assert.equal(params.has('phone'),false);
});
