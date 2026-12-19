import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { GROUPS } from "../shared/models-data.js";
import { RENTAL_AREAS } from "../shared/rental-areas.js";
import { catalogRequestHref, quotePrefill, heroRoute, sameExcavation, draftNote, excavationVolumeInput } from "../shared/client-entry.js";
import { pitVolume } from "../shared/workKnowledge.js";
const machines = GROUPS.map(g => g.type);
const areas = RENTAL_AREAS.map(a => a.name);
const cities = ["Миколаїв", "Одеса", "Київ", "Вознесенськ", "Первомайськ", "Південноукраїнськ", "Очаків", "Дніпро", "Львів"];
const params = (href) => new URL(href.replaceAll("&amp;","&"), "https://www.tehmaydan.com").searchParams;
const open = q => quotePrefill(q,machines,cities,areas);
const read = path => readFileSync(new URL("../public/" + path,import.meta.url),"utf8");
const ctas = html => Array.from(html.matchAll(/<a\b[^>]*\bhref="([^"]*\/\?request=1[^"]*)"/g), m => params(m[1]));

for (const g of GROUPS) test("catalog and its model requests retain " + g.type + " without making up a city",()=>{
  for (const path of [g.slug,...g.models.map(m=>g.slug+"/"+m.id)]) {
    const links=ctas(read("katalog/"+path+"/index.html"));
    assert.ok(links.length,path);
    for (const q of links) assert.deepEqual(open(q), open(params(catalogRequestHref(g.type))),path);
    assert.equal(open(links[0]).region,"",path);
  }
});
test("general catalogue and invalid metadata retain a blank region",()=>{
  for (const q of ctas(read("katalog/index.html")))
    assert.deepEqual(open(q),{quickQuote:true,type:"",region:"",service:""});
  assert.equal(open(params("/?request=1&quote=1&requestType=unknown&requestCity=bad")).region,"");
  assert.equal(open(params("/?request=1&quote=1&requestType=unknown&requestCity=bad")).type,"");
  assert.equal(open(params("/?request=1&quote=1&model=cat")),null);
});
const folders=readdirSync(new URL("../public/orenda/",import.meta.url),{recursive:true,withFileTypes:true});
const rentals=folders.filter(d=>d.isFile() && d.name==="index.html");
for(const entry of rentals) {
  const rel=entry.parentPath.split("/public/").at(-1)+"/"+entry.name;
  test("rental request: "+rel,()=>{
    const links=ctas(read(rel)); assert.ok(links.length,rel);
    for(const q of links){
      const ctx=open(q); assert.ok(ctx,rel);
      if(q.has("requestType"))assert.equal(ctx.type,q.get("requestType"));
      if(q.has("requestCity"))assert.equal(ctx.region,q.get("requestCity"));
      if(q.has("requestArea"))assert.equal(ctx.region,q.get("requestArea"));
      if(q.has("requestService"))assert.equal(ctx.service,"Дроблення бетону");
    }
  });
}
test("materials and works entry retain their dedicated choices",()=>{
  const all=ctas(read("budmaterialy/index.html"));
  assert.ok(all.some(q=>q.get("material")==="blocks"&&q.get("condition")==="used"));
  assert.ok(all.some(q=>q.get("material")==="sand"&&q.get("condition")==="new"));
  for(const q of ctas(read("roboty/index.html")))assert.ok(open(q));
});
test("hero search routes machine names to the catalogue and tasks to an unsent chat draft",()=>{
  for(const [text,type] of [["Самоскид","Самоскид"],["самосвал","Самоскид"],["mini-excavator","Міні-екскаватор"],["ЕКСКАВАТР","Екскаватор"]])
    assert.deepEqual(heroRoute(text,machines),{kind:"catalog",type});
  for(const text of ["потрібно викопати траншею","оцінити об’єм","треба екскаватор у Миколаєві для траншеї"])
    assert.deepEqual(heroRoute(text,machines),{kind:"assistant",text});
  assert.deepEqual(heroRoute(" ",machines),{kind:"catalog"});
});
test("trench purpose, dimensions and computed volume coexist without inheriting a different task",()=>{
  const first="Потрібна траншея під воду, ґрунт вивезти у Миколаєві.";
  const next="Траншея 30 м, ширина 40 см, глибина 1,2 м.";
  assert.equal(sameExcavation(first,next),true);
  assert.equal(sameExcavation(first,"Інша траншея 10 м"),false);
  assert.equal(sameExcavation(first,"Котлован 2×3×4 м"),false);
  const labels = "Довжина 30 м, ширина 40 см, глибина 1,2 м";
  assert.match(pitVolume(excavationVolumeInput(first,labels)), /14\.4 м³/);
  assert.equal(excavationVolumeInput("Доставка піску",labels),labels);
  const note=draftNote(first,next,pitVolume(next),240);
  assert.match(note,/під воду/);
  assert.match(note,/14\.4 м³/);
  assert.ok(draftNote("x".repeat(200),next,pitVolume(next),120).length<=120);
});
