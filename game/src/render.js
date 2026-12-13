// The harbour picture: sky that follows the clock, water that remembers the
// spot, a fisher whose rod bends with the line, and fish drawn from their
// species colours so a kakap never looks like a teri.

import { RARITY_COLORS, RARITY_NAMES, SPOTS } from './config.js';
import { clamp, lerp } from './random.js';
import { clockLabel, dayProgress, basketValue } from './state.js';
import { tensionZone } from './fishing.js';

export const VIEW_W = 880;
export const VIEW_H = 720;
const HORIZON = 300;

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, state, t) {
  const spot = SPOTS[state.spot];
  const p = dayProgress(state);
  ctx.fillStyle = gradient(ctx, 0, 0, 0, HORIZON, [[0, spot.sky[1]], [0.55, spot.sky[0]], [1, '#fde8c8']]);
  ctx.fillRect(0, 0, VIEW_W, HORIZON);
  // The sun walks the whole working day, low and gold by evening.
  const sunX = lerp(90, VIEW_W - 130, p);
  const sunY = 235 - Math.sin(p * Math.PI) * 165;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(0.25, 'rgba(255,205,110,0.45)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  // Clouds drift on their own slow schedule.
  ctx.fillStyle = 'rgba(255,250,240,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 173 + t * (4 + i)) % (VIEW_W + 220)) - 110;
    const cy = 42 + (i % 3) * 44;
    for (const [dx, dy, r] of [[0, 0, 26], [30, 4, 20], [-30, 6, 18], [8, -10, 18]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Far islands and the lighthouse that marks the harbour mouth.
  ctx.fillStyle = 'rgba(90,70,110,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, HORIZON); ctx.lineTo(120, 238); ctx.lineTo(300, HORIZON); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(560, HORIZON); ctx.lineTo(720, 252); ctx.lineTo(880, HORIZON); ctx.closePath(); ctx.fill();
  const lx = 782, ly = HORIZON - 96;
  ctx.fillStyle = '#f4ede1'; ctx.fillRect(lx, ly, 22, 96);
  ctx.fillStyle = '#c65b4a';
  ctx.fillRect(lx, ly + 18, 22, 16); ctx.fillRect(lx, ly + 52, 22, 16);
  ctx.fillStyle = '#3d3752'; ctx.fillRect(lx - 3, ly - 12, 28, 12);
  if (p > 0.72) {
    const beam = ctx.createRadialGradient(lx + 11, ly - 6, 2, lx + 11, ly - 6, 90);
    beam.addColorStop(0, 'rgba(255,240,180,0.9)');
    beam.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(lx - 80, ly - 96, 180, 180);
  }
  // Gulls.
  ctx.strokeStyle = 'rgba(60,50,80,0.7)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const gx = ((i * 211 + t * 17) % (VIEW_W + 80)) - 40;
    const gy = 78 + (i % 3) * 34 + Math.sin(t * 2 + i) * 5;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 11, gy + flap); ctx.quadraticCurveTo(gx, gy - 4, gx + 1, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 4, gx + 13, gy + flap);
    ctx.stroke();
  }
}

function drawSea(ctx, state, t) {
  const spot = SPOTS[state.spot];
  ctx.fillStyle = gradient(ctx, 0, HORIZON, 0, VIEW_H, [[0, spot.sea[0]], [1, spot.sea[1]]]);
  ctx.fillRect(0, HORIZON, VIEW_W, VIEW_H - HORIZON);
  // Sun glitter on the surface.
  const p = dayProgress(state);
  const sunX = lerp(90, VIEW_W - 130, p);
  ctx.fillStyle = 'rgba(255,225,160,0.20)';
  for (let i = 0; i < 26; i++) {
    const y = HORIZON + 8 + i * 7;
    const w = 26 + i * 5 + Math.sin(t * 3 + i * 1.3) * 14;
    ctx.fillRect(sunX - w / 2 + Math.sin(t * 2 + i) * 9, y, w, 2.4);
  }
  // Layered wave strokes, nearer ones longer and paler.
  for (let row = 0; row < 9; row++) {
    const y = HORIZON + 26 + row * 44;
    ctx.strokeStyle = `rgba(220,245,250,${0.10 + row * 0.022})`;
    ctx.lineWidth = 2 + row * 0.35;
    ctx.beginPath();
    for (let x = -20; x <= VIEW_W + 20; x += 22) {
      const yy = y + Math.sin(x * 0.02 + t * (1.1 + row * 0.14) + row) * (2.5 + row * 0.5);
      if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  if (state.spot === 1) drawMangroves(ctx, t);
  if (state.spot === 2) drawReef(ctx, t);
  if (state.spot === 3) drawGlowPlankton(ctx, t);
}

function drawMangroves(ctx, t) {
  ctx.strokeStyle = 'rgba(40,70,50,0.85)';
  ctx.lineWidth = 5;
  for (const x of [40, 92, 806, 852]) {
    ctx.beginPath();
    ctx.moveTo(x, HORIZON + 66);
    ctx.quadraticCurveTo(x + 8, HORIZON + 6, x - 6, HORIZON - 58);
    ctx.stroke();
    ctx.fillStyle = 'rgba(63,130,90,0.9)';
    for (const [dx, dy, r] of [[0, -74, 30], [-24, -52, 22], [24, -54, 22]]) {
      ctx.beginPath(); ctx.arc(x + dx, HORIZON + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  void t;
}

function drawReef(ctx, t) {
  const colors = ['#e88ca0', '#f4a261', '#c99bf2'];
  for (let i = 0; i < 14; i++) {
    const x = 30 + i * 62 + Math.sin(i * 7) * 12;
    const y = VIEW_H - 26 - (i % 3) * 16;
    ctx.strokeStyle = colors[i % 3];
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(x, y + 14);
      ctx.quadraticCurveTo(x + b * 7, y - 14, x + b * 15 + Math.sin(t * 2 + i) * 2, y - 34 + Math.abs(b) * 9);
      ctx.stroke();
      ctx.fillStyle = colors[i % 3];
      ctx.beginPath();
      ctx.arc(x + b * 15, y - 34 + Math.abs(b) * 9, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGlowPlankton(ctx, t) {
  for (let i = 0; i < 70; i++) {
    const x = (i * 127) % VIEW_W;
    const y = HORIZON + 30 + ((i * 89) % 360);
    const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.6 + i * 1.9));
    ctx.fillStyle = `rgba(140,240,220,${a})`;
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}

// A fish in profile, shaped and coloured by its species. flip mirrors it.
export function drawFish(ctx, species, x, y, size, flip = 1, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  const wiggle = Math.sin(t * 9) * size * 0.05;
  if (species.glow) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 1.15);
    g.addColorStop(0, 'rgba(255,230,150,0.55)');
    g.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-size * 1.2, -size * 1.2, size * 2.4, size * 2.4);
  }
  const depth = { slim: 0.3, round: 0.46, long: 0.34, disc: 0.72, ray: 0.2, bill: 0.36 }[species.shape] ?? 0.4;
  const h = size * depth;
  // Tail.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-size * 0.82, 0);
  ctx.lineTo(-size * 1.18, -h * 0.85 + wiggle);
  ctx.lineTo(-size * 1.1, 0);
  ctx.lineTo(-size * 1.18, h * 0.85 + wiggle);
  ctx.closePath(); ctx.fill();
  // Body.
  const body = ctx.createLinearGradient(0, -h, 0, h);
  body.addColorStop(0, species.body);
  body.addColorStop(0.62, species.body);
  body.addColorStop(1, species.belly);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-size * 0.9, 0);
  ctx.quadraticCurveTo(-size * 0.25, -h, size * 0.45, -h * 0.72);
  ctx.quadraticCurveTo(size * 0.95, -h * 0.25, size * 0.98, 0);
  ctx.quadraticCurveTo(size * 0.95, h * 0.3, size * 0.4, h * 0.78);
  ctx.quadraticCurveTo(-size * 0.3, h, -size * 0.9, 0);
  ctx.fill();
  if (species.shape === 'bill') {
    ctx.fillStyle = species.fin;
    ctx.beginPath();
    ctx.moveTo(size * 0.92, -h * 0.16);
    ctx.lineTo(size * 1.55, -h * 0.02);
    ctx.lineTo(size * 0.92, h * 0.12);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); // tall sail fin
    ctx.moveTo(-size * 0.1, -h * 0.7);
    ctx.quadraticCurveTo(size * 0.2, -h * 1.9, size * 0.55, -h * 0.62);
    ctx.closePath(); ctx.fill();
  }
  if (species.shape === 'ray') {
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.moveTo(-size * 0.2, 0);
    ctx.quadraticCurveTo(size * 0.1, -h * 2.4, size * 0.75, -h * 0.4);
    ctx.quadraticCurveTo(size * 0.2, h * 0.2, -size * 0.2, 0);
    ctx.fill();
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(2, size * 0.035);
    ctx.beginPath();
    ctx.moveTo(-size * 0.85, 0);
    ctx.quadraticCurveTo(-size * 1.5, h * 0.7 + wiggle, -size * 1.95, h * 0.25);
    ctx.stroke();
  }
  // Pectoral fin, gill, eye, mouth.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(size * 0.12, h * 0.25);
  ctx.quadraticCurveTo(-size * 0.18, h * 0.95, size * 0.34, h * 0.72);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.6, size * 0.03);
  ctx.beginPath();
  ctx.arc(size * 0.42, 0, h * 0.62, -1.1, 1.1);
  ctx.stroke();
  if (species.stripes) {
    ctx.strokeStyle = 'rgba(18,32,52,0.5)';
    ctx.lineWidth = Math.max(2, size * 0.06);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-size * 0.5 + i * size * 0.3, -h * 0.72);
      ctx.quadraticCurveTo(-size * 0.42 + i * size * 0.3, 0, -size * 0.5 + i * size * 0.3, h * 0.72);
      ctx.stroke();
    }
  }
  if (species.speckled) {
    ctx.fillStyle = 'rgba(255,240,200,0.75)';
    for (let i = 0; i < 9; i++) {
      const sx = -size * 0.65 + (i % 5) * size * 0.3;
      const sy = -h * 0.45 + Math.floor(i / 5) * h * 0.8 + (i % 2) * h * 0.25;
      ctx.beginPath(); ctx.arc(sx, sy, size * 0.055, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = '#12222e';
  ctx.beginPath(); ctx.arc(size * 0.68, -h * 0.22, Math.max(2.4, size * 0.055), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(size * 0.7, -h * 0.28, Math.max(1, size * 0.02), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.55)';
  ctx.lineWidth = Math.max(1.6, size * 0.03);
  ctx.beginPath();
  ctx.arc(size * 0.88, h * 0.14, size * 0.09, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

function drawPierAndFisher(ctx, state, view, t) {
  const bob = Math.sin(t * 1.7) * 3;
  // Wooden pier from the left, posts into the water.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(0, 452 + bob * 0.2, 300, 16);
  ctx.fillStyle = '#8f6238';
  for (let x = 6; x < 296; x += 34) ctx.fillRect(x, 452 + bob * 0.2, 28, 5);
  ctx.fillStyle = '#5d3d22';
  for (const x of [26, 118, 212, 282]) ctx.fillRect(x, 462, 13, 150);
  // Basket waiting beside the fisher, fuller as the day pays.
  const bx = 66, by = 408 + bob * 0.2;
  ctx.fillStyle = '#b07a3f';
  ctx.beginPath();
  ctx.moveTo(bx, by); ctx.lineTo(bx + 58, by); ctx.lineTo(bx + 50, by + 44); ctx.lineTo(bx + 8, by + 44);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,55,25,0.6)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(bx + 3, by + i * 11); ctx.lineTo(bx + 55, by + i * 11); ctx.stroke(); }
  if (state.basket.length) {
    ctx.fillStyle = '#dfe9ec';
    ctx.beginPath(); ctx.ellipse(bx + 29, by - 3, 25, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#12303e';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(state.basket.length), bx + 29, by + 3);
  }
  // Lantern on a post, lit when owned and evening comes.
  if (state.gear.lantern > 0) {
    ctx.fillStyle = '#4a3620';
    ctx.fillRect(150, 356, 6, 96);
    const lit = dayProgress(state) > 0.55 || state.spot === 3;
    if (lit) {
      const g = ctx.createRadialGradient(153, 348, 2, 153, 348, 74);
      g.addColorStop(0, 'rgba(255,214,130,0.85)');
      g.addColorStop(1, 'rgba(255,214,130,0)');
      ctx.fillStyle = g;
      ctx.fillRect(73, 268, 160, 160);
    }
    ctx.fillStyle = lit ? '#ffd166' : '#c9b48a';
    rounded(ctx, 141, 334, 24, 30, 6); ctx.fill();
    ctx.strokeStyle = '#4a3620'; ctx.lineWidth = 2.4; ctx.stroke();
  }
  // The fisher: hat, shirt, legs braced when a fish is on.
  const fx = 238, fy = 452 + bob * 0.2;
  const lean = view.phase === 'fight' ? clamp(view.fight.tension, 0, 1) * -0.16 : view.phase === 'charge' ? view.power * 0.1 : 0;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(lean);
  ctx.strokeStyle = '#33475b';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-16, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(20, 0); ctx.stroke();
  ctx.fillStyle = '#e07a4a';
  rounded(ctx, -15, -104, 32, 56, 10); ctx.fill();
  ctx.fillStyle = '#f2c094';
  ctx.beginPath(); ctx.arc(3, -118, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.ellipse(3, -128, 25, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  rounded(ctx, -9, -142, 24, 15, 6); ctx.fill();
  ctx.strokeStyle = '#d99a68';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(10, -92); ctx.lineTo(42, -72); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -84); ctx.lineTo(34, -58); ctx.stroke();
  ctx.restore();
  // Rod, bending with tension; tip is where the line begins.
  const bend = view.phase === 'fight' ? clamp(view.fight.tension, 0, 1.1) * 64
    : view.phase === 'charge' ? view.power * 34 : 8 + Math.sin(t * 1.7) * 3;
  const grip = { x: fx + 40, y: fy - 70 };
  const tip = { x: fx + 196, y: fy - 196 + bend };
  ctx.strokeStyle = '#5d3d22';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 16);
  ctx.quadraticCurveTo(fx + 128, fy - 168 + bend * 0.35, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(grip.x + 6, grip.y + 12, 8, 0, Math.PI * 2); ctx.fill();
  return tip;
}

function drawLineAndBobber(ctx, view, tip, t) {
  const target = view.lineTarget;
  if (!target) return;
  ctx.strokeStyle = view.phase === 'fight' && view.fight.tension > 0.95
    ? 'rgba(248,113,113,0.95)' : 'rgba(245,250,252,0.9)';
  ctx.lineWidth = view.phase === 'fight' ? 2.2 : 1.6;
  const sag = view.phase === 'fight' ? 6 : 46;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();
  if (view.phase === 'wait' || view.phase === 'bite' || view.phase === 'cast') {
    const dip = view.phase === 'bite' ? 7 : Math.sin(t * 3.2) * 2.4;
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath(); ctx.arc(target.x, target.y + dip, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(target.x, target.y + dip - 2, 7, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(230,250,252,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = 13 + i * 11 + Math.sin(t * 2.4 - i) * 3;
      ctx.beginPath(); ctx.ellipse(target.x, target.y + 5 + dip * 0.4, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function drawAmbientFish(ctx, state, t) {
  // Shadows cruising under the surface hint at who lives in this spot.
  const pool = state.spot === 3 ? ['#9fd8e8', '#c99bf2'] : ['rgba(10,40,55,0.5)'];
  for (let i = 0; i < 5; i++) {
    const speed = 14 + i * 5;
    const x = ((i * 263 + t * speed) % (VIEW_W + 240)) - 120;
    const y = 470 + (i % 3) * 62 + Math.sin(t * 1.4 + i * 2) * 9;
    ctx.fillStyle = pool[i % pool.length];
    ctx.globalAlpha = state.spot === 3 ? 0.5 : 0.55;
    ctx.beginPath();
    ctx.ellipse(x, y, 34, 10, 0, 0, Math.PI * 2);
    ctx.moveTo(x - 32, y);
    ctx.lineTo(x - 52, y - 13);
    ctx.lineTo(x - 52, y + 13);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(10,32,44,0.72)';
  rounded(ctx, 16, 14, 430, 64, 14); ctx.fill();
  ctx.fillStyle = '#fdeeda';
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Hari ${state.day}/14 · ${clockLabel(state)}`, 32, 42);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = '#bfe3ec';
  ctx.fillText(`${SPOTS[state.spot].name} · ${state.weather.name}`, 32, 68);
  ctx.fillStyle = 'rgba(10,32,44,0.72)';
  rounded(ctx, VIEW_W - 316, 14, 300, 64, 14); ctx.fill();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText(`${state.coins} koin`, VIEW_W - 34, 43);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = '#bfe3ec';
  ctx.fillText(`Keranjang ${state.basket.length} ikan · ±${basketValue(state)} koin`, VIEW_W - 34, 68);
  ctx.textAlign = 'left';
}

function drawMeters(ctx, view) {
  if (view.phase === 'charge') {
    const x = 240, y = VIEW_H - 74, w = 520;
    ctx.fillStyle = 'rgba(10,32,44,0.78)';
    rounded(ctx, x - 18, y - 44, w + 36, 86, 14); ctx.fill();
    ctx.fillStyle = '#fdeeda';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Kekuatan lemparan — lepas untuk melempar', x, y - 16);
    const zones = [[0, 0.38, '#7fd08a', 'Dangkal'], [0.38, 0.74, '#4cc9f0', 'Sedang'], [0.74, 1, '#c99bf2', 'Dalam']];
    for (const [a, b, color, label] of zones) {
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x + a * w, y, (b - a) * w, 22);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#10222e';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(label, x + a * w + 8, y + 16);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + view.power * w - 3, y - 6, 6, 34);
  }
  if (view.phase === 'fight' && view.fight) {
    const fight = view.fight;
    const x = 240, y = VIEW_H - 84, w = 520;
    ctx.fillStyle = 'rgba(10,32,44,0.82)';
    rounded(ctx, x - 18, y - 52, w + 36, 112, 14); ctx.fill();
    const zone = tensionZone(fight.tension);
    ctx.fillStyle = '#fdeeda';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`${fight.species.name} ${fight.kg.toFixed(2)} kg — ${zone.name}`, x, y - 24);
    // Tension bar with the green band painted in.
    ctx.fillStyle = '#31485a'; ctx.fillRect(x, y, w, 20);
    ctx.fillStyle = 'rgba(74,222,128,0.75)';
    ctx.fillRect(x + 0.3 * w, y, 0.48 * w, 20);
    ctx.fillStyle = 'rgba(248,113,113,0.8)';
    ctx.fillRect(x + 0.95 * w, y, 0.05 * w, 20);
    ctx.fillStyle = zone.color;
    ctx.fillRect(x + clamp(fight.tension, 0, 1) * w - 4, y - 5, 8, 30);
    // Distance and stamina as two honest lines under it.
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillStyle = '#bfe3ec';
    ctx.fillText(`Jarak ${Math.max(0, Math.round(fight.distance))} m`, x, y + 44);
    ctx.fillStyle = '#31485a'; ctx.fillRect(x + 110, y + 30, 180, 12);
    ctx.fillStyle = '#4cc9f0'; ctx.fillRect(x + 110, y + 30, 180 * (1 - fight.distance / 100), 12);
    ctx.fillStyle = '#bfe3ec';
    ctx.fillText('Tenaga ikan', x + 310, y + 44);
    ctx.fillStyle = '#31485a'; ctx.fillRect(x + 408, y + 30, 112, 12);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(x + 408, y + 30, 112 * clamp(fight.stamina / fight.maxStamina, 0, 1), 12);
  }
}

function drawPrompt(ctx, view, t) {
  if (!view.prompt) return;
  let size = 27;
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  while (ctx.measureText(view.prompt).width > VIEW_W - 90 && size > 16) {
    size -= 1;
    ctx.font = `bold ${size}px system-ui, sans-serif`;
  }
  const w = ctx.measureText(view.prompt).width + 44;
  const x = (VIEW_W - w) / 2;
  const y = view.phase === 'bite' ? 118 + Math.sin(t * 14) * 3 : 104;
  ctx.fillStyle = view.phase === 'bite' ? 'rgba(198,40,40,0.92)' : 'rgba(10,32,44,0.78)';
  rounded(ctx, x, y, w, 46, 23); ctx.fill();
  ctx.fillStyle = '#fff8ea';
  ctx.textAlign = 'center';
  ctx.fillText(view.prompt, VIEW_W / 2, y + 32);
  ctx.textAlign = 'left';
}

function drawCatchCard(ctx, view, t) {
  const card = view.catchCard;
  if (!card) return;
  const w = 470, h = 250, x = (VIEW_W - w) / 2, y = 170;
  ctx.fillStyle = 'rgba(8,28,40,0.9)';
  rounded(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = RARITY_COLORS[card.species.rarity];
  ctx.lineWidth = 3.4;
  rounded(ctx, x, y, w, h, 20); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = RARITY_COLORS[card.species.rarity];
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(`TERTANGKAP · ${RARITY_NAMES[card.species.rarity].toUpperCase()}`, VIEW_W / 2, y + 36);
  drawFish(ctx, card.species, VIEW_W / 2, y + 108, 105, 1, t);
  ctx.fillStyle = '#fff8ea';
  ctx.font = 'bold 33px system-ui, sans-serif';
  ctx.fillText(`${card.species.name} · ${card.kg.toFixed(2)} kg`, VIEW_W / 2, y + 192);
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`Nilai pasar ±${card.value} koin · keranjang sekarang ${card.basketCount} ikan`, VIEW_W / 2, y + 224);
  ctx.textAlign = 'left';
}

function drawParticles(ctx, view) {
  for (const p of view.particles) {
    ctx.fillStyle = `rgba(225,248,252,${clamp(p.life, 0, 1)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawScene(ctx, state, view, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSky(ctx, state, t);
  drawSea(ctx, state, t);
  drawAmbientFish(ctx, state, t);
  // The hooked fish breaks the surface as it tires and nears the pier.
  if (view.phase === 'fight' && view.fight && view.lineTarget) {
    const fight = view.fight;
    const size = clamp(34 + fight.kg * 9, 40, 118);
    const leap = fight.distance < 34 ? Math.abs(Math.sin(t * 3.4)) * 26 : 0;
    drawFish(ctx, fight.species, view.lineTarget.x, view.lineTarget.y + 16 - leap, size, -1, t);
    if (fight.surge > 0) {
      ctx.strokeStyle = 'rgba(230,250,252,0.8)';
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(view.lineTarget.x, view.lineTarget.y + 22, 34 + i * 20 + Math.sin(t * 9 - i) * 5, 9 + i * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  const tip = drawPierAndFisher(ctx, state, view, t);
  drawLineAndBobber(ctx, view, tip, t);
  drawParticles(ctx, view);
  drawHud(ctx, state);
  drawPrompt(ctx, view, t);
  drawMeters(ctx, view);
  drawCatchCard(ctx, view, t);
  if (view.banner) {
    ctx.fillStyle = 'rgba(8,28,40,0.66)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff8ea';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(view.banner.title, VIEW_W / 2, 300);
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillStyle = '#bfe3ec';
    view.banner.lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 352 + i * 36));
    ctx.textAlign = 'left';
  }
}
