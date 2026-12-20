// screens.js — the harbour office: a painted archipelago chart beside the
// eighteen-sortie mission wall, the hangar with four aircraft, the flight
// logbook and achievement wall, briefing and results cards.

import { ISLANDS, MISSIONS, AIRCRAFT, ACHIEVEMENTS, PAINTS, islandById } from './world-data.js';
import { panel } from './hud-painter.js';
import { clamp, hash } from './sky-painter.js';
import { paintWingman } from './aircraft-painter.js';

const TYPE_ICON = { rings: '◎', drop: '✉', rescue: '✚', canyon: '≋', night: '☾', storm: '⚡', formation: '✈✈', photo: '▣', land: '⬇' };
const PHASE_LABEL = { day: 'Day', dusk: 'Dusk', night: 'Night', storm: 'Storm' };

export function paintChart(ctx, x, y, w, h, save, selected, t) {
  const sea = ctx.createLinearGradient(x, y, x, y + h);
  sea.addColorStop(0, '#2a5a8e');
  sea.addColorStop(0.55, '#2e7fa8');
  sea.addColorStop(1, '#57b6c9');
  ctx.save();
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 18); else ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = sea;
  ctx.fillRect(x, y, w, h);
  // latitude graticule + sparkle
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(x, y + (h / 6) * i); ctx.lineTo(x + w, y + (h / 6) * i); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + (w / 6) * i, y); ctx.lineTo(x + (w / 6) * i, y + h); ctx.stroke();
  }
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = `rgba(255,240,210,${0.10 + hash(i * 3) * 0.22})`;
    const sx = x + hash(i * 7.1) * w, sy = y + hash(i * 11.3) * h;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 9 + hash(i) * 14, sy); ctx.stroke();
  }
  const toXY = (ix, iz) => [x + ((ix + 24) / 48) * w, y + ((iz + 21) / 42) * h];
  // selected route
  if (selected) {
    const a = islandById(selected.from), b = islandById(selected.to);
    const [ax, ay] = toXY(a.x, a.z), [bx, by] = toXY(b.x, b.z);
    ctx.strokeStyle = '#ffd35e';
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -t * 26;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - 44, bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const isl of ISLANDS) {
    const [mx, my] = toXY(isl.x, isl.z);
    const R = isl.r * (w / 48) * 1.15;
    // lagoon shallows, beach, green interior, peak shading
    ctx.fillStyle = 'rgba(140,230,220,0.55)';
    ctx.beginPath(); ctx.ellipse(mx, my, R * 1.35, R * 1.05, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2dfae';
    ctx.beginPath(); ctx.ellipse(mx, my, R * 1.08, R * 0.84, 0.4, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(mx - R * 0.3, my - R * 0.3, R * 0.1, mx, my, R);
    g.addColorStop(0, `hsl(${isl.hue} 52% 62%)`);
    g.addColorStop(1, `hsl(${isl.hue} 58% 34%)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(mx, my, R * 0.92, R * 0.72, 0.4, 0, Math.PI * 2); ctx.fill();
    if (isl.peak > 500) {
      ctx.fillStyle = 'rgba(255,250,240,0.92)';
      ctx.beginPath();
      ctx.moveTo(mx - R * 0.22, my - R * 0.05);
      ctx.lineTo(mx, my - R * 0.52);
      ctx.lineTo(mx + R * 0.22, my - R * 0.05);
      ctx.closePath(); ctx.fill();
    }
    const visited = save.logbook.includes(isl.id);
    ctx.fillStyle = visited ? '#ffd35e' : 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(mx, my + R * 0.28, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 12.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(14,30,58,0.65)';
    ctx.fillText(isl.name, mx + 1, my + R + 15);
    ctx.fillStyle = '#fff7e8';
    ctx.fillText(isl.name, mx, my + R + 14);
  }
  // compass rose
  const rx = x + w - 52, ry = y + 52;
  ctx.strokeStyle = 'rgba(255,240,210,0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(rx, ry, 30, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 ? 18 : 30;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.cos(a) * len, ry + Math.sin(a) * len); ctx.stroke();
  }
  ctx.fillStyle = '#ffd35e';
  ctx.font = '800 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', rx, ry - 38);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,214,160,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 18); else ctx.rect(x, y, w, h);
  ctx.stroke();
}

export function missionCardRects(W, H) {
  const x0 = W * 0.455, y0 = 118, cw = (W - x0 - 26) / 3, ch = (H - y0 - 64) / 6;
  return MISSIONS.map((m, i) => ({
    x: x0 + (i % 3) * cw + 4, y: y0 + Math.floor(i / 3) * ch + 4,
    w: cw - 8, h: ch - 8, mission: m, index: i,
  }));
}

export function paintMenu(ctx, W, H, save, selectedIdx, hoverIdx, t) {
  // header band
  const hg = ctx.createLinearGradient(0, 0, W, 0);
  hg.addColorStop(0, 'rgba(24,18,52,0.88)');
  hg.addColorStop(0.6, 'rgba(90,40,80,0.82)');
  hg.addColorStop(1, 'rgba(200,90,60,0.82)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, W, 104);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText('EMBER ISLES', 28, 50);
  ctx.font = 'italic 600 17px Georgia, serif';
  ctx.fillStyle = '#ffd9c0';
  ctx.fillText('Sunset Courier — 18 sorties · 12 islands · 4 aircraft', 30, 80);
  const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`★ ${totalStars} / 54`, W - 30, 44);
  ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9d2';
  ctx.fillText(`${AIRCRAFT[save.aircraft].name} · ${PAINTS[save.paint]} · logbook ${save.logbook.length}/12 isles`, W - 30, 70);
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,220,0.9)';
  ctx.fillText('Click a sortie to fly · H hangar & logbook · ? controls · F free flight', W - 30, 92);

  paintChart(ctx, 24, 118, W * 0.415, H - 182, save, MISSIONS[selectedIdx], t);
  const sel = MISSIONS[selectedIdx];
  panel(ctx, 24, H - 56, W * 0.415, 44, 12);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 14.5px system-ui, sans-serif';
  ctx.fillText(`${TYPE_ICON[sel.type]} ${sel.name} — ${sel.brief}`, 40, H - 28);

  // mission wall: all eighteen visible at once
  for (const card of missionCardRects(W, H)) {
    const m = card.mission;
    const isSel = card.index === selectedIdx, isHover = card.index === hoverIdx;
    const stars = save.stars[card.index] || 0;
    const phaseCol = { day: '#57b6c9', dusk: '#e8734a', night: '#3a4a8e', storm: '#5c6a7a' }[m.phase];
    ctx.fillStyle = isSel ? 'rgba(80,44,92,0.92)' : isHover ? 'rgba(44,38,84,0.92)' : 'rgba(22,20,48,0.86)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(card.x, card.y, card.w, card.h, 12); else ctx.rect(card.x, card.y, card.w, card.h);
    ctx.fill();
    ctx.strokeStyle = isSel ? '#ffd35e' : 'rgba(255,214,160,0.30)';
    ctx.lineWidth = isSel ? 2.6 : 1.3;
    ctx.stroke();
    ctx.fillStyle = phaseCol;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(card.x, card.y, 7, card.h, 3); else ctx.rect(card.x, card.y, 7, card.h);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff7e8';
    ctx.font = '700 15.5px Georgia, serif';
    ctx.fillText(`${card.index + 1}. ${m.name}`, card.x + 16, card.y + 24, card.w - 24);
    ctx.font = '600 12.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(235,240,250,0.88)';
    ctx.fillText(`${TYPE_ICON[m.type]} ${m.type} · ${m.gates} gates · ${PHASE_LABEL[m.phase]}`, card.x + 16, card.y + 44);
    ctx.fillStyle = 'rgba(255,217,192,0.92)';
    ctx.fillText(`${islandById(m.from).name} → ${islandById(m.to).name}`, card.x + 16, card.y + 62, card.w - 24);
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillStyle = '#ffd35e';
    ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), card.x + 16, card.y + card.h - 10);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(235,240,250,0.75)';
    ctx.font = '600 11.5px system-ui, sans-serif';
    ctx.fillText(`par ${Math.floor(m.par / 60)}:${String(m.par % 60).padStart(2, '0')}`, card.x + card.w - 12, card.y + card.h - 10);
    ctx.textAlign = 'left';
  }
}

export function paintHangar(ctx, W, H, save, t) {
  ctx.fillStyle = 'rgba(12,10,30,0.82)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W * 0.06, H * 0.07, W * 0.88, H * 0.86, 20, 'rgba(24,20,54,0.96)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 30px Georgia, serif';
  ctx.fillText('Hangar, Logbook & Achievements', W * 0.09, H * 0.07 + 46);
  const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9c0';
  ctx.fillText(`Career ★ ${totalStars} · rings ${save.stats.rings} · drops ${save.stats.drops} · rescues ${save.stats.rescues} · landings ${save.stats.landings} · press 1–4 aircraft, P paint, H close`, W * 0.09, H * 0.07 + 74);

  AIRCRAFT.forEach((plane, i) => {
    const x = W * 0.09 + i * W * 0.215, y = H * 0.24, w = W * 0.20, h = H * 0.30;
    const unlocked = totalStars >= plane.stars;
    const active = save.aircraft === i;
    ctx.fillStyle = active ? 'rgba(90,50,100,0.95)' : 'rgba(34,30,72,0.95)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 14); else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd35e' : 'rgba(255,214,160,0.3)';
    ctx.lineWidth = active ? 2.6 : 1.3;
    ctx.stroke();
    ctx.save();
    if (!unlocked) ctx.globalAlpha = 0.38;
    paintWingman(ctx, x + w / 2, y + h * 0.34, w / 360, Math.sin(t * 1.4 + i) * 0.06, plane.paint, plane.accent, t);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff7e8';
    ctx.font = '700 17px Georgia, serif';
    ctx.fillText(plane.name, x + w / 2, y + h * 0.62);
    ctx.font = '600 12.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(235,240,250,0.9)';
    ctx.fillText(unlocked ? plane.desc : `Unlock at ★ ${plane.stars}`, x + w / 2, y + h * 0.72, w - 16);
    ctx.fillText(`top ${plane.topSpeed} kt · fuel ${plane.fuel}`, x + w / 2, y + h * 0.82);
    ctx.fillStyle = active ? '#ffd35e' : 'rgba(235,240,250,0.7)';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(active ? '● FLYING' : unlocked ? `press ${i + 1}` : '🔒', x + w / 2, y + h * 0.93);
    ctx.textAlign = 'left';
  });

  // logbook: twelve isles
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText(`Flight logbook — ${save.logbook.length} of 12 isles visited`, W * 0.09, H * 0.615);
  ISLANDS.forEach((isl, i) => {
    const x = W * 0.09 + (i % 6) * W * 0.143, y = H * 0.635 + Math.floor(i / 6) * H * 0.085;
    const visited = save.logbook.includes(isl.id);
    ctx.fillStyle = visited ? `hsl(${isl.hue} 55% 42%)` : 'rgba(60,64,92,0.9)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, W * 0.133, H * 0.072, 10); else ctx.rect(x, y, W * 0.133, H * 0.072);
    ctx.fill();
    ctx.fillStyle = '#fff7e8';
    ctx.font = '700 13.5px Georgia, serif';
    ctx.fillText(`${visited ? '✓' : '·'} ${isl.name}`, x + 10, y + 22);
    ctx.font = '600 10.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,240,220,0.85)';
    ctx.fillText(visited ? isl.note : 'Not yet visited', x + 10, y + 40, W * 0.133 - 16);
  });

  // achievement wall: twenty-four
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText(`Achievements — ${save.achievements.length} of 24`, W * 0.09, H * 0.845);
  ACHIEVEMENTS.forEach((name, i) => {
    const x = W * 0.09 + (i % 8) * W * 0.107, y = H * 0.86 + Math.floor(i / 8) * 26;
    const got = save.achievements.includes(name);
    ctx.font = '600 11.5px system-ui, sans-serif';
    ctx.fillStyle = got ? '#ffd35e' : 'rgba(200,208,228,0.45)';
    ctx.fillText(`${got ? '★' : '☆'} ${name}`, x, y, W * 0.105);
  });
  void clamp;
}

export function paintHelp(ctx, W, H) {
  ctx.fillStyle = 'rgba(12,10,30,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 340, H / 2 - 252, 680, 504, 20, 'rgba(24,20,54,0.97)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 28px Georgia, serif';
  ctx.fillText('How to fly the Ember Isles', W / 2 - 300, H / 2 - 202);
  const rows = [
    ['W / S or Shift / Ctrl', 'throttle up / down'],
    ['← → or A / D', 'bank and turn (mouse steers too)'],
    ['↑ ↓', 'climb / descend'],
    ['Q / E', 'rudder — crab into a crosswind'],
    ['F', 'flaps — slower, steadier approaches'],
    ['G', 'landing gear up / down'],
    ['B', 'wheel brakes on the ground'],
    ['Space', 'drop mail · take the photo'],
    ['C or V', 'chase view ⇄ cockpit view'],
    ['P / Esc', 'pause · M mute · R restart sortie'],
    ['', ''],
    ['Rings & gates', 'fly through the gold ring, in order'],
    ['Drops & rescues', 'pass low and slow over the marker'],
    ['Landings', 'gear down, gentle sink, on the lit strip'],
    ['Watch', 'fuel, airframe, stall speed — and the sunset'],
  ];
  rows.forEach(([k, v], i) => {
    const y = H / 2 - 158 + i * 27;
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillStyle = '#ffd35e';
    ctx.fillText(k, W / 2 - 300, y);
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = '#eef2fa';
    ctx.fillText(v, W / 2 - 60, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,240,220,0.85)';
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillText('Press ? or Esc to close', W / 2, H / 2 + 226);
}

export function paintResults(ctx, W, H, result, t) {
  ctx.fillStyle = 'rgba(12,10,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 320, H / 2 - 220, 640, 440, 22, 'rgba(26,20,58,0.97)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 34px Georgia, serif';
  ctx.fillText(result.title, W / 2, H / 2 - 152);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#ffd9c0';
  ctx.fillText(result.subtitle, W / 2, H / 2 - 120);
  for (let i = 0; i < 3; i++) {
    const got = i < result.stars;
    const pop = got ? 1 + Math.max(0, Math.sin(Math.min(1, (t - result.at - i * 0.35)) * Math.PI)) * 0.25 : 1;
    ctx.save();
    ctx.translate(W / 2 + (i - 1) * 92, H / 2 - 52);
    ctx.scale(pop, pop);
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillStyle = got ? '#ffd35e' : 'rgba(200,208,228,0.35)';
    if (got) { ctx.shadowColor = '#ffb84d'; ctx.shadowBlur = 22; }
    ctx.fillText(got ? '★' : '☆', 0, 22);
    ctx.restore();
  }
  ctx.font = '600 16.5px system-ui, sans-serif';
  ctx.fillStyle = '#eef2fa';
  result.lines.forEach((line, i) => ctx.fillText(line, W / 2, H / 2 + 36 + i * 30));
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('Enter — next sortie · Esc — harbour office', W / 2, H / 2 + 36 + result.lines.length * 30 + 34);
}
