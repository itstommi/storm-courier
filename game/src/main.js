// Storm Courier — one evening, five deliveries, a storm coming in.
// This file owns the game state and the frame loop; physics, missions,
// rendering, input and sound each live in their own module.

import { createPlaneState, stepFlight, applyDroneStrike, serviceAtRunway, windAt } from "./flight-physics.js";
import { createInputState, readFlightInput, consumePress, clearPresses } from "./input-controls.js";
import {
  createMissionRound, updateMissions, createFallingPackage, stepPackage,
  judgePackageDrop, createDroneSwarm, dronePosition, currentJob,
} from "./missions.js";
import { buildIslandDecorations, buildCloudBank, groundHeightAt } from "./world-archipelago.js";
import { createCamera, drawScene } from "./render-scene.js";
import { drawAircraft } from "./render-aircraft.js";
import { drawHud } from "./render-hud.js";
import { createAudioEngine } from "./audio-engine.js";

const canvas = document.getElementById("flightCanvas");
const ctx = canvas.getContext("2d");
const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const input = createInputState(canvas);
const audio = createAudioEngine();
const decorations = buildIslandDecorations();
const clouds = buildCloudBank();
const drones = createDroneSwarm();

let state = freshState("title");
let lastTimestamp = performance.now();

function freshState(screen) {
  return {
    screen,
    plane: createPlaneState(),
    round: createMissionRound(),
    crate: null,
    decorations,
    clouds,
    drones,
    camMode: "chase",
    paused: false,
    time: 0,
    wind: { x: 0, z: 0, strength: 3, storm: 0 },
    stalled: false,
    droneCooldownUntil: 0,
  };
}

// Screenshot scenes: ?shot=cover|drop|landing|storm parks the plane in a
// representative moment of the round so the maker can photograph the game
// exactly as it renders. Normal play never takes this path.
function applyShotScene(name) {
  const plane = state.plane;
  state.screen = "flying";
  if (name === "cover") {
    Object.assign(plane, { x: 96, y: 202, z: -38, heading: -0.4, pitch: 0.05, roll: -0.46, speed: 57, throttle: 0.68, fuel: 86, hull: 100 });
    state.round.score = 300;
    state.round.elapsed = 41;
    state.round.message = "";
    state.round.messageUntil = 9999;
    state.time = 12.4;
  } else if (name === "drop") {
    Object.assign(plane, { x: 210, y: 205, z: -330, heading: 0.32, pitch: -0.04, roll: 0.3, speed: 49, throttle: 0.52, fuel: 71, hull: 93, packageLoaded: false });
    state.round.index = 1;
    state.round.score = 600;
    state.round.elapsed = 96;
    state.crate = { x: 300, y: 118, z: -560, vx: 8, vz: -14, vy: -11, landed: false };
    state.round.message = "CRATE AWAY — WATCH THE PARACHUTE";
    state.round.messageUntil = 9999;
    state.time = 40.2;
  } else if (name === "landing") {
    Object.assign(plane, { x: -1762, y: 124, z: -1668, heading: 0.42, pitch: -0.07, roll: 0.08, speed: 34, throttle: 0.3, fuel: 48, hull: 88 });
    state.round.index = 2;
    state.round.score = 1350;
    state.round.elapsed = 214;
    state.round.message = "";
    state.round.messageUntil = 9999;
    state.time = 77.8;
  } else if (name === "storm") {
    Object.assign(plane, { x: 560, y: 196, z: -2640, heading: -0.42, pitch: 0.03, roll: -0.38, speed: 61, throttle: 0.8, fuel: 34, hull: 72 });
    state.round.index = 4;
    state.round.score = 2450;
    state.round.elapsed = 402;
    state.round.message = "";
    state.round.messageUntil = 9999;
    state.time = 130.6;
  } else if (name === "cockpit") {
    Object.assign(plane, { x: -140, y: 250, z: -520, heading: 0.12, pitch: 0.02, roll: 0.18, speed: 58, throttle: 0.66, fuel: 79, hull: 100 });
    state.camMode = "cockpit";
    state.round.score = 150;
    state.time = 22.9;
  }
  state.wind = windAt(plane, state.time);
}

const shotName = new URLSearchParams(window.location.search).get("shot");
if (shotName) applyShotScene(shotName);

function restartRound() {
  const screen = "flying";
  state = freshState(screen);
}

function handleDiscreteKeys() {
  if (consumePress(input, "enter") || consumePress(input, "click")) {
    audio.ensureStarted();
    if (state.screen === "title") state.screen = "flying";
  }
  if (consumePress(input, "r")) {
    audio.ensureStarted();
    restartRound();
  }
  if (consumePress(input, "c")) {
    state.camMode = state.camMode === "chase" ? "cockpit" : "chase";
  }
  if (consumePress(input, "p") && state.screen === "flying") {
    state.paused = !state.paused;
  }
  if (consumePress(input, " ") && state.screen === "flying" && !state.paused) {
    dropPackageIfLoaded();
  }
}

function dropPackageIfLoaded() {
  const job = currentJob(state.round);
  if (!state.plane.packageLoaded || state.crate) return;
  state.crate = createFallingPackage(state.plane);
  state.plane.packageLoaded = false;
  if (job && job.kind === "drop") {
    state.round.message = "CRATE AWAY — WATCH THE PARACHUTE";
    state.round.messageUntil = state.time + 3;
  }
  audio.ensureStarted();
}

function checkDroneCollisions() {
  if (state.time < state.droneCooldownUntil || state.plane.crashed) return;
  for (const drone of drones) {
    const pos = dronePosition(drone, state.time);
    const distance = Math.hypot(state.plane.x - pos.x, state.plane.y - pos.y, state.plane.z - pos.z);
    if (distance < 26) {
      applyDroneStrike(state.plane);
      state.droneCooldownUntil = state.time + 2.5;
      state.round.message = "DRONE STRIKE — HULL DAMAGE!";
      state.round.messageUntil = state.time + 3;
      audio.thud(0.9);
      break;
    }
  }
}

function update(dt) {
  state.time += dt;
  handleDiscreteKeys();
  clearPresses(input);
  if (state.screen !== "flying" || state.paused) {
    audio.update(state.plane, false);
    return;
  }
  state.round.elapsed += dt;
  const flightInput = readFlightInput(input);
  const result = stepFlight(state.plane, flightInput, dt, state.time);
  state.wind = result.wind || windAt(state.plane, state.time);
  state.stalled = Boolean(result.stalled);

  if (result.event === "landing" || result.event === "field") {
    audio.thud(0.45);
    if (state.plane.landed && state.plane.speed < 16) serviceAtRunway(state.plane);
  } else if (result.event === "hard" || result.event === "rough") {
    audio.thud(result.event === "hard" ? 1 : 0.7);
    state.round.message = result.event === "hard" ? "HARD ARRIVAL — HULL TOOK A KNOCK" : "ROUGH TOUCHDOWN";
    state.round.messageUntil = state.time + 3;
  } else if (result.event === "takeoff") {
    state.round.message = "ROTATE — CLIMB AWAY";
    state.round.messageUntil = state.time + 2.4;
  }

  const missionEvent = updateMissions(state.round, state.plane, result.event, state.time);
  if (missionEvent === "ring" || missionEvent === "job-done" || missionEvent === "landed") {
    audio.chime();
    if (missionEvent === "landed") serviceAtRunway(state.plane);
  }

  if (state.crate) {
    const wasFalling = !state.crate.landed;
    stepPackage(state.crate, dt, groundHeightAt);
    if (wasFalling && state.crate.landed) {
      const verdict = judgePackageDrop(state.round, state.crate, state.time);
      if (verdict === "job-done") audio.chime();
      else audio.splash();
      state.crate = null;
      if (!state.plane.packageLoaded && currentJob(state.round)?.kind === "drop") {
        state.round.message = "RELOAD AT ANY STRIP, THEN DROP AGAIN";
        state.round.messageUntil = state.time + 4;
      }
    }
  }

  checkDroneCollisions();
  audio.update(state.plane, true);

  if (state.plane.crashed) {
    state.screen = "crashed";
    audio.thud(1.4);
  } else if (state.round.finished && state.plane.onGround) {
    state.screen = "finished";
    audio.chime();
  }
}

function render() {
  const camera = createCamera(state.plane, WIDTH, HEIGHT, state.camMode);
  drawScene(ctx, WIDTH, HEIGHT, state, camera);
  drawAircraft(ctx, WIDTH, HEIGHT, state);
  drawHud(ctx, WIDTH, HEIGHT, state, camera);
}

function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  if (!shotName) update(dt);
  else state.time += dt * 0.25; // gentle prop spin and light blink in shot scenes
  render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
