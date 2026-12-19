// The courier plane itself: throttle, pitch, bank, stall, wind, fuel and
// damage. Flying well is rewarded — gentle hands keep speed, fuel and hull.

import { groundHeightAt, runwayAt, stormIntensityAt } from "./world-archipelago.js";

export const PLANE_LIMITS = {
  stallSpeed: 23,
  maxSpeed: 96,
  cruiseSpeed: 58,
  maxPitch: 0.62,
  maxRoll: 1.15,
};

export function createPlaneState() {
  return {
    x: 0, y: 210, z: 1150,
    heading: 0, pitch: 0.02, roll: 0,
    speed: 56, throttle: 0.62,
    verticalSpeed: 0,
    fuel: 100, hull: 100,
    onGround: false, crashed: false, landed: false,
    packageLoaded: true,
    gustPhase: 0,
  };
}

export function headingDegrees(plane) {
  return ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
}

export function windAt(plane, timeSeconds) {
  // A steady sea breeze that turns into a crosswind bully inside the storm.
  const storm = stormIntensityAt(plane.x, plane.z);
  const gust = Math.sin(timeSeconds * 0.9 + plane.gustPhase) * 0.5
    + Math.sin(timeSeconds * 2.7 + plane.gustPhase * 2) * 0.3;
  const strength = 3 + storm * 13 + Math.max(0, gust) * (2 + storm * 9);
  return { x: strength * 0.86, z: strength * 0.5, strength, storm };
}

// input: { pitch, roll, throttleDelta, brake } each roughly -1..1.
export function stepFlight(plane, input, dt, timeSeconds) {
  if (plane.crashed) return { event: null };
  const wind = windAt(plane, timeSeconds);
  plane.gustPhase += dt * 0.35;

  plane.throttle = clamp(plane.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  if (plane.fuel <= 0) plane.throttle = 0;

  const authority = clamp(plane.speed / 46, 0.25, 1.15); // controls answer at speed
  const targetRoll = input.roll * PLANE_LIMITS.maxRoll;
  plane.roll += (targetRoll - plane.roll) * Math.min(1, dt * 3.4);
  const targetPitch = input.pitch * PLANE_LIMITS.maxPitch;
  plane.pitch += (targetPitch - plane.pitch) * Math.min(1, dt * 2.6 * authority);

  const stalled = plane.speed < PLANE_LIMITS.stallSpeed && !plane.onGround;
  if (stalled) plane.pitch -= dt * 0.55; // the nose drops until speed returns

  // Turn comes from bank, tighter when slow, lazier when fast.
  const turnRate = Math.sin(plane.roll) * 0.62 * clamp(52 / Math.max(plane.speed, 20), 0.55, 1.5);
  plane.heading += turnRate * dt;

  // Energy: thrust pushes, drag and climbing bleed, diving pays back.
  const thrust = plane.throttle * 21;
  const drag = 0.0038 * plane.speed * plane.speed + Math.abs(plane.roll) * 2.4;
  const gravityAlongPath = -Math.sin(plane.pitch) * 17;
  plane.speed = clamp(plane.speed + (thrust - drag + gravityAlongPath) * dt, 0, PLANE_LIMITS.maxSpeed);

  const forwardX = Math.sin(plane.heading);
  const forwardZ = -Math.cos(plane.heading);
  const liftSink = stalled ? -13 : -1.6 * Math.cos(plane.roll);
  plane.verticalSpeed = Math.sin(plane.pitch) * plane.speed + liftSink
    + wind.storm * Math.sin(timeSeconds * 1.7) * 3.2;

  plane.x += (forwardX * plane.speed * Math.cos(plane.pitch) + wind.x * 0.55) * dt;
  plane.z += (forwardZ * plane.speed * Math.cos(plane.pitch) + wind.z * 0.55) * dt;
  plane.y += plane.verticalSpeed * dt;

  plane.fuel = Math.max(0, plane.fuel - dt * (0.07 + plane.throttle * 0.38));

  const ground = groundHeightAt(plane.x, plane.z);
  const strip = runwayAt(plane.x, plane.z);
  let event = null;

  if (plane.y <= ground + 2.2) {
    plane.y = ground + 2.2;
    if (!plane.onGround) {
      event = judgeTouchdown(plane, strip);
      if (event === "crash") {
        plane.crashed = true;
        plane.hull = Math.max(0, plane.hull - 70);
        return { event, wind };
      }
      if (event === "hard") plane.hull = Math.max(0, plane.hull - 18);
      if (event === "rough") plane.hull = Math.max(0, plane.hull - 7);
    }
    plane.onGround = true;
    plane.landed = Boolean(strip);
    plane.pitch += (0 - plane.pitch) * Math.min(1, dt * 5);
    plane.roll += (0 - plane.roll) * Math.min(1, dt * 5);
    const rollingDrag = input.brake ? 15 : strip ? 2.6 : 7.5;
    plane.speed = Math.max(0, plane.speed - rollingDrag * dt);
    if (plane.speed > 31 && input.pitch > 0.25) {
      plane.onGround = false; // rotate and lift off again
      plane.y += 3;
      event = event || "takeoff";
    }
  } else if (plane.y > ground + 9) {
    plane.onGround = false;
    plane.landed = false;
  }

  if (plane.hull <= 0) {
    plane.crashed = true;
    event = "crash";
  }
  return { event, wind, stalled };
}

function judgeTouchdown(plane, strip) {
  const sink = -plane.verticalSpeed;
  if (plane.speed > 62 || sink > 15 || Math.abs(plane.roll) > 0.85) return "crash";
  if (!strip && plane.speed > 34) return "crash"; // fields are not runways at speed
  if (sink > 9 || Math.abs(plane.roll) > 0.45) return "hard";
  if (sink > 5.5 || plane.speed > 46) return "rough";
  return strip ? "landing" : "field";
}

export function applyDroneStrike(plane) {
  plane.hull = Math.max(0, plane.hull - 14);
  plane.roll += plane.roll >= 0 ? 0.35 : -0.35;
  plane.speed = Math.max(24, plane.speed - 9);
  if (plane.hull <= 0) plane.crashed = true;
}

export function serviceAtRunway(plane) {
  // The island crew tops up fuel and patches the hull while you sit still.
  plane.fuel = Math.min(100, plane.fuel + 55);
  plane.hull = Math.min(100, plane.hull + 30);
  plane.packageLoaded = true;
}

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
