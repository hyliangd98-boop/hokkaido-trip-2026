import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root = path.resolve(import.meta.dirname, '..');
const pages = ['index.html', 'itinerary.html', 'rental.html', 'weather.html', 'map.html', 'snowmobile.html', 'stays.html', 'other-places.html'];
const ctx = { window: {} };
for (const file of ['itinerary-places.js', 'itinerary-routes.js']) vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), ctx);
const places = ctx.window.ITINERARY_PLACES;
const days = ctx.window.ITINERARY_ROUTES;
assert.equal(days.length, 8);
assert.equal(new Set(places.map(p => p.id)).size, places.length);
for (const place of places) {
  assert.equal(place.photos.length, 3, `${place.id}: photos`);
  assert.equal(new Set(place.photos.map(p => p.url)).size, 3, `${place.id}: distinct photos`);
  for (const day of place.days) assert(days[day - 1].stops.concat(days[day - 1].optional).some(s => s.id === place.id), `${place.id}: map day ${day}`);
}
assert(days[2].stops.some(s => s.id === 'hanazono'));
assert(days[2].optional.some(s => s.id === 'whiteisle'));
assert(days[4].optional.some(s => /美唄/.test(s.name)));
for (const [day, id] of [[6, 'mildseven'], [7, 'kofuku']]) {
  assert(days[day - 1].optional.some(s => s.id === id), `${id}: pending candidate marker`);
  assert(!days[day - 1].stops.some(s => s.id === id), `${id}: not confirmed as primary stop`);
}
assert(places.find(p => p.id === 'mildseven').note.includes('歷史照片'), 'mildseven: historical photos warning');
assert(places.find(p => p.id === 'falls').note.includes('蒂芬妮綠'), 'falls: photo preference');
const dynamicIds = new Set(days.map(d => `day-${d.day}`));
for (const p of places) for (const day of p.days) dynamicIds.add(`place-${day}-${p.id}`);
for (const file of pages) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  const nav = html.match(/<nav class="nav"[\s\S]*?<\/nav>/)?.[0];
  assert(nav, `${file}: nav`);
  assert.equal([...nav.matchAll(/<a /g)].length, pages.length, `${file}: all pages accessible`);
  assert.equal([...nav.matchAll(/aria-current="page"/g)].length, 1, `${file}: active page`);
  for (const page of pages) assert(nav.includes(`href="${page}"`), `${file}: ${page} nav`);
  assert(!/202602188790|6398654|5747085295|t8440304@gmail\.com|expenses\.md|88,881|19,051|12,300/.test(html), `${file}: private booking or ledger content`);
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|tel:|data:)/.test(href)) continue;
    const [target, hash] = href.split('#');
    const destination = path.resolve(root, (target || file).split('?')[0]);
    assert(fs.existsSync(destination), `${file}: missing ${href}`);
    if (hash) {
      const text = fs.readFileSync(destination, 'utf8');
      assert(text.includes(`id="${hash}"`) || (destination.endsWith('itinerary.html') && dynamicIds.has(hash)), `${file}: missing fragment ${href}`);
    }
  }
}
const weather = fs.readFileSync(path.join(root, 'weather.html'), 'utf8');
assert(!/尚未發布|要等 9\/18|走 274／237|千歲—支笏湖—函館|block_no=00&amp;/.test(weather));
const rental = fs.readFileSync(path.join(root, 'rental.html'), 'utf8');
assert(!rental.includes('上午開車遊函館'));
const itinerary = fs.readFileSync(path.join(root, 'itinerary.html'), 'utf8');
assert(itinerary.includes('OMO5 小樽') && itinerary.includes('PINN-N4E2Ⅱ'));
assert(!itinerary.includes('僅 12/12 飯店已提供訂單'));
assert(days[1].stops.some(s => s.id === 'melonpan'));
assert(days[1].optional.some(s => s.id === 'kodomonokuni'));
assert(places.find(p => p.id === 'kodomonokuni').note.includes('冬季休園'));
assert(days[3].stops.some(s => s.id === 'kitty'));
assert(days[3].stops.some(s => s.id === 'kiyota'));
assert(!days[3].stops.some(s => s.id === 'memento'), 'memento moved off Dec15');
assert(days[4].stops.some(s => s.id === 'memento'), 'memento conditional Dec16');
assert(days[5].stops.some(s => s.id === 'koyamame'), 'coffee Dec17 primary target');
assert(!days[6].stops.some(s => s.id === 'mikuni'), 'Mikuni not on revised primary');
assert(days[3].optional.some(s => s.id === 'aquarium'));
assert(!days[3].stops.some(s => s.id === 'aquarium'));
assert(days[4].stops.some(s => s.id === 'moere'));
assert(days[6].stops.some(s => s.id === 'zoo'), 'Asahiyama retained Dec18');
assert(itinerary.includes('15:15–16:00') && itinerary.includes('16:00–17:00'));
assert(itinerary.includes('11:00–12:30') && itinerary.includes('11/30'));
assert(itinerary.includes('不等於PINN已續住'));
assert(itinerary.includes('15:00 還車'));
assert(!itinerary.includes('已設定每天台灣時間09:00檢查'));
assert(itinerary.includes('itinerary-routes.js?v=20261129'), 'route cache invalidation');
console.log(`PASS: ${pages.length} pages, ${places.length} places, 8 maps, 3 photos per place, navigation, local links, privacy and stale-content guards.`);
vm.runInNewContext(fs.readFileSync(path.join(root, 'other-places.js'), 'utf8'), ctx);
assert.equal(ctx.window.OTHER_PLACES.length, 14);
const extraHtml = fs.readFileSync(path.join(root, 'other-places.html'), 'utf8');
assert.equal([...extraHtml.matchAll(/<iframe /g)].length, 14);
assert.equal([...extraHtml.matchAll(/<img /g)].length, 42);
for (const place of ctx.window.OTHER_PLACES) {
  assert.equal(place.photos.length, 3);
  assert.equal(new Set(place.photos.map(p => p.url)).size, 3);
  assert(extraHtml.includes(`id="${place.id}"`));
  assert(place.maps.startsWith('https://www.google.com/maps/'));
}
console.log('PASS: 14 extra wishlist entries, 42 distinct-per-place photos, 14 maps; Nov19 mainline/optional and reservation-status guards.');

// The journal is a presentation layer over the same complete HTML schedule.
const journal = fs.readFileSync(path.join(root, 'journey.js'), 'utf8');
const configSource = journal.match(/const configs = (\[[\s\S]*?\n  \]);/);
assert(configSource, 'journal: eight-day presentation configuration');
const configs = vm.runInNewContext(`(${configSource[1]})`, {}, {timeout:1000});
const sourceDays = [...itinerary.matchAll(/<article class="day-card\b[\s\S]*?<\/article>/g)];
assert.equal(configs.length, 8);
assert.equal(sourceDays.length, 8);
configs.forEach((config, i) => {
  const entries = [...sourceDays[i][0].matchAll(/<li><time>/g)];
  assert.equal(config.rows.length, entries.length, `journal day ${i+1}: all original time slots retained`);
  for (const [, ...ids] of config.rows) for (const id of ids) {
    assert(days[i].stops.concat(days[i].optional).some(p => p.id === id), `journal day ${i+1}: ${id} map membership`);
  }
});
assert(journal.includes('d.open=true'), 'journal: notes/photos open by default');
assert(!itinerary.includes('src="itinerary-gallery.js'), 'journal: no duplicate legacy renderer');
vm.runInNewContext(fs.readFileSync(path.join(root, 'journey-shell.js'), 'utf8'), ctx);
for (const page of pages) assert(ctx.window.JOURNEY_SHELL.includes(`href="${page}"`), `journal shell: ${page} navigation`);
for (const page of pages.filter(p=>p!=='itinerary.html')) assert(fs.readFileSync(path.join(root,page),'utf8').includes('site-theme.css?v=20261129'), `${page}: shared journal theme`);
for (const file of ['journey.js','journey-shell.js','journey.css','site-theme.css']) {
  assert(!/202602188790|6398654|5747085295|t8440304@gmail\.com|19,051|12,300/.test(fs.readFileSync(path.join(root,file),'utf8')), `${file}: private data guard`);
}
console.log('PASS: eight-day journal preserves every current source time slot; details/photos default open, all pages themed, public source privacy guards.');

// Nov29 confirmed bookings must agree across fallback, journal and map data.
assert(itinerary.includes('瀾山酒店 · 長沼 · 已預訂'));
assert(itinerary.includes('koyamame roastery已確認12/17 11:00、2人'));
assert(itinerary.includes('Henry已核對原訂單含早餐'));
for (const d of [days[4],days[5]]) {
  const stay=d.stops.find(p=>p.id==='sapporo-extra');
  assert(stay.name.includes('瀾山') && stay.lat===42.9313057 && stay.lon===141.726833, 'Nov29 actual Naganuma hotel map');
}
assert(!journal.includes('未收到訂位確認'));
for (const f of [...pages,'journey.js','journey-shell.js','itinerary-routes.js','itinerary-places.js']) {
  assert(!/select-type\.com\/rsv\/cancel|tablecheck\.com\/(?:en\/)?reservation\/|@gmail\.com|8,153|19,051/.test(fs.readFileSync(path.join(root,f),'utf8')), `${f}: Nov29 private booking data`);
}
assert(extraHtml.includes('id="recent-research"') && extraHtml.includes('STER-MC') && extraHtml.includes('AOAO SAPPORO'));
console.log('PASS: Nov29 hotel coordinates, confirmed reservations, breakfast and supplemental research; private confirmation details excluded.');
