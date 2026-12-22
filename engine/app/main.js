/** The prototype page: three linked films and the component workshop, routed on the hash. */
import { Player, Workshop } from '../lib/index.js';
import computer from '../scenes/exploded-computer.js';
import switching from '../scenes/switch.js';
import adder from '../scenes/adder.js';

const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const films = { computer, switch: switching, adder };
let player = null, workshop = null, view = null, diving = false;

const say = (t) => new Promise((r) => { $('status').textContent = t; requestAnimationFrame(() => setTimeout(r, 0)); });
const wanted = () => { const h = location.hash.slice(1); return films[h] || h === 'workshop' ? h : 'computer'; };

async function show() {
  const next = wanted(), first = !player;
  if (next === view || diving) return;
  const through = !first && view !== 'workshop' && next !== 'workshop' && !still; // films are joined by a dive
  view = next;
  for (const a of document.querySelectorAll('.top nav a')) a.toggleAttribute('aria-current', a.hash === `#${view}`);
  if (first) { await say('Building the parts'); player = new Player($('player'), { onDive: (id) => { location.hash = id; } }); }
  const { engine } = player, inShop = view === 'workshop';
  $('player').hidden = inShop; $('workshop').hidden = !inShop;
  engine.attach(inShop ? $('workshop') : $('player'));
  if (inShop) {
    workshop ||= new Workshop($('workshop'), engine);
    if (still) workshop.turning = false;
    workshop.show();
  } else {
    if (through) { diving = true; await engine.dive(films[view]); diving = false; }
    else engine.load(films[view]);
    if (still) player.seek(films[view].still ?? 0); else player.play();
  }
  window.started = true;
  engine.start();
  $('wait').classList.add('done');
  if (wanted() !== view) show(); // the address changed during a dive
}

// printed and engraved text on the models uses the same typeface, so load it first
await Promise.race([
  Promise.all([300, 400, 500].map((w) => document.fonts.load(`${w} 20px "IBM Plex Sans Condensed"`))).catch(() => {}),
  new Promise((r) => setTimeout(r, 2500)),
]);
addEventListener('hashchange', show);
window.oic = { get player() { return player; }, get workshop() { return workshop; } };
await show();
