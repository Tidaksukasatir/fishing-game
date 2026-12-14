// All scenery is painted with canvas paths at runtime — no image assets, so the
// game works offline from file:// and every screenshot is a real render.
export const W = 1280, H = 720, SURFACE = 438;

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(',')})`;
}
// dayT 0 = dawn, 0.5 = noon, 1 = dusk. The 2-minute round runs dawn -> dusk.
export function skyColors(dayT) {
  const dawn = [[255,183,140],[255,222,178]], noon = [[110,190,240],[205,240,255]], dusk = [[120,90,170],[255,150,110]];
  const [a, b] = dayT < 0.5 ? [dawn, noon] : [noon, dusk], t = dayT < 0.5 ? dayT * 2 : (dayT - 0.5) * 2;
  return [mix(a[0], b[0], t), mix(a[1], b[1], t)];
}

export function drawSky(ctx, dayT, time, clouds) {
  const [top, bot] = skyColors(dayT);
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE);
  g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, SURFACE + 2);
  // sun arcs across the round
  const sx = lerp(170, 1110, dayT), sy = 330 - Math.sin(dayT * Math.PI) * 235;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
  glow.addColorStop(0, 'rgba(255,244,190,0.95)'); glow.addColorStop(0.25, 'rgba(255,220,130,0.45)'); glow.addColorStop(1, 'rgba(255,220,130,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, sy, 150, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(sx, sy, 27, 0, 7); ctx.fill();
  // clouds (puffy overlapping ellipses, slow drift)
  for (const c of clouds) {
    const x = ((c.x + time * c.speed) % (W + 320)) - 160;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (const [dx, dy, r] of [[0,0,34],[36,6,26],[-38,8,24],[12,-14,26],[-14,-10,22]]) {
      ctx.beginPath(); ctx.ellipse(x + dx * c.s, c.y + dy * c.s, r * c.s * 1.35, r * c.s * 0.72, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(190,215,240,0.5)';
    ctx.beginPath(); ctx.ellipse(x, c.y + 16 * c.s, 52 * c.s, 12 * c.s, 0, 0, 7); ctx.fill();
  }
  // distant birds
  ctx.strokeStyle = 'rgba(40,60,90,0.65)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 263 + time * 22) % (W + 120)) - 60, by = 92 + (i % 3) * 34 + Math.sin(time * 2 + i) * 5;
    const flap = Math.sin(time * 7 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
  }
}

function ridge(ctx, base, amp, color, seed) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, SURFACE);
  for (let x = 0; x <= W; x += 32) {
    const y = base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, SURFACE); ctx.closePath(); ctx.fill();
}
export function drawMountains(ctx, dayT) {
  ridge(ctx, 400, 190, mix([140,160,205],[105,85,150],dayT), 1.3);
  // snow caps on the far ridge
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const px of [300, 660, 1010]) {
    const py = 400 - Math.abs(Math.sin(px * 0.004 + 1.3)) * 190 - Math.sin(px * 0.011 + 2.6) * 57;
    ctx.beginPath(); ctx.moveTo(px - 34, py + 30); ctx.lineTo(px, py - 4); ctx.lineTo(px + 34, py + 30);
    ctx.lineTo(px + 14, py + 20); ctx.lineTo(px, py + 30); ctx.lineTo(px - 16, py + 19); ctx.closePath(); ctx.fill();
  }
  ridge(ctx, 428, 110, mix([70,130,110],[55,75,105],dayT), 4.1);
  ridge(ctx, 446, 58, mix([38,95,72],[34,58,72],dayT), 7.7);
}

export function pine(ctx, x, y, s, dark) {
  ctx.fillStyle = '#5a4030'; ctx.fillRect(x - 3 * s, y - 16 * s, 6 * s, 16 * s);
  ctx.fillStyle = dark;
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 8) * s, top = y - (58 - i * 16) * s;
    ctx.beginPath(); ctx.moveTo(x - w / 2, top + 30 * s); ctx.lineTo(x, top); ctx.lineTo(x + w / 2, top + 30 * s); ctx.closePath(); ctx.fill();
  }
}

export function drawWater(ctx, time, dayT) {
  const g = ctx.createLinearGradient(0, SURFACE, 0, H);
  g.addColorStop(0, mix([64,170,205],[70,110,175],dayT));
  g.addColorStop(0.35, mix([28,120,170],[36,80,140],dayT));
  g.addColorStop(1, mix([10,62,105],[14,42,88],dayT));
  ctx.fillStyle = g; ctx.fillRect(0, SURFACE, W, H - SURFACE);
  // god rays
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 120 + i * 210 + Math.sin(time * 0.4 + i) * 26;
    const rg = ctx.createLinearGradient(x, SURFACE, x + 90, H);
    rg.addColorStop(0, 'rgba(190,240,255,0.16)'); rg.addColorStop(1, 'rgba(190,240,255,0)');
    ctx.fillStyle = rg; ctx.beginPath();
    ctx.moveTo(x, SURFACE); ctx.lineTo(x + 46, SURFACE); ctx.lineTo(x + 150, H); ctx.lineTo(x + 40, H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // lake bed: sand, rocks, weed
  ctx.fillStyle = '#8a7a52'; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 688 - Math.sin(x * 0.008) * 10 - (x % 160 === 0 ? 6 : 0));
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.25)'; ctx.fillRect(0, 686, W, 4);
  for (const [x, r] of [[150,26],[430,18],[760,30],[1080,22],[1240,34],[590,14],[930,16]]) {
    ctx.fillStyle = '#5d6a72'; ctx.beginPath(); ctx.ellipse(x, 694, r, r * 0.55, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(x - r * 0.3, 688, r * 0.45, r * 0.2, -0.4, Math.PI, 0); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,160,110,0.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + (i % 3) * 12, sway = Math.sin(time * 1.4 + i * 1.3) * 9, hgt = 44 + (i % 4) * 16;
    ctx.beginPath(); ctx.moveTo(x, 700);
    ctx.quadraticCurveTo(x + sway, 700 - hgt * 0.6, x + sway * 1.6, 700 - hgt); ctx.stroke();
  }
  // surface sparkle line
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE + Math.sin(x * 0.045 + time * 3.2) * 2.2;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173 + Math.sin(time + i) * 14 + W) % W, y = SURFACE + 8 + (i % 5) * 9;
    ctx.fillRect(x, y, 16 + (i % 3) * 9, 2);
  }
}

// A reverse-gravity current: a glowing column where droplets, bubbles and even
// fish drift UP into the sky. Cast into one (or hold G) and the lure floats up.
export function drawAntiGravZone(ctx, zone, time, active) {
  const { x, w } = zone, top = 120;
  const g = ctx.createLinearGradient(0, H, 0, top);
  g.addColorStop(0, active ? 'rgba(90,240,255,0.30)' : 'rgba(90,220,255,0.16)');
  g.addColorStop(1, 'rgba(160,120,255,0.02)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, H); ctx.quadraticCurveTo(x - 14, 430, x + 10, top);
  ctx.lineTo(x + w - 10, top); ctx.quadraticCurveTo(x + w + 14, 430, x + w, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = active ? 'rgba(170,250,255,0.9)' : 'rgba(140,230,255,0.45)';
  ctx.lineWidth = 2; ctx.setLineDash([10, 12]); ctx.lineDashOffset = -time * 60;
  ctx.beginPath(); ctx.moveTo(x + 6, H); ctx.quadraticCurveTo(x - 6, 430, x + 16, top + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w - 6, H); ctx.quadraticCurveTo(x + w + 6, 430, x + w - 16, top + 6); ctx.stroke();
  ctx.setLineDash([]);
  // rising droplets + chevrons
  for (let i = 0; i < 16; i++) {
    const p = ((time * (0.14 + (i % 4) * 0.03) + i / 16) % 1);
    const dx = x + 14 + ((i * 53) % (w - 28)) + Math.sin(time * 2 + i) * 6;
    const dy = lerp(H - 24, top + 18, p);
    ctx.fillStyle = `rgba(190,250,255,${0.25 + p * 0.6})`;
    ctx.beginPath(); ctx.ellipse(dx, dy, 3.4, 5.2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(dx - 1, dy - 2, 1.3, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(220,255,255,0.85)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const cy = 640 - (((time * 90 + i * 190) % 570));
    if (cy < top + 26) continue;
    const cx = x + w / 2;
    ctx.beginPath(); ctx.moveTo(cx - 17, cy + 10); ctx.lineTo(cx, cy - 8); ctx.lineTo(cx + 17, cy + 10); ctx.stroke();
  }
  // label
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(6,40,60,0.55)';
  const label = 'ANTI-GRAVITY ↑';
  const tw = ctx.measureText(label).width + 22;
  roundRect(ctx, x + w / 2 - tw / 2, top + 58, tw, 26, 13); ctx.fill();
  ctx.fillStyle = '#aef4ff'; ctx.fillText(label, x + w / 2, top + 76);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// One fish, drawn facing +x (flip with dir). Wiggle phase animates tail + body bend.
export function drawFish(ctx, f, x, y, dir, wiggle, scaleMul = 1, alpha = 1) {
  const s = f.size * 34 * scaleMul;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = alpha;
  const bend = Math.sin(wiggle) * 0.16;
  ctx.rotate(bend * 0.4);
  // tail
  ctx.fillStyle = f.fin;
  ctx.beginPath();
  ctx.moveTo(-s * 0.82, 0);
  ctx.quadraticCurveTo(-s * 1.35, -s * 0.52 + Math.sin(wiggle) * s * 0.22, -s * 1.28, -s * 0.1);
  ctx.quadraticCurveTo(-s * 1.42, s * 0.3 + Math.sin(wiggle) * s * 0.22, -s * 0.82, s * 0.12);
  ctx.closePath(); ctx.fill();
  // body
  const bg = ctx.createLinearGradient(0, -s * 0.55, 0, s * 0.55);
  bg.addColorStop(0, f.body); bg.addColorStop(0.62, f.body); bg.addColorStop(1, f.belly);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-s * 0.9, 0);
  ctx.quadraticCurveTo(-s * 0.3, -s * 0.58, s * 0.45, -s * 0.42);
  ctx.quadraticCurveTo(s * 1.02, -s * 0.16, s * 1.05, 0);
  ctx.quadraticCurveTo(s * 1.02, s * 0.2, s * 0.45, s * 0.44);
  ctx.quadraticCurveTo(-s * 0.3, s * 0.58, -s * 0.9, 0);
  ctx.fill();
  // stripes clipped to body
  ctx.save(); ctx.clip();
  ctx.fillStyle = f.stripe; ctx.globalAlpha = alpha * 0.55;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(-s * 0.35 + i * s * 0.42, 0, s * 0.11, s * 0.6, 0.25, 0, 7); ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = alpha;
  // dorsal + pectoral fins
  ctx.fillStyle = f.fin;
  ctx.beginPath(); ctx.moveTo(-s * 0.25, -s * 0.48); ctx.quadraticCurveTo(s * 0.1, -s * 0.85, s * 0.42, -s * 0.4);
  ctx.quadraticCurveTo(s * 0.05, -s * 0.34, -s * 0.25, -s * 0.48); ctx.fill();
  ctx.save(); ctx.translate(s * 0.28, s * 0.22); ctx.rotate(0.6 + Math.sin(wiggle * 1.4) * 0.35);
  ctx.beginPath(); ctx.ellipse(0, s * 0.16, s * 0.1, s * 0.24, 0, 0, 7); ctx.fill(); ctx.restore();
  // gill, eye, mouth, sparkle scales
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s * 0.52, 0, s * 0.3, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.74, -s * 0.14, s * 0.13, 0, 7); ctx.fill();
  ctx.fillStyle = '#14202c'; ctx.beginPath(); ctx.arc(s * 0.78, -s * 0.14, s * 0.07, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * 0.8, -s * 0.17, s * 0.025, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(s * 0.98, s * 0.06, s * 0.09, 0.4, 2.2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (const [dx, dy] of [[-0.1,-0.2],[0.15,-0.05],[-0.35,0.05],[0.3,0.18]])
    { ctx.beginPath(); ctx.arc(dx * s, dy * s, 2.2, 0, 7); ctx.fill(); }
  ctx.restore();
}

export function drawDockAndAngler(ctx, time, rodTip, rodBend, reelSpin) {
  // dock planks + posts
  ctx.fillStyle = '#7a5636'; ctx.fillRect(0, SURFACE - 14, 318, 16);
  ctx.fillStyle = '#8f6a42';
  for (let x = 4; x < 312; x += 42) ctx.fillRect(x, SURFACE - 14, 38, 6);
  ctx.fillStyle = '#5d4028';
  for (const x of [26, 150, 282]) ctx.fillRect(x, SURFACE, 14, 120);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, SURFACE + 2, 318, 10);
  // bucket + tackle box
  ctx.fillStyle = '#c94f4f'; ctx.beginPath();
  ctx.moveTo(96, SURFACE - 14); ctx.lineTo(102, SURFACE - 48); ctx.lineTo(140, SURFACE - 48); ctx.lineTo(146, SURFACE - 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a83e3e'; ctx.fillRect(100, SURFACE - 52, 42, 7);
  ctx.fillStyle = '#2e7d6b'; roundRect(ctx, 158, SURFACE - 40, 52, 27, 5); ctx.fill();
  ctx.fillStyle = '#256857'; ctx.fillRect(158, SURFACE - 40, 52, 8);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(178, SURFACE - 34, 12, 7);
  // angler (side view, standing at x=248 on the dock)
  const ax = 248, ay = SURFACE - 14, bob = Math.sin(time * 1.8) * 1.6;
  ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax - 13, ay - 2); ctx.stroke();   // legs
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + 17, ay - 2); ctx.stroke();
  ctx.fillStyle = '#333'; ctx.fillRect(ax - 22, ay - 6, 20, 7); ctx.fillRect(ax + 9, ay - 6, 20, 7); // boots
  ctx.fillStyle = '#e8873a'; roundRect(ctx, ax - 17, ay - 104 + bob, 36, 56, 12); ctx.fill();          // jacket
  ctx.fillStyle = '#c96a28'; ctx.fillRect(ax - 17, ay - 62 + bob, 36, 9);
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(ax + 3, ay - 122 + bob, 17, 0, 7); ctx.fill();  // head
  ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.arc(ax + 1, ay - 128 + bob, 17, Math.PI * 0.95, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = '#2e7d6b'; ctx.beginPath(); ctx.ellipse(ax + 4, ay - 136 + bob, 27, 7, 0, 0, 7); ctx.fill(); // hat brim
  ctx.fillStyle = '#35917c'; roundRect(ctx, ax - 12, ay - 156 + bob, 33, 22, 8); ctx.fill();
  ctx.fillStyle = '#14202c'; ctx.beginPath(); ctx.arc(ax + 13, ay - 121 + bob, 2.6, 0, 7); ctx.fill(); // eye
  ctx.strokeStyle = '#b97a4a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(ax + 12, ay - 112 + bob, 6, 0.2, 1.7); ctx.stroke();                        // smile
  // arms to rod handle
  const hx = ax + 34, hy = ay - 82 + bob;
  ctx.strokeStyle = '#e8873a'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 10, ay - 94 + bob); ctx.quadraticCurveTo(ax + 28, ay - 78 + bob, hx, hy); ctx.stroke();
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(hx, hy, 7, 0, 7); ctx.fill();
  // rod: quadratic curve from handle through a bent control point to the tip
  const cx = (hx + rodTip.x) / 2, cy = Math.min(hy, rodTip.y) - 46 + rodBend * 90;
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(hx - 16, hy + 12); ctx.quadraticCurveTo(cx, cy, rodTip.x, rodTip.y); ctx.stroke();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(cx, cy, rodTip.x, rodTip.y); ctx.stroke();
  for (let i = 1; i <= 3; i++) { // line guides
    const t = i / 3.4, gx = (1-t)*(1-t)*hx + 2*(1-t)*t*cx + t*t*rodTip.x, gy = (1-t)*(1-t)*hy + 2*(1-t)*t*cy + t*t*rodTip.y;
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(gx, gy + 5, 4.5, 0, 7); ctx.stroke();
  }
  // reel
  ctx.save(); ctx.translate(hx + 4, hy + 16); ctx.rotate(reelSpin);
  ctx.fillStyle = '#455a64'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(8, 0, 3.4, 0, 7); ctx.fill();
  ctx.restore();
  return { handX: hx, handY: hy };
}

export function drawReeds(ctx, time) {
  for (const baseX of [330, 356, 1196, 1230]) {
    for (let i = 0; i < 6; i++) {
      const x = baseX + i * 7, sway = Math.sin(time * 1.6 + i + baseX) * 7, hgt = 66 + (i % 3) * 22;
      ctx.strokeStyle = i % 2 ? '#2e7d4f' : '#3d9b63'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, SURFACE + 16);
      ctx.quadraticCurveTo(x + sway * 0.5, SURFACE - hgt * 0.6, x + sway, SURFACE - hgt); ctx.stroke();
      if (i % 3 === 0) { ctx.fillStyle = '#7a4a2a'; roundRect(ctx, x + sway - 4, SURFACE - hgt - 20, 8, 24, 4); ctx.fill(); }
    }
  }
  // lily pads + flower
  for (const [x, r] of [[430, 30], [880, 24], [1140, 34]]) {
    ctx.fillStyle = '#2e8b57'; ctx.beginPath(); ctx.ellipse(x, SURFACE + 7, r, r * 0.3, 0, 0.25, Math.PI * 2 - 0.25); ctx.lineTo(x, SURFACE + 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.ellipse(x - r * 0.3, SURFACE + 4, r * 0.4, r * 0.12, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#ffb7d5';
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    ctx.beginPath(); ctx.ellipse(880 + Math.cos(a) * 8, SURFACE - 3 + Math.sin(a) * 3.4, 8, 4.6, a, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(880, SURFACE - 3, 4.4, 0, 7); ctx.fill();
}
