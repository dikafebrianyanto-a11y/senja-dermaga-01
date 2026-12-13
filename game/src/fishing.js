// The cast itself: choosing a depth, waiting for the bite, reading the
// hook window and playing the tension while the fish runs. Pure logic —
// main.js feeds it input and render.js draws what it decides.

import { SPECIES } from './config.js';
import { between, clamp, weightedPick } from './random.js';

// Cast power 0..1 lands the bait in one of three depth bands. Deeper water
// holds bigger fish but asks more of the rod to reach cleanly.
export function depthBand(power) {
  if (power < 0.38) return { id: 'dangkal', name: 'Dangkal', rareBonus: 0.7, sizeBonus: 0.85 };
  if (power < 0.74) return { id: 'sedang', name: 'Sedang', rareBonus: 1.0, sizeBonus: 1.0 };
  return { id: 'dalam', name: 'Dalam', rareBonus: 1.45, sizeBonus: 1.18 };
}

// Which species is sniffing the bait: spot, hour, bait, weather, depth,
// lantern light and plain rarity all pull on the same rope.
export function chooseSpecies(state, rng, band) {
  const hour = state.clock / 60;
  const pool = SPECIES.filter((s) => s.spots.includes(state.spot));
  return weightedPick(rng, pool, (species) => {
    let weight = [46, 20, 7, 1.6][species.rarity];
    if (species.bait.includes(state.bait)) weight *= 2.6;
    else if (state.bait === 'lumut') weight *= 0.55;
    const inHours = hour >= species.hours[0] && hour <= species.hours[1];
    weight *= inHours ? 1.7 : 0.35;
    if (species.rarity >= 2) weight *= band.rareBonus * state.weather.rare;
    if (species.glow && state.gear.lantern > 0) weight *= 1 + state.gear.lantern * 0.55;
    if (hour >= 16.5 && species.rarity >= 1) weight *= 1 + state.gear.lantern * 0.3;
    return weight;
  });
}

export function rollWeight(species, rng, band) {
  const [lo, hi] = species.kg;
  const skew = Math.pow(rng(), 1.35); // most fish modest, a few memorable
  return Math.round(clamp((lo + (hi - lo) * skew) * band.sizeBonus, lo * 0.8, hi * 1.25) * 100) / 100;
}

// One hooked fish as a small opponent: stamina, surge rhythm and how much
// line it can take before the bank, the boat or the pier runs out.
export function hookFish(state, species, kg, rng) {
  const strength = clamp(0.35 + kg * 0.16 + species.rarity * 0.22, 0.35, 2.4);
  return {
    species, kg,
    stamina: 55 + kg * 16 + species.rarity * 22,
    maxStamina: 55 + kg * 16 + species.rarity * 22,
    distance: 62, // metres of line out; land it at 0
    tension: 0.35,
    surge: 0, // seconds left of the current run
    surgePower: 0,
    nextSurge: between(rng, 1.2, 2.6),
    strength,
    lineLimit: [2.2, 5, 11, 26][state.gear.line],
    reelPower: [1, 1.25, 1.55, 1.95][state.gear.reel],
    calm: 0,
  };
}

// Advance the fight one tick. Holding reels in and raises tension; letting
// go bleeds tension but gives line back. The green band is where the fish
// tires fastest — red risks the snap, slack risks the shake-off.
export function fightTick(fight, holding, dt, rng) {
  fight.nextSurge -= dt;
  if (fight.nextSurge <= 0 && fight.surge <= 0) {
    fight.surge = between(rng, 0.7, 1.6);
    fight.surgePower = between(rng, 0.5, 1.15) * fight.strength;
    fight.nextSurge = between(rng, 1.6, 3.4);
  }
  const surging = fight.surge > 0;
  if (surging) fight.surge -= dt;

  const reel = holding ? 7.5 * fight.reelPower : 0;
  const run = surging ? fight.surgePower * 9 : fight.strength * 1.6;
  fight.distance = clamp(fight.distance + (run - reel) * dt, 0, 100);

  const tensionTarget = holding
    ? 0.42 + fight.strength * 0.16 + (surging ? fight.surgePower * 0.34 : 0)
    : 0.12 + (surging ? 0.18 : 0);
  const ease = holding ? 2.6 : 3.4;
  fight.tension += clamp(tensionTarget - fight.tension, -ease * dt, ease * dt);
  fight.tension = clamp(fight.tension, 0, 1.15);

  const inGreen = fight.tension >= 0.3 && fight.tension <= 0.78;
  const tired = inGreen ? (holding ? 9 : 4.5) : holding ? 3.2 : 1.2;
  fight.stamina -= tired * dt * (surging ? 0.55 : 1);
  fight.calm = fight.tension < 0.16 ? fight.calm + dt : 0;

  if (fight.kg > fight.lineLimit && fight.tension > 0.92) return 'snap';
  if (fight.tension >= 1.12) return 'snap';
  if (fight.calm > 2.6) return 'shake';
  if (fight.distance >= 99) return 'runout';
  if (fight.distance <= 0.5 || fight.stamina <= 0) return 'landed';
  return surging ? 'surge' : 'fight';
}

export function tensionZone(tension) {
  if (tension < 0.16) return { id: 'slack', name: 'Kendur — ikan bisa lepas', color: '#8fb3c4' };
  if (tension < 0.3) return { id: 'low', name: 'Ringan', color: '#7fd08a' };
  if (tension <= 0.78) return { id: 'green', name: 'Pas — ikan cepat lelah', color: '#4ade80' };
  if (tension <= 0.95) return { id: 'high', name: 'Berat — hati-hati', color: '#fbbf24' };
  return { id: 'red', name: 'BAHAYA — senar mau putus', color: '#f87171' };
}

// Seconds until something finds the bait, given the day's mood.
export function biteWait(state, rng, band) {
  const base = between(rng, 2.2, 6.5);
  const mood = state.weather.bite * (band.id === 'dalam' ? 0.85 : 1);
  return clamp(base / mood, 1.4, 8);
}
