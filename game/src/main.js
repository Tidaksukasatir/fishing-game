// Skyfall Lake — Anti-Gravity Fishing.
// Cast into a lake where two reverse-gravity currents pour upward into the sky.
// Your lure carries its own anti-gravity field (hold G): it floats up out of the
// water, calls down sky species that never bite a normal lure, and can lift a
// hooked fish toward the dock — but the field drains, and lifting strains the line.
import { SPECIES, RARITY_COLOR, pickSpecies } from './fish.js';
import { SoundBank } from './audio.js';
import { W, H, SURFACE, drawSky, drawMountains, drawWater, drawAntiGravZone, drawFish, drawDockAndAngler, drawReeds, pine, roundRect } from './art.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundBank();
const ROUND_SECONDS = 120;
const ZONES = [{ x: 600, w: 150 }, { x: 965, w: 150 }];
const ROD_BASE = { x: 282, y: SURFACE - 96 };

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inZone = (x) => ZONES.some(z => x >= z.x && x <= z.x + z.w);

let G;
function reset(toTitle = true) {
  G = {
    state: toTitle ? 'title' : 'aim', time: 0, dayT: 0.04, timeLeft: ROUND_SECONDS,
    score: 0, catches: [], collection: new Set(), best: null, paused: false,
    aimAngle: -0.82, power: 0, charging: false, chargeDir: 1,
    bobber: null, line: null, suitor: null, biteTimer: 0, biteWindow: 0,
    hooked: null, tension: 0, distance: 1, struggle: 0, struggleT: 2, reelSpin: 0,
    ag: 100, agOn: false, agUsedThisCast: false, castFrac: 0, castCount: 0,
    particles: [], ripples: [], floats: [], message: '', messageT: 0,
    catchCard: null, shake: 0, flash: 0, ended: false,
    clouds: Array.from({ length: 7 }, (_, i) => ({ x: i * 190 + rand(0, 80), y: rand(46, 170), s: rand(0.8, 1.5), speed: rand(4, 11) })),
    ambient: Array.from({ length: 11 }, (_, i) => ({
      sp: SPECIES[i % 5], x: rand(380, 1240), y: rand(490, 650),
      dir: Math.random() < 0.5 ? -1 : 1, speed: rand(16, 42), phase: rand(0, 9),
    })),
    skyFloaters: Array.from({ length: 4 }, (_, i) => ({
      sp: SPECIES[5 + (i % 3)], zone: i % 2, y: rand(180, 400), phase: rand(0, 9),
    })),
  };
}
reset(true);

function say(msg, secs = 2.4) { G.message = msg; G.messageT = secs; }
function burst(x, y, n, color, speed = 160, up = -1) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), v = rand(speed * 0.3, speed);
    G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 + up * 60, life: rand(0.4, 1.0), max: 1, color, r: rand(2, 5), grav: 420 });
  }
}
function floatText(x, y, text, color = '#fff', size = 26) {
  G.floats.push({ x, y, text, color, size, life: 1.8 });
}

// --------------------------------------------------------------- input
const keys = {};
let mouse = { x: 820, y: 240, down: false };
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
canvas.addEventListener('pointermove', e => { mouse = { ...mouse, ...canvasPos(e) }; });
canvas.addEventListener('pointerdown', e => { mouse.down = true; press(); });
window.addEventListener('pointerup', () => { mouse.down = false; release(); });
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  keys[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); press(); }
  if (e.code === 'KeyM') { sound.muted = !sound.muted; say(sound.muted ? 'Sound off' : 'Sound on', 1.2); }
  if (e.code === 'KeyP' && !['title', 'end'].includes(G.state)) G.paused = !G.paused;
  if (e.code === 'KeyR' && G.state === 'end') { reset(false); sound.ui(); }
  if (e.code === 'Enter' && G.state === 'title') startRound();
});
window.addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') release(); });

function startRound() { reset(false); sound.ensure(); sound.ui(); say('Hold to charge your cast — aim for an anti-gravity current!', 3.4); }

function press() {
  sound.ensure();
  if (G.paused) return;
  if (G.state === 'title') return startRound();
  if (G.state === 'end') { reset(false); return; }
  if (G.state === 'catch') { dismissCatch(); return; }
  if (G.state === 'aim') { G.charging = true; G.power = 0; G.chargeDir = 1; }
  if (G.state === 'bite') hookFish();
}
function release() {
  if (G.state === 'aim' && G.charging) castLine();
  G.charging = false;
}
function dismissCatch() {
  G.catchCard = null;
  G.state = G.timeLeft > 0 ? 'aim' : 'end';
  if (G.state === 'end') G.ended = true;
}

function rodTip() {
  const bend = G.state === 'reel' ? G.tension / 100 : G.charging ? G.power * 0.7 : 0.12;
  return { x: ROD_BASE.x + 88 - bend * 26, y: ROD_BASE.y - 118 + bend * 52, bend };
}

function castLine() {
  const tip = rodTip();
  const speed = 430 + G.power * 620;
  G.bobber = { x: tip.x, y: tip.y, vx: Math.cos(G.aimAngle) * speed, vy: Math.sin(G.aimAngle) * speed };
  G.castFrac = G.power; G.castCount++;
  G.state = 'flight'; G.agUsedThisCast = false; G.suitor = null;
  sound.cast();
}

function splashDown() {
  const b = G.bobber;
  b.y = SURFACE; b.vx = 0; b.vy = 0;
  G.state = 'wait';
  G.biteTimer = rand(1.6, 3.6) * (inZone(b.x) ? 0.55 : 1);
  G.ripples.push({ x: b.x, y: SURFACE + 4, r: 6, life: 1 });
  burst(b.x, SURFACE, 26, '#dff6ff', 190);
  sound.splash();
  say(inZone(b.x) ? 'In the anti-gravity current! The lure floats upward…' : 'Wait for the bite… (hold G to lift the lure)', 2.6);
}

function startBite() {
  const antiGrav = G.agOn || inZone(G.bobber.x);
  const sp = pickSpecies(Math.random, G.castFrac, antiGrav);
  G.suitor = { sp, kg: rand(sp.kg[0], sp.kg[1]) };
  G.state = 'bite'; G.biteWindow = sp.sky ? 0.85 : 1.05;
  G.bobber.y = SURFACE + 16;
  burst(G.bobber.x, SURFACE, 14, '#ffffff', 130);
  sound.bite();
}
function hookFish() {
  G.hooked = G.suitor; G.suitor = null;
  G.state = 'reel'; G.tension = 34; G.distance = clamp((G.bobber.x - 330) / 820, 0.35, 1);
  G.struggle = 0; G.struggleT = rand(1.2, 2.2); G.shake = 5;
  burst(G.bobber.x, SURFACE, 30, '#bdf3ff', 230);
  floatText(G.bobber.x, SURFACE - 70, 'HOOKED!', '#8fe8ff', 34);
  sound.hook();
}
function loseFish(why) {
  say(why, 2.8); sound.snap();
  G.hooked = null; G.bobber = null; G.state = G.timeLeft > 0 ? 'aim' : 'end';
  if (G.state === 'end') G.ended = true;
}
function landFish() {
  const { sp, kg } = G.hooked;
  const pts = Math.round(sp.points * (0.7 + kg / sp.kg[1] * 0.6) + (G.agUsedThisCast ? 50 : 0));
  const isNew = !G.collection.has(sp.id);
  G.collection.add(sp.id);
  G.catches.push({ sp, kg, pts });
  G.score += pts;
  if (!G.best || pts > G.best.pts) G.best = { sp, kg, pts };
  G.catchCard = { sp, kg, pts, isNew, t: 0 };
  G.state = 'catch'; G.hooked = null; G.bobber = null; G.flash = 0.5;
  burst(430, 360, 60, RARITY_COLOR[sp.rarity], 300);
  sound.catchFanfare(sp.rarity === 'Legendary' || sp.rarity === 'Epic');
}

// --------------------------------------------------------------- update
function update(dt) {
  G.time += dt;
  if (G.messageT > 0) G.messageT -= dt;
  if (G.flash > 0) G.flash -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 14);
  for (const p of G.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; }
  G.particles = G.particles.filter(p => p.life > 0);
  for (const r of G.ripples) { r.r += dt * 46; r.life -= dt * 0.8; }
  G.ripples = G.ripples.filter(r => r.life > 0);
  for (const f of G.floats) { f.life -= dt; f.y -= dt * 42; }
  G.floats = G.floats.filter(f => f.life > 0);
  // ambient fish + sky floaters drifting up the currents
  for (const a of G.ambient) {
    a.x += a.dir * a.speed * dt; a.phase += dt * 6;
    if (a.x > 1260) a.dir = -1; if (a.x < 360) a.dir = 1;
    if (inZone(a.x)) a.y -= dt * 26;                       // current lifts them
    a.y += (clamp(a.y, 478, 656) - a.y) * dt * 0.4 + Math.sin(G.time * 1.3 + a.phase) * dt * 7;
  }
  for (const s of G.skyFloaters) {
    s.phase += dt * 5; s.y -= dt * 17;
    if (s.y < 150) s.y = 420;
  }
  if (['title', 'end'].includes(G.state)) { G.dayT = G.state === 'title' ? 0.34 + Math.sin(G.time * 0.05) * 0.05 : 0.96; return; }

  G.timeLeft -= dt;
  G.dayT = 0.04 + (1 - Math.max(0, G.timeLeft) / ROUND_SECONDS) * 0.92;
  if (G.timeLeft <= 0 && !['reel', 'catch'].includes(G.state)) { G.state = 'end'; G.ended = true; return; }

  // anti-gravity field
  const wantAg = (keys.KeyG || keys.ShiftLeft || G.stagedAg) && ['flight', 'wait', 'bite', 'reel'].includes(G.state);
  G.agOn = wantAg && G.ag > 0;
  if (G.agOn) { if (!G.staged && !G.stagedAg) G.ag = Math.max(0, G.ag - dt * 20); G.agUsedThisCast = true; if (Math.random() < dt * 2) sound.lift(); }
  else G.ag = Math.min(100, G.ag + dt * 8);

  if (G.state === 'aim') {
    const tip = rodTip();
    const mouseAngle = Math.atan2(mouse.y - tip.y, Math.max(60, mouse.x - tip.x));
    G.aimAngle = clamp(mouseAngle, -1.18, -0.42);
    if (keys.ArrowUp) G.aimAngle = clamp(G.aimAngle - dt * 0.7, -1.18, -0.42);
    if (keys.ArrowDown) G.aimAngle = clamp(G.aimAngle + dt * 0.7, -1.18, -0.42);
    if (G.charging) {
      G.power += G.chargeDir * dt * 0.85;
      if (G.power >= 1) { G.power = 1; G.chargeDir = -1; }
      if (G.power <= 0) { G.power = 0; G.chargeDir = 1; }
    }
  }
  if (G.state === 'flight' && G.bobber) {
    const b = G.bobber, lifted = G.agOn || inZone(b.x);
    b.vy += (lifted ? -1500 : 880) * dt;                   // reverse gravity in a current / field on
    b.vx *= (1 - dt * 0.12);
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (lifted && Math.random() < 0.7)
      G.particles.push({ x: b.x + rand(-8, 8), y: b.y + 8, vx: rand(-16, 16), vy: rand(30, 90), life: 0.6, max: 0.6, color: '#aef4ff', r: rand(2, 4), grav: -260 });
    if (b.y >= SURFACE && b.vy > 0) splashDown();
    if (b.x > W - 24) { b.x = W - 24; b.vx = 0; if (b.y > SURFACE - 30) splashDown(); }
    if (b.y < 60) b.vy += 500 * dt;                        // field fades near the sky ceiling
  }
  if (G.state === 'wait' && G.bobber) {
    const b = G.bobber, lifted = G.agOn || inZone(b.x);
    const targetY = lifted ? SURFACE - 86 - Math.sin(G.time * 2.4) * 12 : SURFACE + Math.sin(G.time * 3) * 3;
    b.y += (targetY - b.y) * Math.min(1, dt * 2.6);
    if (lifted && Math.random() < 0.85)
      G.particles.push({ x: b.x + rand(-14, 14), y: b.y + rand(4, 30), vx: rand(-10, 10), vy: rand(-70, -25), life: rand(0.5, 1), max: 1, color: '#c8f7ff', r: rand(2, 4.5), grav: -180 });
    if (Math.random() < dt * 1.4) G.ripples.push({ x: b.x + rand(-30, 30), y: SURFACE + 5, r: 4, life: 0.9 });
    G.biteTimer -= dt * (lifted ? 1.7 : 1);
    if (G.biteTimer <= 0) startBite();
  }
  if (G.state === 'bite') {
    G.biteWindow -= dt;
    G.bobber.y = SURFACE + 16 + Math.sin(G.time * 26) * 4;
    if (G.biteWindow <= 0) { say('It slipped away… wait again, or reel in with a click after the next bite.', 2.6); G.suitor = null; G.state = 'wait'; G.biteTimer = rand(1.4, 2.6); }
  }
  if (G.state === 'reel' && G.hooked && !G.staged) {
    const sp = G.hooked.sp, reeling = mouse.down || keys.Space;
    G.struggleT -= dt;
    if (G.struggleT <= 0) { G.struggle = rand(0.7, 1.3); G.struggleT = rand(1.6, 3.0) / sp.strength; floatText(760, 250, 'It surges!', '#ffb3a0', 24); }
    if (G.struggle > 0) G.struggle -= dt;
    const surge = G.struggle > 0 ? sp.strength : 0;
    if (reeling) {
      G.reelSpin += dt * 14;
      if (Math.random() < dt * 9) sound.reelTick();
      const inGreen = G.tension >= 32 && G.tension <= 78;
      G.distance -= dt * (inGreen ? 0.16 : 0.085) / Math.sqrt(sp.strength);
      G.tension += dt * (17 + surge * 26 + (G.agOn ? 13 : 0));   // lifting strains the line
    } else {
      G.tension -= dt * 30;
      G.distance += dt * 0.028 * sp.strength * (G.struggle > 0 ? 2.2 : 1);
    }
    if (G.agOn) G.distance -= dt * 0.075;                          // reverse-gravity lift hauls it in
    G.tension = clamp(G.tension, 0, 112);
    G.distance = clamp(G.distance, 0, 1.06);
    const fx = 345 + G.distance * 800;
    G.bobber.x = fx; G.bobber.y = (G.agOn || inZone(fx)) ? SURFACE - 70 - Math.sin(G.time * 5) * 16 : SURFACE + 26 + Math.sin(G.time * 7) * 10;
    if (Math.random() < dt * 7) burst(fx, SURFACE, 3, '#dff6ff', 130);
    if (G.tension >= 100) return loseFish('💥 The line snapped! Ease off when tension hits the red.');
    if (G.distance >= 1.05) return loseFish('It tore free and vanished into the deep…');
    if (G.distance <= 0.02) return landFish();
  }
  if (G.state === 'catch' && G.catchCard) {
    G.catchCard.t += dt;
    if (G.catchCard.t > 4.2) dismissCatch();
  }
}

// --------------------------------------------------------------- drawing
function text(str, x, y, size = 22, color = '#fff', align = 'center', bold = true) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.textAlign = align; ctx.fillStyle = 'rgba(4,26,40,0.55)';
  ctx.fillText(str, x + 2, y + 2); ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function panel(x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(6,34,52,${alpha})`; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(150,225,255,0.5)'; ctx.lineWidth = 2; roundRect(ctx, x, y, w, h, 16); ctx.stroke();
}

function drawScene() {
  drawSky(ctx, G.dayT, G.time, G.clouds);
  drawMountains(ctx, G.dayT);
  for (let i = 0; i < 9; i++) pine(ctx, 356 + i * 26, SURFACE - 4, 0.75 + (i % 3) * 0.22, '#1d4d38');
  for (let i = 0; i < 5; i++) pine(ctx, 1150 + i * 28, SURFACE - 2, 0.9 + (i % 2) * 0.3, '#17402e');
  drawWater(ctx, G.time, G.dayT);
  for (const z of ZONES) drawAntiGravZone(ctx, z, G.time, G.bobber && inZone(G.bobber.x) || G.agOn);
  // fish floating UP inside the currents, above the surface — gravity is off in there
  for (const s of G.skyFloaters) {
    const z = ZONES[s.zone];
    drawFish(ctx, s.sp, z.x + z.w / 2 + Math.sin(G.time * 1.4 + s.phase) * 26, s.y, 1, s.phase, 0.72, 0.92);
  }
  for (const a of G.ambient) drawFish(ctx, a.sp, a.x, a.y + Math.sin(a.phase * 0.7) * 5, a.dir, a.phase, 0.8, 0.88);
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${r.life * 0.65})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 1.7, r.r * 0.42, 0, 0, 7); ctx.stroke();
  }
  drawReeds(ctx, G.time);
  const tip = rodTip();
  drawDockAndAngler(ctx, G.time, tip, tip.bend, G.reelSpin);
  // line + bobber / hooked fish
  if (G.bobber && ['flight', 'wait', 'bite', 'reel'].includes(G.state)) {
    const b = G.bobber;
    ctx.strokeStyle = G.state === 'reel' && G.tension > 78 ? 'rgba(255,120,90,0.95)' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = G.state === 'reel' ? 2.6 : 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    const sag = G.state === 'reel' ? 6 : 46;
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y);
    ctx.stroke();
    if (G.state === 'reel' && G.hooked) {
      const lifted = G.agOn || inZone(b.x);
      drawFish(ctx, G.hooked.sp, b.x + 26, b.y + (lifted ? 34 : 44), -1, G.time * 11, 1.12);
      if (lifted) text('↑ ANTI-GRAVITY LIFT ↑', b.x + 10, b.y - 34, 21, '#aef4ff');
    } else {
      // glowing anti-gravity lure / bobber
      const lifted = G.agOn || inZone(b.x);
      if (lifted) {
        const gl = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 44);
        gl.addColorStop(0, 'rgba(150,245,255,0.85)'); gl.addColorStop(1, 'rgba(150,245,255,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(b.x, b.y, 44, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#e2543e'; ctx.beginPath(); ctx.arc(b.x, b.y, 10, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = '#8a2f22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, 7); ctx.stroke();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(b.x, b.y - 13, 3.6, 0, 7); ctx.fill();
      if (G.state === 'wait') {
        const near = clamp(1 - G.biteTimer / 3.4, 0, 1);
        if (near > 0.55) text('…', b.x, b.y - 34 - Math.sin(G.time * 6) * 3, 30, '#fff');
      }
      if (G.state === 'bite') {
        const s = 1 + Math.sin(G.time * 18) * 0.14;
        ctx.save(); ctx.translate(b.x, b.y - 62); ctx.scale(s, s);
        ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, 0, 25, 0, 7); ctx.fill();
        ctx.strokeStyle = '#c96a28'; ctx.lineWidth = 3.4; ctx.stroke();
        text('!', 0, 13, 38, '#7a2d12'); ctx.restore();
        text('PRESS!', b.x, b.y - 102, 24, '#ffd166');
      }
    }
  }
  for (const p of G.particles) {
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.floats) text(f.text, f.x, f.y, f.size, f.color);
  if (G.flash > 0) { ctx.fillStyle = `rgba(255,246,200,${G.flash * 0.5})`; ctx.fillRect(0, 0, W, H); }
}

function drawHUD() {
  if (G.state === 'title') return;
  panel(18, 16, 300, 86);
  text(`★ ${G.score}`, 42, 56, 34, '#ffd166', 'left');
  const secs = Math.max(0, Math.ceil(G.timeLeft));
  text(`⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 42, 90, 24, secs <= 15 ? '#ff9a8a' : '#dff4ff', 'left');
  text(`🐟 ${G.catches.length} caught`, 196, 90, 21, '#dff4ff', 'left');
  // collection shelf
  panel(884, 16, 378, 86);
  text('COLLECTION', 1073, 42, 16, '#9fd8f2');
  SPECIES.forEach((sp, i) => {
    const x = 914 + i * 43, got = G.collection.has(sp.id);
    drawFish(ctx, sp, x, 74, 1, G.time * 4 + i, 0.42, got ? 1 : 0.22);
    if (got) { ctx.fillStyle = '#8fe8b0'; ctx.beginPath(); ctx.arc(x + 15, 58, 7, 0, 7); ctx.fill(); text('✓', x + 15, 63, 12, '#0a3a24'); }
  });
  // anti-gravity meter
  panel(18, 616, 300, 86);
  text('ANTI-GRAVITY FIELD  [hold G]', 168, 644, 17, G.agOn ? '#aef4ff' : '#9fd8f2');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, 38, 656, 260, 20, 10); ctx.fill();
  const agGrad = ctx.createLinearGradient(38, 0, 298, 0);
  agGrad.addColorStop(0, '#37d0ff'); agGrad.addColorStop(1, '#b78cff');
  ctx.fillStyle = G.ag < 22 ? '#ff8a70' : agGrad;
  if (G.ag > 1) { roundRect(ctx, 38, 656, 260 * G.ag / 100, 20, 10); ctx.fill(); }
  text(G.agOn ? '↑ LIFTING — gravity off!' : 'lifts lure · calls sky fish · hauls catches', 168, 696, 15, '#cfeeff', 'center', false);
  if (G.messageT > 0 && G.state !== 'catch') {
    ctx.font = 'bold 23px Georgia, serif';
    const w = Math.min(880, ctx.measureText(G.message).width + 52);
    panel(W / 2 - w / 2, 112, w, 46, 0.72);
    text(G.message, W / 2, 143, 23, '#ffffff');
  }
  if (G.paused) { ctx.fillStyle = 'rgba(4,20,34,0.55)'; ctx.fillRect(0, 0, W, H); text('⏸ PAUSED — press P', W / 2, H / 2, 44, '#fff'); }
}

function drawAim() {
  if (G.state !== 'aim') return;
  const tip = rodTip();
  const power = G.charging ? G.power : 0.55;
  const speed = 430 + power * 620;
  let x = tip.x, y = tip.y, vx = Math.cos(G.aimAngle) * speed, vy = Math.sin(G.aimAngle) * speed;
  for (let i = 0; i < 42; i++) {
    const lifted = inZone(x);
    vy += (lifted ? -1500 : 880) * 0.045; x += vx * 0.045; y += vy * 0.045;
    if (y > SURFACE || x > W - 10) break;
    if (i % 2 === 0) {
      ctx.fillStyle = lifted ? 'rgba(140,245,255,0.95)' : 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(x, y, 4.2 - i * 0.05, 0, 7); ctx.fill();
    }
  }
  if (x > 330 && x < W) {
    ctx.strokeStyle = inZone(x) ? '#8ff4ff' : 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, SURFACE + 5, 30 + Math.sin(G.time * 5) * 4, 9, 0, 0, 7); ctx.stroke();
    if (inZone(x)) text('↑ lands in the current ↑', x, SURFACE - 26, 19, '#aef4ff');
  }
  // power bar
  panel(468, 616, 344, 86);
  text(G.charging ? 'RELEASE TO CAST!' : 'HOLD CLICK / SPACE TO CHARGE', 640, 644, 19, G.charging ? '#ffd166' : '#dff4ff');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, 492, 656, 296, 20, 10); ctx.fill();
  const pg = ctx.createLinearGradient(492, 0, 788, 0);
  pg.addColorStop(0, '#8fe8b0'); pg.addColorStop(0.6, '#ffd166'); pg.addColorStop(1, '#ff7a5c');
  ctx.fillStyle = pg; if (power > 0.01) { roundRect(ctx, 492, 656, 296 * power, 20, 10); ctx.fill(); }
  text('mouse aims · farther casts reach rarer fish', 640, 696, 15, '#cfeeff', 'center', false);
}

function drawReelUI() {
  if (G.state !== 'reel' || !G.hooked) return;
  panel(398, 596, 560, 106);
  text(`🎣 ${G.hooked.sp.name} — keep tension in the GREEN`, 678, 628, 21, '#ffffff');
  // tension bar: green zone 32-78, red above
  const bx = 428, bw = 500, by = 642;
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; roundRect(ctx, bx, by, bw, 22, 11); ctx.fill();
  ctx.fillStyle = 'rgba(110,230,150,0.75)'; ctx.fillRect(bx + bw * 0.32, by + 2, bw * 0.46, 18);
  ctx.fillStyle = 'rgba(255,90,70,0.8)'; ctx.fillRect(bx + bw * 0.86, by + 2, bw * 0.14 - 4, 18);
  const tx = bx + bw * clamp(G.tension, 0, 100) / 100;
  ctx.fillStyle = G.tension > 86 ? '#ff5a46' : '#ffd166';
  ctx.beginPath(); ctx.moveTo(tx, by - 8); ctx.lineTo(tx - 9, by - 22); ctx.lineTo(tx + 9, by - 22); ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 2.5, by, 5, 22);
  text('TENSION', bx + 4, by + 42, 14, '#9fd8f2', 'left');
  text(G.struggle > 0 ? '⚠ SURGE — ease off!' : 'hold to reel · release to cool · G = lift (strains line)', bx + bw - 4, by + 42, 15, G.struggle > 0 ? '#ffb3a0' : '#cfeeff', 'right', false);
  // distance-to-dock bar
  panel(398, 112, 560, 44, 0.55);
  text('🐟', 428 + (1 - G.distance) * 470, 143, 24, '#fff');
  text('🏠 dock', 428, 143, 16, '#cfeeff', 'left');
  ctx.strokeStyle = 'rgba(160,230,255,0.6)'; ctx.lineWidth = 3; ctx.setLineDash([7, 7]);
  ctx.beginPath(); ctx.moveTo(492, 136); ctx.lineTo(928, 136); ctx.stroke(); ctx.setLineDash([]);
}

function drawTitle() {
  if (G.state !== 'title') return;
  ctx.fillStyle = 'rgba(5,28,46,0.34)'; ctx.fillRect(0, 0, W, H);
  panel(290, 96, 700, 330, 0.78);
  text('🎣 SKYFALL LAKE', W / 2, 172, 58, '#ffffff');
  text('— Anti-Gravity Fishing —', W / 2, 216, 30, '#8fe8ff');
  text('Two reverse-gravity currents pour upward into the sky.', W / 2, 262, 22, '#eaf7ff', 'center', false);
  text('Cast into one, or hold G to switch your lure\'s gravity off:', W / 2, 294, 22, '#eaf7ff', 'center', false);
  text('it floats up, calls down sky fish, and lifts your catch home.', W / 2, 326, 22, '#eaf7ff', 'center', false);
  text('2 minutes · 8 species · one legendary Sky Leviathan', W / 2, 364, 21, '#ffd166');
  const pulse = 1 + Math.sin(G.time * 4) * 0.035;
  ctx.save(); ctx.translate(W / 2, 404); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e8873a'; roundRect(ctx, -170, -26, 340, 52, 26); ctx.fill();
  ctx.strokeStyle = '#ffd9ae'; ctx.lineWidth = 3; roundRect(ctx, -170, -26, 340, 52, 26); ctx.stroke();
  text('▶  CLICK TO START FISHING', 0, 8, 24, '#ffffff'); ctx.restore();
  // species parade
  SPECIES.forEach((sp, i) => drawFish(ctx, sp, 262 + i * 108, 552 + Math.sin(G.time * 2.4 + i) * 9, 1, G.time * 6 + i * 2, 0.9));
  text('Dawn Minnow → Sky Leviathan: sky species only bite a lifting lure', W / 2, 648, 19, '#dff4ff', 'center', false);
}

function drawCatch() {
  if (G.state !== 'catch' || !G.catchCard) return;
  const c = G.catchCard, pop = clamp(c.t * 3.2, 0, 1), ease = 1 - Math.pow(1 - pop, 3);
  ctx.fillStyle = 'rgba(5,28,46,0.38)'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, 330); ctx.scale(0.7 + ease * 0.3, 0.7 + ease * 0.3);
  panel(-300, -190, 600, 380, 0.88);
  ctx.strokeStyle = RARITY_COLOR[c.sp.rarity]; ctx.lineWidth = 4; roundRect(ctx, -300, -190, 600, 380, 16); ctx.stroke();
  text(c.isNew ? '✨ NEW SPECIES! ✨' : 'CAUGHT!', 0, -138, 30, '#ffd166');
  drawFish(ctx, c.sp, 0, -52 + Math.sin(G.time * 5) * 7, 1, G.time * 9, 2.1);
  text(c.sp.name, 0, 48, 42, '#ffffff');
  text(`${c.sp.rarity}${c.sp.sky ? ' · sky species ↑' : ''} · ${c.kg.toFixed(2)} kg`, 0, 86, 23, RARITY_COLOR[c.sp.rarity]);
  text(`+${c.pts} points`, 0, 128, 32, '#8fe8b0');
  text(`Collection ${G.collection.size}/8 · Score ${G.score} — click to cast again`, 0, 164, 19, '#cfeeff', 'center', false);
  ctx.restore();
}

function drawEnd() {
  if (G.state !== 'end') return;
  ctx.fillStyle = 'rgba(5,22,40,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(320, 92, 640, 470, 0.88);
  text('🌅 DUSK — TIME\'S UP!', W / 2, 162, 44, '#ffffff');
  const grade = G.score >= 2200 ? 'S — Sky Angler Legend!' : G.score >= 1400 ? 'A — Master of Gravity' : G.score >= 800 ? 'B — Current Rider' : G.score >= 350 ? 'C — Dockside Dreamer' : 'D — The fish thank you';
  text(`★ ${G.score} points`, W / 2, 222, 40, '#ffd166');
  text(grade, W / 2, 264, 26, '#8fe8ff');
  text(`${G.catches.length} fish caught · collection ${G.collection.size}/8 species`, W / 2, 306, 22, '#eaf7ff', 'center', false);
  if (G.best) {
    text('Best catch:', W / 2, 348, 20, '#9fd8f2');
    drawFish(ctx, G.best.sp, W / 2 - 90, 392, 1, G.time * 7, 1.15);
    text(`${G.best.sp.name} · ${G.best.kg.toFixed(2)} kg · ${G.best.pts} pts`, W / 2 + 66, 402, 24, '#ffffff');
  }
  SPECIES.forEach((sp, i) => drawFish(ctx, sp, 404 + i * 68, 470, 1, G.time * 4 + i, 0.55, G.collection.has(sp.id) ? 1 : 0.18));
  const pulse = 1 + Math.sin(G.time * 4) * 0.03;
  ctx.save(); ctx.translate(W / 2, 522); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e8873a'; roundRect(ctx, -150, -24, 300, 48, 24); ctx.fill();
  text('↻  FISH AGAIN (R)', 0, 8, 23, '#ffffff'); ctx.restore();
}

// --------------------------------------------------------------- loop + shot presets
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!G.paused) update(dt);
  ctx.save();
  if (G.shake > 0) ctx.translate(rand(-G.shake, G.shake), rand(-G.shake, G.shake));
  drawScene(); ctx.restore();
  drawHUD(); drawAim(); drawReelUI(); drawTitle(); drawCatch(); drawEnd();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Screenshot presets (?shot=cast|reel|catch): stage real gameplay states so a
// headless browser can photograph distinct moments. Normal play ignores this.
const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'cast') {
  reset(false); G.score = 480; G.timeLeft = 84; G.collection = new Set(['minnow', 'perch', 'trout']);
  G.catches = [{}, {}, {}]; G.state = 'wait'; G.bobber = { x: 675, y: SURFACE - 92, vx: 0, vy: 0 };
  G.agOn = true; G.stagedAg = true; G.ag = 72; G.biteTimer = 9; say('In the anti-gravity current! The lure floats upward…', 99);
} else if (shot === 'reel') {
  reset(false); G.score = 1150; G.timeLeft = 52; G.collection = new Set(['minnow', 'perch', 'trout', 'koi', 'eel']);
  G.catches = [{}, {}, {}, {}, {}]; G.state = 'reel';
  G.hooked = { sp: SPECIES[6], kg: 5.4 }; G.tension = 62; G.distance = 0.42; G.struggle = 0.6;
  G.bobber = { x: 681, y: SURFACE - 84, vx: 0, vy: 0 }; G.agOn = true; G.stagedAg = true; G.staged = true; G.ag = 46;
} else if (shot === 'catch') {
  reset(false); G.score = 2680; G.timeLeft = 31; G.collection = new Set(['minnow', 'perch', 'trout', 'koi', 'pike', 'eel', 'ray', 'levi']);
  G.catches = Array(9).fill({}); G.state = 'catch';
  G.catchCard = { sp: SPECIES[7], kg: 13.7, pts: 1040, isNew: true, t: 1 };
}
window.__skyfall = { get state() { return G.state; }, get score() { return G.score; }, get catches() { return G.catches.length; }, get bobber() { return G.bobber; }, start: startRound };
