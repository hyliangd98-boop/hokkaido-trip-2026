// Rebuild public source anchors; existing schedule, research and photos stay authoritative.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..');
const file=path.join(root,'itinerary.html');
let html=fs.readFileSync(file,'utf8');
const ctx={window:{}};
for(const f of ['gpt-prompts.js','itinerary-places.js','itinerary-routes.js']) vm.runInNewContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
const config=fs.readFileSync(path.join(root,'journey.js'),'utf8').match(/const configs = (\[[\s\S]*?\n  \]);/);
const configs=vm.runInNewContext(`(${config[1]})`,{});
const decode=s=>s.replace(/&#(x[\da-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&nbsp;',' ');
const plain=s=>decode(s.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const sources=s=>[...s.matchAll(/<a [^>]*href="(https?:[^"#]+)"/g)].map(m=>decode(m[1])).filter(u=>!u.startsWith('https://chatgpt.com/'));
const anchor=data=>`<a class="gpt-prompt-link" href="${escape(ctx.window.TRIP_GPT.href(data))}" target="_blank" rel="noopener noreferrer" aria-label="${escape(`在ChatGPT查詢${data.name}到訪前與現場即時資訊`)}" title="查詢到訪前、現場與最新資訊，開啟後可修改提問">問 GPT ↗</a>`;
let day=0,rows=0,discoveries=0;
html=html.replace(/<article class="day-card\b[\s\S]*?<\/article>/g,article=>{
  const index=day++,cfg=configs[index],date=`2026/12/${12+index}`;
  let row=0;
  article=article.replace(/<li><time>([\s\S]*?)<\/time><span>([\s\S]*?)<\/span>([\s\S]*?)<\/li>/g,(_,time,note,rest)=>{
    const [title,...ids]=cfg.rows[row++];
    const route=ctx.window.ITINERARY_ROUTES.find(d=>d.day===day);
    const places=ids.map(id=>ctx.window.ITINERARY_PLACES.find(p=>p.id===id)||route.stops.concat(route.optional).find(p=>p.id===id)).filter(Boolean);
    const names=[...new Set(places.map(p=>p.q||p.name))];
    const name=[title,...names].join('｜');
    rest=rest.replace(/\s*<a class="gpt-prompt-link"[\s\S]*?<\/a>/g,'').trimStart();
    rows++;
    return `<li><time>${time}</time><span>${note}</span>\n${anchor({name,date,time:plain(time),city:cfg.city,context:plain(note),sources:sources(note)})}\n${rest}</li>`;
  });
  assert.equal(row,cfg.rows.length,`day ${day} time slots`);
  article=article.replace(/<section class="exploration-place"[\s\S]*?<\/section>/g,section=>{
    section=section.replace(/\s*<a class="gpt-prompt-link"[\s\S]*?<\/a>/g,'');
    const name=plain(section.match(/<h4>([\s\S]*?)<\/h4>/)[1]);
    const note=[...section.matchAll(/<p(?: class="[^"]*")?>([\s\S]*?)<\/p>/g)].slice(0,3).map(m=>plain(m[1])).join(' ');
    const refs=section.match(/<div class="exploration-links">([\s\S]*?)<\/div>/);
    const meta=plain(section.match(/<div class="exploration-place-meta">([\s\S]*?)<\/div>/)?.[1]||'');
    const data={name,date,city:cfg.city,context:note,candidate:! /原景點補充|已排入|主線補充/.test(meta),sources:sources(refs?.[1]||'')};
    discoveries++;
    return refs ? section.replace(refs[0],refs[0].replace('</div>',anchor(data)+'</div>')) : section.replace('</section>',`<div class="exploration-links">${anchor(data)}</div></section>`);
  });
  return article;
});
assert.equal(day,8);
assert.equal(rows,75);
assert.equal(discoveries,168);
fs.writeFileSync(file,html);
console.log(`Built ${rows} itinerary and ${discoveries} discovery ChatGPT links across ${day} days.`);
