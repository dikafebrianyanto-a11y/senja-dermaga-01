// The harbour board beside the water: market prices, the tackle shop,
// fishing spots, daily quests, the catch log and the species collection.
// Everything here is a decision the player makes between casts.

import { BAITS, GEAR, RARITY_COLORS, RARITY_NAMES, SPECIES, SPOTS, speciesById } from './config.js';
import { basketValue, fishValue, questProgress, spotStatus } from './state.js';

export const TABS = [
  { id: 'pasar', name: 'Pasar' },
  { id: 'toko', name: 'Toko' },
  { id: 'spot', name: 'Spot' },
  { id: 'quest', name: 'Quest' },
  { id: 'log', name: 'Log' },
  { id: 'koleksi', name: 'Koleksi' },
];

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const trendArrow = (trend) => (trend > 0 ? '<span class="up">▲</span>' : trend < 0 ? '<span class="down">▼</span>' : '<span class="flat">■</span>');

function marketPanel(state) {
  const rows = SPECIES.map((species) => {
    const mult = state.market[species.id];
    const perKg = Math.round(species.price * mult);
    const hot = mult >= 1.35 ? ' hot' : mult <= 0.75 ? ' cold' : '';
    return `<div class="row${hot}">
      <span class="dot" style="background:${species.body}"></span>
      <span class="grow"><b>${species.name}</b> <small style="display:inline">${RARITY_NAMES[species.rarity]}</small></span>
      ${trendArrow(state.marketTrend[species.id])}
      <b class="price">${perKg} dasar</b>
    </div>`;
  }).join('');
  const basket = state.basket.length
    ? state.basket.map((fish) => {
      const species = speciesById(fish.species);
      return `<div class="row"><span class="dot" style="background:${species.body}"></span>
        <span class="grow"><b>${species.name}</b><small>${fish.kg.toFixed(2)} kg · segar ${Math.round(fish.freshness * 100)}%</small></span>
        <b class="price">${fishValue(state, fish)}</b></div>`;
    }).join('')
    : '<p class="empty">Keranjang kosong. Lempar joranmu.</p>';
  return `
    <h2>Pasar Dermaga <small>harga hari ini, berubah tiap pagi</small></h2>
    <div class="list">${rows}</div>
    <h3>Keranjangmu (${state.basket.length} ikan)</h3>
    <div class="list basket">${basket}</div>
    <button class="big" data-action="sell" ${state.basket.length ? '' : 'disabled'}>
      Jual semua · ${basketValue(state)} koin
    </button>
    <p class="note">Ikan yang tidak terjual membusuk semalaman. Harga ▲ sedang naik — tahan sebentar atau jual sekarang?</p>`;
}

function shopPanel(state) {
  const baits = BAITS.map((bait) => `
    <div class="row">
      <span class="grow"><b>${bait.name}</b><small>${bait.blurb}</small></span>
      <span class="stock">×${state.baitStock[bait.id]}</span>
      <button data-action="bait" data-id="${bait.id}" ${state.coins < bait.price * 5 ? 'disabled' : ''}>Beli 5 · ${bait.price * 5}</button>
    </div>`).join('');
  const gear = GEAR.map((track) => {
    const level = state.gear[track.id];
    const maxed = level >= track.costs.length;
    const cost = maxed ? 0 : track.costs[level];
    const pips = track.levels.map((_, i) => `<i class="${i <= level ? 'on' : ''}"></i>`).join('');
    return `<div class="row gear">
      <span class="grow"><b>${track.name} — ${track.levels[level]}</b>
      <small>${maxed ? 'Sudah yang terbaik di dermaga.' : `Berikutnya: ${track.levels[level + 1]}. ${track.blurb}`}</small>
      <span class="pips">${pips}</span></span>
      ${maxed ? '<b class="price">MAX</b>' : `<button data-action="gear" data-id="${track.id}" ${state.coins < cost ? 'disabled' : ''}>Naik · ${cost}</button>`}
    </div>`;
  }).join('');
  return `
    <h2>Toko Pancing <small>${state.coins} koin di kantong</small></h2>
    <h3>Umpan</h3><div class="list">${baits}</div>
    <h3>Peralatan</h3><div class="list">${gear}</div>`;
}

function spotPanel(state) {
  const cards = SPOTS.map((spot, index) => {
    const status = spotStatus(state, index);
    const speciesHere = SPECIES.filter((s) => s.spots.includes(index))
      .map((s) => `<span class="chip" style="border-color:${RARITY_COLORS[s.rarity]}">${s.name}</span>`).join('');
    let action = '';
    if (status === 'open') {
      action = index === state.spot
        ? '<b class="here">Kamu di sini</b>'
        : `<button data-action="spot" data-id="${index}">Pindah ke sini</button>`;
    } else if (status === 'early') {
      action = `<span class="locked">Terbuka hari ${spot.unlockDay}</span>`;
    } else {
      action = `<button data-action="unlock" data-id="${index}" ${state.coins < spot.unlockCost ? 'disabled' : ''}>Buka · ${spot.unlockCost} koin</button>`;
    }
    return `<div class="card ${index === state.spot ? 'active' : ''}">
      <div class="row"><span class="grow"><b>${spot.name}</b><small>${spot.depth} · ${spot.blurb}</small></span>${action}</div>
      <div class="chips">${speciesHere}</div>
    </div>`;
  }).join('');
  return `<h2>Spot Memancing <small>spot dalam, ikan lebih besar</small></h2>${cards}`;
}

function questPanel(state) {
  const rows = state.quests.map((quest) => {
    const progress = Math.min(questProgress(state, quest), quest.n);
    const pct = Math.round((progress / quest.n) * 100);
    return `<div class="card ${quest.done ? 'done' : ''}">
      <div class="row"><span class="grow"><b>${quest.done ? '✓ ' : ''}${esc(quest.text)}</b>
      <small>${progress} / ${quest.n}</small></span><b class="price">+${quest.reward}</b></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
    </div>`;
  }).join('');
  const t = state.today;
  return `<h2>Quest Hari ${state.day} <small>hadiah langsung masuk kantong</small></h2>
    ${rows}
    <h3>Hari ini sejauh ini</h3>
    <div class="stats">
      <div><b>${t.caught}</b><small>ikan</small></div>
      <div><b>${t.kg.toFixed(1)} kg</b><small>total berat</small></div>
      <div><b>${t.earned}</b><small>koin penjualan</small></div>
      <div><b>${t.bestKg ? t.bestKg.toFixed(2) + ' kg' : '-'}</b><small>${esc(t.bestName)}</small></div>
    </div>
    <p class="note">Musim berjalan 14 hari. Target musim: 18.000 koin untuk nilai S. Sekarang ${state.coins} koin, quest selesai ${state.season.questsDone}.</p>`;
}

function logPanel(state) {
  const lines = state.log.length
    ? state.log.map((line) => `<div class="logline">${esc(line)}</div>`).join('')
    : '<p class="empty">Belum ada catatan. Ikan pertama menunggumu.</p>';
  return `<h2>Log Dermaga <small>apa yang hari ini berikan</small></h2><div class="list log">${lines}</div>`;
}

function collectionPanel(state) {
  const found = Object.keys(state.collection).length;
  const rows = SPECIES.map((species) => {
    const seen = state.collection[species.id];
    return `<div class="row ${seen ? '' : 'unseen'}">
      <span class="dot" style="background:${seen ? species.body : '#54626b'}"></span>
      <span class="grow"><b>${seen ? species.name : '???'}</b>
      <small>${RARITY_NAMES[species.rarity]} · ${species.kg[0]}–${species.kg[1]} kg · ${SPOTS[species.spots[0]].name}${species.spots.length > 1 ? ' +' : ''}</small></span>
      <b class="price">${seen ? `×${seen.count} · ${seen.bestKg.toFixed(2)}kg` : 'belum'}</b>
    </div>`;
  }).join('');
  return `<h2>Koleksi Spesies <small>${found} dari ${SPECIES.length} ditemukan</small></h2>
    <div class="list">${rows}</div>
    <p class="note">Setiap spesies baru menambah nilai akhir musim. Naga Dermaga hanya muncul saat senja di Palung Lentera.</p>`;
}

const PANELS = {
  pasar: marketPanel, toko: shopPanel, spot: spotPanel,
  quest: questPanel, log: logPanel, koleksi: collectionPanel,
};

export function renderPanel(element, state, tab) {
  element.innerHTML = PANELS[tab](state);
}

export function renderTabs(element, active) {
  element.innerHTML = TABS.map((tab) =>
    `<button class="tab ${tab.id === active ? 'active' : ''}" data-action="tab" data-id="${tab.id}">${tab.name}</button>`).join('');
}

// Bait picker under the water: one tap changes what is on the hook.
export function renderBaits(element, state) {
  element.innerHTML = BAITS.map((bait) => `
    <button class="bait ${state.bait === bait.id ? 'active' : ''}" data-action="use-bait" data-id="${bait.id}"
      ${state.baitStock[bait.id] <= 0 ? 'disabled' : ''} title="${esc(bait.blurb)}">
      ${bait.name}<small>×${state.baitStock[bait.id]}</small>
    </button>`).join('');
}
