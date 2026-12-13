// game.js — Slackwater at Kestrel Pier: the state machine and the loop.
// Cast with a charged throw, read the nibbles, strike on the bite, then play the fish
// against line tension. The tide moves the hot spot; the shop turns coins into gear.

import { SPOTS, BAITS, SPECIES, SHOP, TIDES, pickSpecies, rollWeight, coinValue, sizeWord } from './species.js';
import { W, H, SURFACE, drawSky, drawWater, drawPier, drawAngler, drawFish, drawBobber, drawFishShadow, rounded } from './scene.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const el = (id) => document.getElementById(id);
const staged = location.hash.replace('#', ''); // screenshot staging: fight / cast / log / caught
const rand = Math.random;

const DAY_SECONDS = 360;
const GOAL_COINS = 300;

const game = {
  state: 'idle',            // idle | charging | casting | waiting | bite | fight | caught | dayend
  time: 0,
  dayLeft: DAY_SECONDS,
  coins: 0,
  caught: 0,
  log: [],                  // {name, kg, coins}
  spotIndex: 1,
  baitIndex: 0,
  baitStock: { worm: Infinity, shrimp: 6, jig: 4 },
  gear: { rod: 0, line: 0, lure: 0 },
  power: 0,
  powerDir: 1,
  holding: false,
  castT: 0,
  castFrom: { x: 0, y: 0 },
  bobber: { x: 900, y: SURFACE, dip: 0 },
  landingX: 900,
  biteIn: 4,
  nibbleIn: 1.5,
  biteWindow: 0,
  bannerUntil: 0,
  hooked: null,             // {species, kg, coins, x, y, dist, tension, runIn, running, overRed}
  catchCardUntil: 0,
  panelOpen: false,
  particles: [],
  ambient: [],
  gullIn: 9,
};

function spot() { return SPOTS[game.spotIndex]; }
function bait() { return BAITS[game.baitIndex]; }
function tide() { return TIDES[Math.floor((DAY_SECONDS - game.dayLeft) / 75) % TIDES.length]; }
function isHot(s) { return tide().hot === s.id; }

// ---------------------------------------------------------------- ambient fish
function seedAmbient() {
  game.ambient = [];
  const kinds = ['sprat', 'perch', 'sprat', 'bream', 'mullet', 'perch', 'eel', 'sprat', 'pike', 'bream'];
  kinds.forEach((id, i) => {
    const species = SPECIES.find((s) => s.id === id);
    game.ambient.push({
      species,
      x: 520 + ((i * 173) % 700),
      y: 420 + ((i * 97) % 270),
      dir: i % 2 ? -1 : 1,
      speed: 22 + (i % 4) * 9,
      size: 52 + (i % 3) * 22,
      phase: i * 1.37,
    });
  });
}
seedAmbient();

function updateAmbient(dt) {
  for (const f of game.ambient) {
    // While waiting, the nearest fish drifts over to inspect the bobber: a readable tell.
    if (game.state === 'waiting' && f === game.ambient[3]) {
      const tx = game.bobber.x - 70, ty = SURFACE + 86;
      f.x += (tx - f.x) * dt * 0.7;
      f.y += (ty - f.y) * dt * 0.7;
      f.dir = tx >= f.x ? 1 : -1;
      continue;
    }
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(game.time * 0.9 + f.phase) * 9 * dt;
    if (f.x > W - 60) f.dir = -1;
    if (f.x < 470) f.dir = 1;
    f.y = Math.max(SURFACE + 46, Math.min(706, f.y));
  }
}

// ---------------------------------------------------------------- particles
function splash(x, y, n, colour) {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x, y,
      vx: (rand() - 0.5) * 190,
      vy: -60 - rand() * 190,
      life: 0.55 + rand() * 0.4,
      r: 2 + rand() * 3.4,
      colour: colour || 'rgba(230,250,255,0.9)',
    });
  }
}
function updateParticles(dt) {
  for (const p of game.particles) {
    p.life -= dt;
    p.vy += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

// ---------------------------------------------------------------- HUD and panels
function renderHud() {
  el('caughtCount').textContent = String(game.caught);
  el('coinCount').textContent = String(game.coins);
  const s = Math.max(0, Math.ceil(game.dayLeft));
  el('clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const t = tide();
  const hot = SPOTS.find((sp) => sp.id === t.hot);
  el('tideLine').textContent = `${t.name} — ${t.hint}. Hot spot: ${hot.name}`;
  el('goalLine').textContent = game.coins >= GOAL_COINS
    ? 'Goal reached — the pier cafe will hear about this.'
    : `Goal: earn ${GOAL_COINS} coins before the day ends (${GOAL_COINS - game.coins} to go)`;
  el('spotName').textContent = spot().name + (isHot(spot()) ? '  ★ hot' : '');
  el('spotBlurb').textContent = spot().blurb;
  const row = el('baitRow');
  row.innerHTML = '';
  BAITS.forEach((b, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'baitBtn' + (i === game.baitIndex ? ' on' : '');
    const stock = game.baitStock[b.id] === Infinity ? '∞' : game.baitStock[b.id];
    btn.textContent = `${i + 1} ${b.name} (${stock})`;
    btn.disabled = game.baitStock[b.id] <= 0;
    btn.title = b.blurb;
    btn.addEventListener('click', () => selectBait(i));
    row.appendChild(btn);
  });
}

function renderPanel() {
  el('sidePanel').style.display = game.panelOpen ? 'block' : 'none';
  const list = el('logList');
  list.innerHTML = '';
  if (game.log.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'Nothing yet. The fish are winning.';
    list.appendChild(li);
  }
  for (const entry of game.log.slice(-6).reverse()) {
    const li = document.createElement('li');
    const left = document.createElement('span');
    left.textContent = `${entry.name} · ${entry.kg.toFixed(1)} kg`;
    const right = document.createElement('b');
    right.textContent = `+${entry.coins} coins`;
    li.append(left, right);
    list.appendChild(li);
  }
  const totalKg = game.log.reduce((sum, e) => sum + e.kg, 0);
  el('dayTotal').textContent =
    `Day so far: ${game.caught} fish · ${totalKg.toFixed(1)} kg · ${game.coins} coins in hand`;
  const shop = el('shopList');
  shop.innerHTML = '';
  for (const item of SHOP) {
    const owned = item.id === 'bait' ? 0 : game.gear[item.id];
    const maxed = owned >= item.max;
    const row = document.createElement('div');
    row.className = 'shopItem';
    const text = document.createElement('span');
    text.innerHTML = `<b>${item.name}</b>${item.id !== 'bait' ? ` Lv ${owned}` : ''}` +
      `<span class="blurb">${item.blurb}</span>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = maxed ? 'MAX' : `${item.price} coins`;
    btn.disabled = maxed || game.coins < item.price;
    btn.addEventListener('click', () => buy(item));
    row.append(text, btn);
    shop.appendChild(row);
  }
}

function setHint(text) { el('hintText').textContent = text; }
function showBanner(text, seconds) {
  const banner = el('banner');
  banner.textContent = text;
  banner.style.display = 'block';
  game.bannerUntil = game.time + seconds;
}

function selectBait(i) {
  if (game.baitStock[BAITS[i].id] <= 0) { sfx.denied(); return; }
  game.baitIndex = i;
  sfx.nibble();
  renderHud();
}

function buy(item) {
  if (game.coins < item.price) { sfx.denied(); return; }
  game.coins -= item.price;
  if (item.id === 'bait') {
    game.baitStock.shrimp += 6;
    game.baitStock.jig += 4;
  } else {
    game.gear[item.id] += 1;
  }
  sfx.buy();
  renderHud();
  renderPanel();
}

function togglePanel(open) {
  game.panelOpen = open === undefined ? !game.panelOpen : open;
  renderPanel();
}

// ---------------------------------------------------------------- the cast
function beginCharge() {
  if (game.state !== 'idle' || game.panelOpen) return;
  game.state = 'charging';
  game.power = 0;
  game.powerDir = 1;
  setHint('Release at the sweet spot — too soft falls short, too hard overshoots!');
}

function releaseCast() {
  if (game.state !== 'charging') return;
  const centre = spot().x * W;
  game.landingX = Math.max(540, Math.min(W - 46, centre + (game.power - 0.62) * 330));
  game.castFrom = { x: 486, y: 196 };
  game.castT = 0;
  game.state = 'casting';
  if (bait().id !== 'worm') game.baitStock[bait().id] -= 1;
  sfx.cast();
  renderHud();
}

function landBobber() {
  game.bobber.x = game.landingX;
  game.bobber.y = SURFACE;
  game.state = 'waiting';
  const accuracy = 1 - Math.min(1, Math.abs(game.landingX - spot().x * W) / 190);
  const hotBonus = isHot(spot()) ? 0.55 : 1;
  game.biteIn = (2.6 + rand() * 3.4) * hotBonus * (1.25 - accuracy * 0.5);
  game.nibbleIn = 0.9 + rand() * 0.8;
  splash(game.bobber.x, SURFACE, 16);
  sfx.splash();
  setHint('Watch the bobber… little dips are nibbles. Strike only on the big BITE!');
}

function startBite() {
  game.state = 'bite';
  game.biteWindow = 0.95;
  game.bobber.dip = 17;
  splash(game.bobber.x, SURFACE, 12);
  sfx.bite();
  showBanner('BITE! Strike!', 0.9);
  setHint('NOW! Press SPACE to strike!');
}

function strike() {
  const species = pickSpecies(spot().id, bait().id, game.gear.lure, rand);
  const kg = rollWeight(species, rand);
  game.hooked = {
    species, kg,
    coins: coinValue(species, kg),
    dist: Math.max(190, game.bobber.x - 428),
    y: SURFACE + 90 + spot().depth * 210,
    tension: 34,
    runIn: 1.6 + rand() * 1.6,
    running: 0,
    overRed: 0,
    jump: 0,
  };
  game.state = 'fight';
  game.bobber.dip = 0;
  el('tensionWrap').style.display = 'block';
  splash(game.bobber.x, SURFACE, 22);
  sfx.strike();
  setHint(`Hooked a ${species.name}! HOLD to reel — ease off when the line screams red.`);
}

function missBite(reason) {
  game.state = 'idle';
  game.bobber.dip = 0;
  el('tensionWrap').style.display = 'none';
  showBanner(reason, 1.4);
  sfx.snap();
  setHint('Hold SPACE to charge your cast, release to throw');
}

function landFish() {
  const h = game.hooked;
  game.caught += 1;
  game.coins += h.coins;
  game.log.push({ name: h.species.name, kg: h.kg, coins: h.coins });
  game.state = 'caught';
  game.caughtAt = game.time;
  game.catchCardUntil = game.time + 3.0;
  el('tensionWrap').style.display = 'none';
  el('catchSize').textContent = sizeWord(h.species, h.kg).toUpperCase();
  el('catchName').textContent = h.species.name;
  el('catchStats').textContent = `${h.kg.toFixed(1)} kg · +${h.coins} coins · fish #${game.caught} today`;
  el('catchNote').textContent = h.species.note;
  el('catchCard').style.display = 'block';
  splash(452, SURFACE, 30);
  sfx.fanfare(h.coins >= 40);
  sfx.coin();
  setHint('Lovely. SPACE again when you are ready — or B to spend those coins.');
  renderHud();
  renderPanel();
}

function endDay() {
  game.state = 'dayend';
  el('tensionWrap').style.display = 'none';
  const totalKg = game.log.reduce((sum, e) => sum + e.kg, 0);
  const best = game.log.reduce((a, e) => (e.coins > (a ? a.coins : 0) ? e : a), null);
  el('dayEndTitle').textContent = game.coins >= GOAL_COINS ? 'A famous morning!' : 'The day is done';
  el('dayEndText').textContent =
    `${game.caught} fish, ${totalKg.toFixed(1)} kg, ${game.coins} coins` +
    (best ? `. Best of the day: a ${best.name} worth ${best.coins}.` : '. The fish send their regards.');
  el('dayEnd').style.display = 'block';
  sfx.dayEnd();
}

// ---------------------------------------------------------------- updates
function updateFight(dt) {
  const h = game.hooked;
  const strength = h.species.strength * (0.7 + h.kg / h.species.maxKg * 0.7);
  h.runIn -= dt;
  if (h.runIn <= 0 && h.running <= 0) {
    h.running = 0.9 + rand() * 0.7;         // the fish bolts; reeling now is how lines snap
    h.runIn = 2.0 + rand() * 2.2;
    if (rand() < 0.45) { h.jump = 1; splash(428 + h.dist, SURFACE, 18); sfx.jump(); }
  }
  if (h.running > 0) h.running -= dt;
  if (h.jump > 0) h.jump = Math.max(0, h.jump - dt * 1.5);

  const reelRate = 118 + game.gear.rod * 34;
  if (game.holding) {
    h.dist -= reelRate * dt * (h.running > 0 ? 0.25 : 1);
    h.tension += dt * (26 + strength * 30 + (h.running > 0 ? 46 : 0) - game.gear.rod * 4);
    if (rand() < dt * 9) sfx.reelTick();
  } else {
    h.tension -= dt * 44;
    h.dist += dt * (h.running > 0 ? 86 * strength : 13);  // slack line lets it recover ground
  }
  if (h.running > 0 && !game.holding) h.tension += dt * 12;
  h.tension = Math.max(4, Math.min(112, h.tension));
  h.dist = Math.min(760, h.dist);
  h.y += ((SURFACE + 80 + spot().depth * 220 - (h.jump > 0 ? Math.sin(h.jump * Math.PI) * 250 : 0)) - h.y) * dt * 5;

  const snapAt = 100 + game.gear.line * 7;
  if (h.tension >= snapAt) {
    h.overRed += dt;
    if (rand() < dt * 5) sfx.strain();
    if (h.overRed > 0.4 && !staged) {
      game.hooked = null;
      missBite('SNAP! It got away…');
      return;
    }
  } else {
    h.overRed = Math.max(0, h.overRed - dt * 2);
  }
  if (staged) {
    // Hold the staged fight at its photogenic moment for the camera.
    h.tension = 64 + Math.sin(game.time * 2.2) * 5;
    h.dist = 430;
    h.running = 0.8;
    h.y = SURFACE + 168 + Math.sin(game.time * 3) * 6;
  }
  el('tensionFill').style.width = `${Math.min(100, h.tension)}%`;
  if (h.dist <= 26) landFish();
}

function update(dt) {
  game.time += dt;
  if (!staged && game.state !== 'dayend') {
    game.dayLeft -= dt;
    if (game.dayLeft <= 0) { game.dayLeft = 0; endDay(); }
  }
  if (game.time > game.bannerUntil) el('banner').style.display = 'none';
  game.gullIn -= dt;
  if (game.gullIn <= 0) { game.gullIn = 11 + rand() * 14; sfx.gull(); }

  updateAmbient(dt);
  updateParticles(dt);

  switch (game.state) {
    case 'charging':
      game.power += game.powerDir * dt * 1.15;
      if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
      if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
      break;
    case 'casting':
      game.castT += dt * 1.5;
      if (game.castT >= 1) landBobber();
      break;
    case 'waiting': {
      game.bobber.dip = Math.max(0, game.bobber.dip - dt * 26);
      if (!staged) {
        game.nibbleIn -= dt;
        game.biteIn -= dt;
        if (game.nibbleIn <= 0 && game.biteIn > 0.7) {
          game.nibbleIn = 0.8 + rand() * 1.1;
          game.bobber.dip = 6 + rand() * 5;
          splash(game.bobber.x, SURFACE, 4);
          sfx.nibble();
        }
        if (game.biteIn <= 0) startBite();
      }
      break;
    }
    case 'bite':
      game.biteWindow -= dt;
      if (game.biteWindow <= 0 && !staged) missBite('Too slow — it spat the hook.');
      break;
    case 'fight':
      updateFight(dt);
      break;
    case 'caught':
      if (game.time > game.catchCardUntil && !staged) {
        el('catchCard').style.display = 'none';
        game.hooked = null;
        game.state = 'idle';
      }
      break;
    default:
      break;
  }
  if (Math.floor(game.time * 4) !== Math.floor((game.time - dt) * 4)) renderHud();
}

// ---------------------------------------------------------------- drawing
function rodPose() {
  switch (game.state) {
    case 'charging': return { lean: -0.5 - game.power * 0.4, rodAngle: -1.05 - game.power * 0.35, armPull: 0.4, bend: game.power * 0.5 };
    case 'casting': return { lean: 0.7, rodAngle: -0.35, armPull: 0, bend: 0.15 };
    case 'fight': return { lean: -0.65, rodAngle: -0.72, armPull: game.holding ? 1 : 0.35, bend: 0.55 + (game.hooked ? game.hooked.tension / 130 : 0) };
    case 'caught': return { lean: 0.25, rodAngle: -0.5, armPull: 0.2, bend: 0.1 };
    case 'waiting': case 'bite': return { lean: 0.12, rodAngle: -0.58, armPull: 0.15, bend: game.state === 'bite' ? 0.6 : 0.22 };
    default: return { lean: 0.05, rodAngle: -0.62, armPull: 0.1, bend: 0.12 };
  }
}

function drawLine(tip, toX, toY, tension) {
  const sag = Math.max(0, 46 - tension * 0.55);
  ctx.strokeStyle = tension > 88 ? 'rgba(255,120,90,0.95)' : 'rgba(255,255,255,0.88)';
  ctx.lineWidth = tension > 88 ? 2.6 : 1.9;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo((tip.tipX + toX) / 2, (tip.tipY + toY) / 2 + sag, toX, toY);
  ctx.stroke();
}

function drawAimAndPower() {
  if (game.state === 'idle' || game.state === 'charging') {
    const cx = spot().x * W;
    ctx.save();
    ctx.setLineDash([7, 8]);
    ctx.strokeStyle = isHot(spot()) ? 'rgba(255,190,60,0.95)' : 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(cx, SURFACE - 66); ctx.lineTo(cx, SURFACE + 4); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.ellipse(cx, SURFACE + 6, 52, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,250,238,0.95)';
    rounded(ctx, cx - 74, SURFACE - 104, 148, 30, 9); ctx.fill();
    ctx.fillStyle = '#14404f';
    ctx.font = 'bold 16px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(spot().name + (isHot(spot()) ? ' ★' : ''), cx, SURFACE - 83);
    ctx.restore();
  }
  if (game.state === 'charging') {
    const x = 470, y = 470, w = 300;
    ctx.fillStyle = 'rgba(10,40,60,0.6)';
    rounded(ctx, x - 8, y - 30, w + 16, 58, 12); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px "Segoe UI", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('CAST POWER', x, y - 10);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    rounded(ctx, x, y, w, 16, 8); ctx.fill();
    ctx.fillStyle = '#57c46a'; // the sweet zone
    rounded(ctx, x + w * 0.5, y, w * 0.24, 16, 8); ctx.fill();
    ctx.fillStyle = game.power > 0.74 ? '#e8532a' : '#f2c14e';
    rounded(ctx, x, y, Math.max(10, w * game.power), 16, 8); ctx.fill();
  }
}

function draw() {
  const t = game.time;
  drawSky(ctx, t);
  drawWater(ctx, t);

  for (const f of game.ambient) {
    if (game.hooked && f === game.ambient[3]) continue;
    drawFishShadow(ctx, f.x, f.size);
    drawFish(ctx, f.x, f.y, f.size, f.species, f.dir, t * 7 + f.phase, 0.92);
  }

  drawPier(ctx, t);
  // Fish tails in the bucket once the day has produced something.
  if (game.caught > 0) {
    ctx.fillStyle = '#8fc3d4';
    for (let i = 0; i < Math.min(3, game.caught); i++) {
      ctx.save();
      ctx.translate(404 + i * 11, 258);
      ctx.rotate(-0.5 + i * 0.45 + Math.sin(t * 5 + i) * 0.12);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(-8, -17); ctx.lineTo(3, -12); ctx.lineTo(10, -18);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  const tip = drawAngler(ctx, rodPose(), t);
  drawAimAndPower();

  if (game.state === 'casting') {
    const k = game.castT;
    const x = game.castFrom.x + (game.landingX - game.castFrom.x) * k;
    const y = game.castFrom.y + (SURFACE - game.castFrom.y) * k - Math.sin(k * Math.PI) * 150;
    drawLine(tip, x, y, 30);
    drawBobber(ctx, x, y, 0);
  } else if (game.state === 'waiting' || game.state === 'bite') {
    const bobY = SURFACE + Math.sin(t * 2.4) * 2.4;
    drawLine(tip, game.bobber.x, bobY - 14 + game.bobber.dip, game.state === 'bite' ? 80 : 18);
    drawBobber(ctx, game.bobber.x, bobY, game.bobber.dip);
    // the hook and bait under the surface, with the curious fish closing in
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(game.bobber.x, bobY + game.bobber.dip);
    ctx.lineTo(game.bobber.x + Math.sin(t * 1.8) * 5, bobY + 74);
    ctx.stroke();
    ctx.fillStyle = bait().id === 'jig' ? '#ffe95e' : bait().id === 'shrimp' ? '#ff9db0' : '#a86a4a';
    ctx.beginPath(); ctx.arc(game.bobber.x + Math.sin(t * 1.8) * 5, bobY + 80, 6, 0, Math.PI * 2); ctx.fill();
    if (game.state === 'bite') {
      ctx.fillStyle = '#e8532a';
      ctx.font = '900 54px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('!', game.bobber.x, SURFACE - 44 + Math.sin(t * 14) * 4);
    }
  } else if ((game.state === 'fight' || game.state === 'caught') && game.hooked) {
    const h = game.hooked;
    const size = 74 + Math.min(120, h.kg * 17);
    let fx, fy, dir = 1, rot = 0;
    if (game.state === 'fight') {
      fx = 428 + h.dist;
      fy = h.y + Math.sin(t * 6) * 5;
      dir = h.running > 0 ? 1 : -1;
      rot = h.jump > 0 ? Math.sin(h.jump * Math.PI) * -0.7 : Math.sin(t * 5) * 0.08;
    } else {
      const k = Math.max(0, Math.min(1, (game.time - (game.caughtAt || 0)) / 1.1));
      fx = 470 - k * 40;
      fy = SURFACE - Math.sin(k * Math.PI) * 120 + k * 30;
      dir = -1;
      rot = -0.9 + k * 1.4;
    }
    drawFishShadow(ctx, fx, size);
    ctx.save();
    ctx.translate(fx, fy); ctx.rotate(rot); ctx.translate(-fx, -fy);
    drawFish(ctx, fx, fy, size, h.species, dir, t * 11, 1);
    ctx.restore();
    drawLine(tip, fx + dir * size * 0.48, fy - 4, h.tension);
    if (game.state === 'fight' && h.running > 0) {
      ctx.fillStyle = 'rgba(255,250,238,0.95)';
      rounded(ctx, fx - 62, fy - 96, 124, 30, 9); ctx.fill();
      ctx.fillStyle = '#b83a1e';
      ctx.font = 'bold 16px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('IT RUNS!', fx, fy - 75);
    }
  }

  for (const p of game.particles) {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.min(1, p.life * 1.8);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- input
function press() {
  if (game.state === 'idle') beginCharge();
  else if (game.state === 'bite') strike();
  else if (game.state === 'waiting') missBite('Too eager — you scared it off.');
  else if (game.state === 'fight') game.holding = true;
  else if (game.state === 'caught' && !staged) game.catchCardUntil = Math.min(game.catchCardUntil, game.time + 0.05);
}
function release() {
  if (game.state === 'charging') releaseCast();
  game.holding = false;
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    game.spotIndex = Math.max(0, game.spotIndex - 1); renderHud();
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    game.spotIndex = Math.min(SPOTS.length - 1, game.spotIndex + 1); renderHud();
  } else if (e.code === 'Digit1') selectBait(0);
  else if (e.code === 'Digit2') selectBait(1);
  else if (e.code === 'Digit3') selectBait(2);
  else if (e.code === 'KeyL' || e.code === 'KeyB') togglePanel();
  else if (e.code === 'KeyM') { setMuted(!isMuted()); setHint(isMuted() ? 'Sound off (M)' : 'Sound on (M)'); }
  else if (e.code === 'Enter' && game.state === 'dayend') location.reload();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') release();
});
canvas.addEventListener('mousedown', (e) => { e.preventDefault(); press(); });
window.addEventListener('mouseup', release);
el('logBtn').addEventListener('click', () => togglePanel());
el('shopBtn').addEventListener('click', () => togglePanel());

// ---------------------------------------------------------------- screenshot staging
// Hash states set up real game situations (same code paths as play) so the entry's
// screenshots can be taken of the game itself: #fight, #cast, #log, #caught.
function stageScene(name) {
  if (!name) return;
  const seedLog = [
    { name: 'Ember Perch', kg: 1.1, coins: 14 },
    { name: 'Coral Mullet', kg: 2.0, coins: 21 },
    { name: 'Moon Bream', kg: 2.4, coins: 26 },
  ];
  game.log = seedLog.slice();
  game.caught = 3;
  game.coins = 86;
  game.dayLeft = 272;
  if (name === 'fight') {
    game.spotIndex = 2;
    game.baitIndex = 2;
    const species = SPECIES.find((s) => s.id === 'pike');
    game.hooked = {
      species, kg: 3.6, coins: 44, dist: 430, y: SURFACE + 168,
      tension: 64, runIn: 99, running: 0.8, overRed: 0, jump: 0,
    };
    game.state = 'fight';
    game.holding = true;
    el('tensionWrap').style.display = 'block';
    el('tensionFill').style.width = '64%';
    setHint('Hooked a Reed Pike! HOLD to reel — ease off when the line screams red.');
    splash(858, SURFACE, 20);
  } else if (name === 'cast') {
    game.spotIndex = 1;
    game.baitIndex = 1;
    game.bobber.x = SPOTS[1].x * W;
    game.state = 'waiting';
    setHint('Watch the bobber… little dips are nibbles. Strike only on the big BITE!');
  } else if (name === 'log') {
    game.log.push({ name: 'Sunspot Koi', kg: 2.2, coins: 58 });
    game.caught = 4;
    game.coins = 144;
    game.state = 'idle';
    togglePanel(true);
    setHint('The day so far — spend coins on gear, then cast again.');
  } else if (name === 'caught') {
    const species = SPECIES.find((s) => s.id === 'koi');
    game.hooked = {
      species, kg: 2.2, coins: 58, dist: 30, y: SURFACE - 60,
      tension: 20, runIn: 99, running: 0, overRed: 0, jump: 0,
    };
    game.state = 'caught';
    game.caught = 4;
    game.coins = 144;
    game.log.push({ name: 'Sunspot Koi', kg: 2.2, coins: 58 });
    game.caughtAt = game.time - 1.2; // landed at the pier edge, clear of the catch card
    game.catchCardUntil = game.time + 999;
    el('catchSize').textContent = 'A BEAUTY';
    el('catchName').textContent = 'Sunspot Koi';
    el('catchStats').textContent = '2.2 kg · +58 coins · fish #4 today';
    el('catchNote').textContent = species.note;
    el('catchCard').style.display = 'block';
    splash(452, SURFACE, 26);
  }
  renderHud();
  renderPanel();
}
stageScene(staged);
renderHud();
renderPanel();

// ---------------------------------------------------------------- loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
