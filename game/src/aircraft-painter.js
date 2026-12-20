// aircraft-painter.js — the aeroplane itself: a hand-shaded chase view with
// glass canopy, blurred propeller disc, wingtip lights and contrails, plus a
// lit cockpit with six working instruments, warning lamps and a moving yoke.

import { clamp, hash } from './sky-painter.js';

function wingShape(ctx, side, span, chord, dihedral, paint, accent) {
  const tipX = side * span, tipY = -dihedral;
  const g = ctx.createLinearGradient(0, 0, tipX, tipY);
  g.addColorStop(0, paint);
  g.addColorStop(0.7, shade(paint, -18));
  g.addColorStop(1, shade(paint, -38));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(side * 14, -chord * 0.42);
  ctx.quadraticCurveTo(side * span * 0.55, -chord * 0.55 - dihedral * 0.5, tipX, tipY - chord * 0.30);
  ctx.quadraticCurveTo(tipX + side * 10, tipY, tipX, tipY + chord * 0.34);
  ctx.quadraticCurveTo(side * span * 0.5, chord * 0.52 - dihedral * 0.4, side * 16, chord * 0.55);
  ctx.closePath();
  ctx.fill();
  // accent tip band + aileron line + panel ribs
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(side * span * 0.86, tipY - chord * 0.34 + dihedral * 0.1);
  ctx.lineTo(tipX, tipY - chord * 0.30);
  ctx.quadraticCurveTo(tipX + side * 10, tipY, tipX, tipY + chord * 0.34);
  ctx.lineTo(side * span * 0.86, tipY + chord * 0.40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,60,0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 1; i <= 4; i++) {
    const u = i / 5;
    ctx.beginPath();
    ctx.moveTo(side * span * u, -chord * 0.48 - dihedral * u);
    ctx.lineTo(side * span * u, chord * 0.52 - dihedral * u);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(side * span * 0.35, chord * 0.30 - dihedral * 0.35);
  ctx.lineTo(side * span * 0.92, chord * 0.22 - dihedral * 0.92);
  ctx.stroke();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

// The hero aeroplane, seen from behind and slightly above, large in frame.
export function paintChasePlane(ctx, cx, cy, s, st, plane, t) {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 2.1) * 3);
  ctx.rotate(st.roll * 0.85);
  ctx.scale(s, s);
  const paint = plane.paint, accent = plane.accent;

  // contrail ribbons streaming from the wingtips
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(side * 300, 0, side * 330, 190);
    grad.addColorStop(0, 'rgba(255,250,240,0.55)');
    grad.addColorStop(1, 'rgba(255,250,240,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 296, -6);
    ctx.quadraticCurveTo(side * 318, 80, side * 352, 196);
    ctx.quadraticCurveTo(side * 300, 90, side * 282, 8);
    ctx.closePath(); ctx.fill();
  }

  // tailplane + fin with roundel
  for (const side of [-1, 1]) {
    const g = ctx.createLinearGradient(0, 60, side * 120, 40);
    g.addColorStop(0, shade(paint, -10)); g.addColorStop(1, shade(paint, -42));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(side * 8, 62);
    ctx.lineTo(side * 98, 48);
    ctx.quadraticCurveTo(side * 106, 58, side * 94, 70);
    ctx.lineTo(side * 10, 82);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(side * 80, 51); ctx.lineTo(side * 98, 48);
    ctx.quadraticCurveTo(side * 106, 58, side * 94, 70); ctx.lineTo(side * 78, 71);
    ctx.closePath(); ctx.fill();
  }
  const finG = ctx.createLinearGradient(-8, -96, 10, 66);
  finG.addColorStop(0, accent); finG.addColorStop(1, shade(accent, -46));
  ctx.fillStyle = finG;
  ctx.beginPath();
  ctx.moveTo(-7, 66);
  ctx.quadraticCurveTo(-10, -30, -4, -88);
  ctx.quadraticCurveTo(2, -100, 9, -86);
  ctx.quadraticCurveTo(13, -20, 10, 66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,224,0.95)';
  ctx.beginPath(); ctx.arc(1, -52, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.arc(1, -52, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd35e';
  ctx.beginPath(); ctx.arc(1, -52, 3.6, 0, Math.PI * 2); ctx.fill();

  // main wings with dihedral
  wingShape(ctx, -1, 302, 64, 34, paint, accent);
  wingShape(ctx, 1, 302, 64, 34, paint, accent);

  // fuselage: tapered, gradient-shaded, with cheatline stripes
  const fus = ctx.createLinearGradient(-46, 0, 46, 0);
  fus.addColorStop(0, shade(paint, -52));
  fus.addColorStop(0.28, shade(paint, -8));
  fus.addColorStop(0.5, shade(paint, 16));
  fus.addColorStop(0.74, shade(paint, -14));
  fus.addColorStop(1, shade(paint, -58));
  ctx.fillStyle = fus;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(30, -112, 44, -70, 45, -18);
  ctx.bezierCurveTo(46, 34, 30, 72, 12, 84);
  ctx.lineTo(-12, 84);
  ctx.bezierCurveTo(-30, 72, -46, 34, -45, -18);
  ctx.bezierCurveTo(-44, -70, -30, -112, 0, -118);
  ctx.closePath(); ctx.fill();
  for (const side of [-1, 1]) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(side * 40, -58);
    ctx.bezierCurveTo(side * 45, -6, side * 34, 44, side * 15, 76);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,211,94,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(side * 34, -60);
    ctx.bezierCurveTo(side * 39, -6, side * 29, 42, side * 12, 74);
    ctx.stroke();
    // cabin windows
    for (let i = 0; i < 3; i++) {
      const wy = -34 + i * 26;
      const wg = ctx.createLinearGradient(side * 30, wy, side * 44, wy + 14);
      wg.addColorStop(0, '#bfe4f2'); wg.addColorStop(1, '#33506e');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(side * 37, wy, 6.5, 9, side * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // glass canopy with sky reflection and a hard highlight
  const can = ctx.createLinearGradient(-30, -108, 30, -30);
  can.addColorStop(0, '#ffe0b8');
  can.addColorStop(0.35, '#9fd0e8');
  can.addColorStop(0.7, '#3d6a94');
  can.addColorStop(1, '#22364e');
  ctx.fillStyle = can;
  ctx.beginPath();
  ctx.moveTo(0, -112);
  ctx.bezierCurveTo(24, -108, 33, -82, 31, -52);
  ctx.bezierCurveTo(29, -34, 16, -26, 0, -26);
  ctx.bezierCurveTo(-16, -26, -29, -34, -31, -52);
  ctx.bezierCurveTo(-33, -82, -24, -108, 0, -112);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,34,52,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -112); ctx.lineTo(0, -28); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-30, -66); ctx.quadraticCurveTo(0, -56, 30, -66); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-13, -88, 6, 17, 0.35, 0, Math.PI * 2);
  ctx.fill();
  // pilot silhouette
  ctx.fillStyle = 'rgba(26,24,44,0.88)';
  ctx.beginPath(); ctx.arc(0, -58, 10, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -38, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,94,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -58, 11, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();

  // nose, spinner and blurred propeller disc
  ctx.fillStyle = shade(accent, -12);
  ctx.beginPath(); ctx.ellipse(0, -116, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
  const propA = 0.10 + st.throttle * 0.16;
  const disc = ctx.createRadialGradient(0, -118, 8, 0, -118, 96);
  disc.addColorStop(0, `rgba(240,240,245,${propA * 0.4})`);
  disc.addColorStop(0.82, `rgba(235,238,245,${propA})`);
  disc.addColorStop(0.97, `rgba(255,220,170,${propA + 0.14})`);
  disc.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.ellipse(0, -118, 96, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(50,44,60,${0.35 + st.throttle * 0.3})`;
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    const a = t * (14 + st.throttle * 30) + (i / 3) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, -118);
    ctx.lineTo(Math.cos(a) * 92, -118 + Math.sin(a) * 28);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd35e';
  ctx.beginPath(); ctx.ellipse(0, -118, 8, 6, 0, 0, Math.PI * 2); ctx.fill();

  // landing gear
  if (st.gear > 0.05) {
    ctx.strokeStyle = '#3a3f4e';
    ctx.lineWidth = 5;
    for (const side of [-1, 1]) {
      const gy = 58 + st.gear * 34;
      ctx.beginPath(); ctx.moveTo(side * 26, 46); ctx.lineTo(side * 40, gy); ctx.stroke();
      ctx.fillStyle = '#22242e';
      ctx.beginPath(); ctx.ellipse(side * 42, gy + 8, 9, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cfd4dc';
      ctx.beginPath(); ctx.ellipse(side * 42, gy + 8, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // wingtip navigation lights + strobe
  const blink = (t % 1.4) < 0.09;
  for (const [side, col] of [[-1, '#ff4a4a'], [1, '#3aff7a']]) {
    const lx = side * 306, ly = -34;
    const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, 26);
    halo.addColorStop(0, col); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = blink ? 0.95 : 0.55;
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(lx, ly, 26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(lx, ly, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  if (blink) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(0, 86, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// A distant wingman / traffic aeroplane, same family, smaller.
export function paintWingman(ctx, x, y, s, bank, paint, accent, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.7) * 2);
  ctx.rotate(bank);
  ctx.scale(s, s);
  ctx.fillStyle = shade(paint, -16);
  ctx.beginPath();
  ctx.moveTo(-150, 6); ctx.quadraticCurveTo(0, -16, 150, 6);
  ctx.quadraticCurveTo(60, 20, 0, 20); ctx.quadraticCurveTo(-60, 20, -150, 6);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-150, 2, 26, 9); ctx.fillRect(124, 2, 26, 9);
  const fus = ctx.createLinearGradient(-20, 0, 20, 0);
  fus.addColorStop(0, shade(paint, -40)); fus.addColorStop(0.5, shade(paint, 12)); fus.addColorStop(1, shade(paint, -44));
  ctx.fillStyle = fus;
  ctx.beginPath(); ctx.ellipse(0, 4, 21, 52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9fd0e8';
  ctx.beginPath(); ctx.ellipse(0, -22, 13, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.moveTo(-4, 44); ctx.lineTo(0, 8); ctx.lineTo(5, 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(paint, -26);
  ctx.beginPath(); ctx.ellipse(0, 50, 52, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function gauge(ctx, x, y, r, label, value01, ticks, needleCol = '#ffb84d') {
  const face = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  face.addColorStop(0, '#2c3044'); face.addColorStop(1, '#12141f');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a90a8'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,205,140,0.25)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, r - 3, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e8ecf4';
  ctx.font = `600 ${Math.max(8, r * 0.20)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  for (let i = 0; i <= ticks; i++) {
    const a = Math.PI * 0.75 + (i / ticks) * Math.PI * 1.5;
    const x1 = x + Math.cos(a) * r * 0.78, y1 = y + Math.sin(a) * r * 0.78;
    const x2 = x + Math.cos(a) * r * 0.90, y2 = y + Math.sin(a) * r * 0.90;
    ctx.strokeStyle = '#dfe6f2'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(value01, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = needleCol; ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(a) * r * 0.16, y - Math.sin(a) * r * 0.16);
  ctx.lineTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74);
  ctx.stroke();
  ctx.fillStyle = '#e8ecf4';
  ctx.beginPath(); ctx.arc(x, y, r * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(220,228,245,0.85)';
  ctx.fillText(label, x, y + r * 0.52);
}

function attitudeGauge(ctx, x, y, r, st) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-st.roll);
  const off = clamp(st.pitch, -0.5, 0.5) * r * 1.1;
  const sky = ctx.createLinearGradient(0, -r, 0, off);
  sky.addColorStop(0, '#5ea8d8'); sky.addColorStop(1, '#bfe0ee');
  ctx.fillStyle = sky; ctx.fillRect(-r * 1.4, -r * 1.4, r * 2.8, r * 1.4 + off);
  const gnd = ctx.createLinearGradient(0, off, 0, r);
  gnd.addColorStop(0, '#a8703c'); gnd.addColorStop(1, '#6e4525');
  ctx.fillStyle = gnd; ctx.fillRect(-r * 1.4, off, r * 2.8, r * 1.4);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-r, off); ctx.lineTo(r, off); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#8a90a8'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd35e'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y); ctx.lineTo(x - r * 0.16, y); ctx.lineTo(x, y + r * 0.13);
  ctx.lineTo(x + r * 0.16, y); ctx.lineTo(x + r * 0.55, y);
  ctx.stroke();
  ctx.fillStyle = 'rgba(220,228,245,0.85)';
  ctx.font = `600 ${Math.max(8, r * 0.20)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', x, y + r * 0.78);
}

// The cockpit: glareshield, six lit instruments, yoke, throttle, pillars.
export function paintCockpit(ctx, W, H, st, plane, t) {
  // windshield pillars and top frame
  ctx.fillStyle = '#1b1e2c';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(W * 0.16, 0); ctx.lineTo(W * 0.085, H * 0.62); ctx.lineTo(0, H * 0.72);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, 0); ctx.lineTo(W * 0.84, 0); ctx.lineTo(W * 0.915, H * 0.62); ctx.lineTo(W, H * 0.72);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, W, H * 0.045);
  ctx.fillStyle = 'rgba(255,205,140,0.16)';
  ctx.fillRect(W * 0.145, 0, 3, H * 0.6);
  ctx.fillRect(W * 0.852, 0, 3, H * 0.6);

  // nose cowl hint at the bottom of the windshield
  const cowl = ctx.createLinearGradient(W * 0.38, 0, W * 0.62, 0);
  cowl.addColorStop(0, shade(plane.paint, -55));
  cowl.addColorStop(0.5, shade(plane.paint, -6));
  cowl.addColorStop(1, shade(plane.paint, -58));
  ctx.fillStyle = cowl;
  ctx.beginPath();
  ctx.moveTo(W * 0.40, H * 0.665);
  ctx.quadraticCurveTo(W * 0.5, H * 0.615, W * 0.60, H * 0.665);
  ctx.lineTo(W * 0.62, H * 0.70); ctx.lineTo(W * 0.38, H * 0.70);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = plane.accent;
  ctx.fillRect(W * 0.492, H * 0.622, W * 0.016, H * 0.07);

  // instrument panel
  const panelY = H * 0.665;
  const pg = ctx.createLinearGradient(0, panelY, 0, H);
  pg.addColorStop(0, '#333850'); pg.addColorStop(0.12, '#23273c'); pg.addColorStop(1, '#14161f');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, panelY + H * 0.05);
  ctx.quadraticCurveTo(W * 0.5, panelY - H * 0.035, W, panelY + H * 0.05);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, panelY + H * 0.05);
  ctx.quadraticCurveTo(W * 0.5, panelY - H * 0.035, W, panelY + H * 0.05);
  ctx.stroke();
  // rivets
  ctx.fillStyle = 'rgba(200,208,228,0.5)';
  for (let i = 0; i < 26; i++) {
    const x = (i / 25) * W;
    const y = panelY + H * 0.045 - Math.sin((i / 25) * Math.PI) * H * 0.075;
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
  }

  const r = H * 0.082;
  const gy = H * 0.815;
  const headingDeg = ((st.heading * 180 / Math.PI) % 360 + 360) % 360;
  gauge(ctx, W * 0.205, gy, r, 'KNOTS', st.speed / 280, 7);
  attitudeGauge(ctx, W * 0.335, gy, r, st);
  gauge(ctx, W * 0.465, gy, r, 'ALT ×100FT', (st.alt * 3.28) / 4000, 8);
  gauge(ctx, W * 0.595, gy, r, 'HEADING', headingDeg / 360, 12, '#8fd8ff');
  gauge(ctx, W * 0.725, gy, r, 'VERT SPEED', clamp(0.5 + st.vspeed / 24, 0, 1), 6, '#9fe8a8');
  gauge(ctx, W * 0.855, gy, r, 'FUEL', st.fuel / 100, 4, st.fuel < 22 ? '#ff6a5e' : '#ffd35e');

  // warning lamps row
  const lamps = [
    ['STALL', st.stalled, '#ff4a4a'], ['GEAR', st.gear > 0.9, '#3aff7a'],
    ['FLAPS', st.flaps > 0, '#ffd35e'], ['FUEL', st.fuel < 22, '#ff9e57'],
    ['DAMAGE', st.damage > 35, '#ff4a4a'],
  ];
  lamps.forEach(([label, on, col], i) => {
    const x = W * 0.36 + i * W * 0.07, y = H * 0.705;
    ctx.fillStyle = on ? col : 'rgba(70,76,98,0.8)';
    if (on) { ctx.shadowColor = col; ctx.shadowBlur = 14; }
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 30, y - 11, 60, 22, 6); else ctx.rect(x - 30, y - 11, 60, 22);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = on ? '#1a1420' : 'rgba(200,208,228,0.75)';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 4);
  });

  // yoke, turning with roll
  ctx.save();
  ctx.translate(W * 0.335, H * 0.985);
  ctx.rotate(st.roll * 0.9);
  ctx.strokeStyle = '#10121c';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.arc(0, 0, H * 0.085, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(0, -H * 0.02); ctx.lineTo(0, H * 0.07); ctx.stroke();
  ctx.fillStyle = plane.accent;
  ctx.beginPath(); ctx.arc(0, -H * 0.02, 11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // throttle quadrant
  const tx = W * 0.90, ty = H * 0.955;
  ctx.fillStyle = '#1b1e2c';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(tx - 34, ty - H * 0.11, 68, H * 0.13, 10); else ctx.rect(tx - 34, ty - H * 0.11, 68, H * 0.13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200,208,228,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(tx, ty - H * 0.095); ctx.lineTo(tx, ty); ctx.stroke();
  const knobY = ty - st.throttle * H * 0.095;
  ctx.fillStyle = '#c8432b';
  ctx.beginPath(); ctx.ellipse(tx, knobY, 15, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(220,228,245,0.85)';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THROTTLE', tx, ty + 16);

  // rain on the glass in a storm
  if (st.phase === 'storm') {
    for (let i = 0; i < 60; i++) {
      const x = hash(i * 4.7 + Math.floor(t * 3)) * W;
      const y = (hash(i * 9.3) * H * 0.6 + t * 130) % (H * 0.62);
      ctx.strokeStyle = 'rgba(220,235,250,0.4)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 15); ctx.stroke();
    }
  }
}
