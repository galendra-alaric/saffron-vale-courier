// minimap.js — the always-on corner minimap and the full parchment world
// map (M / Tab). Both draw the same pre-rendered vale so the map always
// matches the world, with the route, landmarks and explored fog on top.

import { WORLD_W, WORLD_H, LANDMARKS } from "./world-map.js";

export const FOG_COLS = 34;
export const FOG_ROWS = 22;

export function fogCellKey(x, y) {
  const cx = Math.max(0, Math.min(FOG_COLS - 1, Math.floor((x / WORLD_W) * FOG_COLS)));
  const cy = Math.max(0, Math.min(FOG_ROWS - 1, Math.floor((y / WORLD_H) * FOG_ROWS)));
  return `${cx},${cy}`;
}

// Reveal fog in a radius around the courier as she explores.
export function revealFog(discovered, x, y, radius = 430) {
  const cellW = WORLD_W / FOG_COLS, cellH = WORLD_H / FOG_ROWS;
  const spanX = Math.ceil(radius / cellW), spanY = Math.ceil(radius / cellH);
  const ccx = Math.floor((x / WORLD_W) * FOG_COLS);
  const ccy = Math.floor((y / WORLD_H) * FOG_ROWS);
  for (let cx = ccx - spanX; cx <= ccx + spanX; cx++) {
    for (let cy = ccy - spanY; cy <= ccy + spanY; cy++) {
      if (cx < 0 || cy < 0 || cx >= FOG_COLS || cy >= FOG_ROWS) continue;
      const wx = (cx + 0.5) * cellW, wy = (cy + 0.5) * cellH;
      if (Math.hypot(wx - x, wy - y) < radius) discovered.add(`${cx},${cy}`);
    }
  }
}

export function exploredPercent(discovered) {
  return Math.round((discovered.size / (FOG_COLS * FOG_ROWS)) * 100);
}

function project(rect, x, y) {
  return {
    x: rect.x + (x / WORLD_W) * rect.w,
    y: rect.y + (y / WORLD_H) * rect.h,
  };
}

// Small pictograms so each landmark is recognisable on the map at a glance.
export function drawLandmarkIcon(ctx, icon, x, y, s, colour = "#fff8e7") {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2, s * 0.14);
  ctx.lineCap = "round";
  switch (icon) {
    case "lighthouse":
      ctx.beginPath();
      ctx.moveTo(-s * 0.32, s * 0.8);
      ctx.lineTo(-s * 0.16, -s * 0.5);
      ctx.lineTo(s * 0.16, -s * 0.5);
      ctx.lineTo(s * 0.32, s * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -s * 0.72, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "anchor":
      ctx.beginPath();
      ctx.arc(0, -s * 0.55, s * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.3);
      ctx.lineTo(0, s * 0.75);
      ctx.moveTo(-s * 0.45, -s * 0.05);
      ctx.lineTo(s * 0.45, -s * 0.05);
      ctx.moveTo(-s * 0.65, s * 0.35);
      ctx.quadraticCurveTo(0, s * 1.05, s * 0.65, s * 0.35);
      ctx.stroke();
      break;
    case "stall":
      ctx.beginPath();
      ctx.moveTo(-s * 0.8, -s * 0.1);
      ctx.lineTo(0, -s * 0.85);
      ctx.lineTo(s * 0.8, -s * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-s * 0.6, s * 0.05, s * 1.2, s * 0.6);
      break;
    case "windmill":
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.6;
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.25);
        ctx.lineTo(Math.cos(a) * s * 0.85, -s * 0.25 + Math.sin(a) * s * 0.85);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, s * 0.9);
      ctx.lineTo(0, -s * 0.25);
      ctx.lineTo(s * 0.4, s * 0.9);
      ctx.closePath();
      ctx.fill();
      break;
    case "pine":
      for (let i = 0; i < 3; i++) {
        const w = s * (0.75 - i * 0.18), top = -s * (0.2 + i * 0.42);
        ctx.beginPath();
        ctx.moveTo(-w, s * 0.55 - i * s * 0.42);
        ctx.lineTo(0, top);
        ctx.lineTo(w, s * 0.55 - i * s * 0.42);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(-s * 0.1, s * 0.55, s * 0.2, s * 0.4);
      break;
    case "volcano":
      ctx.beginPath();
      ctx.moveTo(-s * 0.95, s * 0.85);
      ctx.lineTo(-s * 0.3, -s * 0.55);
      ctx.lineTo(s * 0.3, -s * 0.55);
      ctx.lineTo(s * 0.95, s * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e76f51";
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.55, s * 0.3, s * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "castle":
      ctx.fillRect(-s * 0.75, -s * 0.2, s * 1.5, s * 1.05);
      ctx.fillRect(-s * 0.95, -s * 0.8, s * 0.42, s * 1.65);
      ctx.fillRect(s * 0.53, -s * 0.8, s * 0.42, s * 1.65);
      ctx.beginPath();
      ctx.moveTo(s * 0.74, -s * 0.8);
      ctx.lineTo(s * 1.25, -s * 0.58);
      ctx.lineTo(s * 0.74, -s * 0.36);
      ctx.closePath();
      ctx.fillStyle = "#c8553d";
      ctx.fill();
      break;
    case "sun":
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.58, Math.sin(a) * s * 0.58);
        ctx.lineTo(Math.cos(a) * s * 0.92, Math.sin(a) * s * 0.92);
        ctx.stroke();
      }
      break;
    case "boat":
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, s * 0.25);
      ctx.quadraticCurveTo(0, s * 0.95, s * 0.85, s * 0.25);
      ctx.quadraticCurveTo(0, s * 0.5, -s * 0.85, s * 0.25);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, s * 0.2);
      ctx.lineTo(0, -s * 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.9);
      ctx.lineTo(s * 0.6, s * 0.15);
      ctx.lineTo(0, s * 0.15);
      ctx.closePath();
      ctx.fill();
      break;
    case "flower":
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.45, s * 0.34, s * 0.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f4a259";
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}

function drawRouteLine(ctx, rect, from, to, time) {
  const a = project(rect, from.x, from.y);
  const b = project(rect, to.x, to.y);
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.max(2, Math.floor(dist / 17));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    ctx.fillStyle = "rgba(90,55,10,0.8)";
    ctx.beginPath();
    ctx.arc(x, y, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pulsing star at the destination.
  const pulse = 1 + Math.sin(time * 4) * 0.18;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "#ffd166";
  ctx.strokeStyle = "#92540a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 8 : 17;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPlayerArrow(ctx, x, y, facing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(facing);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#177e89";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// Corner minimap: whole vale, route dots, landmark pips, courier arrow.
export function drawMinimap(ctx, rect, worldCanvas, player, target, waypoint, time) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 16);
  ctx.clip();
  ctx.drawImage(worldCanvas, rect.x, rect.y, rect.w, rect.h);
  ctx.fillStyle = "rgba(29,43,38,0.14)";
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  for (const l of LANDMARKS) {
    const p = project(rect, l.x, l.y);
    ctx.fillStyle = "rgba(29,43,38,0.85)";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fill();
    drawLandmarkIcon(ctx, l.icon, p.x, p.y, 6.5);
  }
  if (waypoint) {
    const p = project(rect, waypoint.x, waypoint.y);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 12);
    ctx.lineTo(p.x, p.y + 8);
    ctx.stroke();
    ctx.fillStyle = "#e76f51";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 12);
    ctx.lineTo(p.x + 13, p.y - 7);
    ctx.lineTo(p.x, p.y - 2);
    ctx.closePath();
    ctx.fill();
  }
  if (target) drawRouteLine(ctx, rect, player, target, time);
  const pp = project(rect, player.x, player.y);
  drawPlayerArrow(ctx, pp.x, pp.y, player.facing);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,248,231,0.9)";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 16);
  ctx.stroke();
  ctx.strokeStyle = "rgba(90,70,50,0.8)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8, 19);
  ctx.stroke();
  // North marker.
  ctx.fillStyle = "#fff8e7";
  ctx.font = "bold 17px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("N", rect.x + rect.w - 17, rect.y + 17);
}

// Full parchment map over a dimmed world: fog, named landmarks, route, legend.
export function drawWorldMap(ctx, viewW, viewH, worldCanvas, player, target, waypoint, discovered, questText, time) {
  ctx.fillStyle = "rgba(18,28,24,0.72)";
  ctx.fillRect(0, 0, viewW, viewH);
  const margin = 54;
  const rect = { x: margin, y: 86, w: viewW - margin * 2, h: viewH - 86 - 92 };
  // Parchment frame.
  ctx.fillStyle = "#f3e5c3";
  ctx.beginPath();
  ctx.roundRect(rect.x - 16, rect.y - 16, rect.w + 32, rect.h + 32, 22);
  ctx.fill();
  ctx.strokeStyle = "#8a6d3b";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.clip();
  ctx.drawImage(worldCanvas, rect.x, rect.y, rect.w, rect.h);
  // Unexplored fog: soft dark cells that clear as the courier travels.
  const cellW = rect.w / FOG_COLS, cellH = rect.h / FOG_ROWS;
  ctx.fillStyle = "rgba(43,52,64,0.66)";
  for (let cx = 0; cx < FOG_COLS; cx++) {
    for (let cy = 0; cy < FOG_ROWS; cy++) {
      if (!discovered.has(`${cx},${cy}`)) {
        ctx.fillRect(rect.x + cx * cellW - 1, rect.y + cy * cellH - 1, cellW + 2, cellH + 2);
      }
    }
  }
  if (target) drawRouteLine(ctx, rect, player, target, time);
  if (waypoint) {
    const p = project(rect, waypoint.x, waypoint.y);
    ctx.fillStyle = "#e76f51";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 16);
    ctx.lineTo(p.x + 16, p.y - 9);
    ctx.lineTo(p.x, p.y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 16);
    ctx.lineTo(p.x, p.y + 10);
    ctx.stroke();
  }
  // Named landmarks with icon badges.
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const l of LANDMARKS) {
    const p = project(rect, l.x, l.y);
    const isTarget = target && target.landmark && target.landmark.id === l.id;
    ctx.fillStyle = isTarget ? "#92540a" : "rgba(29,43,38,0.9)";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isTarget ? "#ffd166" : "#fff8e7";
    ctx.lineWidth = isTarget ? 4 : 2.4;
    ctx.stroke();
    drawLandmarkIcon(ctx, l.icon, p.x, p.y, 12.5);
    ctx.font = "bold 19px Georgia, serif";
    const tw = ctx.measureText(l.name).width + 20;
    ctx.fillStyle = "rgba(255,250,238,0.92)";
    ctx.beginPath();
    ctx.roundRect(p.x - tw / 2, p.y + 23, tw, 27, 13);
    ctx.fill();
    ctx.fillStyle = "#3d3428";
    ctx.fillText(l.name, p.x, p.y + 37);
  }
  const pp = project(rect, player.x, player.y);
  drawPlayerArrow(ctx, pp.x, pp.y, player.facing);
  ctx.fillStyle = "#177e89";
  ctx.font = "bold 17px Georgia, serif";
  ctx.fillText("YOU", pp.x, pp.y - 26);
  ctx.restore();

  // Title, quest line and legend.
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff8e7";
  ctx.font = "bold 40px Georgia, serif";
  ctx.fillText("Saffron Vale", viewW / 2, 44);
  ctx.font = "20px Georgia, serif";
  ctx.fillStyle = "#ffd166";
  ctx.fillText(questText, viewW / 2, viewH - 58);
  ctx.font = "17px Georgia, serif";
  ctx.fillStyle = "rgba(255,248,231,0.92)";
  ctx.fillText(
    `Explored ${exploredPercent(discovered)}%  ·  gold dots = your route  ·  star = destination  ·  click map to set a waypoint  ·  M closes`,
    viewW / 2, viewH - 28,
  );
  return rect;
}
