// hud-painter.js — the in-flight heads-up display: compass tape, mission
// card, big altitude / speed / heading readouts, throttle-fuel-damage bars,
// a circular archipelago minimap and the objective marker with range.

import { ISLANDS } from './world-data.js';
import { clamp, project } from './sky-painter.js';

export function panel(ctx, x, y, w, h, r = 14, fill = 'rgba(18,16,38,0.62)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,160,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

export function paintCompassTape(ctx, W, headingDeg) {
  const w = Math.min(460, W * 0.38), x = W / 2 - w / 2, y = 16;
  panel(ctx, x, y, w, 44, 12);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 6, y + 4, w - 12, 36); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 5) {
    const deg = ((Math.round(headingDeg / 5) * 5 + d) % 360 + 360) % 360;
    const px = W / 2 + (d - (headingDeg % 5)) * (w / 110);
    const major = deg % 30 === 0;
    ctx.strokeStyle = major ? '#ffd9a0' : 'rgba(220,228,245,0.55)';
    ctx.lineWidth = major ? 2.2 : 1.2;
    ctx.beginPath(); ctx.moveTo(px, y + 30); ctx.lineTo(px, y + (major ? 18 : 24)); ctx.stroke();
    if (major) {
      const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[deg] || String(deg / 10).padStart(2, '0');
      ctx.fillStyle = label.length === 1 ? '#ffd35e' : '#e8ecf4';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText(label, px, y + 16);
    }
  }
  ctx.restore();
  ctx.fillStyle = '#ffd35e';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 7, y + 44); ctx.lineTo(W / 2 + 7, y + 44); ctx.lineTo(W / 2, y + 34);
  ctx.closePath(); ctx.fill();
}

function bar(ctx, x, y, w, label, frac, col, text) {
  ctx.fillStyle = 'rgba(232,236,244,0.85)';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, 10, 5); else ctx.rect(x, y, w, 10);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, Math.max(6, w * clamp(frac, 0, 1)), 10, 5); else ctx.rect(x, y, w * frac, 10);
  ctx.fill();
  ctx.fillStyle = '#fff4dc';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 4);
}

export function paintMinimap(ctx, cx, cy, R, st, target) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  const sea = ctx.createRadialGradient(cx, cy, 4, cx, cy, R);
  sea.addColorStop(0, 'rgba(38,80,120,0.92)');
  sea.addColorStop(1, 'rgba(16,34,72,0.94)');
  ctx.fillStyle = sea;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  const toMap = (x, z) => [cx + (x / 26) * R, cy + (z / 26) * R];
  for (const isl of ISLANDS) {
    const [mx, my] = toMap(isl.x, isl.z);
    ctx.fillStyle = `hsl(${isl.hue} 55% 58%)`;
    ctx.beginPath(); ctx.ellipse(mx, my, Math.max(3, isl.r * R / 26), Math.max(2.4, isl.r * R / 34), 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,180,0.95)';
    ctx.beginPath(); ctx.arc(mx, my, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  if (target) {
    const [tx, ty] = toMap(target.x, target.z);
    ctx.strokeStyle = '#ffd35e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tx, ty, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx - 11, ty); ctx.lineTo(tx + 11, ty); ctx.moveTo(tx, ty - 11); ctx.lineTo(tx, ty + 11); ctx.stroke();
    const [px, py] = toMap(st.x, st.z);
    ctx.strokeStyle = 'rgba(255,211,94,0.55)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);
  }
  const [px, py] = toMap(st.x, st.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(st.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,214,160,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd35e';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - R + 15);
}

export function paintHud(ctx, W, H, st, mission, obj, elapsed, toast, t, compact = false) {
  const headingDeg = ((st.heading * 180 / Math.PI) % 360 + 360) % 360;
  paintCompassTape(ctx, W, headingDeg);

  // mission card, top-left
  panel(ctx, 18, 16, 308, 104, 14);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd35e';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('EMBER ISLES · SUNSET COURIER', 34, 40);
  ctx.fillStyle = '#fff7e8';
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(mission ? mission.name : 'Free Flight', 34, 66);
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(235,240,250,0.92)';
  const objText = obj ? obj.label : 'Explore the archipelago';
  ctx.fillText(objText, 34, 88);
  if (mission) {
    const done = st.objIndex, total = mission.gates;
    for (let i = 0; i < total; i++) {
      ctx.fillStyle = i < done ? '#ffd35e' : 'rgba(255,255,255,0.28)';
      ctx.beginPath(); ctx.arc(40 + i * 17, 106, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(235,240,250,0.9)';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    const mm = Math.floor(elapsed / 60), ss = Math.floor(elapsed % 60);
    ctx.fillText(`${mm}:${String(ss).padStart(2, '0')} / par ${Math.floor(mission.par / 60)}:${String(mission.par % 60).padStart(2, '0')}`, 310, 110);
    ctx.textAlign = 'left';
  }

  // big flight data, top-right
  panel(ctx, W - 300, 16, 282, 104, 14);
  const cells = [
    ['ALTITUDE', `${Math.round(st.alt * 3.28).toLocaleString()} FT`],
    ['AIRSPEED', `${Math.round(st.speed)} KT`],
    ['HEADING', `${String(Math.round(headingDeg)).padStart(3, '0')}°`],
  ];
  cells.forEach(([label, val], i) => {
    const x = W - 282 + i * 94;
    ctx.fillStyle = 'rgba(255,214,160,0.9)';
    ctx.font = '700 10.5px system-ui, sans-serif';
    ctx.fillText(label, x, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillText(val, x, 68);
  });
  ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(235,240,250,0.9)';
  const vs = Math.round(st.vspeed * 196);
  ctx.fillText(`VERT ${vs >= 0 ? '+' : ''}${vs} FPM   ·   ${st.phaseLabel}`, W - 282, 96);
  if (st.stalled) {
    ctx.fillStyle = (t % 0.7) < 0.42 ? '#ff5a4a' : '#ffd35e';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText('⚠ STALL — NOSE DOWN', W - 282, 114);
  }

  // bars, bottom-left (hidden in cockpit, the panel shows them)
  if (!compact) { panel(ctx, 18, H - 118, 252, 100, 14);
  bar(ctx, 34, H - 82, 220, 'THROTTLE', st.throttle, '#ffb84d', `${Math.round(st.throttle * 100)}%`);
  bar(ctx, 34, H - 50, 220, 'FUEL', st.fuel / 100, st.fuel < 22 ? '#ff6a5e' : '#7ad8a8', `${Math.round(st.fuel)}`);
  bar(ctx, 34, H - 18, 220, 'AIRFRAME', 1 - st.damage / 100, st.damage > 40 ? '#ff6a5e' : '#8fd8ff', `${Math.round(100 - st.damage)}%`);

  }
  // minimap, bottom-right
  if (!compact) paintMinimap(ctx, W - 104, H - 104, 86, st, obj);

  // objective marker with range
  if (obj && obj.x !== undefined) {
    const dist = Math.hypot(obj.x - st.x, obj.z - st.z);
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = `${obj.short || 'TARGET'} · ${dist.toFixed(1)} km`;
    const cam = st._cam;
    const p = cam ? project(cam, obj.x, obj.z, obj.alt || 0) : null;
    if (p && p.sx > 60 && p.sx < W - 60 && p.sy > 90 && p.sy < H - 60) {
      ctx.fillStyle = 'rgba(18,16,38,0.66)';
      const tw = ctx.measureText(label).width + 22;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(p.sx - tw / 2, p.sy - 74, tw, 26, 8); else ctx.rect(p.sx - tw / 2, p.sy - 74, tw, 26);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(label, p.sx, p.sy - 56);
    } else {
      // edge arrow toward the objective
      const bearing = Math.atan2(obj.x - st.x, -(obj.z - st.z));
      let rel = bearing - st.heading;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      const ex = W / 2 + Math.sin(rel) * W * 0.40;
      const ey = H * 0.30 - Math.cos(rel) * H * 0.10;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(rel);
      ctx.fillStyle = '#ffd35e';
      ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(11, 10); ctx.lineTo(0, 4); ctx.lineTo(-11, 10); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(label, ex, ey + 32);
    }
  }

  // centre reticle
  ctx.strokeStyle = 'rgba(255,244,220,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(W / 2, H * 0.46, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 26, H * 0.46); ctx.lineTo(W / 2 - 16, H * 0.46);
  ctx.moveTo(W / 2 + 16, H * 0.46); ctx.lineTo(W / 2 + 26, H * 0.46);
  ctx.stroke();

  if (toast && toast.until > t) {
    ctx.font = '800 24px Georgia, serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(toast.text).width + 44;
    panel(ctx, W / 2 - tw / 2, H * 0.148, tw, 46, 14, 'rgba(30,20,52,0.78)');
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(toast.text, W / 2, H * 0.148 + 31);
  }
}
