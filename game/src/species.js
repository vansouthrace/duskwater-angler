// species.js — the estuary's fish, spots, baits and shop stock for Slackwater at Kestrel Pier.
// Every species has its own silhouette and palette so a catch reads at a glance, plus the
// spot and bait it prefers: where you cast and what you tie on genuinely change what bites.

export const SPOTS = [
  { id: 'reeds', name: 'Reed Beds', x: 0.52, depth: 0.55, blurb: 'Shallow, weedy, full of small quick fish.' },
  { id: 'pier', name: 'Pier End', x: 0.70, depth: 0.72, blurb: 'Shade under the boards, steady mid-sized fish.' },
  { id: 'channel', name: 'Deep Channel', x: 0.88, depth: 0.92, blurb: 'Cold green water. Slow bites, heavy fish.' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', cost: 0, blurb: 'Honest. Everything nibbles it.' },
  { id: 'shrimp', name: 'Pink Shrimp', cost: 6, blurb: 'Perch and mullet cannot leave it alone.' },
  { id: 'jig', name: 'Glow Jig', cost: 14, blurb: 'Sinks deep and winks at the big ones.' },
];

// shape: 'round' | 'long' | 'flat' | 'eel' — drawn differently in scene.js
export const SPECIES = [
  { id: 'sprat', name: 'Silver Sprat', shape: 'long', body: '#cfe8ef', belly: '#ffffff', fin: '#8fc3d4',
    minKg: 0.1, maxKg: 0.4, value: 4, strength: 0.25, spots: ['reeds', 'pier'], baits: ['worm'],
    note: 'A flash of cutlery with fins.' },
  { id: 'perch', name: 'Ember Perch', shape: 'round', body: '#e8833a', belly: '#ffd9a8', fin: '#b34a1e',
    minKg: 0.4, maxKg: 1.4, value: 11, strength: 0.45, spots: ['reeds', 'pier'], baits: ['worm', 'shrimp'],
    note: 'Striped like it is wearing a warning.' },
  { id: 'mullet', name: 'Coral Mullet', shape: 'long', body: '#e86a7a', belly: '#ffe3e0', fin: '#b83a52',
    minKg: 0.8, maxKg: 2.6, value: 18, strength: 0.6, spots: ['pier', 'reeds'], baits: ['shrimp'],
    note: 'Lips first, questions later.' },
  { id: 'bream', name: 'Moon Bream', shape: 'flat', body: '#9db8e8', belly: '#e8f0ff', fin: '#5a78c8',
    minKg: 1.0, maxKg: 3.2, value: 24, strength: 0.65, spots: ['pier', 'channel'], baits: ['worm', 'shrimp'],
    note: 'A dinner plate that learned to swim.' },
  { id: 'pike', name: 'Reed Pike', shape: 'long', body: '#4e9a5a', belly: '#d8f0c8', fin: '#2c6a38',
    minKg: 1.8, maxKg: 5.5, value: 38, strength: 0.85, spots: ['reeds', 'channel'], baits: ['jig', 'shrimp'],
    note: 'All jaw. The reeds go quiet when it moves.' },
  { id: 'eel', name: 'Glass Eel', shape: 'eel', body: '#7ad4c8', belly: '#e0fff8', fin: '#3a9a8c',
    minKg: 0.6, maxKg: 2.0, value: 30, strength: 0.7, spots: ['channel'], baits: ['worm', 'jig'],
    note: 'You can nearly read through it. Nearly.' },
  { id: 'sturgeon', name: 'Kestrel Sturgeon', shape: 'long', body: '#5a6a8a', belly: '#c8d4e8', fin: '#33405c',
    minKg: 4.0, maxKg: 11.0, value: 85, strength: 1.15, spots: ['channel'], baits: ['jig'],
    note: 'Older than the pier. Treat it with respect.' },
  { id: 'koi', name: 'Sunspot Koi', shape: 'round', body: '#ffffff', belly: '#fff4e0', fin: '#e8532a',
    minKg: 1.2, maxKg: 3.8, value: 70, strength: 0.8, spots: ['pier', 'reeds'], baits: ['shrimp', 'jig'],
    note: 'Escaped from somewhere fancy. Worth a fortune, tells no tales.' },
];

export const SHOP = [
  { id: 'rod', name: 'Carbon Rod', price: 60, max: 3, blurb: '+reel speed, gentler tension' },
  { id: 'line', name: 'Braided Line', price: 45, max: 3, blurb: 'holds far more tension before snapping' },
  { id: 'lure', name: 'Lucky Lure Box', price: 50, max: 3, blurb: 'rare fish bite more often' },
  { id: 'bait', name: 'Bait Restock', price: 12, max: 99, blurb: '+6 shrimp and +4 glow jigs' },
];

// The tide turns every 75 seconds; the hot spot rotates with it, so the best cast moves.
export const TIDES = [
  { name: 'Flood tide', hot: 'reeds', hint: 'water pushing into the reeds' },
  { name: 'Slack water', hot: 'pier', hint: 'everything drifts under the boards' },
  { name: 'Ebb tide', hot: 'channel', hint: 'fish sliding out to the deep channel' },
];

export function pickSpecies(spotId, baitId, luck, rand) {
  const pool = [];
  for (const s of SPECIES) {
    let w = 1;
    if (s.spots.includes(spotId)) w += 5; else w *= 0.25;
    if (s.baits.includes(baitId)) w += 4; else w *= 0.3;
    if (s.value >= 60) w *= 0.35 + luck * 0.35; // rare fish stay rare until you gear up
    pool.push([s, w]);
  }
  let total = 0;
  for (const [, w] of pool) total += w;
  let roll = rand() * total;
  for (const [s, w] of pool) { roll -= w; if (roll <= 0) return s; }
  return pool[0][0];
}

export function rollWeight(species, rand) {
  const t = Math.pow(rand(), 1.6); // most fish modest, the odd one is a story
  return species.minKg + (species.maxKg - species.minKg) * t;
}

export function coinValue(species, kg) {
  const mid = (species.minKg + species.maxKg) / 2;
  return Math.max(2, Math.round(species.value * (0.55 + kg / mid * 0.65)));
}

// A one-word size verdict for the catch card, so a personal best feels different from a sprat.
export function sizeWord(species, kg) {
  const t = (kg - species.minKg) / (species.maxKg - species.minKg);
  if (t > 0.85) return 'A MONSTER';
  if (t > 0.6) return 'A beauty';
  if (t > 0.35) return 'Solid fish';
  if (t > 0.15) return 'Modest';
  return 'Tiddler';
}
