// hud.js — everything drawn over the world: the task banner, compass, purse
// and stamina, interaction prompts, toasts, the title / pause / ending
// screens, delivery celebrations, and the day-night and rain overlays.

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = "rgba(29,43,38,0.86)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.75)";
  ctx.lineWidth = 2.4;
  ctx.stroke();
}

// The task banner: always visible, so the current job reads at a glance.
export function drawTaskBanner(ctx, viewW, text, hint) {
  ctx.font = "bold 27px Georgia, serif";
  const w = Math.min(viewW - 40, ctx.measureText(text).width + 118);
  const x = (viewW - w) / 2;
  panel(ctx, x, 16, w, hint ? 76 : 56, 18);
  // Parcel icon in a gold disc.
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(x + 36, 44, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e0a458";
  ctx.fillRect(x + 23, 33, 26, 22);
  ctx.strokeStyle = "#7a4a1e";
  ctx.lineWidth = 2.6;
  ctx.strokeRect(x + 23, 33, 26, 22);
  ctx.beginPath();
  ctx.moveTo(x + 23, 44);
  ctx.lineTo(x + 49, 44);
  ctx.moveTo(x + 36, 33);
  ctx.lineTo(x + 36, 55);
  ctx.stroke();
  ctx.fillStyle = "#fff8e7";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 68, hint ? 40 : 45);
  if (hint) {
    ctx.font = "italic 18px Georgia, serif";
    ctx.fillStyle = "rgba(255,248,231,0.82)";
    ctx.fillText(hint, x + 68, 70);
  }
}

// Compass ribbon showing where the destination lies relative to facing.
export function drawCompass(ctx, viewW, facing, targetAngle) {
  const w = 340, x = (viewW - w) / 2, y = 104;
  panel(ctx, x, y, w, 34, 17);
  const dirs = [["N", -Math.PI / 2], ["E", 0], ["S", Math.PI / 2], ["W", Math.PI]];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 18px Georgia, serif";
  for (const [label, angle] of dirs) {
    let rel = angle - facing;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.25) continue;
    ctx.fillStyle = label === "N" ? "#e76f51" : "#fff8e7";
    ctx.fillText(label, viewW / 2 + rel * 128, y + 18);
  }
  if (targetAngle !== null && targetAngle !== undefined) {
    let rel = targetAngle - facing;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const clamped = Math.max(-1.25, Math.min(1.25, rel));
    const tx = viewW / 2 + clamped * 128;
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(tx, y + 6);
    ctx.lineTo(tx + 9, y + 20);
    ctx.lineTo(tx - 9, y + 20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(viewW / 2 - 1.5, y + 4, 3, 10);
}

// Purse, stamps, feathers, stamina and the vale clock, bottom-left.
export function drawStats(ctx, viewH, stats) {
  const x = 18, y = viewH - 118;
  panel(ctx, x, y, 252, 100, 16);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "bold 21px Georgia, serif";
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(x + 28, y + 27, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#92540a";
  ctx.font = "bold 15px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("c", x + 28, y + 28);
  ctx.textAlign = "left";
  ctx.font = "bold 21px Georgia, serif";
  ctx.fillStyle = "#fff8e7";
  ctx.fillText(`${stats.coins} coins`, x + 50, y + 27);
  ctx.fillStyle = "#f4a259";
  ctx.fillRect(x + 17, y + 47, 22, 16);
  ctx.strokeStyle = "#fff8e7";
  ctx.setLineDash([3, 3]);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 17, y + 47, 22, 16);
  ctx.setLineDash([]);
  ctx.fillStyle = "#fff8e7";
  ctx.fillText(`${stats.stamps}/10 stamps`, x + 50, y + 56);
  ctx.font = "19px Georgia, serif";
  ctx.fillStyle = "#f4d35e";
  ctx.fillText(`Feathers ${stats.feathers}/12   Views ${stats.viewpoints}/5`, x + 18, y + 84);
  // Stamina bar under the purse.
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.roundRect(x, y - 22, 252, 13, 7);
  ctx.fill();
  ctx.fillStyle = stats.stamina > 0.25 ? "#95d5b2" : "#e76f51";
  ctx.beginPath();
  ctx.roundRect(x, y - 22, 252 * Math.max(0, Math.min(1, stats.stamina)), 13, 7);
  ctx.fill();
  ctx.font = "bold 15px Georgia, serif";
  ctx.fillStyle = "#fff8e7";
  ctx.fillText("STAMINA", x + 4, y - 34);
  // Clock chip above the stamina label.
  const label = stats.clockLabel;
  ctx.font = "bold 18px Georgia, serif";
  const w = ctx.measureText(label).width + 52;
  panel(ctx, x, y - 92, w, 34, 17);
  ctx.fillStyle = stats.isNight ? "#caf0f8" : "#ffd166";
  ctx.beginPath();
  ctx.arc(x + 20, y - 75, 8, 0, Math.PI * 2);
  ctx.fill();
  if (stats.isNight) {
    ctx.fillStyle = "rgba(29,43,38,0.9)";
    ctx.beginPath();
    ctx.arc(x + 24, y - 78, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#fff8e7";
  ctx.fillText(label, x + 36, y - 74);
}

// "Press E" prompt floating above the courier when an action is in reach.
export function drawInteractPrompt(ctx, x, y, text) {
  ctx.font = "bold 22px Georgia, serif";
  const w = ctx.measureText(text).width + 76;
  panel(ctx, x - w / 2, y - 26, w, 52, 26);
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.roundRect(x - w / 2 + 12, y - 17, 34, 34, 8);
  ctx.fill();
  ctx.fillStyle = "#3d3428";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("E", x - w / 2 + 29, y + 1);
  ctx.fillStyle = "#fff8e7";
  ctx.textAlign = "left";
  ctx.fillText(text, x - w / 2 + 56, y + 1);
}

// A short message near the bottom centre (pickups, discoveries, weather).
export function drawToast(ctx, viewW, viewH, text, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "bold 24px Georgia, serif";
  const w = ctx.measureText(text).width + 56;
  panel(ctx, (viewW - w) / 2, viewH - 96, w, 54, 27);
  ctx.fillStyle = "#fff8e7";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, viewW / 2, viewH - 68);
  ctx.restore();
}

// Delivery celebration: a ribbon banner plus falling confetti pieces.
export function drawCelebration(ctx, viewW, title, subtitle, confetti) {
  for (const p of confetti) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.colour;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  }
  const w = 620, x = (viewW - w) / 2, y = 168;
  ctx.fillStyle = "rgba(146,84,10,0.94)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, 108, 20);
  ctx.fill();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff8e7";
  ctx.font = "bold 40px Georgia, serif";
  ctx.fillText(title, viewW / 2, y + 38);
  ctx.font = "italic 22px Georgia, serif";
  ctx.fillStyle = "#ffe9a3";
  ctx.fillText(subtitle, viewW / 2, y + 78);
}

// Title screen over the living vale: name, promise, controls, start prompt.
export function drawTitleScreen(ctx, viewW, viewH, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, "rgba(20,36,32,0.42)");
  grad.addColorStop(0.55, "rgba(20,36,32,0.10)");
  grad.addColorStop(1, "rgba(20,36,32,0.62)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(60,38,8,0.55)";
  ctx.font = "bold 92px Georgia, serif";
  ctx.fillText("Saffron Vale Courier", viewW / 2 + 4, 132 + 4);
  ctx.fillStyle = "#fff3d6";
  ctx.fillText("Saffron Vale Courier", viewW / 2, 132);
  ctx.font = "italic 27px Georgia, serif";
  ctx.fillStyle = "#ffd166";
  ctx.fillText("Ten parcels. One scooter. A whole vale to cross.", viewW / 2, 196);

  const w = 760, x = (viewW - w) / 2, y = viewH - 252;
  panel(ctx, x, y, w, 168, 20);
  ctx.font = "21px Georgia, serif";
  ctx.fillStyle = "#fff8e7";
  const lines = [
    "WASD / arrows — walk & ride      Shift — sprint      E — pick up, deliver, mount",
    "M / Tab — world map      Click — set a walk-to marker      P — pause      N — mute",
    "Ride the roads, row the lake, gather golden feathers, find the viewpoints.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, viewW / 2, y + 38 + i * 36));
  const pulse = 0.72 + Math.sin(time * 3.4) * 0.28;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillStyle = "#ffd166";
  ctx.fillText("Press ENTER to start your round", viewW / 2, y + 142);
  ctx.restore();
}

export function drawPauseScreen(ctx, viewW, viewH) {
  ctx.fillStyle = "rgba(18,28,24,0.66)";
  ctx.fillRect(0, 0, viewW, viewH);
  const w = 560, x = (viewW - w) / 2, y = viewH / 2 - 190;
  panel(ctx, x, y, w, 380, 22);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff8e7";
  ctx.font = "bold 46px Georgia, serif";
  ctx.fillText("Paused", viewW / 2, y + 58);
  ctx.font = "22px Georgia, serif";
  const lines = [
    "WASD / arrows — move        Shift — sprint",
    "E — interact / mount scooter / board boat",
    "M or Tab — world map        Click — walk-to marker",
    "Click the map — set a waypoint flag",
    "P — resume        N — mute sound",
    "",
    "Roads are fast, fields are slow, sand is slowest.",
    "The boat crosses Mirror Lake; swimming is chilly.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, viewW / 2, y + 122 + i * 34));
}

// Ending screen after the final delivery, with the round's statistics.
export function drawEndingScreen(ctx, viewW, viewH, stats) {
  ctx.fillStyle = "rgba(18,28,24,0.58)";
  ctx.fillRect(0, 0, viewW, viewH);
  const w = 680, x = (viewW - w) / 2, y = viewH / 2 - 240;
  panel(ctx, x, y, w, 480, 24);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 52px Georgia, serif";
  ctx.fillText("Every Parcel Delivered!", viewW / 2, y + 66);
  ctx.font = "italic 24px Georgia, serif";
  ctx.fillStyle = "#fff8e7";
  ctx.fillText("From lighthouse to volcano, the vale knows your name.", viewW / 2, y + 112);
  ctx.font = "26px Georgia, serif";
  const rows = [
    `Deliveries completed   ${stats.delivered} / 10`,
    `Coins earned           ${stats.coins}`,
    `Golden feathers        ${stats.feathers} / 12`,
    `Viewpoints found       ${stats.viewpoints} / 5`,
    `Vale explored          ${stats.explored}%`,
    `Time on the road       ${stats.timeLabel}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, viewW / 2, y + 172 + i * 42));
  ctx.font = "bold 26px Georgia, serif";
  ctx.fillStyle = "#ffd166";
  ctx.fillText("Press ENTER to keep roaming the vale", viewW / 2, y + 442);
}

// Day-night tint. dayT runs 0..1 (0 = dawn, 0.5 = dusk). Returns darkness
// 0..1 so lanterns and the lighthouse beam can answer it.
export function drawDayNight(ctx, viewW, viewH, dayT) {
  // Sun height: dayT 0 = 06:00 dawn, 0.25 = noon, 0.5 = 18:00 sunset,
  // 0.75 = midnight. Warmth peaks as the sun nears the horizon.
  const sun = Math.sin(dayT * Math.PI * 2);
  const darkness = Math.max(0, Math.min(0.58, (0.12 - sun) * 0.85));
  const warmth = Math.max(0, 1 - Math.abs(sun - 0.12) * 2.6);
  if (warmth > 0.03) {
    ctx.fillStyle = `rgba(244,140,60,${(warmth * 0.20).toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
  if (darkness > 0.01) {
    ctx.fillStyle = `rgba(16,24,54,${darkness.toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
  // Vignette to hold the frame.
  const grad = ctx.createRadialGradient(viewW / 2, viewH / 2, viewH * 0.42, viewW / 2, viewH / 2, viewH * 0.95);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(20,26,20,0.30)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);
  return darkness / 0.62;
}

export function clockLabel(dayT) {
  const hours = (6 + dayT * 24) % 24; // dayT 0 = 06:00 dawn
  const h = Math.floor(hours);
  const m = Math.floor((hours - h) * 60);
  const names = [
    [5, "Dawn"], [8, "Morning"], [12, "Midday"], [16, "Afternoon"],
    [18.5, "Golden hour"], [20, "Dusk"], [22, "Night"], [24, "Deep night"],
  ];
  let name = "Deep night";
  for (const [limit, label] of names) if (hours < limit) { name = label; break; }
  return {
    label: `${name} ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
    isNight: hours >= 19.5 || hours < 5.5,
  };
}

// Passing rain: slanted streaks and a cool wash over the vale.
export function drawRain(ctx, viewW, viewH, time, intensity) {
  if (intensity <= 0.01) return;
  ctx.fillStyle = `rgba(70,90,110,${(0.16 * intensity).toFixed(3)})`;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.strokeStyle = `rgba(200,225,245,${(0.55 * intensity).toFixed(3)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 150; i++) {
    const speed = 620 + (i % 7) * 60;
    const x = ((i * 173 + time * 130) % (viewW + 120)) - 60;
    const y = ((i * 271 + time * speed) % (viewH + 80)) - 40;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 24);
  }
  ctx.stroke();
}

// Warm lantern glows around towns after dark (screen-space points supplied
// by the caller, already projected from world coordinates).
export function drawLanternGlows(ctx, points, darkness) {
  if (darkness <= 0.05) return;
  for (const p of points) {
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r);
    grad.addColorStop(0, `rgba(255,205,110,${(0.5 * darkness).toFixed(3)})`);
    grad.addColorStop(1, "rgba(255,205,110,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,225,160,${(0.95 * darkness).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
