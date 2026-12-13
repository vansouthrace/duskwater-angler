// scene.js — all of Slackwater's painting: morning sky, estuary cross-section, pier,
// angler and the fish themselves. Pure canvas, no images. Coordinates are a fixed
// 1280x800 stage; game.js scales the canvas to fit the window.

export const W = 1280;
export const H = 800;
export const SURFACE = 332;          // waterline
export const ANGLER = { x: 318, deckY: 302 };
export const ROD_TIP = { x: 486, y: 196 };

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { rounded };

export function drawSky(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE);
  sky.addColorStop(0, '#6fc7e8');
  sky.addColorStop(0.55, '#a8e0ee');
  sky.addColorStop(1, '#fff0c8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, SURFACE);

  // Low morning sun with a soft halo, right of centre so its glitter path crosses the channel.
  const sunX = 980, sunY = 150;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,236,170,0.95)');
  halo.addColorStop(0.35, 'rgba(255,214,130,0.45)');
  halo.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd873';
  ctx.beginPath(); ctx.arc(sunX, sunY, 36, 0, Math.PI * 2); ctx.fill();

  // Drifting clouds: overlapping ellipses, slow parallax.
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  const clouds = [[180, 84, 1], [520, 56, 0.75], [760, 110, 0.6], [1150, 70, 0.9], [60, 170, 0.55]];
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + t * 6 * s) % (W + 260)) - 130;
    for (const [dx, dy, r] of [[0, 0, 42], [44, 8, 32], [-46, 10, 30], [8, -18, 30]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Far hills in two layers, then a tiny lighthouse on the headland.
  ctx.fillStyle = '#7fb8c9';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE);
  ctx.lineTo(0, 268); ctx.quadraticCurveTo(240, 196, 470, 252);
  ctx.quadraticCurveTo(700, 300, 920, 238); ctx.quadraticCurveTo(1120, 190, W, 252);
  ctx.lineTo(W, SURFACE); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4e93a8';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE);
  ctx.lineTo(0, 300); ctx.quadraticCurveTo(330, 248, 620, 296);
  ctx.quadraticCurveTo(940, 338, W, 288);
  ctx.lineTo(W, SURFACE); ctx.closePath(); ctx.fill();
  // lighthouse
  ctx.fillStyle = '#ffffff'; ctx.fillRect(1176, 206, 22, 62);
  ctx.fillStyle = '#e8532a';
  ctx.fillRect(1176, 222, 22, 12); ctx.fillRect(1176, 246, 22, 12);
  ctx.fillRect(1172, 196, 30, 12);
  ctx.fillStyle = '#ffe9a0'; ctx.fillRect(1182, 198, 10, 8);

  // Gulls: simple two-arc birds wheeling over the water.
  ctx.strokeStyle = 'rgba(40,80,100,0.75)';
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const gx = ((i * 290 + t * (14 + i * 3)) % (W + 120)) - 60;
    const gy = 96 + i * 34 + Math.sin(t * 1.3 + i * 2) * 9;
    const flap = Math.sin(t * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 6, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 6, gx + 13, gy + flap);
    ctx.stroke();
  }
}

export function drawWater(ctx, t) {
  const water = ctx.createLinearGradient(0, SURFACE, 0, H);
  water.addColorStop(0, '#2fa8b8');
  water.addColorStop(0.35, '#1d7f9c');
  water.addColorStop(0.75, '#145e80');
  water.addColorStop(1, '#0d4768');
  ctx.fillStyle = water;
  ctx.fillRect(0, SURFACE, W, H - SURFACE);

  // Sun glitter path under the sun.
  for (let i = 0; i < 46; i++) {
    const y = SURFACE + 8 + i * 9;
    const spread = 26 + i * 4.4;
    const x = 980 + Math.sin(i * 12.9898) * spread + Math.sin(t * 2 + i) * 7;
    const len = 14 + ((i * 37) % 30);
    ctx.fillStyle = `rgba(255,226,150,${0.34 - i * 0.006})`;
    rounded(ctx, x - len / 2, y, len, 3.4, 2); ctx.fill();
  }

  // God rays slanting through the cross-section.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 180 + i * 190 + Math.sin(t * 0.4 + i) * 16;
    const grad = ctx.createLinearGradient(x, SURFACE, x + 130, H);
    grad.addColorStop(0, 'rgba(190,240,255,0.13)');
    grad.addColorStop(1, 'rgba(190,240,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE); ctx.lineTo(x + 74, SURFACE);
    ctx.lineTo(x + 230, H); ctx.lineTo(x + 90, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Sandy bottom with stones and a sunken rowboat silhouette in the channel.
  ctx.fillStyle = '#d9c08a';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, 748);
  ctx.quadraticCurveTo(320, 716, 640, 744);
  ctx.quadraticCurveTo(960, 772, W, 736);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,96,58,0.5)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % W, y = 752 + ((i * 41) % 38);
    ctx.beginPath(); ctx.ellipse(x, y, 9 + (i % 4) * 4, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(16,52,74,0.55)';
  ctx.beginPath();
  ctx.moveTo(1010, 724); ctx.lineTo(1150, 724); ctx.lineTo(1122, 752); ctx.lineTo(1036, 752);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(1072, 692, 7, 34);

  // Kelp and reeds swaying from the bottom, denser in the reed beds on the left.
  for (let i = 0; i < 34; i++) {
    const x = 30 + i * 37 + ((i * 53) % 17);
    const tall = x < 560 ? 120 + (i % 5) * 26 : 52 + (i % 4) * 18;
    const sway = Math.sin(t * 1.1 + i * 0.9) * 12;
    ctx.strokeStyle = x < 560 ? 'rgba(38,140,96,0.8)' : 'rgba(30,120,110,0.65)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x, 760);
    ctx.quadraticCurveTo(x + sway * 0.4, 760 - tall * 0.6, x + sway, 760 - tall);
    ctx.stroke();
  }

  // Surface ripple lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const x = ((i * 211 + t * 26) % (W + 90)) - 45;
    const y = SURFACE + 4 + (i % 4) * 7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 16, y - 3.4, x + 34, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(0, SURFACE - 1.5, W, 3);
}

export function drawPier(ctx, t) {
  // Posts going down into the water, with green tide marks.
  for (const px of [36, 150, 264, 372]) {
    ctx.fillStyle = '#6a4a30';
    ctx.fillRect(px, ANGLER.deckY, 20, 300);
    ctx.fillStyle = 'rgba(46,140,110,0.65)';
    ctx.fillRect(px, SURFACE + 26, 20, 60);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(px + 14, ANGLER.deckY, 6, 300);
  }
  // Deck planks with gaps and nail dots.
  for (let x = 0; x < 430; x += 54) {
    ctx.fillStyle = x % 108 === 0 ? '#9a6b42' : '#a97a4c';
    rounded(ctx, x + 2, ANGLER.deckY - 16, 50, 17, 3); ctx.fill();
    ctx.fillStyle = 'rgba(60,38,20,0.55)';
    ctx.beginPath(); ctx.arc(x + 10, ANGLER.deckY - 8, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 44, ANGLER.deckY - 8, 2, 0, Math.PI * 2); ctx.fill();
  }
  // A hand-painted sign, a crate, and the catch bucket.
  ctx.fillStyle = '#5c3f26'; ctx.fillRect(58, 196, 9, 92);
  ctx.fillStyle = '#f4e3bc'; rounded(ctx, 14, 158, 150, 46, 6); ctx.fill();
  ctx.strokeStyle = '#8a6a3e'; ctx.lineWidth = 3; rounded(ctx, 14, 158, 150, 46, 6); ctx.stroke();
  ctx.fillStyle = '#5c3f26';
  ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('KESTREL PIER', 89, 180);
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText('mind the tide', 89, 197);
  ctx.fillStyle = '#7a5636'; rounded(ctx, 196, 252, 56, 40, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(50,32,16,0.6)'; ctx.lineWidth = 3;
  ctx.strokeRect(200, 256, 48, 32);
  ctx.beginPath(); ctx.moveTo(200, 272); ctx.lineTo(248, 272); ctx.stroke();
  // bucket (fish tails drawn by game.js when the day is going well)
  ctx.fillStyle = '#e8532a';
  ctx.beginPath();
  ctx.moveTo(392, 262); ctx.lineTo(434, 262); ctx.lineTo(428, 300); ctx.lineTo(398, 300);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b83a1e'; ctx.fillRect(390, 256, 46, 9);
  void t;
}

export function drawAngler(ctx, pose, t) {
  // pose: { lean, rodAngle, armPull } — game.js drives it from the cast/fight state.
  const { x, deckY } = ANGLER;
  const bob = Math.sin(t * 1.6) * 1.6;
  const hipY = deckY - 62 + bob;
  ctx.lineCap = 'round';
  // legs in waders
  ctx.strokeStyle = '#2e4a56'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 14, deckY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 22, deckY - 4); ctx.stroke();
  ctx.fillStyle = '#20343e';
  rounded(ctx, x - 28, deckY - 9, 26, 9, 4); ctx.fill();
  rounded(ctx, x + 12, deckY - 9, 27, 9, 4); ctx.fill();
  // torso leaning into the cast or the fight
  const shoulderX = x + 6 + pose.lean * 26;
  const shoulderY = hipY - 58;
  ctx.strokeStyle = '#177e89'; ctx.lineWidth = 27;
  ctx.beginPath(); ctx.moveTo(x + 2, hipY + 4); ctx.lineTo(shoulderX, shoulderY); ctx.stroke();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 7; // scarf stripe
  ctx.beginPath(); ctx.moveTo(shoulderX - 8, shoulderY + 12); ctx.lineTo(shoulderX + 10, shoulderY + 4); ctx.stroke();
  // head with a coral cap
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(shoulderX + 4, shoulderY - 22, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8532a';
  ctx.beginPath(); ctx.arc(shoulderX + 4, shoulderY - 26, 17, Math.PI, Math.PI * 2); ctx.fill();
  rounded(ctx, shoulderX + 12, shoulderY - 30, 24, 6, 3); ctx.fill();
  ctx.fillStyle = '#20343e';
  ctx.beginPath(); ctx.arc(shoulderX + 13, shoulderY - 20, 2.4, 0, Math.PI * 2); ctx.fill();
  // arms to the rod grip
  const gripX = shoulderX + 34, gripY = shoulderY + 16 + pose.armPull * 10;
  ctx.strokeStyle = '#146a73'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY + 8); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulderX - 4, shoulderY + 14); ctx.lineTo(gripX - 16, gripY + 13); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6.5, 0, Math.PI * 2); ctx.fill();
  // the rod itself, bending with pose.bend
  const tipX = gripX + Math.cos(pose.rodAngle) * 205;
  const tipY = gripY + Math.sin(pose.rodAngle) * 205 + pose.bend * 46;
  ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 22, gripY + 9);
  ctx.quadraticCurveTo(gripX + 96, gripY - 66 + pose.bend * 30, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a3e'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(gripX + 40, gripY - 26 + pose.bend * 8);
  ctx.quadraticCurveTo(gripX + 120, gripY - 74 + pose.bend * 34, tipX, tipY);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath(); ctx.arc(gripX - 8, gripY + 15, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a6470';
  ctx.beginPath(); ctx.arc(gripX - 8, gripY + 15, 4, 0, Math.PI * 2); ctx.fill();
  return { gripX, gripY, tipX, tipY };
}

// One fish, facing dir (1 = right). size is body length in px. wiggle bends the tail.
export function drawFish(ctx, x, y, size, species, dir, wiggle, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  const L = size;
  const Hh = species.shape === 'flat' ? L * 0.62 : species.shape === 'round' ? L * 0.46
    : species.shape === 'eel' ? L * 0.16 : L * 0.34;
  const tailSwing = Math.sin(wiggle) * L * 0.10;

  if (species.shape === 'eel') {
    ctx.strokeStyle = species.body;
    ctx.lineWidth = Hh * 1.5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-L * 0.5, tailSwing);
    ctx.quadraticCurveTo(-L * 0.15, -Hh * 2.2, L * 0.18, Math.sin(wiggle + 1.4) * 5);
    ctx.quadraticCurveTo(L * 0.36, Hh * 1.4, L * 0.5, 0);
    ctx.stroke();
    ctx.strokeStyle = species.fin; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-L * 0.42, tailSwing - 4);
    ctx.quadraticCurveTo(0, -Hh * 2.6, L * 0.42, -5);
    ctx.stroke();
  } else {
    // tail fin
    ctx.fillStyle = species.fin;
    ctx.beginPath();
    ctx.moveTo(-L * 0.38, 0);
    ctx.lineTo(-L * 0.58, -Hh * 0.62 + tailSwing);
    ctx.lineTo(-L * 0.52, tailSwing * 0.5);
    ctx.lineTo(-L * 0.58, Hh * 0.62 + tailSwing);
    ctx.closePath(); ctx.fill();
    // body
    const grad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
    grad.addColorStop(0, species.body);
    grad.addColorStop(0.62, species.body);
    grad.addColorStop(1, species.belly);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-L * 0.42, 0);
    ctx.quadraticCurveTo(-L * 0.1, -Hh * 0.58, L * 0.28, -Hh * 0.34);
    ctx.quadraticCurveTo(L * 0.52, -Hh * 0.1, L * 0.52, 0);
    ctx.quadraticCurveTo(L * 0.52, Hh * 0.14, L * 0.26, Hh * 0.38);
    ctx.quadraticCurveTo(-L * 0.12, Hh * 0.58, -L * 0.42, 0);
    ctx.fill();
    // dorsal + pectoral fins
    ctx.fillStyle = species.fin;
    ctx.beginPath();
    ctx.moveTo(-L * 0.16, -Hh * 0.42);
    ctx.quadraticCurveTo(L * 0.02, -Hh * 0.78, L * 0.2, -Hh * 0.36);
    ctx.quadraticCurveTo(0, -Hh * 0.3, -L * 0.16, -Hh * 0.42);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(L * 0.14, Hh * 0.16);
    ctx.quadraticCurveTo(L * 0.02, Hh * 0.52, -L * 0.08, Hh * 0.44);
    ctx.quadraticCurveTo(L * 0.06, Hh * 0.2, L * 0.14, Hh * 0.16);
    ctx.fill();
    // species markings
    ctx.save();
    ctx.clip();
    if (species.id === 'perch') {
      ctx.fillStyle = 'rgba(90,36,10,0.55)';
      for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.28 + i * L * 0.17, -Hh, L * 0.07, Hh * 2);
    } else if (species.id === 'koi') {
      ctx.fillStyle = '#e8532a';
      for (const [sx, sy, r] of [[-0.2, -0.1, 0.16], [0.08, 0.12, 0.13], [0.32, -0.14, 0.1]]) {
        ctx.beginPath(); ctx.arc(L * sx, Hh * sy, L * r, 0, Math.PI * 2); ctx.fill();
      }
    } else if (species.id === 'pike') {
      ctx.fillStyle = 'rgba(230,255,210,0.6)';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc(-L * 0.3 + (i % 5) * L * 0.15, (i % 2 ? -1 : 1) * Hh * 0.18, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.id === 'sturgeon') {
      ctx.fillStyle = 'rgba(220,232,250,0.75)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-L * 0.34 + i * L * 0.14, -Hh * 0.2, 4.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.id === 'bream') {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(L * 0.3, 0, L * (0.16 + i * 0.11), -1.1, 1.1);
        ctx.stroke();
      }
    }
    ctx.restore();
    // gill curve + eye + mouth
    ctx.strokeStyle = 'rgba(20,40,60,0.35)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(L * 0.3, 0, Hh * 0.34, -1.2, 1.2); ctx.stroke();
  }
  ctx.fillStyle = '#12222e';
  ctx.beginPath(); ctx.arc(L * 0.4, -Hh * 0.14, Math.max(2.6, L * 0.035), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(L * 0.415, -Hh * 0.19, Math.max(1.1, L * 0.014), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,60,0.55)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(L * 0.47, Hh * 0.08, L * 0.045, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}

export function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8532a';
  ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-10, -2, 20, 4);
  ctx.strokeStyle = 'rgba(20,40,60,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e8532a'; ctx.fillRect(-1.6, -20, 3.2, 11);
  ctx.restore();
  // ripple ring
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y + 6, 22 + dip * 2, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 7, 38 + dip * 3, 8, 0, 0, Math.PI * 2); ctx.stroke();
}

// A soft shadow ellipse on the sand under a fish, so depth reads even in a thumbnail.
export function drawFishShadow(ctx, x, size) {
  ctx.fillStyle = 'rgba(10,40,60,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, 744, size * 0.42, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}
