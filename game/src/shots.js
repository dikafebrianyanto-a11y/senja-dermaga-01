// Deterministic scenes for the four screenshots, reached with ?shot=1..4.
// Each one stages a real moment of the game — a fight, the market board,
// a landed catch with its log, and the deep spot late in the season —
// using the same state and rendering the player sees.

import { speciesById } from './config.js';
import { hookFish } from './fishing.js';
import { makeRng } from './random.js';
import { addCatch, rollDay } from './state.js';

function stockBasket(state, catches) {
  state.basket = [];
  state.log = [];
  for (const [id, kg, freshness] of catches) {
    const fish = addCatch(state, speciesById(id), kg);
    fish.freshness = freshness;
  }
}

function knowSpecies(state, ids) {
  for (const id of ids) {
    if (!state.collection[id]) state.collection[id] = { count: 2, bestKg: speciesById(id).kg[1] * 0.7 };
  }
}

export function applyShot(state, view, shot) {
  const rng = makeRng(987654);
  if (shot === 1) {
    // Cover: a tenggiri on the line at Karang Biru, tension in the green.
    state.day = 7; state.clock = 16 * 60 + 40; state.coins = 1840; state.spot = 2;
    state.unlockedSpots = [true, true, true, false];
    state.gear = { rod: 2, reel: 2, line: 1, cooler: 2, lantern: 1 };
    state.bait = 'cumi'; state.baitStock.cumi = 9;
    rollDay(state);
    stockBasket(state, [['kakap', 2.4, 0.92], ['kerapu', 1.8, 0.88], ['kembung', 0.6, 0.95], ['tongkol', 3.1, 0.8], ['bawal', 1.2, 0.97]]);
    knowSpecies(state, ['teri', 'kembung', 'selar', 'bandeng', 'kakap', 'kerapu', 'tongkol', 'bawal']);
    state.today.earned = 412;
    view.phase = 'fight';
    view.fight = hookFish(state, speciesById('tenggiri'), 4.6, rng);
    view.fight.tension = 0.62;
    view.fight.distance = 27;
    view.fight.stamina = view.fight.maxStamina * 0.45;
    view.fight.surge = 0.8;
    view.lineTarget = { x: 618, y: 472 };
    view.prompt = 'Tenggiri melawan! Tahan untuk menggulung, lepas di zona merah';
    return 'quest';
  }
  if (shot === 2) {
    // The market board on a morning when kakap prices are up.
    state.day = 5; state.clock = 13 * 60 + 20; state.coins = 965; state.spot = 1;
    state.unlockedSpots = [true, true, false, false];
    state.gear = { rod: 1, reel: 1, line: 1, cooler: 1, lantern: 0 };
    rollDay(state);
    state.market.kakap = 1.62; state.marketTrend.kakap = 1;
    state.market.bandeng = 1.38; state.marketTrend.bandeng = 1;
    state.market.teri = 0.68; state.marketTrend.teri = -1;
    stockBasket(state, [['kakap', 2.9, 0.94], ['kakap', 1.7, 0.9], ['bandeng', 1.4, 0.96], ['bandeng', 0.9, 0.85], ['kembung', 0.7, 0.98], ['selar', 0.5, 0.9]]);
    knowSpecies(state, ['teri', 'kembung', 'selar', 'bandeng', 'kakap']);
    view.phase = 'idle';
    view.prompt = 'Harga kakap naik hari ini — jual sekarang atau kejar satu lagi?';
    return 'pasar';
  }
  if (shot === 3) {
    // A catch just landed, counted in the basket, written in the log.
    state.day = 4; state.clock = 11 * 60 + 5; state.coins = 620; state.spot = 1;
    state.unlockedSpots = [true, true, false, false];
    state.gear = { rod: 1, reel: 0, line: 1, cooler: 1, lantern: 0 };
    rollDay(state);
    stockBasket(state, [['bandeng', 1.1, 0.9], ['kembung', 0.55, 0.93], ['selar', 0.4, 0.97], ['kakap', 2.65, 1]]);
    knowSpecies(state, ['teri', 'kembung', 'selar', 'bandeng', 'kakap']);
    view.phase = 'catch';
    view.catchCard = { species: speciesById('kakap'), kg: 2.65, value: 164, basketCount: 4 };
    view.lineTarget = { x: 560, y: 486 };
    view.prompt = null;
    return 'log';
  }
  // Late season at the glowing deep spot, collection nearly complete.
  state.day = 12; state.clock = 17 * 60 + 25; state.coins = 4210; state.spot = 3;
  state.unlockedSpots = [true, true, true, true];
  state.gear = { rod: 3, reel: 2, line: 2, cooler: 2, lantern: 3 };
  state.bait = 'lumut'; state.baitStock.lumut = 6;
  rollDay(state);
  stockBasket(state, [['pari', 6.2, 0.95], ['marlin', 11.4, 0.9], ['tongkol', 3.8, 0.86]]);
  knowSpecies(state, ['teri', 'kembung', 'selar', 'bandeng', 'kakap', 'kerapu', 'tongkol', 'bawal', 'tenggiri', 'pari', 'marlin']);
  state.season.questsDone = 19;
  view.phase = 'fight';
  view.fight = hookFish(state, speciesById('naga'), 9.8, rng);
  view.fight.tension = 0.74;
  view.fight.distance = 31;
  view.fight.stamina = view.fight.maxStamina * 0.58;
  view.lineTarget = { x: 640, y: 466 };
  view.prompt = 'NAGA DERMAGA! Senja terakhir di Palung Lentera';
  return 'koleksi';
}
