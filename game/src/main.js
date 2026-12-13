// Senja Dermaga — a 14-day fishing season. Cast, read the bite, play the
// tension, then decide what the day was worth: sell into a rising market,
// upgrade the tackle, open deeper water, and bank 18,000 coins by the end.

import { speciesById } from './config.js';
import { sfx, toggleMute } from './audio.js';
import { biteWait, chooseSpecies, depthBand, fightTick, hookFish, rollWeight } from './fishing.js';
import { makeRng } from './random.js';
import { drawScene } from './render.js';
import { applyShot } from './shots.js';
import {
  addCatch, advanceClock, buyBait, endDay, fishValue, loadSeason, newSeason,
  saveSeason, sellBasket, settleQuests, unlockSpot, upgradeGear,
} from './state.js';
import { renderBaits, renderPanel, renderTabs } from './ui.js';

const canvas = document.getElementById('water');
const ctx = canvas.getContext('2d');
const panelEl = document.getElementById('panel');
const tabsEl = document.getElementById('tabs');
const baitsEl = document.getElementById('baits');
const castBtn = document.getElementById('cast');

const shotParam = Number(new URLSearchParams(location.search).get('shot') || 0);
let state = shotParam ? newSeason() : (loadSeason() ?? newSeason());
let tab = 'quest';
const rng = makeRng((Date.now() % 2147483647) || 12345);

const view = {
  phase: 'idle', // idle | charge | cast | wait | bite | fight | catch | banner
  power: 0,
  powerDir: 1,
  prompt: 'Tahan SPASI untuk melempar joran',
  lineTarget: null,
  fight: null,
  catchCard: null,
  banner: null,
  particles: [],
};
let timer = 0;
let pendingSpecies = null;
let pendingBand = null;
let holding = false;
let endDayArmed = false;

if (shotParam >= 1 && shotParam <= 4) tab = applyShot(state, view, shotParam);

function refresh() {
  renderTabs(tabsEl, tab);
  renderPanel(panelEl, state, tab);
  renderBaits(baitsEl, state);
  castBtn.textContent = state.finished
    ? 'Mulai musim baru'
    : view.phase === 'fight' ? 'Tahan untuk menggulung'
    : view.phase === 'bite' ? 'SENTAK!'
    : 'Tahan untuk melempar';
  if (!shotParam) saveSeason(state);
}

function splash(x, y, count = 22, power = 1) {
  for (let i = 0; i < count; i++) {
    view.particles.push({
      x, y,
      vx: (rng() - 0.5) * 190 * power,
      vy: -(60 + rng() * 190) * power,
      r: 1.6 + rng() * 3.2,
      life: 0.55 + rng() * 0.5,
    });
  }
}

function announceQuests() {
  for (const quest of settleQuests(state)) {
    state.log.unshift(`Quest selesai: ${quest.text} (+${quest.reward} koin).`);
    sfx.quest();
  }
}

// Every cast costs daylight. When the clock runs out the day closes:
// unsold fish spoil, tomorrow's market board is a new roll of the dice.
function spendTime(minutes) {
  const over = advanceClock(state, minutes);
  if (over && !state.finished) closeDay();
  return over;
}

function closeDay() {
  const summary = endDay(state);
  sfx.bell();
  view.phase = 'banner';
  view.fight = null;
  view.catchCard = null;
  view.lineTarget = null;
  if (state.finished) {
    view.banner = {
      title: `Musim selesai — nilai ${state.grade}`,
      lines: [
        `${state.coins} koin terkumpul · ${state.season.caught} ikan · ${Object.keys(state.collection).length}/12 spesies`,
        `Tangkapan terbesar: ${state.season.bestName} ${state.season.bestKg.toFixed(2)} kg · quest selesai ${state.season.questsDone}`,
        'Klik tombol di bawah untuk musim berikutnya.',
      ],
    };
    view.prompt = null;
  } else {
    view.banner = {
      title: `Senja hari ${summary.day}`,
      lines: [
        `${summary.caught} ikan (${summary.kg.toFixed(1)} kg) · penjualan ${summary.earned} koin`,
        summary.spoiled
          ? `${summary.spoiled} ikan tak terjual membusuk semalaman.`
          : 'Keranjang bersih — semua terjual.',
        `Hari ${state.day}: ${state.weather.name}. Klik untuk lanjut.`,
      ],
    };
    view.prompt = null;
  }
  refresh();
}

function startCharge() {
  if (state.finished) {
    state = newSeason(20261213 + Math.floor(rng() * 100000));
    view.phase = 'idle';
    view.banner = null;
    view.prompt = 'Musim baru. Tahan SPASI untuk melempar joran';
    refresh();
    return;
  }
  if (view.phase === 'banner') {
    view.phase = 'idle';
    view.banner = null;
    view.prompt = 'Tahan SPASI untuk melempar joran';
    refresh();
    return;
  }
  if (view.phase !== 'idle') return;
  if (state.baitStock[state.bait] <= 0) {
    view.prompt = 'Umpan habis — beli di tab Toko, atau ganti umpan di bawah';
    tab = 'toko';
    refresh();
    return;
  }
  view.phase = 'charge';
  view.power = 0;
  view.powerDir = 1;
  view.catchCard = null;
  view.prompt = null;
}

function releaseCast() {
  if (view.phase !== 'charge') return;
  state.baitStock[state.bait] -= 1;
  pendingBand = depthBand(view.power);
  pendingSpecies = chooseSpecies(state, rng, pendingBand);
  const reach = 430 + view.power * 330 + state.gear.rod * 18;
  view.lineTarget = { x: Math.min(845, reach), y: 478 + view.power * 60 };
  view.phase = 'cast';
  timer = 0.65;
  view.prompt = `Melempar ke air ${pendingBand.name.toLowerCase()}…`;
  sfx.cast();
  refresh();
}

function hookNow() {
  const kg = rollWeight(pendingSpecies, rng, pendingBand);
  view.fight = hookFish(state, pendingSpecies, kg, rng);
  view.phase = 'fight';
  view.prompt = `${pendingSpecies.name} menyambar! Tahan untuk menggulung, lepas di zona merah`;
  splash(view.lineTarget.x, view.lineTarget.y, 30, 1.2);
  sfx.hook();
  refresh();
}

function resolveFight(outcome) {
  const fight = view.fight;
  view.fight = null;
  if (outcome === 'landed') {
    const fish = addCatch(state, fight.species, fight.kg);
    view.catchCard = {
      species: fight.species, kg: fight.kg,
      value: fishValue(state, fish), basketCount: state.basket.length,
    };
    view.phase = 'catch';
    timer = 3.0;
    view.prompt = null;
    splash(330, 470, 36, 1.4);
    sfx.catchFish(fight.species.rarity);
    announceQuests();
  } else {
    const lines = {
      snap: `Senar putus! ${fight.species.name} ${fight.kg.toFixed(2)} kg kabur — naikkan senar di Toko.`,
      shake: `${fight.species.name} lepas saat senar kendur. Jangan biarkan tegangan jatuh.`,
      runout: `${fight.species.name} menarik semua senar dan pergi. Reel yang lebih baik membantu.`,
    };
    view.phase = 'idle';
    view.prompt = lines[outcome];
    state.log.unshift(lines[outcome]);
    if (outcome === 'snap') sfx.snap(); else sfx.escape();
  }
  view.lineTarget = null;
  spendTime(34 + rng() * 22);
  if (view.phase !== 'banner') refresh();
}

function press() {
  if (holding) return;
  holding = true;
  if (view.phase === 'bite') { hookNow(); return; }
  if (view.phase === 'catch') { view.catchCard = null; view.phase = 'idle'; view.prompt = 'Tahan SPASI untuk melempar lagi'; refresh(); return; }
  startCharge();
}

function release() {
  holding = false;
  releaseCast();
}

function tick(dt, t) {
  for (const p of view.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
    p.life -= dt * 1.5;
  }
  view.particles = view.particles.filter((p) => p.life > 0);

  if (view.phase === 'charge') {
    const speed = 0.95 - state.gear.rod * 0.09;
    view.power += view.powerDir * speed * dt;
    if (view.power >= 1) { view.power = 1; view.powerDir = -1; }
    if (view.power <= 0) { view.power = 0; view.powerDir = 1; }
  } else if (view.phase === 'cast') {
    timer -= dt;
    if (timer <= 0) {
      view.phase = 'wait';
      timer = biteWait(state, rng, pendingBand);
      view.prompt = 'Menunggu… perhatikan pelampungnya';
      splash(view.lineTarget.x, view.lineTarget.y, 18, 0.8);
      sfx.splash();
    }
  } else if (view.phase === 'wait') {
    timer -= dt;
    if (timer < 1.1 && timer > 0.55 && view.prompt !== 'Ada yang menyentuh umpan…') {
      view.prompt = 'Ada yang menyentuh umpan…';
      sfx.nibble();
    }
    if (timer <= 0) {
      view.phase = 'bite';
      timer = 0.95 - pendingSpecies.rarity * 0.09;
      view.prompt = '! SENTAK SEKARANG !';
      splash(view.lineTarget.x, view.lineTarget.y, 14, 0.7);
      sfx.bite();
      refresh();
    }
  } else if (view.phase === 'bite') {
    timer -= dt;
    if (timer <= 0) {
      view.phase = 'idle';
      view.lineTarget = null;
      view.prompt = 'Terlambat — umpan dimakan, ikan pergi. Lempar lagi.';
      sfx.escape();
      spendTime(26 + rng() * 14);
      if (view.phase !== 'banner') refresh();
    }
  } else if (view.phase === 'fight' && view.fight) {
    const outcome = fightTick(view.fight, holding, dt, rng);
    const fight = view.fight;
    if (fight) {
      view.lineTarget = {
        x: 330 + fight.distance * 5.1,
        y: 486 + Math.sin(t * 5) * 6 - (fight.distance < 34 ? 12 : 0),
      };
      if (fight.surge > 0 && rng() < dt * 7) splash(view.lineTarget.x, view.lineTarget.y + 8, 5, 0.9);
      if (fight.tension > 0.95 && rng() < dt * 5) sfx.strain();
    }
    if (outcome !== 'fight' && outcome !== 'surge') resolveFight(outcome);
  } else if (view.phase === 'catch') {
    timer -= dt;
    if (timer <= 0) {
      view.catchCard = null;
      view.phase = 'idle';
      view.prompt = 'Tahan SPASI untuk melempar lagi';
      refresh();
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotParam) tick(dt, now / 1000);
  drawScene(ctx, state, view, shotParam ? 40 + shotParam * 7 : now / 1000);
  requestAnimationFrame(frame);
}

// --- input: space, mouse and touch all mean the same hand on the rod ---
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') { event.preventDefault(); if (!event.repeat) press(); }
  const tabKeys = { Digit1: 'pasar', Digit2: 'toko', Digit3: 'spot', Digit4: 'quest', Digit5: 'log', Digit6: 'koleksi' };
  if (tabKeys[event.code]) { tab = tabKeys[event.code]; refresh(); }
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space') { event.preventDefault(); release(); }
});
for (const el of [canvas, castBtn]) {
  el.addEventListener('pointerdown', (event) => { event.preventDefault(); press(); });
  el.addEventListener('pointerup', release);
  el.addEventListener('pointerleave', release);
}

document.getElementById('end-day').addEventListener('click', () => {
  if (view.phase === 'fight' || view.phase === 'banner' || state.finished) return;
  if (state.basket.length && !endDayArmed) {
    endDayArmed = true;
    view.prompt = `${state.basket.length} ikan belum terjual dan akan membusuk. Klik "Akhiri hari" lagi untuk tetap tidur, atau jual dulu di tab Pasar.`;
    tab = 'pasar';
    refresh();
    return;
  }
  endDayArmed = false;
  closeDay();
});

document.getElementById('mute').addEventListener('click', (event) => {
  event.target.textContent = toggleMute() ? 'Suara: mati' : 'Suara: nyala';
});

// --- harbour board actions ---
document.getElementById('board').addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const { action, id } = button.dataset;
  if (action === 'tab') tab = id;
  if (action === 'sell') {
    const earned = sellBasket(state);
    if (earned) { sfx.coin(); announceQuests(); }
  }
  if (action === 'bait' && buyBait(state, id)) sfx.buy();
  if (action === 'gear' && upgradeGear(state, id)) sfx.buy();
  if (action === 'unlock' && unlockSpot(state, Number(id))) { sfx.bell(); }
  if (action === 'spot') {
    state.spot = Number(id);
    view.prompt = `Pindah ke ${state.log.length ? '' : ''}spot baru. Tahan SPASI untuk melempar`;
    spendTime(20);
  }
  refresh();
});
baitsEl.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action="use-bait"]');
  if (!button || button.disabled) return;
  state.bait = button.dataset.id;
  refresh();
});

refresh();
requestAnimationFrame(frame);

// A tiny handle for play-testing from the console.
window.senjaDermaga = { get state() { return state; }, view, speciesById };
