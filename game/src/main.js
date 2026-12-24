// main.js — Saffron Vale Courier's game loop and state. Ties the modules
// together: movement with weight, camera framing, quest interactions,
// mounting the scooter and boat, collectibles, weather, the day cycle,
// and the staged scenes used for the entry screenshots (?shot=cover etc.).

import {
  WORLD_W, WORLD_H, LANDMARKS, FEATHERS, VIEWPOINTS, buildHouses, buildTrees,
  buildFlowers, terrainAt, isWater, landmarkById,
} from "./world-map.js";
import {
  createWorldCanvas, drawWorldLayer, drawRouteAndBeacon, drawFeather,
  drawLandmarkLabels,
} from "./terrain-render.js";
import { drawCourier, drawVillager } from "./character.js";
import { drawScooter, drawBoat, surfaceSpeedFactor, baseSpeed } from "./vehicles.js";
import {
  QUESTS, createQuestState, currentQuest, questTarget, questBannerText,
  distanceMetres, advanceQuest,
} from "./quests.js";
import { createVillagers, updateVillagers } from "./npcs.js";
import { drawMinimap, drawWorldMap, revealFog, exploredPercent } from "./minimap.js";
import {
  drawTaskBanner, drawCompass, drawStats, drawInteractPrompt, drawToast,
  drawCelebration, drawTitleScreen, drawPauseScreen, drawEndingScreen,
  drawDayNight, drawRain, drawLanternGlows, clockLabel,
} from "./hud.js";
import { Input } from "./input.js";
import { ValeAudio } from "./audio.js";

const VIEW_W = 1280;
const VIEW_H = 720;
const canvas = document.getElementById("game");
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const input = new Input(canvas);
const audio = new ValeAudio();

const houses = buildHouses();
const trees = buildTrees();
const flowers = buildFlowers();
const worldCanvas = createWorldCanvas(houses, trees, flowers);

// --- game state ---------------------------------------------------------------

const game = {
  screen: "title", // title | play | map | pause | ending
  time: 0,
  dayT: 0.14, // mid-morning
  player: {
    x: 1520, y: 1215, vx: 0, vy: 0, facing: -Math.PI / 2,
    walk: 0, mode: "foot", stamina: 1, stepTimer: 0,
  },
  scooter: { x: 1592, y: 1252, facing: -2.4, wheelSpin: 0 },
  boat: { x: 2260, y: 1745, facing: 0.4, rowPhase: 0 },
  camera: { x: 1520, y: 1120, zoom: 0.66 },
  quest: createQuestState(),
  villagers: createVillagers(),
  feathersTaken: new Set(),
  viewpointsFound: new Set(),
  discovered: new Set(),
  waypoint: null,
  walkMarker: null,
  toast: "",
  toastUntil: 0,
  celebration: null, // {title, subtitle, until}
  confetti: [],
  rain: 0,
  rainTimer: 75,
  startedAt: 0,
  finishedAt: 0,
  mapRect: null,
  birds: [],
};

for (let i = 0; i < 9; i++) {
  game.birds.push({ x: Math.random() * WORLD_W, y: 200 + Math.random() * 1600, phase: Math.random() * 9, speed: 46 + Math.random() * 30 });
}
revealFog(game.discovered, game.player.x, game.player.y, 560);

function showToast(text, seconds = 3.6) {
  game.toast = text;
  game.toastUntil = game.time + seconds;
  statusEl.textContent = text;
}

function celebrate(title, subtitle) {
  game.celebration = { title, subtitle, until: game.time + 4.2 };
  const colours = ["#ffd166", "#e76f51", "#2a9d8f", "#f4d35e", "#b565d8", "#ffffff"];
  for (let i = 0; i < 90; i++) {
    game.confetti.push({
      x: VIEW_W / 2 + (Math.random() - 0.5) * 640,
      y: 150 - Math.random() * 130,
      vx: (Math.random() - 0.5) * 90,
      vy: 60 + Math.random() * 130,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 7,
      size: 9 + Math.random() * 10,
      colour: colours[i % colours.length],
    });
  }
}

// --- interactions -------------------------------------------------------------

function questInReach() {
  const target = questTarget(game.quest);
  if (!target) return null;
  const d = Math.hypot(target.x - game.player.x, target.y - game.player.y);
  return d < 135 ? target : null;
}

function currentPrompt() {
  const p = game.player;
  const target = questInReach();
  if (target) {
    const q = currentQuest(game.quest);
    return game.quest.phase === "pickup"
      ? `Pick up the ${q.parcel}`
      : `Deliver to ${q.receiver}`;
  }
  if (p.mode === "scooter") return "Hop off the scooter";
  if (p.mode === "boat") return "Step ashore";
  if (Math.hypot(game.scooter.x - p.x, game.scooter.y - p.y) < 105) return "Ride the scooter";
  if (Math.hypot(game.boat.x - p.x, game.boat.y - p.y) < 125) return "Board the rowboat";
  return null;
}

function interact() {
  const p = game.player;
  const target = questInReach();
  if (target) {
    const event = advanceQuest(game.quest);
    if (!event) return;
    if (event.type === "picked-up") {
      audio.pickupChime();
      showToast(`${event.message} Follow the gold route!`, 4.4);
    } else {
      audio.deliveryFanfare();
      celebrate(
        `Delivered!  +${event.quest.reward} coins`,
        `"${event.message}" — ${event.quest.receiver}`,
      );
      if (event.type === "finished") {
        game.finishedAt = game.time;
        setTimeout(() => { if (game.screen === "play") game.screen = "ending"; }, 2600);
      }
    }
    const next = questTarget(game.quest);
    statusEl.textContent = next
      ? questBannerText(game.quest, distanceMetres(p.x, p.y, next.x, next.y))
      : "All parcels delivered";
    return;
  }
  if (p.mode === "scooter") {
    p.mode = "foot";
    game.scooter.x = p.x - Math.cos(p.facing) * 34;
    game.scooter.y = p.y - Math.sin(p.facing) * 34 + 16;
    game.scooter.facing = p.facing;
    audio.uiClick();
    showToast("Scooter parked. Roads are where she shines.", 2.6);
    return;
  }
  if (p.mode === "boat") {
    // Step ashore toward the nearest dry ground.
    for (let r = 60; r <= 190; r += 26) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
        const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
        if (!isWater(x, y)) {
          game.boat.x = p.x; game.boat.y = p.y; game.boat.facing = p.facing;
          p.x = x; p.y = y; p.mode = "foot";
          audio.splash();
          return;
        }
      }
    }
    showToast("No shore in reach — row closer to land.", 2.6);
    return;
  }
  if (Math.hypot(game.scooter.x - p.x, game.scooter.y - p.y) < 105) {
    p.mode = "scooter";
    p.x = game.scooter.x; p.y = game.scooter.y; p.facing = game.scooter.facing;
    audio.uiClick();
    showToast("Scooter! Fast on roads, slow across fields.", 3);
    return;
  }
  if (Math.hypot(game.boat.x - p.x, game.boat.y - p.y) < 125) {
    p.mode = "boat";
    p.x = game.boat.x; p.y = game.boat.y; p.facing = game.boat.facing;
    audio.splash();
    showToast("Rowboat away! E steps ashore near land.", 3);
  }
}

// --- movement -----------------------------------------------------------------

function collideWithHouses(p) {
  for (const h of houses) {
    const hw = h.w / 2 + 16, hh = h.h / 2 + 12;
    const dx = p.x - h.x, dy = p.y - h.y;
    if (Math.abs(dx) < hw && Math.abs(dy) < hh) {
      if (hw - Math.abs(dx) < hh - Math.abs(dy)) p.x = h.x + Math.sign(dx || 1) * hw;
      else p.y = h.y + Math.sign(dy || 1) * hh;
    }
  }
}

function updatePlayer(dt) {
  const p = game.player;
  let intent = input.moveVector();
  if (intent) game.walkMarker = null;
  if (!intent && game.walkMarker) {
    const dx = game.walkMarker.x - p.x, dy = game.walkMarker.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) game.walkMarker = null;
    else intent = { x: dx / d, y: dy / d };
  }

  const terrain = terrainAt(p.x, p.y);
  const swimming = p.mode === "foot" && isWater(p.x, p.y);
  const effectiveMode = swimming ? "swim" : p.mode;

  let topSpeed = baseSpeed(effectiveMode) * surfaceSpeedFactor(effectiveMode, terrain);
  const sprinting = input.sprinting && p.mode === "foot" && !swimming && p.stamina > 0.02 && intent;
  if (sprinting) {
    topSpeed *= 1.55;
    p.stamina = Math.max(0, p.stamina - dt * 0.24);
  } else {
    p.stamina = Math.min(1, p.stamina + dt * 0.16);
  }

  // Acceleration with weight: the scooter leans into its speed, feet stop
  // quicker, and the boat glides.
  const accel = p.mode === "scooter" ? 2.1 : p.mode === "boat" ? 1.5 : 7;
  const targetVx = intent ? intent.x * topSpeed : 0;
  const targetVy = intent ? intent.y * topSpeed : 0;
  const blend = 1 - Math.exp(-accel * dt);
  p.vx += (targetVx - p.vx) * blend;
  p.vy += (targetVy - p.vy) * blend;

  const nextX = p.x + p.vx * dt;
  const nextY = p.y + p.vy * dt;
  const nextTerrain = terrainAt(nextX, nextY);
  const nextWater = nextTerrain === "sea" || nextTerrain === "lake" || nextTerrain === "river";
  if (p.mode === "scooter" && nextWater) {
    p.vx *= 0.25; p.vy *= 0.25;
    if (game.time > (game.waterWarnAt || 0)) {
      showToast("The scooter refuses to swim. Find a bridge!", 2.8);
      game.waterWarnAt = game.time + 5;
    }
  } else if (p.mode === "boat" && !nextWater) {
    p.vx *= 0.3; p.vy *= 0.3;
  } else {
    p.x = Math.max(46, Math.min(WORLD_W - 46, nextX));
    p.y = Math.max(46, Math.min(WORLD_H - 46, nextY));
  }
  if (p.mode !== "boat") collideWithHouses(p);
  // The crater itself is too hot to stand in; the rim viewpoint is the prize.
  const craterD = Math.hypot(p.x - 3080, p.y - 330);
  if (craterD < 118) {
    const push = (118 - craterD) / (craterD || 1);
    p.x += (p.x - 3080) * push;
    p.y += (p.y - 330) * push;
  }

  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 24) {
    const want = Math.atan2(p.vy, p.vx);
    let diff = want - p.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.facing += diff * Math.min(1, dt * (p.mode === "foot" ? 13 : 6));
    p.walk += dt * (speed / 95);
  }

  if (p.mode === "scooter") {
    game.scooter.x = p.x; game.scooter.y = p.y;
    game.scooter.facing = p.facing;
    game.scooter.wheelSpin += (speed * dt) / 17;
  }
  if (p.mode === "boat") {
    game.boat.x = p.x; game.boat.y = p.y;
    game.boat.facing = p.facing;
    game.boat.rowPhase += dt * (0.4 + speed / 130);
  }

  // Footsteps, splashes and the engine note follow the surface.
  p.stepTimer -= dt * (speed / 130);
  if (speed > 50 && p.stepTimer <= 0) {
    p.stepTimer = 1;
    if (swimming || p.mode === "boat") audio.splash();
    else if (p.mode === "foot") audio.footstep(terrain === "road");
  }
  audio.setScooterEngine(p.mode === "scooter" && game.screen === "play", Math.min(1, speed / 430));
  revealFog(game.discovered, p.x, p.y, 430);
  return { speed, swimming, terrain };
}

function updateCollectibles() {
  const p = game.player;
  for (const f of FEATHERS) {
    if (game.feathersTaken.has(f.id)) continue;
    if (Math.hypot(f.x - p.x, f.y - p.y) < 62) {
      game.feathersTaken.add(f.id);
      game.quest.coins += 15;
      audio.featherChime();
      showToast(`Golden feather ${game.feathersTaken.size}/12  ·  +15 coins`, 3.4);
    }
  }
  for (const v of VIEWPOINTS) {
    if (game.viewpointsFound.has(v.id)) continue;
    if (Math.hypot(v.x - p.x, v.y - p.y) < 120) {
      game.viewpointsFound.add(v.id);
      game.quest.coins += 25;
      audio.viewpointBell();
      revealFog(game.discovered, v.x, v.y, 900);
      showToast(`Viewpoint discovered — ${v.name}  ·  +25 coins`, 4.2);
    }
  }
  if (game.waypoint && Math.hypot(game.waypoint.x - p.x, game.waypoint.y - p.y) < 70) {
    game.waypoint = null;
    showToast("Waypoint reached.", 2.4);
  }
}

// --- camera -------------------------------------------------------------------

function updateCamera(dt) {
  const p = game.player;
  const target = questTarget(game.quest);
  let focusX = p.x + p.vx * 0.34;
  let focusY = p.y + p.vy * 0.34;
  if (target && game.screen === "play") {
    const dx = target.x - p.x, dy = target.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const bias = Math.min(150, d * 0.16);
    focusX += (dx / d) * bias;
    focusY += (dy / d) * bias;
  }
  if (game.screen === "title") {
    focusX = 1500 + Math.sin(game.time * 0.07) * 330;
    focusY = 1010 + Math.cos(game.time * 0.055) * 190;
  }
  const wantZoom = game.screen === "title" ? 0.6
    : p.mode === "scooter" && Math.hypot(p.vx, p.vy) > 240 ? 0.66
    : 0.78;
  const blend = 1 - Math.exp(-3.2 * dt);
  game.camera.x += (focusX - game.camera.x) * blend;
  game.camera.y += (focusY - game.camera.y) * blend;
  game.camera.zoom += (wantZoom - game.camera.zoom) * blend;
  const vw = VIEW_W / game.camera.zoom, vh = VIEW_H / game.camera.zoom;
  game.camera.x = Math.max(vw / 2 - 260, Math.min(WORLD_W - vw / 2 + 260, game.camera.x));
  game.camera.y = Math.max(vh / 2 - 200, Math.min(WORLD_H - vh / 2 + 200, game.camera.y));
}

function worldToScreen(x, y) {
  return {
    x: VIEW_W / 2 + (x - game.camera.x) * game.camera.zoom,
    y: VIEW_H / 2 + (y - game.camera.y) * game.camera.zoom,
  };
}
function screenToWorld(x, y) {
  return {
    x: game.camera.x + (x - VIEW_W / 2) / game.camera.zoom,
    y: game.camera.y + (y - VIEW_H / 2) / game.camera.zoom,
  };
}

// --- clicks: minimap / map waypoints, world walk-to marker --------------------

const MINIMAP_RECT = { x: VIEW_W - 270, y: 16, w: 252, h: 163 };

function handleClick(click) {
  audio.unlock();
  if (game.screen === "map" && game.mapRect) {
    const r = game.mapRect;
    if (click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h) {
      game.waypoint = {
        x: ((click.x - r.x) / r.w) * WORLD_W,
        y: ((click.y - r.y) / r.h) * WORLD_H,
      };
      audio.uiClick();
      showToast("Waypoint flag set. Follow the red flag on the minimap.", 3);
    }
    return;
  }
  if (game.screen !== "play") return;
  const m = MINIMAP_RECT;
  if (click.x >= m.x && click.x <= m.x + m.w && click.y >= m.y && click.y <= m.y + m.h) {
    game.waypoint = {
      x: ((click.x - m.x) / m.w) * WORLD_W,
      y: ((click.y - m.y) / m.h) * WORLD_H,
    };
    audio.uiClick();
    return;
  }
  game.walkMarker = screenToWorld(click.x, click.y);
}

// --- update -------------------------------------------------------------------

function update(dt) {
  game.time += dt;
  if (game.staged) {
    // Screenshot scenes hold their pose; only confetti and villagers breathe.
    for (const p of game.confetti) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    game.confetti = game.confetti.filter((p) => p.y < VIEW_H + 40);
    updateVillagers(game.villagers, dt, game.time, game.player, Math.random);
    return;
  }
  if (input.click) handleClick(input.click);
  if (input.justPressed("n")) {
    audio.unlock();
    showToast(audio.toggleMute() ? "Sound muted (N)" : "Sound on (N)", 2);
  }

  if (game.screen === "title") {
    if (input.justPressed("enter", " ")) {
      audio.unlock();
      game.screen = "play";
      game.startedAt = game.time;
      showToast("Postmistress Wren is waiting by the fountain — press E.", 4.6);
    }
    updateCamera(dt);
    updateVillagers(game.villagers, dt, game.time, game.player, Math.random);
    return;
  }
  if (game.screen === "ending") {
    if (input.justPressed("enter", " ")) {
      game.screen = "play";
      showToast("Free roam — feathers and viewpoints still await.", 4);
    }
    return;
  }
  if (input.justPressed("p", "escape")) {
    game.screen = game.screen === "pause" ? "play" : "pause";
    audio.uiClick();
  }
  if (game.screen === "pause") return;
  if (input.justPressed("m", "tab")) {
    game.screen = game.screen === "map" ? "play" : "map";
    audio.uiClick();
  }
  if (game.screen === "map") {
    updateVillagers(game.villagers, dt, game.time, game.player, Math.random);
    return;
  }

  // Play.
  game.dayT = (game.dayT + dt / 300) % 1; // a full vale day in five minutes
  game.rainTimer -= dt;
  if (game.rainTimer <= 0) {
    game.rainTimer = game.rain > 0.5 ? 85 + Math.random() * 50 : 16 + Math.random() * 8;
    if (game.rain <= 0.5) showToast("A rain shower sweeps the vale…", 3.4);
    game.rainTarget = game.rain > 0.5 ? 0 : 1;
  }
  game.rain += ((game.rainTarget || 0) - game.rain) * Math.min(1, dt * 0.7);

  if (input.justPressed("e", "enter")) {
    audio.unlock();
    interact();
  }
  const motion = updatePlayer(dt);
  updateCollectibles();
  updateVillagers(game.villagers, dt, game.time, game.player, Math.random);
  updateCamera(dt);

  for (const bird of game.birds) {
    bird.x += bird.speed * dt;
    bird.y += Math.sin(game.time * 1.4 + bird.phase) * 22 * dt;
    if (bird.x > WORLD_W + 120) { bird.x = -120; bird.y = 200 + Math.random() * 1600; }
  }
  for (const p of game.confetti) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 130 * dt;
    p.rot += p.vr * dt;
  }
  game.confetti = game.confetti.filter((p) => p.y < VIEW_H + 40);
  if (game.celebration && game.time > game.celebration.until) game.celebration = null;

  const clock = clockLabel(game.dayT);
  audio.updateAmbience(dt, clock.isNight, motion.terrain === "sea" || motion.terrain === "lake" || motion.swimming);
}

// --- render -------------------------------------------------------------------

function drawBirds(ctx2) {
  ctx2.strokeStyle = "rgba(40,50,55,0.75)";
  ctx2.lineWidth = 3.4;
  ctx2.lineCap = "round";
  for (const bird of game.birds) {
    const flap = Math.sin(game.time * 9 + bird.phase) * 8;
    ctx2.beginPath();
    ctx2.moveTo(bird.x - 17, bird.y + flap);
    ctx2.quadraticCurveTo(bird.x - 6, bird.y - 6, bird.x, bird.y);
    ctx2.quadraticCurveTo(bird.x + 6, bird.y - 6, bird.x + 17, bird.y + flap);
    ctx2.stroke();
  }
}

function render() {
  const p = game.player;
  const cam = game.camera;
  const target = questTarget(game.quest);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#1d6f8e";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // World space.
  ctx.setTransform(cam.zoom, 0, 0, cam.zoom, VIEW_W / 2 - cam.x * cam.zoom, VIEW_H / 2 - cam.y * cam.zoom);
  const vw = VIEW_W / cam.zoom, vh = VIEW_H / cam.zoom;
  drawWorldLayer(ctx, worldCanvas, cam, cam.zoom, VIEW_W, VIEW_H, game.time);

  for (const f of FEATHERS) {
    if (!game.feathersTaken.has(f.id)) drawFeather(ctx, f.x, f.y, game.time, f.id);
  }
  // Viewpoint flags.
  for (const v of VIEWPOINTS) {
    const found = game.viewpointsFound.has(v.id);
    ctx.strokeStyle = "#5b3a24";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(v.x, v.y + 16);
    ctx.lineTo(v.x, v.y - 52);
    ctx.stroke();
    ctx.fillStyle = found ? "#2a9d8f" : "#e76f51";
    ctx.beginPath();
    ctx.moveTo(v.x, v.y - 52);
    ctx.lineTo(v.x + 36, v.y - 40 + Math.sin(game.time * 5 + v.x) * 3);
    ctx.lineTo(v.x, v.y - 28);
    ctx.closePath();
    ctx.fill();
  }

  if (target && game.screen !== "title") {
    drawRouteAndBeacon(ctx, p, target, game.time);
  }
  if (game.waypoint) {
    drawRouteAndBeacon(ctx, p, game.waypoint, game.time, "#ffffff");
  }
  if (game.walkMarker) {
    const m = game.walkMarker;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(m.x, m.y, 24 + Math.sin(game.time * 6) * 5, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Entities back-to-front: villagers, parked vehicles, then the courier.
  const entities = [];
  for (const npc of game.villagers) entities.push({ y: npc.y, draw: () => drawVillager(ctx, npc, game.time) });
  if (p.mode !== "scooter") {
    entities.push({ y: game.scooter.y, draw: () => drawScooter(ctx, game.scooter.x, game.scooter.y, game.scooter.facing, game.scooter.wheelSpin, true) });
  }
  if (p.mode !== "boat") {
    entities.push({ y: game.boat.y, draw: () => drawBoat(ctx, game.boat.x, game.boat.y, game.boat.facing, game.boat.rowPhase, false) });
  }
  entities.push({
    y: p.y + 4,
    draw: () => {
      const swimming = p.mode === "foot" && isWater(p.x, p.y);
      if (p.mode === "scooter") {
        drawScooter(ctx, p.x, p.y + 8, p.facing, game.scooter.wheelSpin, false);
        drawCourier(ctx, p.x, p.y - 26, p.facing, p.walk, { riding: true, carrying: game.quest.phase === "deliver" });
      } else if (p.mode === "boat") {
        drawBoat(ctx, p.x, p.y + 12, p.facing, game.boat.rowPhase, Math.hypot(p.vx, p.vy) > 30);
        drawCourier(ctx, p.x, p.y - 24, p.facing, p.walk, { riding: true, carrying: game.quest.phase === "deliver" });
      } else {
        drawCourier(ctx, p.x, p.y, p.facing, p.walk, { swimming, carrying: game.quest.phase === "deliver" });
      }
    },
  });
  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) e.draw();
  drawBirds(ctx);
  if (game.screen !== "title") drawLandmarkLabels(ctx, cam, vw, vh, target ? target.landmark.id : null);

  // Screen space overlays.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const darkness = drawDayNight(ctx, VIEW_W, VIEW_H, game.dayT);
  if (darkness > 0.05) {
    const points = [];
    for (const l of LANDMARKS) {
      const s = worldToScreen(l.x, l.y);
      if (s.x > -80 && s.x < VIEW_W + 80 && s.y > -80 && s.y < VIEW_H + 80) {
        points.push({ x: s.x, y: s.y - 30, r: 130 });
      }
    }
    for (let i = 0; i < houses.length; i += 3) {
      const s = worldToScreen(houses[i].x, houses[i].y);
      if (s.x > -60 && s.x < VIEW_W + 60 && s.y > -60 && s.y < VIEW_H + 60) {
        points.push({ x: s.x, y: s.y, r: 62 });
      }
    }
    const ps = worldToScreen(p.x, p.y);
    points.push({ x: ps.x, y: ps.y - 20, r: 150 });
    drawLanternGlows(ctx, points, darkness);
  }
  drawRain(ctx, VIEW_W, VIEW_H, game.time, game.rain);

  if (game.screen === "title") {
    drawTitleScreen(ctx, VIEW_W, VIEW_H, game.time);
    return;
  }

  const distM = target ? distanceMetres(p.x, p.y, target.x, target.y) : 0;
  const banner = questBannerText(game.quest, distM);
  const q = currentQuest(game.quest);
  if (game.screen !== "map") {
    drawTaskBanner(ctx, VIEW_W, banner, q ? q.hint : "Gather feathers and viewpoints, or set a waypoint.");
    drawCompass(ctx, VIEW_W, p.facing, target ? Math.atan2(target.y - p.y, target.x - p.x) : null);
    drawMinimap(ctx, MINIMAP_RECT, worldCanvas, p, target, game.waypoint, game.time);
    const clock = clockLabel(game.dayT);
    drawStats(ctx, VIEW_H, {
      coins: game.quest.coins,
      stamps: game.quest.stamps,
      feathers: game.feathersTaken.size,
      viewpoints: game.viewpointsFound.size,
      stamina: p.stamina,
      clockLabel: clock.label,
      isNight: clock.isNight,
    });
  }

  if (game.screen === "play" && !game.staged) {
    const prompt = currentPrompt();
    if (prompt) {
      const s = worldToScreen(p.x, p.y);
      drawInteractPrompt(ctx, s.x, Math.max(170, s.y - 118), prompt);
    }
  }
  if (game.celebration) {
    drawCelebration(ctx, VIEW_W, game.celebration.title, game.celebration.subtitle, game.confetti);
  }
  if (game.toast && game.time < game.toastUntil) {
    const left = game.toastUntil - game.time;
    drawToast(ctx, VIEW_W, VIEW_H, game.toast, Math.min(1, left / 0.5));
  }
  if (game.screen === "map") {
    game.mapRect = drawWorldMap(
      ctx, VIEW_W, VIEW_H, worldCanvas, p, target, game.waypoint,
      game.discovered, banner, game.time,
    );
  }
  if (game.screen === "pause") drawPauseScreen(ctx, VIEW_W, VIEW_H);
  if (game.screen === "ending") {
    const secs = Math.max(0, Math.round((game.finishedAt || game.time) - game.startedAt));
    drawEndingScreen(ctx, VIEW_W, VIEW_H, {
      delivered: game.quest.delivered,
      coins: game.quest.coins,
      feathers: game.feathersTaken.size,
      viewpoints: game.viewpointsFound.size,
      explored: exploredPercent(game.discovered),
      timeLabel: `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, "0")}s`,
    });
  }
}

// --- staged scenes for the entry screenshots ----------------------------------
// Real game state, posed: ?shot=cover|map|harbor|summit. Normal play is
// unaffected; these only set position, quest, time of day and camera.

function stageShot(name) {
  const p = game.player;
  game.staged = true;
  game.screen = "play";
  for (const npc of game.villagers) {
    npc.pauseUntil = 1e9;
    npc.greetCooldown = 1e9;
  }
  game.startedAt = 0;
  const greet = (homeId, dx, dy, line) => {
    const npc = game.villagers.find((v) => v.home === homeId && !v.say);
    if (npc) {
      npc.x = landmarkById(homeId).x + dx;
      npc.y = landmarkById(homeId).y + dy;
      npc.tx = npc.x; npc.ty = npc.y;
      npc.pauseUntil = 1e9;
      npc.say = line;
      npc.sayUntil = 1e9;
      npc.greetCooldown = 1e9;
      npc.facing = Math.atan2(p.y - npc.y, p.x - npc.x);
    }
  };

  if (name === "cover") {
    // Riding the coast road out of Market Village toward Lighthouse Point:
    // route dots, beacon, three named landmarks, sea, fields and roofs.
    game.quest.index = 0;
    game.quest.phase = "deliver";
    p.x = 1150; p.y = 930; p.mode = "scooter";
    p.facing = Math.atan2(470 - p.y, 470 - p.x);
    p.vx = 0; p.vy = 0; p.walk = 2.2;
    game.scooter.x = p.x; game.scooter.y = p.y; game.scooter.facing = p.facing;
    game.dayT = 0.17;
    game.camera.x = 980; game.camera.y = 820; game.camera.zoom = 0.64;
    game.quest.coins = 0;
    greet("market", -150, 60, "Saffron buns, two for one!");
    greet("market", 120, 130, "Ride safe, courier!");
    revealFog(game.discovered, p.x, p.y, 900);
  } else if (name === "map") {
    // The parchment map mid-round: a long gold route to Lighthouse Point,
    // a waypoint flag at Castle Ruins, fog still hiding the far corners.
    game.quest.index = 0;
    game.quest.phase = "deliver";
    game.quest.coins = 185;
    game.quest.stamps = 3;
    p.x = 1420; p.y = 1080; p.mode = "scooter"; p.facing = -2.5;
    game.scooter.x = p.x; game.scooter.y = p.y;
    game.waypoint = { x: 2700, y: 1130 };
    game.dayT = 0.2;
    game.screen = "map";
    for (const l of LANDMARKS) revealFog(game.discovered, l.x, l.y, 580);
    revealFog(game.discovered, 2100, 1100, 720);
    revealFog(game.discovered, 1000, 900, 720);
    revealFog(game.discovered, 1700, 1700, 720);
    game.feathersTaken = new Set([0, 1, 2, 4]);
    game.viewpointsFound = new Set(["vp-lighthouse", "vp-terraces"]);
  } else if (name === "harbor") {
    // Dusk delivery at Harbor Town: lanterns, moored boats, thanks in the air.
    game.quest.index = 2;
    game.quest.phase = "pickup";
    game.quest.coins = 85;
    game.quest.stamps = 2;
    game.quest.delivered = 2;
    p.x = 548; p.y = 1306; p.mode = "foot"; p.facing = 2.7;
    game.scooter.x = 772; game.scooter.y = 1468; game.scooter.facing = 0.4;
    game.boat.x = 418; game.boat.y = 1412; game.boat.facing = 0.2;
    game.dayT = 0.545; // dusk: lanterns lit, sky still warm
    game.camera.x = 600; game.camera.y = 1260; game.camera.zoom = 0.76;
    game.celebration = {
      title: "Delivered!  +45 coins",
      subtitle: "\"Now I can spot the shoals before they spot me.\" — Captain Lio",
      until: 1e9,
    };
    const colours = ["#ffd166", "#e76f51", "#2a9d8f", "#ffffff"];
    for (let i = 0; i < 70; i++) {
      game.confetti.push({
        x: 340 + Math.random() * 600, y: 60 + Math.random() * 260,
        vx: 0, vy: 40, rot: Math.random() * 3, vr: 1,
        size: 9 + Math.random() * 9, colour: colours[i % 4],
      });
    }
    greet("harbor", -130, 90, "Fresh fish at dawn!");
    greet("harbor", 210, -60, "The gulls stole my hat again.");
    revealFog(game.discovered, p.x, p.y, 900);
  } else if (name === "summit") {
    // Emberpeak rim viewpoint at golden hour, parcel nearly delivered.
    game.quest.index = 8;
    game.quest.phase = "deliver";
    game.quest.coins = 640;
    game.quest.stamps = 8;
    game.quest.delivered = 8;
    p.x = 2996; p.y = 478; p.mode = "foot"; p.facing = -0.9;
    game.scooter.x = 2908; game.scooter.y = 566; game.scooter.facing = -0.7;
    game.dayT = 0.47;
    game.camera.x = 2720; game.camera.y = 580; game.camera.zoom = 0.68;
    game.feathersTaken = new Set([0, 1, 2, 3, 4, 5, 6]);
    game.viewpointsFound = new Set(["vp-lighthouse", "vp-windmill", "vp-emberpeak"]);
    game.toast = "Viewpoint discovered — Emberpeak Rim  ·  +25 coins";
    game.toastUntil = 1e9;
    revealFog(game.discovered, p.x, p.y, 1000);
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
if (shot) stageShot(shot);

// --- main loop ------------------------------------------------------------------

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for play-testing and curious couriers in the console.
window.saffronVale = { game, QUESTS, landmarkById };
