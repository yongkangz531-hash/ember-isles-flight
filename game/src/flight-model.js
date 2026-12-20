// flight-model.js — throttle, pitch, roll, rudder, flaps, gear, brakes,
// stall, gusts, fuel burn, damage and touchdown grading. One step function
// the game loop calls; all units are knots, metres and radians.

import { clamp } from './sky-painter.js';

export function newFlight(plane) {
  return {
    x: 0, z: 6, alt: 420, heading: 0, pitch: 0, roll: 0,
    speed: 118, vspeed: 0, throttle: 0.62, flaps: 0, gear: 0,
    fuel: plane.fuel, damage: 0, stalled: false, onGround: false,
    rudder: 0, brake: false, gust: 0,
  };
}

export function stepFlight(st, input, plane, phase, dt, t) {
  const storm = phase === 'storm';
  st.gust = storm ? Math.sin(t * 1.7) * 0.5 + Math.sin(t * 4.3) * 0.3 : Math.sin(t * 0.9) * 0.08;

  if (input.throttleUp) st.throttle = clamp(st.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) st.throttle = clamp(st.throttle - dt * 0.55, 0, 1);
  const pitchTarget = input.pitch * 0.42 + (st.stalled ? -0.30 : 0);
  st.pitch += (pitchTarget - st.pitch) * Math.min(1, dt * 3.2);
  const rollTarget = input.roll * 0.85 + st.gust * (storm ? 0.16 : 0.03);
  st.roll += (rollTarget - st.roll) * Math.min(1, dt * 3.6);
  st.rudder += ((input.rudder || 0) - st.rudder) * Math.min(1, dt * 5);

  const drag = 0.16 + st.flaps * 0.10 + st.gear * 0.08 + Math.abs(st.roll) * 0.10;
  const thrust = st.throttle * plane.accel * (st.fuel > 0 ? 1 : 0);
  const gravityAlong = -Math.sin(st.pitch) * 26;
  st.speed += (thrust - drag * st.speed * 0.22 + gravityAlong) * dt;
  st.speed = clamp(st.speed, 0, plane.topSpeed + 40);

  const stallSpeed = 62 - st.flaps * 14;
  st.stalled = st.speed < stallSpeed && !st.onGround;
  if (st.stalled) st.speed += dt * 9; // nose drops, speed returns

  const turnRate = Math.tan(clamp(st.roll, -1, 1)) * 0.42 * plane.turn * clamp(st.speed / 130, 0.4, 1.25);
  st.heading += (turnRate + st.rudder * 0.16) * dt;

  const lift = clamp((st.speed - stallSpeed) / 55, -0.6, 1.4);
  st.vspeed = (Math.sin(st.pitch) * st.speed * 0.16 * lift + st.gust * (storm ? 3.2 : 0.5)) * 2.2;
  if (st.onGround) st.vspeed = 0;
  st.alt += st.vspeed * dt * 3.1;

  const groundSpeed = st.speed * 0.514; // knots to m/s, world units are km-ish
  st.x += Math.sin(st.heading) * groundSpeed * dt * 0.016;
  st.z += -Math.cos(st.heading) * groundSpeed * dt * 0.016;

  st.fuel = Math.max(0, st.fuel - dt * (0.10 + st.throttle * 0.34));
  if (st.brake && st.onGround) st.speed = Math.max(0, st.speed - dt * 42);
  return st;
}

// Grade a touchdown: sink rate, speed, gear and alignment decide the words.
export function gradeTouchdown(st) {
  const sink = Math.abs(st.vspeed);
  if (st.gear < 0.9) return { grade: 'BELLY LANDING', stars: 0, damage: 34 };
  if (sink < 1.6 && st.speed < 96) return { grade: 'GREASED IT', stars: 3, damage: 0 };
  if (sink < 3.2 && st.speed < 118) return { grade: 'SMOOTH ARRIVAL', stars: 2, damage: 2 };
  if (sink < 5.5) return { grade: 'FIRM, BUT FINE', stars: 1, damage: 9 };
  return { grade: 'HARD ARRIVAL', stars: 0, damage: 26 };
}
