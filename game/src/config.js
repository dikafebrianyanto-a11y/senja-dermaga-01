// Senja Dermaga — catalogue of the harbour: species, spots, gear and baits.
// Every number the economy runs on lives here so the rest of the game can
// stay about decisions: where to fish, what to bait, when to sell.

export const SEASON_DAYS = 14;
export const SEASON_GOAL = 18000; // coins banked by the last evening for an S season
export const DAY_START = 8 * 60; // minutes after midnight
export const DAY_END = 18 * 60;

// rarity: 0 common, 1 uncommon, 2 rare, 3 legendary
// spots: indices into SPOTS where the species swims
// bait: bait ids it prefers; hours: [from, to] when it feeds hardest
export const SPECIES = [
  { id: 'teri',    name: 'Teri Perak',      rarity: 0, kg: [0.05, 0.3],  price: 14,  spots: [0, 1],       bait: ['cacing', 'roti'],    hours: [8, 18],  body: '#c8d6dd', belly: '#f2f6f7', fin: '#8fb3c4', shape: 'slim' },
  { id: 'kembung', name: 'Kembung Biru',    rarity: 0, kg: [0.2, 0.8],   price: 26,  spots: [0, 1, 2],    bait: ['cacing', 'udang'],   hours: [8, 14],  body: '#4f83a8', belly: '#d9e8ee', fin: '#2e5d7d', shape: 'round' },
  { id: 'selar',   name: 'Selar Kuning',    rarity: 0, kg: [0.15, 0.6],  price: 22,  spots: [0, 2],       bait: ['roti', 'cacing'],    hours: [9, 17],  body: '#d9b84a', belly: '#f7ecc4', fin: '#b08a2e', shape: 'slim' },
  { id: 'bandeng', name: 'Bandeng Muara',   rarity: 1, kg: [0.5, 1.8],   price: 48,  spots: [1],          bait: ['roti', 'lumut'],     hours: [8, 12],  body: '#9db8ad', belly: '#eef3ec', fin: '#5f8272', shape: 'long' },
  { id: 'kakap',   name: 'Kakap Merah',     rarity: 1, kg: [0.8, 3.2],   price: 85,  spots: [1, 2],       bait: ['udang', 'cumi'],     hours: [10, 18], body: '#c65b4a', belly: '#f3d9c8', fin: '#93392c', shape: 'round' },
  { id: 'kerapu',  name: 'Kerapu Karang',   rarity: 1, kg: [0.7, 2.6],   price: 92,  spots: [2],          bait: ['udang', 'cumi'],     hours: [8, 16],  body: '#7a6a4f', belly: '#d8c9a8', fin: '#54462f', shape: 'round', speckled: true },
  { id: 'tongkol', name: 'Tongkol Senja',   rarity: 1, kg: [1.2, 4.5],   price: 110, spots: [0, 2, 3],    bait: ['cumi', 'udang'],     hours: [15, 18], body: '#3d5a80', belly: '#cfdce8', fin: '#243a57', shape: 'long' },
  { id: 'bawal',   name: 'Bawal Emas',      rarity: 2, kg: [0.6, 2.0],   price: 170, spots: [1, 2],       bait: ['lumut', 'roti'],     hours: [9, 13],  body: '#e0a83c', belly: '#fbe9bd', fin: '#b97e22', shape: 'disc' },
  { id: 'tenggiri',name: 'Tenggiri Kilat',  rarity: 2, kg: [2.0, 7.0],   price: 240, spots: [2, 3],       bait: ['cumi'],              hours: [8, 11],  body: '#6f93a8', belly: '#e6eef2', fin: '#46657c', shape: 'long', stripes: true },
  { id: 'pari',    name: 'Pari Lentera',    rarity: 2, kg: [3.0, 9.0],   price: 320, spots: [3],          bait: ['udang', 'cumi'],     hours: [16, 18], body: '#5b5470', belly: '#c9c2d8', fin: '#3d3752', shape: 'ray', glow: true },
  { id: 'marlin',  name: 'Marlin Mahkota',  rarity: 3, kg: [8.0, 22.0],  price: 650, spots: [3],          bait: ['cumi'],              hours: [10, 17], body: '#2e4a8f', belly: '#d7e2f5', fin: '#1c2f5e', shape: 'bill', stripes: true },
  { id: 'naga',    name: 'Naga Dermaga',    rarity: 3, kg: [5.0, 14.0],  price: 900, spots: [3],          bait: ['lumut', 'cumi'],     hours: [17, 18], body: '#2f7d6b', belly: '#ffe9a8', fin: '#e08a3c', shape: 'long', glow: true, speckled: true },
];

export const RARITY_NAMES = ['Umum', 'Langka', 'Langka Sekali', 'Legenda'];
export const RARITY_COLORS = ['#b8c9d1', '#7fd08a', '#c99bf2', '#ffd166'];

export const SPOTS = [
  { id: 'dermaga', name: 'Dermaga Senja',   unlockDay: 1,  unlockCost: 0,    depth: 'Dangkal', blurb: 'Tiang tua, air tenang, ikan kecil yang jujur.',        sky: ['#f7c873', '#e88ca0'], sea: ['#2e7d8c', '#14505f'] },
  { id: 'muara',   name: 'Muara Bakau',     unlockDay: 3,  unlockCost: 150,  depth: 'Sedang',  blurb: 'Akar bakau, bandeng pagi, kakap yang sabar.',          sky: ['#f9d976', '#a8c686'], sea: ['#3d8a6d', '#1d5c46'] },
  { id: 'karang',  name: 'Karang Biru',     unlockDay: 6,  unlockCost: 450,  depth: 'Dalam',   blurb: 'Kerapu bersembunyi, tenggiri lewat seperti kilat.',    sky: ['#8ecae6', '#f4a261'], sea: ['#1d6f9f', '#0d4468'] },
  { id: 'palung',  name: 'Palung Lentera',  unlockDay: 10, unlockCost: 1000, depth: 'Sangat dalam', blurb: 'Air gelap bercahaya. Marlin dan naga menunggu senja.', sky: ['#5a4a8a', '#e88ca0'], sea: ['#27436e', '#101f3d'] },
];

export const BAITS = [
  { id: 'cacing', name: 'Cacing Tanah', price: 4,  blurb: 'Umpan semua ikan kecil.' },
  { id: 'roti',   name: 'Roti Sobek',   price: 5,  blurb: 'Disukai ikan permukaan.' },
  { id: 'udang',  name: 'Udang Kecil',  price: 12, blurb: 'Kakap dan kerapu tidak tahan.' },
  { id: 'cumi',   name: 'Cumi Potong',  price: 20, blurb: 'Untuk pemburu besar di air dalam.' },
  { id: 'lumut',  name: 'Lumut Emas',   price: 30, blurb: 'Langka. Bawal dan naga menciumnya dari jauh.' },
];

// Each track: level names and the price of stepping up from that level.
export const GEAR = [
  { id: 'rod',    name: 'Joran',   icon: '🎣', levels: ['Bambu Dermaga', 'Fiberglass Lentur', 'Karbon Senja', 'Karbon Palung'], costs: [120, 350, 900],  blurb: 'Lemparan lebih jauh, zona dalam lebih mudah dicapai.' },
  { id: 'reel',   name: 'Reel',    icon: '🌀', levels: ['Reel Kayu', 'Reel Kuningan', 'Reel Presisi', 'Reel Lentera'],       costs: [100, 320, 850],  blurb: 'Tegangan senar lebih jinak saat ikan melawan.' },
  { id: 'line',   name: 'Senar',   icon: '🧵', levels: ['Senar Nilon', 'Senar Kepang', 'Senar Baja Halus', 'Senar Naga'],     costs: [90, 300, 800],   blurb: 'Ikan berat tidak mudah memutus senar.' },
  { id: 'cooler', name: 'Boks Es', icon: '🧊', levels: ['Keranjang Anyam', 'Boks Es Kecil', 'Boks Es Pasar', 'Boks Es Premium'], costs: [80, 260, 700], blurb: 'Hasil tangkapan tetap segar, harga jual lebih tinggi.' },
  { id: 'lantern',name: 'Lentera', icon: '🏮', levels: ['Tanpa Lentera', 'Lentera Minyak', 'Lentera Kaca', 'Lentera Palung'],  costs: [110, 340, 880], blurb: 'Ikan senja dan yang bercahaya lebih sering datang.' },
];

export const WEATHERS = [
  { id: 'cerah',  name: 'Cerah',        bite: 1.0,  rare: 1.0 },
  { id: 'berawan',name: 'Berawan',      bite: 1.15, rare: 1.1 },
  { id: 'gerimis',name: 'Gerimis',      bite: 1.3,  rare: 0.9 },
  { id: 'angin',  name: 'Angin Kencang',bite: 0.8,  rare: 1.25 },
  { id: 'senja',  name: 'Senja Emas',   bite: 1.1,  rare: 1.6 },
];

export const QUEST_TEMPLATES = [
  { id: 'count',  text: (q) => `Tangkap ${q.n} ikan hari ini`,        make: (rng) => ({ n: 4 + Math.floor(rng() * 4) }), reward: (q) => q.n * 18 },
  { id: 'weight', text: (q) => `Kumpulkan ${q.n} kg ikan`,            make: (rng) => ({ n: 3 + Math.floor(rng() * 6) }), reward: (q) => q.n * 22 },
  { id: 'earn',   text: (q) => `Jual ikan senilai ${q.n} koin`,       make: (rng) => ({ n: 150 + Math.floor(rng() * 6) * 50 }), reward: (q) => Math.round(q.n * 0.35) },
  { id: 'rare',   text: (q) => `Tangkap ${q.n} ikan langka ke atas`,  make: (rng) => ({ n: 1 + Math.floor(rng() * 2) }), reward: (q) => q.n * 90 },
  { id: 'species',text: (q) => `Tangkap ${q.n} spesies berbeda`,      make: (rng) => ({ n: 3 + Math.floor(rng() * 2) }), reward: (q) => q.n * 40 },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const baitById = (id) => BAITS.find((b) => b.id === id);
export const gearById = (id) => GEAR.find((g) => g.id === id);
