// world-map.js — the handcrafted geography of Saffron Vale: landmarks, roads,
// the river, fields, houses, trees and collectibles. Pure data + terrain queries;
// nothing here draws or moves. Every other module reads the world from this file.

export const WORLD_W = 3400;
export const WORLD_H = 2200;
// World units shown as metres in the HUD (the vale is roughly 1.5 km across).
export const METRES_PER_UNIT = 0.45;

// Deterministic seeded random so the vale is identical on every visit.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// The ten named places a courier's route can join. icon is drawn by the map code.
export const LANDMARKS = [
  { id: "lighthouse", name: "Lighthouse Point", x: 470, y: 470, icon: "lighthouse", blurb: "Keeper Bram watches the western sea." },
  { id: "harbor", name: "Harbor Town", x: 620, y: 1330, icon: "anchor", blurb: "Fishing boats, gulls and the morning market." },
  { id: "market", name: "Market Village", x: 1520, y: 1120, icon: "stall", blurb: "The courier post stands by the fountain." },
  { id: "windmill", name: "Windmill Hill", x: 1740, y: 540, icon: "windmill", blurb: "Miller Ana grinds saffron-dyed flour." },
  { id: "pine", name: "Pinewood Forest", x: 2400, y: 600, icon: "pine", blurb: "Tall pines, woodcutters and quiet paths." },
  { id: "volcano", name: "Emberpeak Volcano", x: 3060, y: 360, icon: "volcano", blurb: "Warm stones and a view over the whole vale." },
  { id: "ruins", name: "Castle Ruins", x: 2700, y: 1130, icon: "castle", blurb: "Old towers above the east road." },
  { id: "desert", name: "Sunbaked Road Inn", x: 3000, y: 1640, icon: "sun", blurb: "Last shade before the dunes." },
  { id: "lake", name: "Mirror Lake Dock", x: 2380, y: 1700, icon: "boat", blurb: "Rowboats wait on still, bright water." },
  { id: "terraces", name: "Saffron Terraces", x: 1420, y: 1740, icon: "flower", blurb: "Purple crocus rows on stepped fields." },
];

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id);
}

// Roads are polylines joining the landmarks; riding them is fast, cutting
// across country is slow, so choosing a route is the game's main decision.
export const ROADS = [
  [[620, 1330], [900, 1240], [1180, 1180], [1520, 1120]],                    // harbor -> market
  [[1520, 1120], [1180, 960], [880, 760], [640, 590], [470, 470]],          // market -> lighthouse
  [[620, 1330], [520, 1050], [470, 760], [470, 470]],                       // coast road
  [[1520, 1120], [1600, 860], [1680, 660], [1740, 540]],                    // market -> windmill
  [[1740, 540], [2050, 540], [2400, 600]],                                  // windmill -> pinewood
  [[2400, 600], [2580, 860], [2700, 1130]],                                 // pinewood -> ruins
  [[1520, 1120], [1900, 1100], [2280, 1110], [2700, 1130]],                 // east road
  [[2700, 1130], [2900, 1380], [3000, 1640]],                               // ruins -> desert inn
  [[3000, 1640], [2700, 1700], [2380, 1700]],                               // desert -> lake dock
  [[2380, 1700], [1960, 1780], [1420, 1740]],                               // lake -> terraces
  [[1420, 1740], [1460, 1440], [1520, 1120]],                               // terraces -> market
  [[1420, 1740], [1040, 1560], [620, 1330]],                                // terraces -> harbor
  [[2700, 1130], [2880, 760], [3060, 460]],                                 // ruins -> volcano path
  [[2400, 600], [2760, 470], [3060, 460]],                                  // pinewood -> volcano
];

// The river runs from the northern hills, past the market's east bridge,
// through the terraces and out to the western sea.
export const RIVER = [
  [2120, 60], [1980, 380], [1860, 700], [1780, 1020], [1700, 1300],
  [1420, 1520], [1080, 1700], [720, 1880], [380, 2060], [120, 2200],
];
export const RIVER_WIDTH = 74;

// Bridges sit where roads cross the river; on a bridge you stay dry and fast.
export const BRIDGES = [
  { x: 1796, y: 1104, angle: 0.03 },
  { x: 1448, y: 1442, angle: 1.35 },
  { x: 1052, y: 1632, angle: 0.62 },
];

export const LAKE = { x: 2380, y: 1830, rx: 430, ry: 240 };
export const VOLCANO = { x: 3080, y: 330, r: 300 };

// Stepped saffron terraces and wheat fields: rectangles with a crop colour.
// kind "saffron" rows are purple, "wheat" gold, "meadow" pale green.
export const FIELDS = [
  { x: 1120, y: 1560, w: 560, h: 120, kind: "saffron" },
  { x: 1080, y: 1700, w: 640, h: 120, kind: "saffron" },
  { x: 1160, y: 1840, w: 520, h: 110, kind: "wheat" },
  { x: 1240, y: 1320, w: 420, h: 150, kind: "wheat" },
  { x: 880, y: 880, w: 380, h: 170, kind: "meadow" },
  { x: 1860, y: 760, w: 400, h: 180, kind: "wheat" },
  { x: 1960, y: 1240, w: 430, h: 190, kind: "meadow" },
  { x: 760, y: 1560, w: 330, h: 150, kind: "meadow" },
  { x: 1980, y: 300, w: 360, h: 150, kind: "wheat" },
];

// Golden feathers reward leaving the road; viewpoints reward climbing.
export const FEATHERS = [
  [700, 700], [1050, 1080], [1330, 700], [1900, 420], [2220, 900],
  [2560, 760], [2920, 900], [2820, 1420], [2140, 1560], [1640, 1960],
  [900, 1780], [560, 1020],
].map(([x, y], i) => ({ id: i, x, y }));

export const VIEWPOINTS = [
  { id: "vp-lighthouse", name: "Lighthouse Gallery", x: 470, y: 470 },
  { id: "vp-windmill", name: "Windmill Crest", x: 1740, y: 540 },
  { id: "vp-emberpeak", name: "Emberpeak Rim", x: 3000, y: 470 },
  { id: "vp-ruins", name: "Ruins Tower", x: 2700, y: 1130 },
  { id: "vp-terraces", name: "Terrace Overlook", x: 1420, y: 1740 },
];

// --- geometry helpers -------------------------------------------------------

export function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function distanceToPolyline(px, py, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const d = distanceToSegment(px, py, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]);
    if (d < best) best = d;
  }
  return best;
}

export function nearestRoadDistance(x, y) {
  let best = Infinity;
  for (const road of ROADS) best = Math.min(best, distanceToPolyline(x, y, road));
  return best;
}

// The western coastline: sea lies left of this wavy line.
export function coastX(y) {
  return 330 + 90 * Math.sin(y / 340) + 46 * Math.sin(y / 137 + 1.7);
}

export function inLake(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}

export function onBridge(x, y) {
  return BRIDGES.some((b) => Math.hypot(x - b.x, y - b.y) < 78);
}

// What the ground under a point is. Movement speeds and swimming read this.
export function terrainAt(x, y) {
  if (onBridge(x, y)) return "bridge";
  if (x < coastX(y)) return "sea";
  if (inLake(x, y)) return "lake";
  if (distanceToPolyline(x, y, RIVER) < RIVER_WIDTH / 2) return "river";
  if (nearestRoadDistance(x, y) < 34) return "road";
  if (Math.hypot(x - VOLCANO.x, y - VOLCANO.y) < VOLCANO.r) return "rock";
  if (x > 2780 && y > 1240) return "sand";
  for (const f of FIELDS) {
    if (x > f.x && x < f.x + f.w && y > f.y && y < f.y + f.h) return "field";
  }
  if (x > 2050 && y < 950) return "forest";
  return "grass";
}

export function isWater(x, y) {
  const t = terrainAt(x, y);
  return t === "sea" || t === "lake" || t === "river";
}

// --- generated dressing: houses, trees, rocks, flowers ----------------------

const ROOF_COLOURS = ["#c8553d", "#d97b4f", "#a63d40", "#e0a458", "#7d5ba6", "#4f772d", "#bc6c25"];
const WALL_COLOURS = ["#f6ead2", "#f2ddba", "#eecfa8", "#f8f3e3", "#e9d8c3"];

function scatterHouses(rand, cx, cy, count, spread, size) {
  const houses = [];
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = 60 + rand() * spread;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.72;
    if (isWater(x, y) || nearestRoadDistance(x, y) < 62) continue;
    if (houses.some((h) => Math.hypot(h.x - x, h.y - y) < 105)) continue;
    houses.push({
      x, y,
      w: size * (0.8 + rand() * 0.55),
      h: size * (0.72 + rand() * 0.4),
      roof: ROOF_COLOURS[Math.floor(rand() * ROOF_COLOURS.length)],
      wall: WALL_COLOURS[Math.floor(rand() * WALL_COLOURS.length)],
      chimney: rand() < 0.6,
    });
  }
  return houses;
}

export function buildHouses() {
  const rand = seededRandom(20261224);
  return [
    ...scatterHouses(rand, 620, 1330, 26, 300, 92),   // harbor town, dense
    ...scatterHouses(rand, 1520, 1120, 22, 290, 88),  // market village
    ...scatterHouses(rand, 1420, 1740, 8, 300, 80),   // terrace farmhouses
    ...scatterHouses(rand, 2380, 1660, 7, 260, 76),   // lake cabins
    ...scatterHouses(rand, 3000, 1640, 6, 220, 84),   // desert inn yard
    ...scatterHouses(rand, 2400, 620, 6, 240, 78),    // pinewood cabins
    { x: 1640, y: 620, w: 84, h: 70, roof: "#a63d40", wall: "#f6ead2", chimney: true },
    { x: 560, y: 560, w: 78, h: 64, roof: "#4f772d", wall: "#f8f3e3", chimney: true },
  ];
}

export function buildTrees() {
  const rand = seededRandom(987654);
  const trees = [];
  const tryAdd = (x, y, pine) => {
    if (x < coastX(y) + 26 || inLake(x, y)) return;
    if (distanceToPolyline(x, y, RIVER) < 70) return;
    if (nearestRoadDistance(x, y) < 58) return;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 95)) return;
    if (Math.hypot(x - VOLCANO.x, y - VOLCANO.y) < 250) return;
    trees.push({ x, y, pine, r: 30 + rand() * 26, tone: rand() });
  };
  for (let i = 0; i < 520; i++) { // pinewood forest, north-east
    tryAdd(2050 + rand() * 950, 180 + rand() * 760, true);
  }
  for (let i = 0; i < 420; i++) { // scattered vale trees
    tryAdd(420 + rand() * 2900, 120 + rand() * 1960, rand() < 0.3);
  }
  for (let i = 0; i < 90; i++) { // riverbank willows
    const p = RIVER[Math.floor(rand() * (RIVER.length - 1))];
    tryAdd(p[0] + (rand() - 0.5) * 220, p[1] + (rand() - 0.5) * 220, false);
  }
  return trees;
}

export function buildFlowers() {
  const rand = seededRandom(13579);
  const flowers = [];
  const colours = ["#f4d35e", "#ee964b", "#e5989b", "#ffffff", "#b565d8"];
  for (let i = 0; i < 900; i++) {
    const x = 400 + rand() * 2900, y = 100 + rand() * 2000;
    if (isWater(x, y) || nearestRoadDistance(x, y) < 40) continue;
    flowers.push({ x, y, c: colours[Math.floor(rand() * colours.length)], r: 3 + rand() * 4 });
  }
  return flowers;
}
