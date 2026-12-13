// Campaign state for one 14-day season at the harbour: the clock, the
// basket, the market board, daily quests and everything the shop changes.

import {
  BAITS, DAY_END, DAY_START, GEAR, QUEST_TEMPLATES, SEASON_DAYS, SEASON_GOAL,
  SPECIES, SPOTS, WEATHERS, speciesById,
} from './config.js';
import { between, clamp, makeRng, pick } from './random.js';

export function newSeason(seed = 20261213) {
  const state = {
    seed,
    day: 1,
    clock: DAY_START,
    coins: 90,
    banked: 0,
    spot: 0,
    unlockedSpots: [true, false, false, false],
    bait: 'cacing',
    baitStock: { cacing: 14, roti: 4, udang: 0, cumi: 0, lumut: 0 },
    gear: { rod: 0, reel: 0, line: 0, cooler: 0, lantern: 0 },
    basket: [], // {species, kg, freshness, price}
    log: [], // newest first, human readable catch lines
    collection: {}, // species id -> {count, bestKg}
    weather: WEATHERS[0],
    market: {}, // species id -> multiplier
    marketTrend: {}, // species id -> -1, 0, 1 against yesterday
    quests: [],
    today: freshDayStats(),
    season: { caught: 0, earned: 0, bestKg: 0, bestName: '-', questsDone: 0 },
    finished: false,
    grade: null,
  };
  rollDay(state, true);
  return state;
}

function freshDayStats() {
  return { caught: 0, kg: 0, earned: 0, rare: 0, species: {}, bestName: '-', bestKg: 0 };
}

export function clockLabel(state) {
  const h = Math.floor(state.clock / 60);
  const m = Math.floor(state.clock % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function dayProgress(state) {
  return clamp((state.clock - DAY_START) / (DAY_END - DAY_START), 0, 1);
}

// A new morning: weather, a fresh market board and three quests on the pier.
export function rollDay(state, first = false) {
  const rng = makeRng(state.seed + state.day * 7919);
  state.weather = state.day === SEASON_DAYS ? WEATHERS[4] : pick(rng, WEATHERS);
  const yesterday = state.market;
  state.market = {};
  state.marketTrend = {};
  for (const species of SPECIES) {
    const drift = between(rng, -0.28, 0.34);
    const before = yesterday[species.id] ?? 1;
    const now = clamp(before * (1 + drift) * 0.55 + between(rng, 0.72, 1.45) * 0.45, 0.55, 1.9);
    state.market[species.id] = now;
    state.marketTrend[species.id] = now > before + 0.04 ? 1 : now < before - 0.04 ? -1 : 0;
  }
  const templates = [...QUEST_TEMPLATES];
  state.quests = [];
  for (let i = 0; i < 3 && templates.length; i++) {
    const template = templates.splice(Math.floor(rng() * templates.length), 1)[0];
    const made = template.make(rng);
    state.quests.push({
      id: template.id, n: made.n, text: template.text(made),
      reward: template.reward(made), done: false, claimed: false,
    });
  }
  if (!first) state.today = freshDayStats();
}

export function questProgress(state, quest) {
  const t = state.today;
  if (quest.id === 'count') return t.caught;
  if (quest.id === 'weight') return Math.floor(t.kg * 10) / 10;
  if (quest.id === 'earn') return t.earned;
  if (quest.id === 'rare') return t.rare;
  if (quest.id === 'species') return Object.keys(t.species).length;
  return 0;
}

// Quests pay out the moment they complete, with a line for the log.
export function settleQuests(state) {
  const paid = [];
  for (const quest of state.quests) {
    if (!quest.done && questProgress(state, quest) >= quest.n) {
      quest.done = true;
      quest.claimed = true;
      state.coins += quest.reward;
      state.season.questsDone += 1;
      paid.push(quest);
    }
  }
  return paid;
}

// What one fish in the basket is worth right now. The catalogue price is
// a one-kilo specimen; weight adds value with diminishing returns, then
// the day's market swing, freshness and the cooler have their say.
export function fishValue(state, fish) {
  const species = speciesById(fish.species);
  const coolerBonus = 1 + state.gear.cooler * 0.09;
  const fresh = 0.55 + 0.45 * fish.freshness;
  const weightFactor = 0.45 + 0.55 * Math.pow(fish.kg, 0.7);
  return Math.max(1, Math.round(species.price * weightFactor * state.market[fish.species] * fresh * coolerBonus));
}

export function basketValue(state) {
  return state.basket.reduce((sum, fish) => sum + fishValue(state, fish), 0);
}

export function addCatch(state, species, kg) {
  const fish = { species: species.id, kg, freshness: 1 };
  state.basket.push(fish);
  const seen = state.collection[species.id] ?? { count: 0, bestKg: 0 };
  seen.count += 1;
  seen.bestKg = Math.max(seen.bestKg, kg);
  state.collection[species.id] = seen;
  const t = state.today;
  t.caught += 1;
  t.kg += kg;
  if (species.rarity >= 1) t.rare += 1;
  t.species[species.id] = true;
  if (kg > t.bestKg) { t.bestKg = kg; t.bestName = species.name; }
  state.season.caught += 1;
  if (kg > state.season.bestKg) { state.season.bestKg = kg; state.season.bestName = species.name; }
  state.log.unshift(`${clockLabel(state)} — ${species.name} ${kg.toFixed(2)} kg masuk keranjang.`);
  state.log = state.log.slice(0, 40);
  return fish;
}

// Selling empties the basket into coins; the day remembers what it was worth.
export function sellBasket(state) {
  if (!state.basket.length) return 0;
  const earned = basketValue(state);
  state.coins += earned;
  state.today.earned += earned;
  state.season.earned += earned;
  state.log.unshift(`${clockLabel(state)} — ${state.basket.length} ikan terjual ${earned} koin di pasar dermaga.`);
  state.basket = [];
  return earned;
}

// Time passes with every cast; fish in the basket slowly lose freshness.
export function advanceClock(state, minutes) {
  state.clock = Math.min(DAY_END, state.clock + minutes);
  const decay = minutes / 600 * (1 - state.gear.cooler * 0.18);
  for (const fish of state.basket) fish.freshness = clamp(fish.freshness - decay, 0.15, 1);
  return state.clock >= DAY_END;
}

export function buyBait(state, baitId, amount = 5) {
  const bait = BAITS.find((b) => b.id === baitId);
  const cost = bait.price * amount;
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.baitStock[baitId] += amount;
  return true;
}

export function upgradeGear(state, gearId) {
  const track = GEAR.find((g) => g.id === gearId);
  const level = state.gear[gearId];
  if (level >= track.costs.length) return false;
  const cost = track.costs[level];
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.gear[gearId] += 1;
  state.log.unshift(`${track.name} naik: ${track.levels[level + 1]}.`);
  return true;
}

export function spotStatus(state, index) {
  const spot = SPOTS[index];
  if (state.unlockedSpots[index]) return 'open';
  if (state.day < spot.unlockDay) return 'early';
  return 'buyable';
}

export function unlockSpot(state, index) {
  const spot = SPOTS[index];
  if (spotStatus(state, index) !== 'buyable' || state.coins < spot.unlockCost) return false;
  state.coins -= spot.unlockCost;
  state.unlockedSpots[index] = true;
  state.log.unshift(`Spot baru terbuka: ${spot.name}.`);
  return true;
}

// Ending a day banks nothing automatically — unsold fish spoil overnight,
// which is the whole point of reading the market before dark.
export function endDay(state) {
  const spoiled = state.basket.length;
  const summary = {
    day: state.day, caught: state.today.caught, kg: state.today.kg,
    earned: state.today.earned, bestName: state.today.bestName,
    bestKg: state.today.bestKg, spoiled, coins: state.coins,
  };
  state.basket = [];
  if (state.day >= SEASON_DAYS) {
    state.finished = true;
    state.banked = state.coins;
    state.grade = seasonGrade(state);
  } else {
    state.day += 1;
    state.clock = DAY_START;
    rollDay(state);
  }
  return summary;
}

export function seasonGrade(state) {
  const score = state.coins + Object.keys(state.collection).length * 120 + state.season.questsDone * 60;
  if (score >= SEASON_GOAL) return 'S';
  if (score >= SEASON_GOAL * 0.72) return 'A';
  if (score >= SEASON_GOAL * 0.5) return 'B';
  if (score >= SEASON_GOAL * 0.32) return 'C';
  return 'D';
}

export function saveSeason(state) {
  try { localStorage.setItem('senja-dermaga', JSON.stringify(state)); } catch { /* private mode */ }
}

export function loadSeason() {
  try {
    const raw = localStorage.getItem('senja-dermaga');
    if (!raw) return null;
    const state = JSON.parse(raw);
    return state && state.day >= 1 && !state.finished ? state : null;
  } catch { return null; }
}
