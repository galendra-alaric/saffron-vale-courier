// terrain-render.js — paints Saffron Vale. The still landscape (grass, fields,
// sea, river, roads, houses, trees) is pre-rendered once to an offscreen canvas;
// each frame adds living detail: water sparkle, cloud shadows, the turning
// windmill, the lighthouse beam, route dots, beacons and landmark labels.

import {
  WORLD_W, WORLD_H, LANDMARKS, ROADS, RIVER, RIVER_WIDTH, BRIDGES, LAKE,
  VOLCANO, FIELDS, coastX, seededRandom,
} from "./world-map.js";

function ellipse(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function strokePath(ctx, line, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(line[0][0], line[0][1]);
  for (let i = 1; i < line.length; i++) ctx.lineTo(line[i][0], line[i][1]);
  ctx.stroke();
}

// --- the still landscape, painted once --------------------------------------

export function createWorldCanvas(houses, trees, flowers) {
  const c = document.createElement("canvas");
  c.width = WORLD_W;
  c.height = WORLD_H;
  const ctx = c.getContext("2d");
  const rand = seededRandom(424242);

  // Grass base with soft meadow patches so no two fields of green match.
  const grass = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  grass.addColorStop(0, "#7fb069");
  grass.addColorStop(0.5, "#6aa84f");
  grass.addColorStop(1, "#588157");
  ctx.fillStyle = grass;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  const patchColours = ["rgba(163,196,106,0.35)", "rgba(88,129,87,0.30)", "rgba(190,214,140,0.28)", "rgba(74,110,66,0.25)"];
  for (let i = 0; i < 260; i++) {
    ellipse(ctx, rand() * WORLD_W, rand() * WORLD_H, 90 + rand() * 260, 60 + rand() * 160,
      patchColours[Math.floor(rand() * patchColours.length)]);
  }

  // Sunbaked desert in the south-east, with dune ridges.
  ctx.fillStyle = "#e6c98a";
  ctx.beginPath();
  ctx.moveTo(2720, 1180);
  ctx.bezierCurveTo(2920, 1300, 2780, 1560, 2860, 2200);
  ctx.lineTo(WORLD_W, WORLD_H);
  ctx.lineTo(WORLD_W, 1080);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(196,154,84,0.55)";
  ctx.lineWidth = 7;
  for (let i = 0; i < 26; i++) {
    const x = 2860 + rand() * 480, y = 1250 + rand() * 900;
    ctx.beginPath();
    ctx.arc(x, y, 60 + rand() * 90, Math.PI * 1.05, Math.PI * 1.75);
    ctx.stroke();
  }

  // Emberpeak: a broad rocky cone with warm seams and a glowing crater.
  for (let r = VOLCANO.r; r > 40; r -= 34) {
    const t = 1 - r / VOLCANO.r;
    ellipse(ctx, VOLCANO.x, VOLCANO.y + r * 0.12, r, r * 0.82,
      `rgb(${118 + t * 40},${96 + t * 18},${84 - t * 10})`);
  }
  ellipse(ctx, VOLCANO.x, VOLCANO.y - 18, 74, 52, "#5b4a42");
  ellipse(ctx, VOLCANO.x, VOLCANO.y - 18, 46, 32, "#e76f51");
  ellipse(ctx, VOLCANO.x, VOLCANO.y - 18, 24, 16, "#f4a259");
  ctx.strokeStyle = "rgba(231,111,81,0.8)";
  ctx.lineWidth = 9;
  for (const a of [0.7, 1.9, 3.4, 5.1]) {
    ctx.beginPath();
    ctx.moveTo(VOLCANO.x + Math.cos(a) * 40, VOLCANO.y + Math.sin(a) * 30);
    ctx.lineTo(VOLCANO.x + Math.cos(a) * 210, VOLCANO.y + Math.sin(a) * 170 + 40);
    ctx.stroke();
  }

  // Crop fields with striped rows; saffron terraces get stepped stone edges.
  for (const f of FIELDS) {
    const base = f.kind === "saffron" ? "#8e6cc8" : f.kind === "wheat" ? "#e9c46a" : "#a3c46a";
    const stripe = f.kind === "saffron" ? "#7b52b8" : f.kind === "wheat" ? "#d9a94e" : "#8fb457";
    ctx.fillStyle = base;
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.fillStyle = stripe;
    for (let x = f.x + 8; x < f.x + f.w - 6; x += 26) ctx.fillRect(x, f.y + 4, 11, f.h - 8);
    if (f.kind === "saffron") {
      ctx.fillStyle = "rgba(244,162,89,0.85)"; // saffron threads among the purple
      for (let i = 0; i < 130; i++) {
        ctx.beginPath();
        ctx.arc(f.x + rand() * f.w, f.y + rand() * f.h, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = "rgba(90,70,50,0.65)";
    ctx.lineWidth = 5;
    ctx.strokeRect(f.x, f.y, f.w, f.h);
  }

  // The western sea and its sandy shore.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let y = 0; y <= WORLD_H; y += 40) ctx.lineTo(coastX(y), y);
  ctx.lineTo(0, WORLD_H);
  ctx.closePath();
  const sea = ctx.createLinearGradient(0, 0, 520, 0);
  sea.addColorStop(0, "#1d6f8e");
  sea.addColorStop(0.75, "#2a9d8f");
  sea.addColorStop(1, "#7fd1c0");
  ctx.fillStyle = sea;
  ctx.fill();
  ctx.strokeStyle = "#eed9a4";
  ctx.lineWidth = 30;
  ctx.beginPath();
  for (let y = 0; y <= WORLD_H; y += 40) {
    const x = coastX(y) + 8;
    if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Mirror Lake.
  const lakeGrad = ctx.createRadialGradient(LAKE.x - 120, LAKE.y - 70, 60, LAKE.x, LAKE.y, LAKE.rx);
  lakeGrad.addColorStop(0, "#8fd8d2");
  lakeGrad.addColorStop(1, "#2a9d8f");
  ctx.fillStyle = lakeGrad;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#eed9a4";
  ctx.lineWidth = 16;
  ctx.stroke();

  // The river, banked in pale sand, bright in the middle.
  strokePath(ctx, RIVER, RIVER_WIDTH + 26, "#d9c08a");
  strokePath(ctx, RIVER, RIVER_WIDTH, "#3aa6a0");
  strokePath(ctx, RIVER, RIVER_WIDTH * 0.45, "rgba(150,225,215,0.75)");

  // Roads: dark edge, warm packed earth, pale centre dashes.
  for (const road of ROADS) strokePath(ctx, road, 62, "rgba(110,82,52,0.85)");
  for (const road of ROADS) strokePath(ctx, road, 50, "#d9b77c");
  ctx.setLineDash([26, 30]);
  for (const road of ROADS) strokePath(ctx, road, 6, "rgba(250,240,214,0.9)");
  ctx.setLineDash([]);

  // Town plazas where the roads meet.
  for (const l of LANDMARKS) ellipse(ctx, l.x, l.y, 86, 66, "rgba(226,201,150,0.9)");

  // Wooden bridges with rails where roads cross the river.
  for (const b of BRIDGES) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.fillStyle = "rgba(60,40,20,0.35)";
    ctx.fillRect(-86, -24, 172, 58);
    ctx.fillStyle = "#a9744f";
    ctx.fillRect(-88, -30, 176, 60);
    ctx.fillStyle = "#8a5a3b";
    for (let x = -84; x < 84; x += 18) ctx.fillRect(x, -30, 5, 60);
    ctx.fillStyle = "#6f4527";
    ctx.fillRect(-88, -36, 176, 8);
    ctx.fillRect(-88, 28, 176, 8);
    ctx.restore();
  }

  drawHarborDocks(ctx);
  drawMarketStalls(ctx, rand);
  drawCastleRuins(ctx);
  for (const h of houses) drawHouse(ctx, h);

  // Flowers, then trees back-to-front so canopies overlap naturally.
  for (const f of flowers) ellipse(ctx, f.x, f.y, f.r, f.r * 0.8, f.c);
  const sorted = [...trees].sort((a, b) => a.y - b.y);
  for (const t of sorted) drawTree(ctx, t);
  return c;
}

function drawHouse(ctx, h) {
  ellipse(ctx, h.x + 10, h.y + h.h * 0.52, h.w * 0.62, h.h * 0.3, "rgba(40,60,35,0.30)");
  ctx.fillStyle = h.wall;
  ctx.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  ctx.fillStyle = "rgba(120,90,60,0.5)";
  ctx.fillRect(h.x - h.w / 2, h.y + h.h / 2 - 9, h.w, 9);
  // Pitched roof seen from above: two slopes meeting at a bright ridge.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 9, h.y + 4);
  ctx.lineTo(h.x, h.y - h.h / 2 - 16);
  ctx.lineTo(h.x + h.w / 2 + 9, h.y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  ctx.beginPath();
  ctx.moveTo(h.x, h.y - h.h / 2 - 16);
  ctx.lineTo(h.x + h.w / 2 + 9, h.y + 4);
  ctx.lineTo(h.x, h.y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(70,40,25,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 9, h.y + 4);
  ctx.lineTo(h.x + h.w / 2 + 9, h.y + 4);
  ctx.stroke();
  // Door, warm windows, chimney.
  ctx.fillStyle = "#6f4527";
  ctx.fillRect(h.x - 8, h.y + h.h / 2 - 26, 16, 26);
  ctx.fillStyle = "#ffd97a";
  ctx.fillRect(h.x - h.w / 2 + 12, h.y + 12, 13, 13);
  ctx.fillRect(h.x + h.w / 2 - 25, h.y + 12, 13, 13);
  if (h.chimney) {
    ctx.fillStyle = "#9c6644";
    ctx.fillRect(h.x + h.w * 0.22, h.y - h.h * 0.34, 15, 20);
  }
}

function drawTree(ctx, t) {
  ellipse(ctx, t.x + 12, t.y + 14, t.r * 0.95, t.r * 0.42, "rgba(35,60,32,0.32)");
  ctx.fillStyle = "#6f4527";
  ctx.fillRect(t.x - 4, t.y, 8, 20);
  if (t.pine) {
    const greens = ["#2d6a4f", "#1b4332", "#40916c"];
    for (let i = 0; i < 3; i++) {
      const w = t.r * (1.15 - i * 0.28), top = t.y - t.r * (0.7 + i * 0.62);
      ctx.fillStyle = greens[i % 3];
      ctx.beginPath();
      ctx.moveTo(t.x - w, t.y + 8 - i * t.r * 0.5);
      ctx.lineTo(t.x, top);
      ctx.lineTo(t.x + w, t.y + 8 - i * t.r * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const greens = ["#2d6a4f", "#40916c", "#1b4332", "#35795a"];
    const base = greens[Math.floor(t.tone * greens.length)];
    ellipse(ctx, t.x, t.y - t.r * 0.55, t.r * 0.86, t.r * 0.76, base);
    ellipse(ctx, t.x - t.r * 0.36, t.y - t.r * 0.3, t.r * 0.54, t.r * 0.48, greens[(Math.floor(t.tone * 4) + 1) % 4]);
    ellipse(ctx, t.x + t.r * 0.34, t.y - t.r * 0.82, t.r * 0.5, t.r * 0.43, "rgba(82,183,136,0.85)");
    ellipse(ctx, t.x - t.r * 0.22, t.y - t.r * 0.92, t.r * 0.28, t.r * 0.21, "rgba(183,228,199,0.65)");
  }
}

function drawHarborDocks(ctx) {
  ctx.fillStyle = "#8a5a3b";
  for (const y of [1210, 1330, 1450]) ctx.fillRect(300, y, 260, 26);
  ctx.fillStyle = "#6f4527";
  for (const y of [1210, 1330, 1450]) for (let x = 310; x < 550; x += 34) ctx.fillRect(x, y, 6, 26);
  // Moored fishing boats with striped sails furled.
  for (const [x, y, c] of [[330, 1150, "#c8553d"], [290, 1390, "#457b9d"], [360, 1520, "#e0a458"]]) {
    ellipse(ctx, x, y + 8, 58, 20, "rgba(20,60,70,0.35)");
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - 56, y);
    ctx.quadraticCurveTo(x, y + 30, x + 56, y);
    ctx.quadraticCurveTo(x, y - 18, x - 56, y);
    ctx.fill();
    ctx.strokeStyle = "#5b3a24";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 74);
    ctx.stroke();
    ctx.fillStyle = "#f8f3e3";
    ctx.beginPath();
    ctx.moveTo(x, y - 72);
    ctx.lineTo(x + 40, y - 6);
    ctx.lineTo(x, y - 6);
    ctx.closePath();
    ctx.fill();
  }
}

function drawMarketStalls(ctx, rand) {
  const awnings = ["#c8553d", "#e9c46a", "#2a9d8f", "#7d5ba6", "#ee964b"];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const x = 1520 + Math.cos(a) * 128, y = 1120 + Math.sin(a) * 96;
    ellipse(ctx, x + 6, y + 18, 40, 14, "rgba(60,50,30,0.3)");
    ctx.fillStyle = "#8a5a3b";
    ctx.fillRect(x - 34, y - 4, 68, 26);
    ctx.fillStyle = awnings[i % awnings.length];
    ctx.beginPath();
    ctx.moveTo(x - 42, y - 2);
    ctx.lineTo(x, y - 38);
    ctx.lineTo(x + 42, y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let s = -30; s <= 30; s += 20) ctx.fillRect(x + s - 4, y - 26 + Math.abs(s) * 0.5, 8, 22);
    ctx.fillStyle = ["#e76f51", "#f4d35e", "#95d5b2"][i % 3];
    for (let g = 0; g < 5; g++) {
      ctx.beginPath();
      ctx.arc(x - 24 + g * 12, y + 8 + rand() * 6, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The fountain at the village heart.
  ellipse(ctx, 1520, 1120, 44, 34, "#8ecae6");
  ellipse(ctx, 1520, 1120, 30, 22, "#caf0f8");
  ellipse(ctx, 1520, 1112, 10, 14, "#eaf6fb");
}

function drawCastleRuins(ctx) {
  const stone = "#9a9186", dark = "#6e675e";
  ctx.fillStyle = "rgba(50,45,40,0.3)";
  ctx.fillRect(2560, 1010, 300, 210);
  ctx.fillStyle = stone;
  ctx.fillRect(2548, 1000, 300, 34);
  ctx.fillRect(2548, 1186, 190, 34);
  ctx.fillRect(2548, 1000, 34, 220);
  ctx.fillRect(2814, 1000, 34, 130);
  for (const [x, y, r] of [[2548, 1000, 46], [2848, 1000, 52], [2548, 1220, 42], [2700, 1100, 58]]) {
    ellipse(ctx, x, y + 10, r, r * 0.5, "rgba(50,45,40,0.3)");
    ctx.fillStyle = stone;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4a443c";
    ctx.beginPath();
    ctx.arc(x, y, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = stone;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillRect(x + Math.cos(a) * r * 0.86 - 7, y + Math.sin(a) * r * 0.86 - 7, 14, 14);
    }
  }
  // Ivy and rubble.
  ctx.fillStyle = "rgba(82,183,136,0.8)";
  for (const [x, y] of [[2600, 1020], [2830, 1080], [2680, 1190], [2560, 1140]]) {
    ellipse(ctx, x, y, 30, 18, "rgba(82,183,136,0.8)");
  }
}

// --- living detail, drawn each frame in world coordinates -------------------

export function drawWorldLayer(ctx, worldCanvas, cam, zoom, viewW, viewH, time) {
  const vw = viewW / zoom, vh = viewH / zoom;
  const sx = Math.max(0, cam.x - vw / 2 - 80), sy = Math.max(0, cam.y - vh / 2 - 80);
  const sw = Math.min(WORLD_W - sx, vw + 160), sh = Math.min(WORLD_H - sy, vh + 160);
  // Beyond the vale's edge: sea to the west shading into grass and sand,
  // so the world never ends in a hard blue band at the eastern volcano.
  const beyond = ctx.createLinearGradient(0, 0, WORLD_W, 0);
  beyond.addColorStop(0, "#1d6f8e");
  beyond.addColorStop(0.22, "#588157");
  beyond.addColorStop(0.8, "#6a8f5a");
  beyond.addColorStop(1, "#d9b77c");
  ctx.fillStyle = beyond;
  ctx.fillRect(cam.x - vw / 2 - 200, cam.y - vh / 2 - 200, vw + 400, vh + 400);
  ctx.drawImage(worldCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
  drawWaterSparkle(ctx, cam, vw, vh, time);
  drawCloudShadows(ctx, cam, vw, vh, time);
  drawWindmill(ctx, time);
  drawLighthouse(ctx, time);
}

function drawWaterSparkle(ctx, cam, vw, vh, time) {
  const rand = seededRandom(777);
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 130; i++) {
    const x = rand() * WORLD_W, y = rand() * WORLD_H;
    if (Math.abs(x - cam.x) > vw / 2 + 60 || Math.abs(y - cam.y) > vh / 2 + 60) continue;
    const phase = Math.sin(time * 2.2 + i * 1.7);
    if (phase < 0.25) continue;
    const w = 14 + phase * 16;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y - 5, x + w / 2, y);
    ctx.stroke();
  }
}

function drawCloudShadows(ctx, cam, vw, vh, time) {
  for (let i = 0; i < 7; i++) {
    const speed = 14 + i * 3;
    const x = ((i * 613 + time * speed) % (WORLD_W + 700)) - 350;
    const y = 240 + ((i * 379) % 1750) + Math.sin(time * 0.1 + i) * 30;
    if (Math.abs(x - cam.x) > vw / 2 + 340 || Math.abs(y - cam.y) > vh / 2 + 220) continue;
    ellipse(ctx, x, y, 300, 110, "rgba(38,64,52,0.13)");
    ellipse(ctx, x + 150, y + 34, 200, 80, "rgba(38,64,52,0.10)");
  }
}

function drawWindmill(ctx, time) {
  const x = 1740, y = 540;
  ellipse(ctx, x + 16, y + 44, 62, 22, "rgba(40,60,35,0.32)");
  ctx.fillStyle = "#f2ddba";
  ctx.beginPath();
  ctx.moveTo(x - 42, y + 48);
  ctx.lineTo(x - 24, y - 78);
  ctx.lineTo(x + 24, y - 78);
  ctx.lineTo(x + 42, y + 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#a63d40";
  ctx.beginPath();
  ctx.moveTo(x - 34, y - 74);
  ctx.lineTo(x, y - 122);
  ctx.lineTo(x + 34, y - 74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd97a";
  ctx.fillRect(x - 9, y - 34, 18, 22);
  ctx.fillStyle = "#6f4527";
  ctx.fillRect(x - 11, y + 14, 22, 34);
  // Four lattice sails turning slowly in the vale wind.
  ctx.save();
  ctx.translate(x, y - 86);
  ctx.rotate(time * 0.45);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.strokeStyle = "#7a5230";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -104);
    ctx.stroke();
    ctx.fillStyle = "rgba(248,243,227,0.92)";
    ctx.fillRect(4, -104, 34, 78);
    ctx.strokeStyle = "rgba(122,82,48,0.7)";
    ctx.lineWidth = 3;
    ctx.strokeRect(4, -104, 34, 78);
    ctx.restore();
  }
  ctx.restore();
  ellipse(ctx, x, y - 86, 11, 11, "#5b3a24");
}

function drawLighthouse(ctx, time) {
  const x = 470, y = 470;
  ellipse(ctx, x + 14, y + 52, 56, 20, "rgba(40,60,35,0.32)");
  // Striped tower.
  for (let i = 0; i < 5; i++) {
    const wTop = 30 - i * 2.4, wBot = 32 - i * 2.4;
    const yTop = y + 48 - (i + 1) * 34, yBot = y + 48 - i * 34;
    ctx.fillStyle = i % 2 ? "#f8f3e3" : "#c8553d";
    ctx.beginPath();
    ctx.moveTo(x - wBot, yBot);
    ctx.lineTo(x - wTop, yTop);
    ctx.lineTo(x + wTop, yTop);
    ctx.lineTo(x + wBot, yBot);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#33415c";
  ctx.fillRect(x - 24, y - 146, 48, 26);
  ellipse(ctx, x, y - 133, 13, 13, "#ffe9a3");
  ctx.fillStyle = "#c8553d";
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 146);
  ctx.lineTo(x, y - 182);
  ctx.lineTo(x + 30, y - 146);
  ctx.closePath();
  ctx.fill();
  // A slow sweeping beam, brightest after dark (alpha set by caller via time).
  const a = time * 0.35;
  const grad = ctx.createRadialGradient(x, y - 133, 10, x, y - 133, 430);
  grad.addColorStop(0, "rgba(255,233,163,0.34)");
  grad.addColorStop(1, "rgba(255,233,163,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y - 133);
  ctx.arc(x, y - 133, 430, a - 0.16, a + 0.16);
  ctx.closePath();
  ctx.fill();
}

// Dotted gold route from the courier to the current target, with a pulsing
// beacon pillar so the destination pulls the eye across the vale.
export function drawRouteAndBeacon(ctx, from, to, time, colour = "#ffd166") {
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(2, Math.floor(dist / 46));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * -26;
    const pulse = 9 + Math.sin(time * 5 - i * 0.9) * 2.6;
    ellipse(ctx, x, y, pulse + 3.5, pulse + 3.5, "rgba(90,55,10,0.75)");
    ellipse(ctx, x, y, pulse, pulse, colour);
  }
  // Beacon: rings on the ground, a pillar of light, a bobbing parcel marker.
  const ring = 54 + Math.sin(time * 3.2) * 12;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(to.x, to.y, ring, ring * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(to.x, to.y, ring * 0.66, ring * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
  const grad = ctx.createLinearGradient(to.x, to.y - 300, to.x, to.y);
  grad.addColorStop(0, "rgba(255,209,102,0)");
  grad.addColorStop(1, "rgba(255,209,102,0.5)");
  ctx.fillStyle = grad;
  ctx.fillRect(to.x - 17, to.y - 300, 34, 300);
  drawParcelMarker(ctx, to.x, to.y - 128 + Math.sin(time * 2.6) * 10);
}

export function drawParcelMarker(ctx, x, y) {
  ellipse(ctx, x, y + 26, 20, 7, "rgba(60,40,10,0.35)");
  ctx.fillStyle = "#e0a458";
  ctx.fillRect(x - 22, y - 18, 44, 36);
  ctx.fillStyle = "#c47f3a";
  ctx.fillRect(x - 22, y - 4, 44, 8);
  ctx.fillRect(x - 4, y - 18, 8, 36);
  ctx.strokeStyle = "#7a4a1e";
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 22, y - 18, 44, 36);
  ctx.fillStyle = "#c8553d";
  ctx.beginPath();
  ctx.moveTo(x, y - 34);
  ctx.lineTo(x + 15, y - 20);
  ctx.lineTo(x - 15, y - 20);
  ctx.closePath();
  ctx.fill();
}

// A golden feather collectible, gently spinning above its shadow.
export function drawFeather(ctx, x, y, time, seed = 0) {
  const bob = Math.sin(time * 2.4 + seed * 1.3) * 7;
  ellipse(ctx, x, y + 16, 17, 6, "rgba(60,50,20,0.3)");
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(time * 1.8 + seed) * 0.35);
  ctx.fillStyle = "#f4d35e";
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.quadraticCurveTo(-20, -6, -4, -30);
  ctx.quadraticCurveTo(16, -12, 6, 14);
  ctx.quadraticCurveTo(3, 20, 0, 22);
  ctx.fill();
  ctx.strokeStyle = "#b8860b";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.quadraticCurveTo(-2, 0, -4, -28);
  ctx.stroke();
  ctx.restore();
}

// Name plates over landmarks near the camera, so the world reads like a map
// come to life and the destination is never in doubt.
export function drawLandmarkLabels(ctx, cam, vw, vh, targetId) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const l of LANDMARKS) {
    if (Math.abs(l.x - cam.x) > vw / 2 + 240 || Math.abs(l.y - cam.y) > vh / 2 + 160) continue;
    // Tall structures get their name plate beside the tower, not above it,
    // so the label stays in frame when the landmark nears the screen edge.
    const lift = l.id === "lighthouse" ? -6 : l.id === "windmill" ? 196
      : l.id === "volcano" ? 30 : 118;
    const shiftX = l.id === "lighthouse" ? 210 : l.id === "volcano" ? -120 : 0;
    const y = l.y - lift;
    ctx.font = "bold 31px Georgia, serif";
    const w = ctx.measureText(l.name).width + 44;
    const isTarget = l.id === targetId;
    ctx.fillStyle = isTarget ? "rgba(146,84,10,0.92)" : "rgba(29,43,38,0.78)";
    ctx.beginPath();
    ctx.roundRect(l.x + shiftX - w / 2, y - 24, w, 48, 24);
    ctx.fill();
    ctx.strokeStyle = isTarget ? "#ffd166" : "rgba(255,255,255,0.5)";
    ctx.lineWidth = isTarget ? 4 : 2;
    ctx.stroke();
    ellipse(ctx, l.x + shiftX - w / 2 + 24, y, 8, 8, isTarget ? "#ffd166" : "#f4d35e");
    ctx.fillStyle = "#fff8e7";
    ctx.fillText(l.name, l.x + shiftX + 10, y + 1);
  }
}
