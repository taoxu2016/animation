/**
 * Save pictures of chosen moments, to look at or to compare after a change.
 *   node tools/stills.mjs computer 4 17.5 36 73        scene, then seconds
 *   node tools/stills.mjs workshop ram transistor bus   workshop, then component ids
 * Options in the environment: W, H (size), OUT (folder, default ./stills)
 */
import fs from 'node:fs';
import { open } from './browser.mjs';

const [view = 'computer', ...list] = process.argv.slice(2), out = process.env.OUT || 'stills';
fs.mkdirSync(out, { recursive: true });
const s = await open(`#${view}`, { w: +(process.env.W || 1280), h: +(process.env.H || 800) });
await s.page.evaluate(() => { const e = oic.player.engine; e.stop(); e.fixedRatio = 1; e.resize(); });
for (const item of list) {
  await s.page.evaluate((view, item) => {
    const P = oic.player, e = P.engine;
    if (view === 'workshop') oic.workshop.show(item); else { P.film.pause(); P.seek(+item); }
    for (let i = 0; i < 12; i++) e.step(0.05);
    e.shadowsDirty = true; e.draw();
  }, view, item);
  await new Promise((r) => setTimeout(r, 600)); // captions fade in on the page's own clock
  await s.page.evaluate(() => oic.player.engine.draw());
  await s.page.screenshot({ path: `${out}/${view}-${item}.jpg`, type: 'jpeg', quality: 90 });
  console.log(`${out}/${view}-${item}.jpg`);
}
await s.close();
process.exit(s.errors.length ? 1 : 0);
