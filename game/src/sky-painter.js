// sky-painter.js — paints the living archipelago: gradient sky and sun glow,
// glittering sea with a sun path, layered fog-softened islands with lit towns,
// harbours and sweeping lighthouse beams, volumetric clouds and gulls.
// Everything is projected from the pilot's real position and heading.

import { ISLANDS, PHASES } from './world-data.js';

export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export function makeCamera(st, W, H) {
  return {
    W, H, cx: W / 2, horizon: H * 0.455 + st.pitch * H * 0.55,
    focal: W * 0.92, x: st.x, z: st.z, alt: st.alt, heading: st.heading,
    fx: Math.sin(st.heading), fz: -Math.cos(st.heading),
    rx: Math.cos(st.heading), rz: Math.sin(st.heading),
  };
}

export function project(cam, x, z, alt = 0) {
  const dx = x - cam.x, dz = z - cam.z;
  const f = dx * cam.fx + dz * cam.fz;
  const r = dx * cam.rx + dz * cam.rz;
  if (f < 0.15) return null;
  const scale = cam.focal / (f * 60);
  return {
    sx: cam.cx + (r / f) * cam.focal * 0.62,
    sy: cam.horizon + ((cam.alt - alt) / (f * 1000)) * cam.focal * 1.24,
    scale, f, r,
  };
}

function skyGradient(ctx, W, H, phase, horizon) {
  const pal = PHASES[phase];
  const g = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
  pal.sky.forEach((c, i) => g.addColorStop(i / (pal.sky.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(-W * 0.35, -H * 0.35, W * 1.7, horizon + H * 0.35 + 2);
  return pal;
}

function paintStars(ctx, W, horizon, t, dark) {
  if (dark < 0.4) return;
  for (let i = 0; i < 220; i++) {
    const x = hash(i * 3.1) * W, y = hash(i * 7.7) * horizon * 0.92;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.fillStyle = `rgba(235,240,255,${(dark - 0.3) * tw})`;
    const s = hash(i * 1.3) < 0.08 ? 2.2 : 1.2;
    ctx.fillRect(x, y, s, s);
  }
}

function paintSun(ctx, W, horizon, phase, heading, t) {
  // The sun sits low in the west; its screen place follows the heading.
  const west = -Math.PI / 2;
  let rel = west - heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const sx = W / 2 + Math.tan(clamp(rel, -1.2, 1.2)) * W * 0.34;
  const sy = phase === 'day' ? horizon - horizon * 0.52 : horizon - horizon * 0.16;
  const R = phase === 'night' ? 30 : 52;
  if (phase !== 'storm') {
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, R * 6.5);
    const warm = phase === 'night' ? 'rgba(200,215,255,' : 'rgba(255,190,110,';
    glow.addColorStop(0, warm + '0.85)');
    glow.addColorStop(0.25, warm + '0.38)');
    glow.addColorStop(1, warm + '0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - R * 6.5, sy - R * 6.5, R * 13, R * 13);
    const disc = ctx.createRadialGradient(sx - R * 0.25, sy - R * 0.25, R * 0.1, sx, sy, R);
    disc.addColorStop(0, '#fffbe8');
    disc.addColorStop(0.75, phase === 'night' ? '#dfe6ff' : '#ffd98a');
    disc.addColorStop(1, phase === 'night' ? '#aebadd' : '#ff9e57');
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.arc(sx, sy, R, 0, Math.PI * 2); ctx.fill();
    if (phase === 'night') { // moon shadow bite
      ctx.fillStyle = 'rgba(16,24,54,0.55)';
      ctx.beginPath(); ctx.arc(sx + R * 0.45, sy - R * 0.2, R * 0.82, 0, Math.PI * 2); ctx.fill();
    }
  }
  return { sx, sy };
}

function paintSea(ctx, W, H, horizon, phase, sun, t, alt) {
  const pal = PHASES[phase];
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, pal.sea[1]);
  g.addColorStop(0.35, pal.sea[0]);
  g.addColorStop(1, phase === 'dusk' ? '#1c1e44' : pal.sea[0]);
  ctx.fillStyle = g;
  ctx.fillRect(-W * 0.35, horizon, W * 1.7, H - horizon + H * 0.4);
  // sun glitter path: a shimmering road of light under the sun
  if (phase !== 'storm') {
    const rows = 90;
    for (let i = 0; i < rows; i++) {
      const p = i / rows;
      const y = horizon + 3 + Math.pow(p, 1.7) * (H - horizon);
      const spread = 24 + p * 230;
      const n = 2 + Math.floor(p * 6);
      for (let j = 0; j < n; j++) {
        const seed = i * 31 + j * 7 + Math.floor(t * 2.2);
        const x = sun.sx + (hash(seed) - 0.5) * 2 * spread + Math.sin(t * 1.3 + i) * 6 * p;
        const len = 5 + p * 30 * (0.4 + hash(seed + 1));
        const a = (1 - p * 0.55) * (0.16 + 0.42 * hash(seed + 2));
        ctx.strokeStyle = phase === 'night' ? `rgba(210,225,255,${a * 0.8})` : `rgba(255,205,130,${a})`;
        ctx.lineWidth = 1 + p * 2.4;
        ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
      }
    }
  }
  // general wave sparkle + storm whitecaps
  const caps = phase === 'storm' ? 240 : 64;
  for (let i = 0; i < caps; i++) {
    const p = Math.pow(hash(i * 13.7 + Math.floor(t * 1.5) * 0.37), 1.6);
    const y = horizon + 4 + p * (H - horizon - 6);
    const x = hash(i * 5.3 + Math.floor(t * 1.5)) * W;
    const len = 5 + p * (phase === 'storm' ? 52 : 22);
    ctx.strokeStyle = phase === 'storm' ? `rgba(230,240,245,${0.12 + p * 0.4})` : `rgba(220,240,250,${0.05 + p * 0.16})`;
    ctx.lineWidth = 1 + p * 1.8;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y - p * 2); ctx.stroke();
  }
  // horizon haze band
  const hz = ctx.createLinearGradient(0, horizon - 26, 0, horizon + 30);
  hz.addColorStop(0, 'rgba(255,220,190,0)');
  hz.addColorStop(0.55, phase === 'dusk' ? 'rgba(255,190,140,0.35)' : 'rgba(220,235,245,0.22)');
  hz.addColorStop(1, 'rgba(255,220,190,0)');
  ctx.fillStyle = hz;
  ctx.fillRect(0, horizon - 26, W, 56);
}

// One island: three fog-separated ridge layers with sunlit rims, a lit town,
// harbour masts, a runway strip and a sweeping lighthouse beam.
function paintIsland(ctx, cam, isl, phase, t) {
  const p = project(cam, isl.x, isl.z, 0);
  if (!p || p.f > 46) return;
  const w = isl.r * 2 * p.scale * 26;
  if (w < 6 || p.sx < -w || p.sx > cam.W + w) return;
  const baseY = p.sy;
  const peakH = isl.peak * p.scale * 0.105;
  const pal = PHASES[phase];
  const fogAmt = clamp(p.f / 34, 0, 0.82);
  const seed = isl.x * 10 + isl.z;

  // water reflection smear
  ctx.fillStyle = `rgba(10,16,40,${0.20 * (1 - fogAmt)})`;
  ctx.beginPath();
  ctx.ellipse(p.sx, baseY + peakH * 0.10, w * 0.52, Math.max(3, peakH * 0.16), 0, 0, Math.PI * 2);
  ctx.fill();

  const layers = [
    { h: 1.0, w: 1.0, light: 34, sat: 32 },
    { h: 0.72, w: 0.82, light: 26, sat: 38 },
    { h: 0.46, w: 0.62, light: 18, sat: 44 },
  ];
  layers.forEach((L, li) => {
    const lw = w * L.w, lh = peakH * L.h;
    const pts = [];
    const n = 15;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const ridge = Math.pow(Math.sin(u * Math.PI), 0.72) * (0.62 + 0.38 * hash(seed + li * 17 + Math.floor(i / 2) * 3));
      pts.push([p.sx - lw / 2 + u * lw, baseY - lh * ridge]);
    }
    const grad = ctx.createLinearGradient(p.sx - lw / 2, baseY - lh, p.sx + lw / 2, baseY);
    const warm = phase === 'dusk' ? 14 : 0;
    grad.addColorStop(0, `hsl(${isl.hue + warm} ${L.sat - fogAmt * 14}% ${L.light + 16 - pal.dark * 10 + fogAmt * 16}%)`);
    grad.addColorStop(0.55, `hsl(${isl.hue} ${L.sat - fogAmt * 14}% ${L.light - pal.dark * 8 + fogAmt * 15}%)`);
    grad.addColorStop(1, `hsl(${isl.hue - 18} ${L.sat + 6}% ${Math.max(6, L.light - 9 - pal.dark * 7)}%)`);
    ctx.beginPath();
    ctx.moveTo(p.sx - lw / 2, baseY + 2);
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.lineTo(x, y);
      else { const [px2, py2] = pts[i - 1]; ctx.quadraticCurveTo(px2, py2, (px2 + x) / 2, (py2 + y) / 2); }
    });
    ctx.lineTo(p.sx + lw / 2, baseY + 2);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    // sunlit rim along the ridge
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = phase === 'night' ? 'rgba(190,205,255,0.28)' : phase === 'storm' ? `rgba(220,230,240,${0.30 - li * 0.09})` : `rgba(255,205,140,${0.62 - li * 0.22})`;
    ctx.lineWidth = Math.max(1, p.scale * 1.5);
    ctx.stroke();
  });

  // town: clustered warm windows along the shore
  const townN = Math.round(isl.town * clamp(w / 420, 0.25, 1));
  for (let i = 0; i < townN; i++) {
    const u = hash(seed + i * 1.71);
    const x = p.sx + (u - 0.5) * w * 0.72;
    const y = baseY - hash(seed + i * 2.93) * peakH * 0.20 - 2;
    const s = clamp(p.scale * 3.2, 1, 4.5);
    if (phase === 'day') {
      ctx.fillStyle = `hsl(${30 + hash(i) * 30} 45% ${72 - hash(i * 3) * 18}%)`;
      ctx.fillRect(x, y - s * 1.6, s * 1.5, s * 1.6);
      ctx.fillStyle = 'rgba(150,70,50,0.9)';
      ctx.beginPath(); ctx.moveTo(x - s * 0.2, y - s * 1.6); ctx.lineTo(x + s * 0.75, y - s * 2.3); ctx.lineTo(x + s * 1.7, y - s * 1.6); ctx.fill();
    } else {
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + i * 1.7);
      ctx.fillStyle = `rgba(255,${185 + Math.floor(hash(i) * 40)},110,${0.85 * tw})`;
      ctx.fillRect(x, y, s, s * 0.8);
      ctx.fillStyle = `rgba(255,180,100,${0.16 * tw})`;
      ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }

  // harbour masts and hulls
  if (isl.port && w > 90) {
    for (let i = 0; i < 7; i++) {
      const x = p.sx + (hash(seed + 40 + i) - 0.5) * w * 0.8;
      const mh = peakH * (0.10 + hash(seed + i) * 0.08);
      ctx.strokeStyle = 'rgba(240,235,220,0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x, baseY + 3); ctx.lineTo(x, baseY + 3 - mh); ctx.stroke();
      ctx.fillStyle = phase === 'day' ? 'rgba(250,248,240,0.92)' : 'rgba(255,210,150,0.85)';
      ctx.beginPath(); ctx.moveTo(x, baseY + 3 - mh); ctx.lineTo(x + mh * 0.42, baseY + 2); ctx.lineTo(x, baseY + 2); ctx.fill();
    }
  }

  // runway strip with edge lights, seen across the shore flat
  if (w > 130) {
    const rw = w * 0.34, ry = baseY - peakH * 0.05;
    ctx.fillStyle = 'rgba(38,40,52,0.92)';
    ctx.beginPath();
    ctx.moveTo(p.sx - rw / 2, ry + peakH * 0.035);
    ctx.lineTo(p.sx - rw * 0.36, ry - peakH * 0.02);
    ctx.lineTo(p.sx + rw * 0.36, ry - peakH * 0.02);
    ctx.lineTo(p.sx + rw / 2, ry + peakH * 0.035);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i <= 8; i++) {
      const u = i / 8, x = p.sx - rw / 2 + u * rw;
      ctx.fillStyle = phase === 'day' ? 'rgba(255,255,255,0.85)' : 'rgba(255,230,170,0.95)';
      ctx.beginPath(); ctx.arc(x, ry + peakH * 0.038, clamp(p.scale * 1.6, 1, 3), 0, Math.PI * 2); ctx.fill();
      if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(x - 1, ry - 1, clamp(p.scale * 4, 2, 9), 2); }
    }
  }

  // lighthouse with rotating beam
  if (isl.lighthouse && w > 70) {
    const lx = p.sx + w * 0.30, ly = baseY - peakH * 0.34;
    const lh = peakH * 0.30;
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath();
    ctx.moveTo(lx - lh * 0.09, ly); ctx.lineTo(lx - lh * 0.055, ly - lh);
    ctx.lineTo(lx + lh * 0.055, ly - lh); ctx.lineTo(lx + lh * 0.09, ly);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8432b';
    ctx.fillRect(lx - lh * 0.075, ly - lh * 0.62, lh * 0.15, lh * 0.20);
    ctx.fillRect(lx - lh * 0.065, ly - lh * 0.30, lh * 0.13, lh * 0.18);
    const lampY = ly - lh * 1.04;
    if (phase !== 'day') {
      const ang = t * 0.55 + seed;
      const beamLen = w * 1.5;
      for (const dir of [0, Math.PI]) {
        const a = ang + dir;
        const bx = lx + Math.cos(a) * beamLen, by = lampY + Math.sin(a) * beamLen * 0.16;
        const bg = ctx.createLinearGradient(lx, lampY, bx, by);
        bg.addColorStop(0, 'rgba(255,240,190,0.5)');
        bg.addColorStop(1, 'rgba(255,240,190,0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(lx, lampY);
        ctx.lineTo(bx, by - beamLen * 0.045);
        ctx.lineTo(bx, by + beamLen * 0.045);
        ctx.closePath(); ctx.fill();
      }
      const halo = ctx.createRadialGradient(lx, lampY, 0, lx, lampY, lh * 0.5);
      halo.addColorStop(0, 'rgba(255,246,200,0.95)');
      halo.addColorStop(1, 'rgba(255,246,200,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(lx, lampY, lh * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2c2a3a';
    ctx.fillRect(lx - lh * 0.07, lampY - lh * 0.05, lh * 0.14, lh * 0.09);
  }

  // name label when close enough to read
  if (p.f < 16 && w > 150) {
    ctx.font = `600 ${clamp(p.scale * 15, 11, 19)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,16,40,0.45)';
    ctx.fillText(isl.name, p.sx + 1, baseY - peakH - 9);
    ctx.fillStyle = 'rgba(255,244,220,0.95)';
    ctx.fillText(isl.name, p.sx, baseY - peakH - 10);
  }
}

function paintCloud(ctx, x, y, s, phase, seed) {
  const dark = PHASES[phase].dark;
  const puffs = 7;
  for (let i = 0; i < puffs; i++) {
    const px = x + (i - puffs / 2) * s * 0.42 + (hash(seed + i) - 0.5) * s * 0.3;
    const py = y + Math.sin(i * 1.4 + seed) * s * 0.10;
    const pr = s * (0.34 + 0.30 * hash(seed + i * 2.2)) * (1 - Math.abs(i - puffs / 2) / puffs);
    const g = ctx.createRadialGradient(px, py - pr * 0.45, pr * 0.1, px, py, pr);
    if (phase === 'dusk') {
      g.addColorStop(0, 'rgba(255,214,190,0.72)');
      g.addColorStop(0.55, 'rgba(232,150,160,0.56)');
      g.addColorStop(1, 'rgba(120,80,140,0.26)');
    } else if (phase === 'night') {
      g.addColorStop(0, 'rgba(120,135,190,0.8)');
      g.addColorStop(1, 'rgba(40,50,95,0.5)');
    } else if (phase === 'storm') {
      g.addColorStop(0, 'rgba(150,160,175,0.95)');
      g.addColorStop(1, 'rgba(70,80,95,0.85)');
    } else {
      g.addColorStop(0, 'rgba(255,255,255,0.97)');
      g.addColorStop(0.7, 'rgba(240,248,252,0.9)');
      g.addColorStop(1, 'rgba(190,215,232,0.55)');
    }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(px, py, pr * 1.35, pr * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  }
  // lit under-rim at dusk
  if (phase === 'dusk') {
    ctx.strokeStyle = 'rgba(255,190,120,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + s * 0.16, s * 1.15, s * 0.30, 0, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  void dark;
}

function paintCloudsAndBirds(ctx, cam, phase, t) {
  const { W, horizon } = cam;
  for (let i = 0; i < 9; i++) {
    const drift = (hash(i * 9.1) + t * 0.0022 * (0.5 + hash(i))) % 1.25;
    const x = (drift - 0.12) * W;
    const y = horizon * (0.10 + hash(i * 4.3) * 0.48);
    const s = 36 + hash(i * 6.7) * 82;
    paintCloud(ctx, x, y, s, phase, i * 13.7);
  }
  // gull flocks: two-stroke wings, flapping
  if (phase !== 'night') {
    ctx.strokeStyle = phase === 'storm' ? 'rgba(40,48,60,0.8)' : 'rgba(60,50,80,0.75)';
    ctx.lineWidth = 2;
    for (let flock = 0; flock < 3; flock++) {
      const fx = ((hash(flock * 21) + t * 0.008) % 1.2 - 0.1) * W;
      const fy = horizon * (0.30 + flock * 0.13);
      for (let b = 0; b < 6; b++) {
        const bx = fx + (b % 3) * 34 - Math.floor(b / 3) * 18;
        const by = fy + Math.floor(b / 3) * 16 + Math.sin(t * 2 + b) * 3;
        const flap = Math.sin(t * 7 + b * 1.3) * 5;
        ctx.beginPath();
        ctx.moveTo(bx - 9, by + flap);
        ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 4, bx + 9, by + flap);
        ctx.stroke();
      }
    }
  }
}

// Objective rings: glowing torus with a bright core and chevrons.
export function paintRing(ctx, cam, obj, t, active) {
  const p = project(cam, obj.x, obj.z, obj.alt);
  if (!p) return;
  const R = clamp(27 * p.scale, 9, 300);
  const pulse = 1 + Math.sin(t * 3.2) * 0.035;
  ctx.save();
  ctx.translate(p.sx, p.sy);
  const glow = ctx.createRadialGradient(0, 0, R * 0.7, 0, 0, R * 1.45);
  glow.addColorStop(0, active ? 'rgba(255,205,90,0.34)' : 'rgba(140,220,255,0.20)');
  glow.addColorStop(1, 'rgba(255,205,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, R * 1.45 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = Math.max(3, R * 0.075);
  ctx.strokeStyle = active ? '#ffd35e' : 'rgba(150,225,255,0.45)';
  ctx.beginPath(); ctx.arc(0, 0, R * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = Math.max(1.5, R * 0.028);
  ctx.strokeStyle = 'rgba(255,252,240,0.95)';
  ctx.beginPath(); ctx.arc(0, 0, R * 0.93 * pulse, 0, Math.PI * 2); ctx.stroke();
  // chevrons pointing through
  ctx.fillStyle = active ? '#ffe9a8' : 'rgba(200,240,255,0.9)';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + t * 0.7;
    const cxp = Math.cos(a) * R, cyp = Math.sin(a) * R;
    ctx.save(); ctx.translate(cxp, cyp); ctx.rotate(a + Math.PI / 2);
    const s = R * 0.11;
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.7, s * 0.6); ctx.lineTo(-s * 0.7, s * 0.6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  return p;
}

// A rescue boat with a flare, or a drop-zone barge with a lit target.
export function paintBoat(ctx, cam, boat, t, phase) {
  const p = project(cam, boat.x, boat.z, 0);
  if (!p) return;
  const s = clamp(p.scale * 27, 4, 210);
  ctx.save();
  ctx.translate(p.sx, p.sy);
  const bob = Math.sin(t * 1.8 + boat.x) * s * 0.02;
  ctx.translate(0, bob);
  ctx.fillStyle = '#7a3b2e';
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, 0); ctx.lineTo(s * 0.5, 0); ctx.lineTo(s * 0.34, s * 0.16); ctx.lineTo(-s * 0.34, s * 0.16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f0e6d2';
  ctx.fillRect(-s * 0.16, -s * 0.20, s * 0.32, s * 0.20);
  ctx.strokeStyle = 'rgba(240,235,220,0.9)';
  ctx.lineWidth = Math.max(1, s * 0.02);
  ctx.beginPath(); ctx.moveTo(0, -s * 0.2); ctx.lineTo(0, -s * 0.62); ctx.stroke();
  // flare with smoke trail
  const fy = -s * (0.75 + 0.1 * Math.sin(t * 2.4));
  const fg = ctx.createRadialGradient(s * 0.3, fy, 0, s * 0.3, fy, s * 0.4);
  fg.addColorStop(0, 'rgba(255,120,80,0.95)');
  fg.addColorStop(1, 'rgba(255,80,60,0)');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.arc(s * 0.3, fy, s * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe2c4';
  ctx.beginPath(); ctx.arc(s * 0.3, fy, Math.max(2, s * 0.05), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(s * 0.3, fy);
  ctx.quadraticCurveTo(s * 0.45, fy - s * 0.3, s * 0.62, fy - s * 0.55);
  ctx.stroke();
  // wake
  ctx.strokeStyle = 'rgba(235,245,250,0.5)';
  ctx.lineWidth = Math.max(1, s * 0.03);
  ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.14); ctx.lineTo(-s * 1.1, s * 0.22); ctx.stroke();
  ctx.restore();
  void phase;
}

export function paintWorld(ctx, st, W, H) {
  const cam = makeCamera(st, W, H);
  const phase = st.phase, t = st.time;
  ctx.save();
  // bank the whole world gently against the pilot's roll
  ctx.translate(W / 2, cam.horizon);
  ctx.rotate(-st.roll * 0.55);
  ctx.translate(-W / 2, -cam.horizon);
  const pal = skyGradient(ctx, W, H, phase, cam.horizon);
  paintStars(ctx, W, cam.horizon, t, pal.dark);
  const sun = paintSun(ctx, W, cam.horizon, phase, st.heading, t);
  paintCloudsAndBirds(ctx, cam, phase, t);
  paintSea(ctx, W, H, cam.horizon, phase, sun, t, st.alt);
  const sorted = [...ISLANDS].sort((a, b) => {
    const da = (a.x - st.x) ** 2 + (a.z - st.z) ** 2;
    const db = (b.x - st.x) ** 2 + (b.z - st.z) ** 2;
    return db - da;
  });
  for (const isl of sorted) paintIsland(ctx, cam, isl, phase, t);
  for (const boat of st.boats || []) paintBoat(ctx, cam, boat, t, phase);
  (st.objectives || []).forEach((o, i) => {
    if (o.done) return;
    if (o.kind === 'ring' || o.kind === 'gate') paintRing(ctx, cam, o, t, i === st.objIndex);
  });
  if (phase === 'storm') {
    ctx.strokeStyle = 'rgba(210,225,240,0.34)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 150; i++) {
      const x = (hash(i * 3.3) * W + t * 320) % W;
      const y = (hash(i * 7.1) * H + t * 640) % H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 26); ctx.stroke();
    }
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(10,16,26,0)');
    vg.addColorStop(1, 'rgba(10,16,26,0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
  return cam;
}
