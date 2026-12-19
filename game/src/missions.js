// The evening's delivery round: five jobs, each asking for a different kind
// of flying — rings, a parachute drop, a short-strip landing, a low rescue
// pass and a final landing as the storm arrives.

import { RUNWAYS } from "./world-archipelago.js";

export function createMissionRound() {
  return {
    index: 0,
    score: 0,
    elapsed: 0,
    message: "",
    messageUntil: 0,
    finished: false,
    jobs: [
      {
        kind: "rings",
        title: "JOB 1 · RING RUN",
        brief: "Thread three sunset rings",
        rings: [
          { x: 0, y: 215, z: -260, radius: 34, done: false },
          { x: -260, y: 245, z: -760, radius: 32, done: false },
          { x: 240, y: 275, z: -1250, radius: 30, done: false },
        ],
      },
      {
        kind: "drop",
        title: "JOB 2 · PARACHUTE DROP",
        brief: "Drop the crate on the village (Space)",
        target: { x: 330, z: -620, radius: 95 },
      },
      {
        kind: "landing",
        title: "JOB 3 · SHORT STRIP",
        brief: "Land on Kite strip, take off again",
        runway: RUNWAYS[1],
        touchedDown: false,
      },
      {
        kind: "rescue",
        title: "JOB 4 · RESCUE PASS",
        brief: "Low through the raft ring, under 90 m",
        rings: [{ x: 820, y: 52, z: -2350, radius: 36, done: false }],
      },
      {
        kind: "storm-landing",
        title: "JOB 5 · STORM LANDING",
        brief: "Land at Lantern Isle in the crosswind",
        runway: RUNWAYS[2],
        touchedDown: false,
      },
    ],
  };
}

export function currentJob(round) {
  return round.jobs[round.index] || null;
}

// Where the guidance diamond should point for the current job.
export function jobTargetPoint(round) {
  const job = currentJob(round);
  if (!job) return null;
  if (job.kind === "rings" || job.kind === "rescue") {
    const ring = job.rings.find((r) => !r.done);
    return ring ? { x: ring.x, y: ring.y, z: ring.z, label: "RING" } : null;
  }
  if (job.kind === "drop") return { x: job.target.x, y: 40, z: job.target.z, label: "DROP ZONE" };
  return { x: job.runway.x, y: job.runway.elevation + 26, z: job.runway.z, label: job.runway.island.toUpperCase() };
}

function say(round, text, now) {
  round.message = text;
  round.messageUntil = now + 3.6;
}

function completeJob(round, points, text, now) {
  round.score += points;
  say(round, text, now);
  round.index += 1;
  if (round.index >= round.jobs.length) round.finished = true;
  return true;
}

// Returns a short event name when something scored, for sound and banners.
export function updateMissions(round, plane, flightEvent, now) {
  const job = currentJob(round);
  if (!job || plane.crashed) return null;

  if (job.kind === "rings" || job.kind === "rescue") {
    const ring = job.rings.find((r) => !r.done);
    if (ring) {
      const distance = Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
      if (distance < ring.radius) {
        if (job.kind === "rescue" && plane.y > 95) {
          say(round, "TOO HIGH — THE RAFT CREW NEEDS YOU LOW", now);
          return null;
        }
        ring.done = true;
        const left = job.rings.filter((r) => !r.done).length;
        if (left === 0) {
          completeJob(round, job.kind === "rescue" ? 500 : 450,
            job.kind === "rescue" ? "RESCUE KIT AWAY — THEY SEE YOU!" : "RING RUN CLEAN!", now);
          return "job-done";
        }
        round.score += 150;
        say(round, `RING! ${left} TO GO`, now);
        return "ring";
      }
    }
  }

  if (job.kind === "landing" || job.kind === "storm-landing") {
    const onStrip = plane.landed && Math.hypot(plane.x - job.runway.x, plane.z - job.runway.z) < job.runway.length * 0.62;
    if (onStrip && plane.speed < 16 && !job.touchedDown) {
      job.touchedDown = true;
      if (job.kind === "storm-landing") {
        completeJob(round, 800, "HOME SAFE. THE STORM CAN HAVE THE SKY NOW.", now);
        return "job-done";
      }
      round.score += 400;
      say(round, "DOWN SAFE — CREW IS REFUELLING. TAKE OFF WHEN READY", now);
      return "landed";
    }
    if (job.touchedDown && !plane.onGround && plane.y > job.runway.elevation + 60) {
      completeJob(round, 250, "AIRBORNE AGAIN — NEXT JOB ON THE BOARD", now);
      return "job-done";
    }
  }
  return null;
}

// A dropped crate falls with a parachute; where it lands decides the job.
export function createFallingPackage(plane) {
  return {
    x: plane.x, y: plane.y - 4, z: plane.z,
    vx: Math.sin(plane.heading) * plane.speed * 0.82,
    vz: -Math.cos(plane.heading) * plane.speed * 0.82,
    vy: -2,
    landed: false,
  };
}

export function stepPackage(crate, dt, groundHeightAt) {
  if (crate.landed) return;
  crate.vy = Math.max(crate.vy - 22 * dt, -11); // parachute terminal speed
  crate.vx *= 1 - dt * 0.34;
  crate.vz *= 1 - dt * 0.34;
  crate.x += crate.vx * dt;
  crate.z += crate.vz * dt;
  crate.y += crate.vy * dt;
  const ground = groundHeightAt(crate.x, crate.z);
  if (crate.y <= Math.max(ground, 0) + 1) {
    crate.y = Math.max(ground, 0) + 1;
    crate.landed = true;
  }
}

export function judgePackageDrop(round, crate, now) {
  const job = currentJob(round);
  if (!job || job.kind !== "drop") return null;
  const miss = Math.hypot(crate.x - job.target.x, crate.z - job.target.z);
  if (miss <= job.target.radius) {
    const bonus = Math.round(500 * (1 - miss / job.target.radius)) + 250;
    completeJob(round, bonus, miss < 30 ? "BULLSEYE — MEDICINE DELIVERED!" : "CRATE DOWN IN THE VILLAGE!", now);
    return "job-done";
  }
  say(round, "CRATE MISSED — LAND, RELOAD, TRY AGAIN", now);
  return "missed";
}

// Wild delivery drones wander the lanes; touching one hurts.
export function createDroneSwarm() {
  return [
    { cx: -420, cy: 255, cz: -1050, orbit: 130, phase: 0.4, speed: 0.5 },
    { cx: 520, cy: 300, cz: -1600, orbit: 170, phase: 2.1, speed: 0.42 },
    { cx: -900, cy: 230, cz: -2650, orbit: 150, phase: 4.0, speed: 0.55 },
    { cx: 700, cy: 210, cz: -2900, orbit: 190, phase: 1.2, speed: 0.38 },
    { cx: -150, cy: 320, cz: -3050, orbit: 140, phase: 5.3, speed: 0.6 },
  ];
}

export function dronePosition(drone, timeSeconds) {
  const angle = drone.phase + timeSeconds * drone.speed;
  return {
    x: drone.cx + Math.cos(angle) * drone.orbit,
    y: drone.cy + Math.sin(timeSeconds * 1.3 + drone.phase) * 14,
    z: drone.cz + Math.sin(angle) * drone.orbit,
  };
}
