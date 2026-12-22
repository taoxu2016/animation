/**
 * Drives the real page and checks every control, without needing a graphics card.
 *   npm install puppeteer-core   (anywhere above this folder)
 *   node tools/check.mjs         CHROME=/path/to/chrome if it is not google-chrome
 */
import { open } from './browser.mjs';
const s = await open('#computer', { w: 1280, h: 800 });
await s.page.waitForFunction('window.oic && window.started', { timeout: 25000 });
const out = await s.page.evaluate(async () => {
  const P = oic.player, e = P.engine, R = []; e.stop(); e.start = () => {}; e.draw = () => {};
  const run = (t) => { for (let i = 0; i < t / 0.05; i++) e.step(0.05); };
  const ok = (n, v) => R.push((v ? 'ok   ' : 'FAIL ') + n);
  const key = (k) => dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  const near = (a, b, d = 1e-3) => Math.abs(a - b) < d;
  ok('film plays on arrival', P.film.playing); run(1); ok('time advances', P.film.time > 0.8);
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); ok('space pauses', !P.film.playing);
  const t0 = P.film.time; document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); ok('right arrow skips 5 s', near(P.film.time, t0 + 5));
  // scrubbing is a pure function of time
  const snap = () => { const a = []; for (const it of P.stage.items.values()) a.push(...it.holder.position.toArray(), it.component.open, it.component.reveal); return a.map((v) => v.toFixed(5)).join(); };
  P.seek(14); const A = snap(); P.seek(80); P.seek(3); P.seek(14); ok('scrubbing back gives the same frame', A === snap());
  P.seek(0); const rest = snap(); P.seek(91); run(0.1); ok('assembled at the end exactly as at the start', rest === snap());
  P.explodeBtn.click(); run(4); ok('take apart button', P.stage.explode === 1 && P.explodeBtn.textContent === 'Put together');
  ok('all labels in explore mode', [...P.callouts.items.values()].filter((i) => i.want).length === P.callouts.items.size);
  P.explodeBtn.click(); run(4); ok('put together button', P.stage.explode === 0);
  const eye = P.parts.querySelector('li[data-id="gpu"] .small'); eye.click(); run(1); ok('hide a part', P.stage.get('gpu').reveal === 0 && !P.stage.get('gpu').visible || P.stage.get('gpu').reveal === 0);
  P.seek(20); ok('hidden part stays hidden while scrubbing', P.stage.get('gpu').reveal === 0); eye.click(); run(1); ok('show it again', P.stage.get('gpu').reveal === 1);
  for (const id of P.stage.groups.keys()) { P.select(id); run(1.8); ok(`select ${id}`, !P.card.hidden && P.card.querySelector('h2').textContent.length > 2); const b = [...P.card.querySelectorAll('.pill')].find((x) => /Open/.test(x.textContent)); if (b) { b.click(); run(2); ok(`  open ${id}`, P.stage.groups.get(id).items[0].component.open === 1); } }
  key('Escape'); run(2); ok('escape closes the card', P.card.hidden); ok('everything visible again', [...P.stage.groups.values()].every((g) => (g.clear ?? 1) === 1));
  ok('parts closed again', [...P.stage.items.values()].every((i) => i.component.open < 1e-6));
  for (const c of P.stage.circuits.values()) { const l = c.level > 0.5; c.button.click(); run(1); ok(`toggle ${c.id}`, (c.level > 0.5) !== l); }
  P.play(); run(0.2); ok('play returns to film camera', e.rig.mode === 'film');
  P.labelBtn.click(); run(0.5); ok('labels off', [...P.callouts.items.values()].every((i) => !i.want)); P.labelBtn.click();
  P.seek(20); P.play(); const T = P.film.time; P.scrub.value = 700; P.scrub.oninput(); run(0.5); ok('scrub while playing', P.film.time > 63 && P.film.playing);
  P.select('cpu'); run(1); [...P.card.querySelectorAll('.pill')].find((x) => /transistor/.test(x.textContent)).click();
  await new Promise((r) => setTimeout(r, 50)); for (let i = 0; i < 40; i++) { e.step(0.1); await new Promise((r) => setTimeout(r, 0)); }
  ok('dive from processor to transistor', location.hash === '#switch' && P.stage.def.id === 'switch');
  P.seek(45.9); P.play(); for (let i = 0; i < 60; i++) { e.step(0.1); await new Promise((r) => setTimeout(r, 2)); } ok('film leads into the next scene', P.stage.def.id === 'adder');
  P.film.pause(); const ad0 = P.stage.get('adder').params; P.seek(15.1); const slow = ad0.settle; P.seek(33 + 5.1 / 4); ok('a clip replayed at four times the speed shows the same moment', near(slow, ad0.settle, 0.002) && slow > 0.4 && P.stage.pace === 4);
  P.seek(40); ok('pace returns to normal after a clip', P.stage.pace === 1);
  { const { slowness } = await import('/lib/ui/Player.js'); ok('slow-motion note follows the pace', slowness(1e9) === 'Signals slowed about a billion times' && slowness(1e9, 0.25) === 'Signals slowed about 4 billion times' && slowness(1e9, 2) === 'Signals slowed about 500 million times'); }
  P.film.pause(); P.seek(30); ok('gates compute 2 + 3 = 5', P.stage.get('adder').sum === 5);
  { const base = (await import('/scenes/adder.js')).default; e.load({ ...base, id: 'long', next: undefined, film(tl) { for (let i = 0; i < 30; i++) tl.chapter(i * 120, `Chapter ${i + 1}`).caption(i * 120, 5, 'x'); tl.duration = 3600; } }); P.film.pause(); P.seek(1801); ok('an hour with thirty chapters', P.film.duration === 3600 && P.film.chapterAt().title === 'Chapter 16' && P.root.classList.contains('tight') && P.chapters.scrollWidth <= P.chapters.clientWidth + 1); }
  location.hash = 'workshop'; await new Promise((r) => setTimeout(r, 300));
  const W = oic.workshop, bad = [];
  let n = 0;
  for (const id of W.buttons.keys()) { try { W.show(id); run(0.2); for (const f of W.panel.querySelectorAll('.field input[type=range]')) { f.value = (+f.min + +f.max) / 2; f.oninput(); f.onchange(); run(0.05); } for (const f of W.panel.querySelectorAll('.field select')) for (const o of f.options) { f.value = o.value; f.onchange(); } for (const f of W.panel.querySelectorAll('.field input[type=checkbox]')) { f.click(); f.click(); } run(0.1); n++; } catch (x) { bad.push(id + ': ' + x.message); } }
  ok(`workshop: ${n} components, every control moved`, !bad.length); R.push(...bad);
  location.hash = 'computer'; await new Promise((r) => setTimeout(r, 1500)); ok('back to the film from the workshop', P.stage.def.id === 'exploded-computer' && !P.root.hidden);
  R.push('memory ' + JSON.stringify(e.renderer.info.memory));
  // exhaustively check the adder
  const { create } = await import('/lib/index.js'); const ad = create('adder', { bits: 4 }); let wrong = 0; for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { ad.set('a', a); ad.set('b', b); if (ad.sum !== a + b) wrong++; } ok('adder: all 256 sums right', !wrong);
  return R;
});
console.log(out.join('\n')); await s.close();
process.exit(out.some((l) => l.startsWith('FAIL')) || s.errors.length ? 1 : 0);
