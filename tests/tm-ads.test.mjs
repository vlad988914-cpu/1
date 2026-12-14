import assert from "node:assert/strict";
import handler from "../api/tm-ads.js";
const sample={gclid:"FakeId_12",stage:"paid",request_id:55,qualified_at:"2026-12-15T10:00Z",paid_at:"2026-12-15T12:00Z",revenue:450,phone:"private"};
let response,body;
globalThis.fetch=async (url,o)=>{assert.ok(!o.body.includes("tmads:"));return response};
async function get(pass,method="GET"){
 const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},end(d){body=d}};
 await handler({method,headers:pass?{authorization:"Basic "+Buffer.from(pass).toString('base64')}:{}},res);assert.match(res.headers["Cache-Control"],/no-store/);return res.code;
}
const pass='tmads:'+'1'.repeat(48);
assert.equal(await get(null),401);assert.equal(await get("tmads:bad"),401);assert.equal(await get(pass,"POST"),405);
response={status:403};assert.equal(await get(pass),401);
response={ok:false,status:500};assert.equal(await get(pass),503);
response={ok:true,json:async()=>[]};assert.equal(await get(pass),200);assert.equal(body.trim().split("\n").length,1);
response={ok:true,json:async()=>[sample,sample,{...sample,stage:"invalid",request_id:777}]};
assert.equal(await get(pass),200);assert.equal(body.trim().split("\n").length,3);assert.ok(!body.includes('private')&&!body.includes("777"));assert.ok(body.includes("450.00,UAH,tm-order-55"));
console.log("passed");