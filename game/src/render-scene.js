// Chase-camera renderer: sunset sky, glittering sea, green islands with
// lit runways, glowing target rings, clouds, rain and the storm bank. All
// shapes are projected from the same 3D world the physics flies through.

import { ISLANDS, RUNWAYS, WORLD, terrainHeightAt, stormIntensityAt } from "./world-archipelago.js";
import { currentJob, dronePosition } from "./missions.js";

export function createCamera(plane, width, height, mode) {
  const back = mode === "cockpit" ? 2 : 30;
  const up = mode === "cockpit" ? 3.2 : 10.5;
  const heading = plane.heading;
  const pitch = plane.pitch * (mode === "cockpit" ? 0.9 : 0.55);
  const roll = plane.roll * (mode === "cockpit" ? 0.95 : 0.58);
  const forward = [
    Math.sin(heading) * Math.cos(pitch),
    Math.sin(pitch),
    -Math.cos(heading) * Math.cos(pitch),
  ];
  let right = [Math.cos(heading), 0, Math.sin(heading)];
  let upVector = cross(right, forward);
  right = add(scale(right, Math.cos(roll)), scale(upVector, -Math.sin(roll)));
  upVector = add(scale([Math.cos(heading), 0, Math.sin(heading)], Math.sin(roll)),
    scale(cross([Math.cos(heading), 0, Math.sin(heading)], forward), Math.cos(roll)));
  const eye = [
    plane.x - Math.sin(heading) * back,
    plane.y + up,
    plane.z + Math.cos(heading) * back,
  ];
  const focal = height * 0.92;
  return {
    eye, forward, right, up: upVector, heading, pitch, roll,
    project(x, y, z) {
      const d = [x - eye[0], y - eye[1], z - eye[2]];
      const depth = dot(d, forward);
      if (depth < 2) return null;
      return {
        x: width / 2 + (dot(d, right) / depth) * focal,
        y: height / 2 - (dot(d, upVector) / depth) * focal,
        scale: focal / depth,
        depth,
      };
    },
  };
}

export function drawScene(ctx, width, height, state, camera) {
  const { plane, time } = state;
  const storm = stormIntensityAt(plane.x, plane.z);
  drawSky(ctx, width, height, camera, storm, time);
  drawSea(ctx, width, height, state, camera, storm);
  drawClouds(ctx, state, camera, time);
  drawIslands(ctx, state, camera);
  drawRunways(ctx, state, camera, time);
  drawDecorations(ctx, state, camera, time);
  drawAircraftShadow(ctx, state, camera);
  drawJobMarkers(ctx, state, camera, time);
  drawDrones(ctx, state, camera, time);
  if (state.crate) drawFallingPackage(ctx, state.crate, camera);
  if (storm > 0.22) drawRain(ctx, width, height, storm, time);
  drawSpeedStreaks(ctx, width, height, state, time);
  drawWarmVignette(ctx, width, height, storm);
}

// Soft blob shadow under the courier so altitude reads at a glance and
// the plane sits in the world instead of floating over a backdrop.
function drawAircraftShadow(ctx, state, camera) {
  const { plane } = state;
  const groundY = Math.max(0, terrainHeightAt(plane.x, plane.z));
  const point = camera.project(plane.x, groundY + 1.5, plane.z);
  if (!point) return;
  const heightAbove = Math.max(0, plane.y - groundY);
  const fade = Math.max(0.08, 0.42 - heightAbove / 900);
  const radiusX = Math.max(14, point.scale * 34);
  ctx.beginPath();
  ctx.ellipse(point.x, point.y, radiusX, radiusX * 0.26, -camera.roll * 0.6, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(30, 16, 10, ${fade})`;
  ctx.fill();
}

// Wind streaks rushing past the frame edges: speed you can see in a
// still frame, kept away from the centre so the target stays readable.
function drawSpeedStreaks(ctx, width, height, state, time) {
  const speedFactor = Math.min(1, Math.max(0, (state.plane.speed - 34) / 42));
  if (speedFactor <= 0.05 || state.screen !== "flying") return;
  ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const seed = Math.sin(i * 127.1) * 43758.5453;
    const frac = seed - Math.floor(seed);
    const side = i % 2 === 0 ? -1 : 1;
    const lane = frac * 0.92 + 0.04;
    const travel = (time * (0.55 + frac * 0.5) + frac * 7) % 1;
    const x = width / 2 + side * (width * (0.3 + travel * 0.24));
    const y = height * lane + (lane - 0.5) * travel * height * 0.22;
    const len = (26 + frac * 70) * speedFactor * (0.4 + travel);
    ctx.strokeStyle = `rgba(255, 240, 214, ${0.16 * speedFactor * (1 - travel * 0.6)})`;
    ctx.lineWidth = 2 + frac * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * len, y + (lane - 0.5) * len * 0.35);
    ctx.stroke();
  }
}

// Warm sunset grade with darker corners, so the HUD and the ring pop
// against the scene in a small contact-sheet thumbnail.
function drawWarmVignette(ctx, width, height, storm) {
  const gradient = ctx.createRadialGradient(
    width / 2, height * 0.46, height * 0.34,
    width / 2, height * 0.52, height * 0.98,
  );
  gradient.addColorStop(0, "rgba(255, 170, 90, 0)");
  gradient.addColorStop(0.72, `rgba(74, 32, 24, ${0.1 + storm * 0.08})`);
  gradient.addColorStop(1, `rgba(26, 10, 18, ${0.34 + storm * 0.14})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function drawSky(ctx, width, height, camera, storm, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, mixColor("#241d4e", "#171a2e", storm));
  gradient.addColorStop(0.42, mixColor("#6e3564", "#2c2c44", storm));
  gradient.addColorStop(0.68, mixColor("#d95f43", "#4a4055", storm));
  gradient.addColorStop(0.82, mixColor("#ffb45e", "#6b5a5e", storm));
  gradient.addColorStop(1, mixColor("#ffd9a0", "#7d6a63", storm));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // The sun sits low where the world says it does; project it like anything else.
  const sunX = camera.eye[0] + Math.sin(WORLD.sunAzimuth) * 6000;
  const sunZ = camera.eye[2] - Math.cos(WORLD.sunAzimuth) * 6000;
  const sun = camera.project(sunX, 420, sunZ);
  if (sun) {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 260);
    glow.addColorStop(0, `rgba(255, 226, 160, ${0.95 - storm * 0.6})`);
    glow.addColorStop(0.25, `rgba(255, 170, 90, ${0.55 - storm * 0.35})`);
    glow.addColorStop(1, "rgba(255, 140, 70, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 280, sun.y - 280, 560, 560);
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2);
    ctx.fillStyle = mixColor("#ffe9b8", "#c9a184", storm);
    ctx.fill();
  }

  // Early stars up top, away from the sunset.
  ctx.fillStyle = "rgba(255, 244, 214, 0.75)";
  for (let i = 0; i < 70; i++) {
    const x = (i * 173.3) % width;
    const y = (i * 97.7) % (height * 0.34);
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.8 + i));
    ctx.globalAlpha = twinkle * (1 - storm * 0.7);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Lightning flickers inside the storm bank.
  if (storm > 0.45 && Math.sin(time * 7.3) * Math.sin(time * 3.1 + 2) > 0.965) {
    ctx.fillStyle = "rgba(255, 220, 180, 0.28)";
    ctx.fillRect(0, 0, width, height * 0.7);
  }
}

function drawSea(ctx, width, height, state, camera, storm) {
  const { plane, time } = state;
  // Horizon band: project a far point at sea level ahead, fill below it,
  // tilted by the camera roll so the sea stays glued to the world.
  const aheadX = plane.x + Math.sin(camera.heading) * 5200;
  const aheadZ = plane.z - Math.cos(camera.heading) * 5200;
  const horizon = camera.project(aheadX, 0, aheadZ);
  const horizonY = horizon ? horizon.y : height * 0.52;
  ctx.save();
  ctx.translate(width / 2, horizonY);
  ctx.rotate(-camera.roll);
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, mixColor("#35909e", "#263d52", storm));
  gradient.addColorStop(0.35, mixColor("#1a6a7e", "#183044", storm));
  gradient.addColorStop(1, mixColor("#0d3a56", "#0c1c2e", storm));
  ctx.fillStyle = gradient;
  ctx.fillRect(-width, 0, width * 2, height * 1.6);
  ctx.restore();

  // Sun glitter and wave flecks on a grid that scrolls under the plane.
  const gridStep = 130;
  const baseX = Math.round(plane.x / gridStep) * gridStep;
  const baseZ = Math.round(plane.z / gridStep) * gridStep;
  ctx.lineCap = "round";
  for (let gx = -9; gx <= 9; gx++) {
    for (let gz = -11; gz <= 3; gz++) {
      const seed = Math.sin((baseX + gx * gridStep) * 12.9898 + (baseZ + gz * gridStep) * 78.233) * 43758.5453;
      const jitter = seed - Math.floor(seed);
      const x = baseX + gx * gridStep + jitter * 70;
      const z = baseZ + gz * gridStep + jitter * 50;
      const point = camera.project(x, 0.6, z);
      if (!point || point.depth > 2600) continue;
      const shimmer = 0.25 + 0.55 * Math.abs(Math.sin(time * 1.6 + jitter * 20));
      const warm = Math.max(0, 1 - Math.abs(x - plane.x + 700) / 1400);
      ctx.strokeStyle = warm > 0.4
        ? `rgba(255, 190, 110, ${shimmer * warm})`
        : `rgba(190, 235, 240, ${shimmer * 0.5})`;
      ctx.lineWidth = Math.max(1, point.scale * 1.6);
      const len = point.scale * (7 + jitter * 9);
      ctx.beginPath();
      ctx.moveTo(point.x - len / 2, point.y);
      ctx.lineTo(point.x + len / 2, point.y);
      ctx.stroke();
    }
  }
}

function drawIslands(ctx, state, camera) {
  const polygons = [];
  const ratios = [1, 0.84, 0.68, 0.52, 0.38, 0.26, 0.15, 0.05];
  const segments = 44;
  for (const island of ISLANDS) {
    const centerDistance = Math.hypot(island.x - state.plane.x, island.z - state.plane.z);
    if (centerDistance > 4600) continue;
    const rings = ratios.map((ratio) => {
      const points = [];
      for (let i = 0; i < segments; i++) {
        const angle = (i / segments) * Math.PI * 2;
        const x = island.x + Math.cos(angle) * island.radius * ratio;
        const z = island.z + Math.sin(angle) * island.radius * ratio;
        const y = Math.max(-3, terrainHeightAt(x, z));
        points.push({ x, y, z, angle });
      }
      return points;
    });
    for (let r = 0; r < rings.length - 1; r++) {
      for (let i = 0; i < segments; i++) {
        const j = (i + 1) % segments;
        const quad = [rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]];
        const projected = quad.map((p) => camera.project(p.x, p.y, p.z));
        if (projected.some((p) => !p)) continue;
        const depth = projected.reduce((sum, p) => sum + p.depth, 0) / 4;
        const avgHeight = quad.reduce((sum, p) => sum + p.y, 0) / 4;
        // Per-quad hash variation so the terrain reads as broken ground,
        // not one flat green carpet.
        const hash = Math.sin(quad[0].x * 12.9898 + quad[0].z * 78.233) * 43758.5453;
        const variation = 0.8 + (hash - Math.floor(hash)) * 0.38;
        polygons.push({ projected, depth, color: islandColor(avgHeight, quad[0].angle, island, variation) });
      }
    }
  }
  polygons.sort((a, b) => b.depth - a.depth);
  for (const polygon of polygons) {
    ctx.beginPath();
    polygon.projected.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = polygon.color;
    ctx.fill();
    // Faint contour seams so slopes read as shaped ground, not carpet.
    ctx.strokeStyle = "rgba(34, 54, 28, 0.26)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  drawShorelineFoam(ctx, state, camera);
}

// White foam lapping each shoreline so islands sit in the sea instead
// of floating on it.
function drawShorelineFoam(ctx, state, camera) {
  for (const island of ISLANDS) {
    const centerDistance = Math.hypot(island.x - state.plane.x, island.z - state.plane.z);
    if (centerDistance > 3600) continue;
    const ahead = (island.x - state.plane.x) * Math.sin(state.plane.heading)
      - (island.z - state.plane.z) * Math.cos(state.plane.heading);
    if (ahead < -island.radius * 0.4) continue;
    for (const [ratio, alpha, widthScale] of [[1.015, 0.26, 3.2], [1.05, 0.1, 5]]) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 44; i++) {
        const angle = (i / 44) * Math.PI * 2;
        const point = camera.project(
          island.x + Math.cos(angle) * island.radius * ratio,
          0.8,
          island.z + Math.sin(angle) * island.radius * ratio,
        );
        if (!point) { started = false; continue; }
        if (!started) { ctx.moveTo(point.x, point.y); started = true; }
        else ctx.lineTo(point.x, point.y);
        ctx.lineWidth = Math.max(1, point.scale * widthScale);
      }
      ctx.strokeStyle = `rgba(255, 244, 220, ${alpha})`;
      ctx.stroke();
    }
  }
}

function islandColor(height, angle, island, variation = 1) {
  // Faces turned toward the sun catch the last warm light; per-quad
  // variation keeps the green terrain broken up, not a flat carpet.
  const sunFacing = (0.72 + 0.28 * Math.cos(angle - WORLD.sunAzimuth - Math.PI / 2)) * variation;
  let base;
  if (height < 5) base = [232, 201, 138];        // sand
  else if (height < 26) base = [92, 158, 92];    // shore grass
  else if (height < 95) base = [53, 120, 78];    // jungle
  else if (height < 175) base = [74, 116, 84];   // high green
  else base = [128, 106, 96];                    // rock
  if (island.cliffs && height > 60) base = [116, 94, 88];
  const warm = height > 40 ? 1.08 : 1;
  const [r, g, b] = base.map((v, i) => Math.min(255, Math.round(v * sunFacing * (i === 0 ? warm : 1))));
  return `rgb(${r},${g},${b})`;
}

function drawRunways(ctx, state, camera, time) {
  for (const runway of RUNWAYS) {
    const sin = Math.sin(runway.heading);
    const cos = Math.cos(runway.heading);
    const pointAt = (along, across, lift = 0.7) => camera.project(
      runway.x + sin * along + cos * across,
      runway.elevation + lift,
      runway.z - cos * along + sin * across,
    );
    const halfL = runway.length / 2;
    const halfW = runway.width / 2;
    const corners = [pointAt(-halfL, -halfW), pointAt(-halfL, halfW), pointAt(halfL, halfW), pointAt(halfL, -halfW)];
    if (corners.some((c) => !c)) continue;
    ctx.beginPath();
    corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
    ctx.closePath();
    ctx.fillStyle = "#33313e";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 240, 210, 0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Threshold bars and centreline dashes.
    ctx.fillStyle = "rgba(255, 248, 230, 0.92)";
    for (const endSign of [-1, 1]) {
      for (let bar = -2; bar <= 2; bar++) {
        const a = pointAt(endSign * (halfL - 26), bar * halfW * 0.34);
        const b = pointAt(endSign * (halfL - 6), bar * halfW * 0.34);
        if (!a || !b) continue;
        ctx.lineWidth = Math.max(1.5, a.scale * 3.4);
        ctx.strokeStyle = "rgba(255, 248, 230, 0.92)";
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    for (let dash = -halfL + 60; dash < halfL - 40; dash += 64) {
      const a = pointAt(dash, 0);
      const b = pointAt(dash + 30, 0);
      if (!a || !b) continue;
      ctx.lineWidth = Math.max(1.2, a.scale * 2.2);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    // Edge lights blink in sequence toward the threshold — a lit strip at dusk.
    for (let along = -halfL; along <= halfL; along += 52) {
      for (const side of [-1, 1]) {
        const light = pointAt(along, side * (halfW + 3), 1.6);
        if (!light) continue;
        const pulse = 0.55 + 0.45 * Math.sin(time * 4 - along * 0.02);
        ctx.beginPath();
        ctx.arc(light.x, light.y, Math.max(1.6, light.scale * 2.4), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 196, 92, ${pulse})`;
        ctx.fill();
      }
    }
    // Approach light gantry before the near threshold.
    for (let step = 1; step <= 4; step++) {
      const light = pointAt(-halfL - step * 42, 0, 2 + step);
      if (!light) continue;
      ctx.beginPath();
      ctx.arc(light.x, light.y, Math.min(7, Math.max(1.8, light.scale * 3)), 0, Math.PI * 2);
      ctx.fillStyle = Math.sin(time * 5 - step) > 0 ? "#fff3c4" : "#c98f4e";
      ctx.fill();
    }
  }
}

function drawDecorations(ctx, state, camera, time) {
  const items = [];
  for (const item of state.decorations) {
    const projected = camera.project(item.x, item.y, item.z);
    if (!projected || projected.depth > 2400) continue;
    items.push({ item, projected });
  }
  items.sort((a, b) => b.projected.depth - a.projected.depth);
  for (const { item, projected } of items) {
    const s = projected.scale;
    if (item.kind === "palm") drawPalm(ctx, projected.x, projected.y, item.size * s, item.lean);
    else if (item.kind === "hut") drawHut(ctx, projected.x, projected.y, item.size * s, item.hue);
    else if (item.kind === "rock") drawRock(ctx, projected.x, projected.y, item.size * s);
    else if (item.kind === "lighthouse") drawLighthouse(ctx, projected.x, projected.y, item.size * s, time);
  }
}

function drawPalm(ctx, x, y, size, lean) {
  if (size < 3) return;
  const topX = x + lean * size;
  const topY = y - size;
  ctx.strokeStyle = "#6b4a33";
  ctx.lineWidth = Math.max(1, size * 0.07);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * size * 0.3, y - size * 0.6, topX, topY);
  ctx.stroke();
  ctx.strokeStyle = "#2e7d4f";
  ctx.lineWidth = Math.max(1, size * 0.06);
  for (let frond = 0; frond < 6; frond++) {
    const angle = (frond / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(angle) * size * 0.55, topY - size * 0.28,
      topX + Math.cos(angle) * size * 0.8, topY + size * 0.12,
    );
    ctx.stroke();
  }
}

function drawHut(ctx, x, y, size, hue) {
  if (size < 4) return;
  const wallColors = ["#f2e3c2", "#e8b98a", "#d9e6dd", "#f0c9a8"];
  ctx.fillStyle = wallColors[Math.floor(hue * wallColors.length) % wallColors.length];
  ctx.fillRect(x - size * 0.5, y - size * 0.55, size, size * 0.55);
  ctx.beginPath();
  ctx.moveTo(x - size * 0.65, y - size * 0.55);
  ctx.lineTo(x, y - size * 1.05);
  ctx.lineTo(x + size * 0.65, y - size * 0.55);
  ctx.closePath();
  ctx.fillStyle = "#a8542f";
  ctx.fill();
  // Lit windows: the village is awake and waiting for the crate.
  ctx.fillStyle = "rgba(255, 205, 110, 0.95)";
  ctx.fillRect(x - size * 0.3, y - size * 0.42, size * 0.18, size * 0.2);
  ctx.fillRect(x + size * 0.14, y - size * 0.42, size * 0.18, size * 0.2);
}

function drawRock(ctx, x, y, size) {
  if (size < 4) return;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.6, y);
  ctx.lineTo(x - size * 0.25, y - size * 0.8);
  ctx.lineTo(x + size * 0.2, y - size);
  ctx.lineTo(x + size * 0.6, y - size * 0.35);
  ctx.lineTo(x + size * 0.55, y);
  ctx.closePath();
  ctx.fillStyle = "#6e5a54";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - size * 0.25, y - size * 0.8);
  ctx.lineTo(x + size * 0.2, y - size);
  ctx.lineTo(x + size * 0.1, y);
  ctx.lineTo(x - size * 0.3, y);
  ctx.closePath();
  ctx.fillStyle = "rgba(255, 180, 120, 0.35)";
  ctx.fill();
}

function drawLighthouse(ctx, x, y, size, time) {
  if (size < 6) return;
  const beamAngle = time * 0.7;
  const beamLength = size * 7;
  const gradient = ctx.createLinearGradient(x, y - size, x + Math.cos(beamAngle) * beamLength, y - size + Math.sin(beamAngle) * beamLength * 0.24);
  gradient.addColorStop(0, "rgba(255, 240, 190, 0.5)");
  gradient.addColorStop(1, "rgba(255, 240, 190, 0)");
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + Math.cos(beamAngle) * beamLength, y - size + Math.sin(beamAngle) * beamLength * 0.24 - size * 0.5);
  ctx.lineTo(x + Math.cos(beamAngle) * beamLength, y - size + Math.sin(beamAngle) * beamLength * 0.24 + size * 0.5);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();
  for (let band = 0; band < 4; band++) {
    ctx.fillStyle = band % 2 ? "#e8e2d4" : "#c94f38";
    const bandY = y - (band + 1) * size * 0.22;
    const bandW = size * (0.34 - band * 0.035);
    ctx.fillRect(x - bandW / 2, bandY, bandW, size * 0.22);
  }
  ctx.fillStyle = "#2e2a3a";
  ctx.fillRect(x - size * 0.16, y - size * 1.02, size * 0.32, size * 0.16);
  ctx.beginPath();
  ctx.arc(x, y - size * 0.94, size * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe9a8";
  ctx.fill();
}

function drawClouds(ctx, state, camera, time) {
  const items = [];
  for (const cloud of state.clouds) {
    const driftX = cloud.x + ((time * 6) % 800);
    const projected = camera.project(driftX, cloud.y, cloud.z);
    if (!projected || projected.depth > 5200) continue;
    items.push({ cloud, projected });
  }
  items.sort((a, b) => b.projected.depth - a.projected.depth);
  for (const { cloud, projected } of items) {
    const size = cloud.size * projected.scale * 0.44;
    if (size < 12 || size > 330 || projected.depth < 380) continue;
    drawCumulus(ctx, projected.x, projected.y, size, cloud);
  }
}

// One cloud as a single flat-bottomed cumulus silhouette with a warm
// lit top and a purple shaded base — not a stack of separate ellipses.
function drawCumulus(ctx, x, y, size, cloud) {
  const bumps = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const bumpHeight = Math.sin(t * Math.PI) * (0.55 + 0.3 * Math.sin(cloud.x + i * 2.1));
    bumps.push({ x: x + (t - 0.5) * size * 1.7, y: y - bumpHeight * size * 0.42 });
  }
  const baseY = y + size * 0.16;
  ctx.beginPath();
  ctx.moveTo(bumps[0].x, baseY);
  for (let i = 0; i < bumps.length - 1; i++) {
    const midX = (bumps[i].x + bumps[i + 1].x) / 2;
    const midY = (bumps[i].y + bumps[i + 1].y) / 2 - size * 0.09;
    ctx.quadraticCurveTo(bumps[i].x, bumps[i].y - size * 0.08, midX, midY);
  }
  ctx.quadraticCurveTo(bumps[6].x, bumps[6].y, bumps[6].x, baseY);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, y - size * 0.5, 0, baseY);
  gradient.addColorStop(0, mixColor("#ffe3c0", "#4a4055", cloud.dark));
  gradient.addColorStop(0.55, mixColor("#f7c8a0", "#3a3f55", cloud.dark));
  gradient.addColorStop(1, mixColor("#c97e7a", "#23263a", cloud.dark));
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Rim light along the lit top edge.
  ctx.beginPath();
  ctx.moveTo(bumps[0].x, bumps[0].y);
  for (let i = 0; i < bumps.length - 1; i++) {
    const midX = (bumps[i].x + bumps[i + 1].x) / 2;
    const midY = (bumps[i].y + bumps[i + 1].y) / 2 - size * 0.09;
    ctx.quadraticCurveTo(bumps[i].x, bumps[i].y - size * 0.08, midX, midY);
  }
  ctx.strokeStyle = cloud.dark > 0.5 ? "rgba(200, 180, 200, 0.45)" : "rgba(255, 226, 180, 0.8)";
  ctx.lineWidth = Math.max(1.4, size * 0.022);
  ctx.stroke();
}

function drawJobMarkers(ctx, state, camera, time) {
  const job = currentJob(state.round);
  if (!job) return;
  if (job.rings) {
    for (const ring of job.rings) {
      if (ring.done) continue;
      drawTargetRing(ctx, ring, camera, time, ring === job.rings.find((r) => !r.done));
    }
  }
  if (job.kind === "drop") {
    const target = job.target;
    const center = camera.project(target.x, terrainHeightAt(target.x, target.z) + 2, target.z);
    if (center) {
      const radiusPx = target.radius * center.scale;
      ctx.beginPath();
      ctx.ellipse(center.x, center.y, radiusPx, radiusPx * 0.36, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 214, 110, 0.95)";
      ctx.lineWidth = Math.max(2, center.scale * 3);
      ctx.setLineDash([14, 9]);
      ctx.stroke();
      ctx.setLineDash([]);
      drawBeaconColumn(ctx, target.x, target.z, camera, "#ffd66e");
    }
  }
  if (job.kind === "rescue") {
    // The raft under the rescue ring, with a flare burning.
    const raft = camera.project(820, 2, -2350);
    if (raft) {
      const s = raft.scale;
      ctx.fillStyle = "#e8641e";
      ctx.fillRect(raft.x - 16 * s, raft.y - 4 * s, 32 * s, 6 * s);
      ctx.beginPath();
      ctx.arc(raft.x, raft.y - 16 * s, Math.max(2, 5 * s), 0, Math.PI * 2);
      ctx.fillStyle = Math.sin(time * 6) > 0 ? "#ff4a6e" : "#ffd66e";
      ctx.fill();
    }
  }
}

function drawTargetRing(ctx, ring, camera, time, isNext) {
  const points = [];
  for (let i = 0; i <= 40; i++) {
    const angle = (i / 40) * Math.PI * 2;
    const point = camera.project(
      ring.x + Math.cos(angle) * ring.radius,
      ring.y + Math.sin(angle) * ring.radius,
      ring.z,
    );
    if (!point) return;
    points.push(point);
  }
  const pulse = 0.8 + 0.2 * Math.sin(time * 4);
  const traceRing = () => {
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
  };
  // Outer glow, amber body, white-hot core: the ring must read at a glance.
  traceRing();
  ctx.strokeStyle = isNext ? `rgba(255, 170, 90, ${0.4 * pulse})` : "rgba(160, 230, 220, 0.3)";
  ctx.lineWidth = Math.max(9, points[0].scale * 11);
  ctx.stroke();
  traceRing();
  ctx.strokeStyle = isNext ? `rgba(255, 214, 110, ${pulse})` : "rgba(160, 230, 220, 0.55)";
  ctx.lineWidth = Math.max(5, points[0].scale * 6);
  ctx.shadowColor = isNext ? "#ffb84d" : "transparent";
  ctx.shadowBlur = isNext ? 22 : 0;
  ctx.stroke();
  ctx.shadowBlur = 0;
  traceRing();
  ctx.strokeStyle = isNext ? "rgba(255, 248, 230, 0.95)" : "rgba(230, 245, 240, 0.7)";
  ctx.lineWidth = Math.max(2, points[0].scale * 2.2);
  ctx.stroke();
  // Beacon lights around the rim.
  if (isNext) {
    for (let i = 0; i < 8; i++) {
      const p = points[i * 5];
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2.4, p.scale * 3), 0, Math.PI * 2);
      ctx.fillStyle = Math.sin(time * 5 - i) > 0 ? "#fff3c4" : "#ffb84d";
      ctx.shadowColor = "#ffb84d";
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  // Chevrons on the ring show the way through.
  if (isNext) {
    const center = camera.project(ring.x, ring.y, ring.z);
    if (center) {
      ctx.fillStyle = `rgba(255, 230, 160, ${pulse})`;
      const s = Math.max(6, ring.radius * center.scale * 0.34);
      ctx.beginPath();
      ctx.moveTo(center.x - s, center.y - s * 0.6);
      ctx.lineTo(center.x, center.y);
      ctx.lineTo(center.x - s, center.y + s * 0.6);
      ctx.lineTo(center.x - s * 0.55, center.y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawBeaconColumn(ctx, x, z, camera, color) {
  const base = camera.project(x, 4, z);
  const top = camera.project(x, 340, z);
  if (!base || !top) return;
  const gradient = ctx.createLinearGradient(0, top.y, 0, base.y);
  gradient.addColorStop(0, "rgba(255, 214, 110, 0)");
  gradient.addColorStop(1, "rgba(255, 214, 110, 0.18)");
  ctx.fillStyle = gradient;
  const halfWidth = Math.max(3, base.scale * 7);
  ctx.fillRect(base.x - halfWidth, top.y, halfWidth * 2, base.y - top.y);
  ctx.fillStyle = color;
}

function drawDrones(ctx, state, camera, time) {
  for (const drone of state.drones) {
    const pos = dronePosition(drone, time);
    const point = camera.project(pos.x, pos.y, pos.z);
    if (!point || point.depth > 1600) continue;
    const s = point.scale;
    const body = Math.max(3, 9 * s);
    ctx.strokeStyle = "#23202e";
    ctx.lineWidth = Math.max(1.4, 2.4 * s);
    for (const [dx, dy] of [[-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]]) {
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(point.x + dx * body * 1.5, point.y + dy * body);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(point.x + dx * body * 1.5, point.y + dy * body - body * 0.18,
        body * 0.85, body * 0.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(210, 220, 235, 0.4)";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, body, body * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#3a3648";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(point.x, point.y + body * 0.3, Math.max(1.6, body * 0.3), 0, Math.PI * 2);
    ctx.fillStyle = Math.sin(time * 7 + drone.phase) > 0 ? "#ff4a3c" : "#7a2018";
    ctx.fill();
  }
}

function drawFallingPackage(ctx, crate, camera) {
  const point = camera.project(crate.x, crate.y, crate.z);
  if (!point) return;
  const s = Math.max(4, 13 * point.scale);
  if (!crate.landed) {
    ctx.beginPath();
    ctx.arc(point.x, point.y - s * 1.5, s * 1.25, Math.PI, 0);
    ctx.fillStyle = "#e8641e";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 240, 214, 0.8)";
    ctx.lineWidth = 1.4;
    for (const dx of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(point.x + dx * s * 1.2, point.y - s * 1.5);
      ctx.lineTo(point.x, point.y - s * 0.4);
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#b07a3e";
  ctx.fillRect(point.x - s * 0.55, point.y - s * 0.4, s * 1.1, s * 0.9);
  ctx.strokeStyle = "#7a4f22";
  ctx.strokeRect(point.x - s * 0.55, point.y - s * 0.4, s * 1.1, s * 0.9);
  ctx.beginPath();
  ctx.moveTo(point.x - s * 0.55, point.y + s * 0.05);
  ctx.lineTo(point.x + s * 0.55, point.y + s * 0.05);
  ctx.stroke();
}

function drawRain(ctx, width, height, storm, time) {
  ctx.strokeStyle = `rgba(200, 220, 240, ${0.16 + storm * 0.3})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = ((i * 137.5 + time * 900) % (width + 120)) - 60;
    const y = ((i * 211.3 + time * 1500) % (height + 60)) - 30;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 9, y + 26);
  }
  ctx.stroke();
}

// Small vector helpers for the camera basis.
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function scale(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }

export function mixColor(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
  const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}
