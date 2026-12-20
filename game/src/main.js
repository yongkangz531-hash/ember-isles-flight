// main.js — Ember Isles game loop and state machine: harbour office menu,
// eighteen courier sorties with chained objectives, chase and cockpit views,
// landings graded on touchdown, career stars, logbook and achievements saved
// to localStorage. Fully offline; every pixel and sound is generated in code.

import { ISLANDS, MISSIONS, AIRCRAFT, PHASES, islandById } from './world-data.js';
import { paintWorld, project, clamp, hash } from './sky-painter.js';
import { paintChasePlane, paintCockpit, paintWingman } from './aircraft-painter.js';
import { paintHud } from './hud-painter.js';
import { paintMenu, paintHangar, paintHelp, paintResults, missionCardRects } from './screens.js';
import { newFlight, stepFlight, gradeTouchdown } from './flight-model.js';
import { Synth } from './audio-synth.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let W = 1280, H = 720;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const SAVE_KEY = 'ember-isles-save-v1';
function freshSave() {
  return { stars: {}, logbook: [], achievements: [], aircraft: 0, paint: 0,
    stats: { rings: 0, drops: 0, rescues: 0, landings: 0, photos: 0, sorties: 0 } };
}
let save = freshSave();
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) save = { ...freshSave(), ...JSON.parse(raw) };
} catch (e) { /* private mode: fly without saving */ }
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
}

const synth = new Synth();
const keys = new Set();
let mouse = { x: 0, y: 0, active: false, down: false };

const game = {
  screen: 'menu', // menu | fly | hangar | help | results | paused
  prevScreen: 'menu',
  selected: 0, hover: -1,
  mission: null, missionIndex: 0,
  st: null, objectives: [], objIndex: 0, boats: [],
  elapsed: 0, time: 0, view: 'chase', toast: null, result: null,
  wingman: null, demo: null, stallBeep: 0, visitedThisFlight: new Set(),
};

function toast(text, secs = 2.6) {
  game.toast = { text, until: game.time + secs };
  statusEl.textContent = text;
}

function totalStars() { return Object.values(save.stars).reduce((a, b) => a + b, 0); }

function unlock(name) {
  if (!save.achievements.includes(name)) {
    save.achievements.push(name);
    toast(`★ Achievement — ${name}`, 3.2);
  }
}
function checkAchievements() {
  const s = save.stats, stars = totalStars();
  if (s.sorties >= 1) unlock('First Sortie');
  if (s.rings >= 1) unlock('Ring Threader');
  if (s.rings >= 10) unlock('Ten Rings');
  if (s.rings >= 50) unlock('Fifty Rings');
  if (s.drops >= 1) unlock('Mail Away');
  if (s.drops >= 10) unlock('Ten Drops');
  if (s.rescues >= 1) unlock('Rescue Mark');
  if (save.logbook.length >= 6) unlock('Half the Archipelago');
  if (save.logbook.length >= 12) { unlock('All Twelve Isles'); unlock('Full Logbook'); }
  if (stars >= 9) unlock('Nine Stars');
  if (stars >= 21) unlock('Twenty-One Stars');
  if (stars >= 36) unlock('Star Collector');
  if (stars >= 48) unlock('Career Courier');
  if (stars >= 54) unlock('Last Light Legend');
  persist();
}

// Build the chained objectives for a sortie along the route between isles.
function buildObjectives(mission, idx) {
  const from = islandById(mission.from), to = islandById(mission.to);
  const objs = [];
  const kindFor = { rings: 'ring', canyon: 'gate', storm: 'gate', night: 'ring',
    drop: 'drop', rescue: 'rescue', photo: 'photo', formation: 'formation', land: 'ring' }[mission.type];
  for (let i = 0; i < mission.gates; i++) {
    const u = (i + 1) / (mission.gates + (mission.type === 'land' ? 0.4 : 1));
    const bend = Math.sin(u * Math.PI) * (hash(idx * 7 + i * 3) - 0.5) * 5;
    const dx = to.x - from.x, dz = to.z - from.z;
    const len = Math.hypot(dx, dz) || 1;
    const px = -dz / len, pz = dx / len;
    const altBase = mission.type === 'canyon' ? 240 : mission.type === 'rescue' || mission.type === 'drop' ? 190 : 430;
    objs.push({
      kind: kindFor,
      x: from.x + dx * u + px * bend + (hash(i * 13 + idx) - 0.5) * 1.6,
      z: from.z + dz * u + pz * bend + (hash(i * 17 + idx) - 0.5) * 1.6,
      alt: altBase + Math.sin(i * 1.7 + idx) * 90,
      done: false,
      short: { ring: 'RING', gate: 'GATE', drop: 'DROP ZONE', rescue: 'RESCUE', photo: 'PHOTO', formation: 'WINGMAN' }[kindFor],
      label: '',
    });
  }
  if (mission.type === 'land' || mission.type === 'night') {
    objs.push({ kind: 'land', x: to.x, z: to.z, alt: 40, done: false, short: 'RUNWAY',
      label: `Land at ${to.name} — gear down, gentle sink` });
  }
  objs.forEach((o, i) => {
    if (!o.label) {
      const verb = { ring: 'Thread the gold ring', gate: 'Through the gate', drop: 'Drop mail — Space, low over the barge',
        rescue: 'Mark the boat — low and slow', photo: 'Frame the landmark — Space', formation: 'Hold formation on your wingman' }[o.kind];
      o.label = `${verb}  (${i + 1}/${objs.length})`;
    }
  });
  return objs;
}

function startMission(idx) {
  const mission = MISSIONS[idx];
  game.mission = mission;
  game.missionIndex = idx;
  game.selected = idx;
  const plane = AIRCRAFT[save.aircraft];
  const st = newFlight(plane);
  const from = islandById(mission.from), to = islandById(mission.to);
  const first = buildObjectives(mission, idx);
  game.objectives = first;
  game.objIndex = 0;
  const target = first[0] || to;
  const heading = Math.atan2(target.x - from.x, -(target.z - from.z));
  st.x = from.x - Math.sin(heading) * 3.2;
  st.z = from.z + Math.cos(heading) * 3.2;
  st.heading = heading;
  st.alt = mission.type === 'rescue' || mission.type === 'drop' ? 300 : 460;
  st.speed = 126;
  st.phase = mission.phase;
  st.phaseLabel = PHASES[mission.phase].label;
  st.objIndex = 0;
  game.st = st;
  game.boats = game.objectives
    .filter((o) => o.kind === 'rescue' || o.kind === 'drop')
    .map((o) => ({ x: o.x, z: o.z }));
  if (mission.type === 'formation') {
    game.wingman = { x: st.x + Math.sin(heading) * 1.6, z: st.z - Math.cos(heading) * 1.6, alt: st.alt + 12, bank: 0 };
  } else game.wingman = null;
  game.elapsed = 0;
  game.view = 'chase';
  game.screen = 'fly';
  game.visitedThisFlight = new Set([mission.from]);
  save.stats.sorties += 1;
  synth.ensure(); synth.radio();
  toast(`${mission.name} — ${mission.brief}`, 3.6);
  checkAchievements();
}

function currentObjective() {
  return game.objectives[game.objIndex] || null;
}

function completeObjective(obj) {
  obj.done = true;
  game.objIndex += 1;
  game.st.objIndex = game.objIndex;
  if (obj.kind === 'ring' || obj.kind === 'gate') { save.stats.rings += 1; synth.chime(); toast('Ring threaded ✓'); }
  if (obj.kind === 'drop') { save.stats.drops += 1; synth.chime(); toast('Mail away — splashdown on target ✓'); }
  if (obj.kind === 'rescue') { save.stats.rescues += 1; unlock('Rescue Mark'); synth.radio(); toast('Rescue marked — boat crew waving ✓'); }
  if (obj.kind === 'photo') { save.stats.photos += 1; unlock('Photo Surveyor'); synth.click(); toast('Photograph taken ✓'); }
  if (obj.kind === 'formation') { unlock('Formation Wing'); synth.chime(); toast('Formation held ✓'); }
  if (game.mission.type === 'canyon') unlock('Canyon Runner');
  if (game.mission.type === 'storm') unlock('Storm Rider');
  if (game.mission.type === 'night') unlock('Night Owl');
  checkAchievements();
  if (game.objIndex >= game.objectives.length) finishMission(true);
}

function finishMission(success, reason = '') {
  const m = game.mission, st = game.st;
  let stars = 0;
  const lines = [];
  if (success) {
    stars = 1;
    if (game.elapsed <= m.par * 1.25) stars = 2;
    if (game.elapsed <= m.par && st.damage < 18) stars = 3;
    if (st.fuel > 55) unlock('Fuel Miser');
    lines.push(`Time ${Math.floor(game.elapsed / 60)}:${String(Math.floor(game.elapsed % 60)).padStart(2, '0')} · par ${Math.floor(m.par / 60)}:${String(m.par % 60).padStart(2, '0')}`);
    lines.push(`Fuel remaining ${Math.round(st.fuel)} · airframe ${Math.round(100 - st.damage)}%`);
    lines.push(`${islandById(m.from).name} → ${islandById(m.to).name} · ${PHASES[m.phase].label}`);
    if (!save.logbook.includes(m.to)) save.logbook.push(m.to);
    const prev = save.stars[game.missionIndex] || 0;
    if (stars > prev) save.stars[game.missionIndex] = stars;
    synth.fanfare();
  } else {
    lines.push(reason || 'The sortie ends early. The isles forgive; try again.');
    lines.push(`Objectives ${game.objIndex} of ${game.objectives.length} · airframe ${Math.round(100 - st.damage)}%`);
    synth.scrape();
  }
  checkAchievements();
  persist();
  game.result = {
    title: success ? 'Sortie Complete' : 'Sortie Ended',
    subtitle: m.name, stars, lines, at: game.time,
  };
  game.screen = 'results';
  synth.setFlight(0, 0, false);
}

function groundAltAt(x, z) {
  let g = 0, nearest = null;
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d < isl.r) {
      const h = isl.peak * 0.42 * (1 - (d / isl.r) ** 2) + 18;
      if (h > g) { g = h; nearest = isl; }
    }
  }
  return { alt: g, island: nearest };
}

function updateFlight(dt) {
  const st = game.st, plane = AIRCRAFT[save.aircraft];
  const input = {
    throttleUp: keys.has('KeyW') || keys.has('ShiftLeft') || keys.has('ShiftRight'),
    throttleDown: keys.has('KeyS') || keys.has('ControlLeft'),
    pitch: (keys.has('ArrowUp') ? 1 : 0) + (keys.has('ArrowDown') ? -1 : 0),
    roll: (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) + (keys.has('ArrowLeft') || keys.has('KeyA') ? -1 : 0),
    rudder: (keys.has('KeyE') ? 1 : 0) + (keys.has('KeyQ') ? -1 : 0),
  };
  if (mouse.active && !game.demo) {
    input.roll += clamp((mouse.x / W - 0.5) * 2.4, -1, 1);
    input.pitch += clamp((0.46 - mouse.y / H) * 2.2, -1, 1);
  }
  input.roll = clamp(input.roll, -1, 1);
  input.pitch = clamp(input.pitch, -1, 1);
  st.brake = keys.has('KeyB');
  stepFlight(st, input, plane, st.phase, dt, game.time);
  game.elapsed += dt;

  // logbook: overflying an isle counts as a visit
  for (const isl of ISLANDS) {
    if (Math.hypot(st.x - isl.x, st.z - isl.z) < isl.r + 0.8 && !game.visitedThisFlight.has(isl.id)) {
      game.visitedThisFlight.add(isl.id);
      if (!save.logbook.includes(isl.id)) {
        save.logbook.push(isl.id);
        toast(`Logbook — ${isl.name} (${save.logbook.length}/12 isles)`);
        checkAchievements();
      }
    }
  }

  // wingman flies the route ahead of the pilot
  if (game.wingman) {
    const obj = currentObjective();
    if (obj) {
      const dx = obj.x - game.wingman.x, dz = obj.z - game.wingman.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.05) {
        game.wingman.x += (dx / d) * dt * 0.55;
        game.wingman.z += (dz / d) * dt * 0.55;
      }
      game.wingman.alt += ((obj.alt + 14) - game.wingman.alt) * dt;
      game.wingman.bank = clamp(dx * 0.4, -0.5, 0.5);
    }
  }

  // objectives
  const obj = currentObjective();
  if (obj && obj.kind !== 'land') {
    const dist = Math.hypot(obj.x - st.x, obj.z - st.z);
    const altOk = Math.abs(st.alt - obj.alt) < 150;
    if ((obj.kind === 'ring' || obj.kind === 'gate') && dist < 0.62 && altOk) completeObjective(obj);
    else if (obj.kind === 'rescue' && dist < 0.85 && st.alt < 300 && st.speed < 135) completeObjective(obj);
    else if (obj.kind === 'formation' && game.wingman &&
      Math.hypot(game.wingman.x - st.x, game.wingman.z - st.z) < 1.15 && Math.abs(st.alt - game.wingman.alt) < 130) completeObjective(obj);
    else if (obj.kind === 'drop' && dist < 0.7 && st.alt < 240) completeObjective(obj);
  }

  // ground contact
  const ground = groundAltAt(st.x, st.z);
  if (st.alt <= ground.alt + 4 && st.vspeed <= 1) {
    if (!st.onGround) {
      const grade = gradeTouchdown(st);
      save.stats.landings += 1;
      st.damage = clamp(st.damage + grade.damage, 0, 100);
      synth.thump();
      if (grade.grade === 'GREASED IT') { unlock('Greased It'); unlock('Feather Touch'); }
      if (game.mission.phase === 'night') unlock('Moon Landing');
      const objNow = currentObjective();
      if (ground.island && objNow && objNow.kind === 'land' &&
          Math.hypot(st.x - objNow.x, st.z - objNow.z) < islandById(game.mission.to).r + 0.6 && grade.damage < 30) {
        toast(`${grade.grade} at ${ground.island.name} ✓`, 3.4);
        st.onGround = true;
        completeObjective(objNow);
        return;
      }
      if (!ground.island) {
        st.damage = clamp(st.damage + 22, 0, 100);
        toast('Ditched in the lagoon — the boat crew will fetch you', 3.4);
      } else {
        toast(`${grade.grade} — ${ground.island.name}`, 3);
      }
      checkAchievements();
    }
    st.onGround = true;
    st.alt = ground.alt + 4;
    if (st.throttle < 0.25) st.speed = Math.max(0, st.speed - dt * 26);
    if (st.speed > 88 && input.pitch > 0.4) { st.onGround = false; st.alt += 6; }
  } else if (st.alt > ground.alt + 26) {
    st.onGround = false;
  }

  if (st.damage >= 100) { finishMission(false, 'Airframe gave up. The rescue station sends its regards.'); return; }
  if (st.fuel <= 0 && st.onGround && st.speed < 4) { finishMission(false, 'Out of fuel on the strip. So close.'); return; }
  if (st.stalled && game.time - game.stallBeep > 0.9) { synth.stallWarn(); game.stallBeep = game.time; }
  synth.setFlight(st.throttle, st.speed, true);
}

function drawFlight() {
  const st = game.st, plane = AIRCRAFT[save.aircraft];
  st.objectives = game.objectives;
  st.objIndex = game.objIndex;
  st.boats = game.boats;
  st.time = game.time;
  const cam = paintWorld(ctx, st, W, H);
  st._cam = cam;
  if (game.wingman) {
    const p = project(cam, game.wingman.x, game.wingman.z, game.wingman.alt);
    if (p) paintWingman(ctx, p.sx, p.sy, clamp(p.scale * 0.09, 0.10, 0.85), game.wingman.bank, '#e8f0ee', '#1d6f77', game.time);
  }
  if (game.view === 'chase') {
    const s = clamp(Math.min(W, H) / 780, 0.62, 1.12);
    paintChasePlane(ctx, W / 2, H * 0.585, s, st, plane, game.time);
  } else {
    paintCockpit(ctx, W, H, st, plane, game.time);
  }
  paintHud(ctx, W, H, st, game.mission, currentObjective(), game.elapsed, game.toast, game.time, game.view === 'cockpit');
}

function drawMenuBackdrop() {
  // a slow dusk orbit behind the harbour office panels
  const st = {
    x: Math.sin(game.time * 0.02) * 9, z: 9 + Math.cos(game.time * 0.02) * 3,
    alt: 520, heading: -0.7 + Math.sin(game.time * 0.05) * 0.2,
    pitch: 0.02, roll: 0.08, phase: 'dusk', time: game.time,
    objectives: [], boats: [{ x: 3, z: 3 }], objIndex: 0,
  };
  paintWorld(ctx, st, W, H);
  ctx.fillStyle = 'rgba(16,12,38,0.42)';
  ctx.fillRect(0, 0, W, H);
}

function draw() {
  if (game.screen === 'menu') {
    drawMenuBackdrop();
    paintMenu(ctx, W, H, save, game.selected, game.hover, game.time);
  } else if (game.screen === 'hangar') {
    drawMenuBackdrop();
    paintHangar(ctx, W, H, save, game.time);
  } else if (game.screen === 'help') {
    drawMenuBackdrop();
    paintMenu(ctx, W, H, save, game.selected, -1, game.time);
    paintHelp(ctx, W, H);
  } else if (game.screen === 'fly' || game.screen === 'paused' || game.screen === 'results') {
    drawFlight();
    if (game.screen === 'paused') {
      ctx.fillStyle = 'rgba(12,10,30,0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9a8';
      ctx.font = '800 40px Georgia, serif';
      ctx.fillText('Paused — the sunset waits', W / 2, H / 2 - 10);
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillStyle = '#eef2fa';
      ctx.fillText('P resume · R restart sortie · Esc harbour office · ? controls', W / 2, H / 2 + 28);
    }
    if (game.screen === 'results' && game.result) paintResults(ctx, W, H, game.result, game.time);
  }
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  game.time += dt;
  if (game.screen === 'fly' && !game.demo) updateFlight(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---- input ---------------------------------------------------------------
window.addEventListener('keydown', (e) => {
  synth.ensure();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  const st = game.st;
  if (e.code === 'KeyM') { synth.muted = !synth.muted; toast(synth.muted ? 'Sound off' : 'Sound on'); }
  if (game.screen === 'menu') {
    if (e.code === 'ArrowDown') game.selected = Math.min(17, game.selected + 3);
    if (e.code === 'ArrowUp') game.selected = Math.max(0, game.selected - 3);
    if (e.code === 'ArrowRight') game.selected = Math.min(17, game.selected + 1);
    if (e.code === 'ArrowLeft') game.selected = Math.max(0, game.selected - 1);
    if (e.code === 'Enter') startMission(game.selected);
    if (e.code === 'KeyH') game.screen = 'hangar';
    if (e.code === 'KeyF') startMission(0);
    if (e.code === 'Slash' && e.shiftKey) game.screen = 'help';
  } else if (game.screen === 'hangar') {
    if (e.code === 'KeyH' || e.code === 'Escape') game.screen = 'menu';
    if (e.code === 'KeyP') { save.paint = (save.paint + 1) % 6; persist(); }
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (n >= 0 && totalStars() >= AIRCRAFT[n].stars) { save.aircraft = n; persist(); synth.click(); }
  } else if (game.screen === 'help') {
    if (e.code === 'Escape' || (e.code === 'Slash' && e.shiftKey)) game.screen = game.prevScreen === 'fly' ? 'paused' : 'menu';
  } else if (game.screen === 'fly' || game.screen === 'paused') {
    if (e.code === 'KeyP') game.screen = game.screen === 'fly' ? 'paused' : 'fly';
    if (e.code === 'Escape') { game.screen = 'menu'; synth.setFlight(0, 0, false); }
    if (e.code === 'KeyR') startMission(game.missionIndex);
    if (e.code === 'Slash' && e.shiftKey) { game.prevScreen = 'fly'; game.screen = 'help'; }
    if (game.screen === 'fly' && st) {
      if (e.code === 'KeyC' || e.code === 'KeyV') { game.view = game.view === 'chase' ? 'cockpit' : 'chase'; synth.click(); }
      if (e.code === 'KeyG') { st.gear = st.gear > 0.5 ? 0 : 1; toast(st.gear ? 'Gear down' : 'Gear up'); synth.click(); }
      if (e.code === 'KeyF') { st.flaps = st.flaps >= 1 ? 0 : st.flaps + 0.5; toast(`Flaps ${Math.round(st.flaps * 100)}%`); synth.click(); }
      if (e.code === 'Space') {
        const obj = currentObjective();
        if (obj && (obj.kind === 'drop' || obj.kind === 'photo')) {
          const dist = Math.hypot(obj.x - st.x, obj.z - st.z);
          if (dist < 1.6) completeObjective(obj);
          else toast(obj.kind === 'drop' ? 'Too far — get over the barge' : 'Too far — frame the landmark');
        }
      }
    }
  } else if (game.screen === 'results') {
    if (e.code === 'Enter') startMission(Math.min(17, game.missionIndex + (game.result.stars > 0 ? 1 : 0)));
    if (e.code === 'Escape') game.screen = 'menu';
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

canvas.addEventListener('pointermove', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
  if (game.screen === 'menu') {
    game.hover = -1;
    for (const card of missionCardRects(W, H)) {
      if (e.clientX >= card.x && e.clientX <= card.x + card.w && e.clientY >= card.y && e.clientY <= card.y + card.h) {
        game.hover = card.index;
        game.selected = card.index;
      }
    }
  }
});
canvas.addEventListener('pointerdown', (e) => {
  synth.ensure();
  mouse.down = true;
  if (game.screen === 'menu') {
    for (const card of missionCardRects(W, H)) {
      if (e.clientX >= card.x && e.clientX <= card.x + card.w && e.clientY >= card.y && e.clientY <= card.y + card.h) {
        startMission(card.index);
        return;
      }
    }
  }
});
canvas.addEventListener('pointerup', () => { mouse.down = false; });

// ---- demo scenes for screenshots (?shot=cover|cockpit|map|storm) ---------
function setupDemo(shot) {
  game.demo = shot;
  if (shot === 'map') {
    save = freshSave();
    save.stars = { 0: 3, 1: 2, 2: 3, 3: 2, 4: 1, 5: 2, 6: 3, 7: 2 };
    save.logbook = ['emberfall', 'lantern', 'saltspire', 'marrow', 'gullwing', 'copper'];
    game.selected = 6;
    game.hover = 6;
    game.screen = 'menu';
    game.time = 12;
    return;
  }
  const idx = { cover: 6, cockpit: 4, storm: 13 }[shot] ?? 0;
  startMission(idx);
  const st = game.st;
  game.time = 26;
  if (shot === 'cover') {
    // Banking through a gold ring toward Emberfall harbour at sunset.
    st.x = 5.7; st.z = 6.1; st.alt = 395;
    st.heading = Math.atan2(0 - 5.7, -(0 - 6.1)) - 0.08;
    st.roll = -0.34; st.pitch = 0.05; st.speed = 142; st.throttle = 0.82;
    st.gear = 0; st.flaps = 0; st.fuel = 78; st.damage = 4;
    game.objIndex = 3; st.objIndex = 3;
    game.objectives.forEach((o, i) => { o.done = i < 3; });
    const ring = game.objectives[3];
    ring.x = st.x + Math.sin(st.heading) * 2.6;
    ring.z = st.z - Math.cos(st.heading) * 2.6;
    ring.alt = 410;
    const ring2 = game.objectives[4];
    ring2.x = st.x + Math.sin(st.heading) * 5.2 + 0.8;
    ring2.z = st.z - Math.cos(st.heading) * 5.2;
    ring2.alt = 450;
    game.elapsed = 74;
    toast('Lantern festival fleet below — ring 4 of 8', 999);
  } else if (shot === 'cockpit') {
    game.view = 'cockpit';
    const vesper = islandById('vesper');
    st.x = vesper.x + 5.6; st.z = vesper.z + 4.3; st.alt = 310;
    st.heading = Math.atan2(vesper.x - st.x, -(vesper.z - st.z));
    st.roll = 0.10; st.pitch = -0.04; st.speed = 94; st.throttle = 0.44;
    st.gear = 1; st.flaps = 1; st.fuel = 46; st.damage = 0; st.vspeed = -1.8;
    game.objIndex = 2; st.objIndex = 2;
    game.objectives.forEach((o, i) => { o.done = i < 2; });
    const ringC = game.objectives[2];
    ringC.x = st.x + Math.sin(st.heading) * 3.1;
    ringC.z = st.z - Math.cos(st.heading) * 3.1;
    ringC.alt = 330;
    game.elapsed = 121;
    toast('Vesper beam in sight — gear down, flaps full', 999);
  } else if (shot === 'storm') {
    const brine = islandById('brine');
    st.x = brine.x + 3.4; st.z = brine.z - 3.8; st.alt = 265;
    st.heading = Math.atan2(brine.x - st.x, -(brine.z - st.z)) + 0.14;
    st.roll = 0.30; st.pitch = 0.03; st.speed = 118; st.throttle = 0.88;
    st.gear = 0; st.fuel = 61; st.damage = 12;
    game.objIndex = 1; st.objIndex = 1;
    game.objectives.forEach((o, i) => { o.done = i < 1; });
    const boatObj = game.objectives[1];
    boatObj.x = st.x + Math.sin(st.heading) * 3.0 + Math.cos(st.heading) * 1.5;
    boatObj.z = st.z - Math.cos(st.heading) * 3.0 + Math.sin(st.heading) * 1.5;
    boatObj.alt = 190;
    game.boats = [{ x: boatObj.x, z: boatObj.z }, { x: boatObj.x + 2.2, z: boatObj.z - 1.4 }];
    game.elapsed = 96;
    toast('Flare sighted in the squall — mark her low and slow', 999);
  }
  game.screen = 'fly';
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupDemo(shot);
requestAnimationFrame(frame);
