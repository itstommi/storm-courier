// The archipelago the courier flies over: islands with real heights, two short
// runways cut into plateaus, a village, a lighthouse, cliffs and sea. Every
// other module asks this file where the ground is and what stands on it.

// Deterministic pseudo-random from a seed, so the world is the same every run.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export const WORLD = {
  seaLevel: 0,
  ceiling: 620,
  sunAzimuth: -0.72, // radians, low in the west-northwest
  stormCenter: { x: 1500, z: -2600 },
};

export const ISLANDS = [
  { name: "Palm Cay", x: 0, z: -900, radius: 620, peak: 150, seed: 11, village: true },
  { name: "Kite Island", x: -1500, z: -2100, radius: 760, peak: 210, seed: 23, runway: true },
  { name: "Gull Rock", x: 1150, z: -1750, radius: 430, peak: 260, seed: 37, cliffs: true },
  { name: "Lantern Isle", x: 300, z: -3300, radius: 820, peak: 190, seed: 41, runway: true, lighthouse: true },
  { name: "Turtle Atoll", x: -950, z: -3600, radius: 560, peak: 80, seed: 53 },
  { name: "Ember Peak", x: 1750, z: -3600, radius: 700, peak: 330, seed: 67, cliffs: true },
  { name: "Home Strip", x: 0, z: 500, radius: 700, peak: 90, seed: 71, runway: true },
];

// Runways sit on flattened plateaus. heading is the direction of travel on
// final approach, length/width in metres, elevation is the plateau height.
export const RUNWAYS = [
  { island: "Home Strip", x: 0, z: 500, heading: Math.PI, length: 520, width: 46, elevation: 34 },
  { island: "Kite Island", x: -1500, z: -2100, heading: 0.5, length: 460, width: 42, elevation: 64 },
  { island: "Lantern Isle", x: 300, z: -3300, heading: -0.35, length: 430, width: 42, elevation: 58 },
];

function islandProfile(island, distanceRatio, angle) {
  // Smooth cone with lumpy shoulders; plateau islands flatten near the top.
  const lump = 0.78 + 0.22 * Math.sin(angle * 3 + island.seed) * Math.cos(angle * 5 - island.seed);
  const cone = Math.pow(Math.max(0, 1 - distanceRatio), 1.35);
  let height = island.peak * cone * lump;
  if (island.runway) {
    const plateau = island.name === "Home Strip" ? 34 : island.name === "Kite Island" ? 64 : 58;
    const blend = Math.min(1, Math.max(0, (0.42 - distanceRatio) / 0.2));
    height = height * (1 - blend) + plateau * blend;
  }
  return height;
}

export function terrainHeightAt(x, z) {
  let height = WORLD.seaLevel - 6; // seabed, so the shore reads as a shore
  for (const island of ISLANDS) {
    const dx = x - island.x;
    const dz = z - island.z;
    const distance = Math.hypot(dx, dz);
    if (distance < island.radius) {
      const angle = Math.atan2(dz, dx);
      height = Math.max(height, islandProfile(island, distance / island.radius, angle));
    }
  }
  return height;
}

export function runwayAt(x, z) {
  for (const runway of RUNWAYS) {
    const dx = x - runway.x;
    const dz = z - runway.z;
    const along = dx * Math.sin(runway.heading) - dz * Math.cos(runway.heading);
    const across = dx * Math.cos(runway.heading) + dz * Math.sin(runway.heading);
    if (Math.abs(along) <= runway.length / 2 && Math.abs(across) <= runway.width / 2) {
      return { runway, along, across };
    }
  }
  return null;
}

export function groundHeightAt(x, z) {
  const strip = runwayAt(x, z);
  if (strip) return strip.runway.elevation;
  return terrainHeightAt(x, z);
}

// Seeded decoration: palm trees, huts and rocks placed once at load.
export function buildIslandDecorations() {
  const decorations = [];
  for (const island of ISLANDS) {
    const random = seededRandom(island.seed * 977 + 13);
    const treeCount = island.cliffs ? 26 : 90;
    for (let i = 0; i < treeCount; i++) {
      const angle = random() * Math.PI * 2;
      const ratio = 0.25 + random() * 0.68;
      const x = island.x + Math.cos(angle) * island.radius * ratio;
      const z = island.z + Math.sin(angle) * island.radius * ratio;
      const y = terrainHeightAt(x, z);
      if (y > 4 && y < island.peak * 0.72 && !runwayAt(x, z)) {
        decorations.push({ kind: "palm", x, y, z, size: 13 + random() * 10, lean: random() * 0.5 - 0.25 });
      }
    }
    if (island.village) {
      for (let i = 0; i < 16; i++) {
        const angle = -0.6 + random() * 1.5;
        const ratio = 0.52 + random() * 0.3;
        const x = island.x + Math.cos(angle) * island.radius * ratio;
        const z = island.z + Math.sin(angle) * island.radius * ratio;
        const y = terrainHeightAt(x, z);
        if (y > 3) decorations.push({ kind: "hut", x, y, z, size: 16 + random() * 12, hue: random() });
      }
    }
    if (island.lighthouse) {
      const x = island.x + island.radius * 0.62;
      const z = island.z - island.radius * 0.3;
      decorations.push({ kind: "lighthouse", x, y: terrainHeightAt(x, z), z, size: 74 });
    }
    if (island.cliffs) {
      for (let i = 0; i < 14; i++) {
        const angle = random() * Math.PI * 2;
        const ratio = 0.55 + random() * 0.4;
        const x = island.x + Math.cos(angle) * island.radius * ratio;
        const z = island.z + Math.sin(angle) * island.radius * ratio;
        decorations.push({ kind: "rock", x, y: Math.max(0, terrainHeightAt(x, z)), z, size: 26 + random() * 44 });
      }
    }
  }
  return decorations;
}

// Clouds drift slowly east; the storm bank hangs over the northern islands.
export function buildCloudBank() {
  const random = seededRandom(4242);
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({
      x: -3200 + random() * 6400,
      y: 300 + random() * 240,
      z: 900 - random() * 5600,
      size: 180 + random() * 320,
      dark: 0,
    });
  }
  for (let i = 0; i < 30; i++) {
    clouds.push({
      x: WORLD.stormCenter.x - 1700 + random() * 3400,
      y: 260 + random() * 200,
      z: WORLD.stormCenter.z - 900 + random() * 1800,
      size: 260 + random() * 420,
      dark: 0.55 + random() * 0.45,
    });
  }
  return clouds;
}

export function stormIntensityAt(x, z) {
  const distance = Math.hypot(x - WORLD.stormCenter.x, z - WORLD.stormCenter.z);
  return Math.max(0, Math.min(1, 1 - distance / 2400));
}
