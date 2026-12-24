// character.js — draws the courier and the vale's villagers. Big readable
// figures with satchels, hats and walk-cycle legs, so the hero reads at a
// glance even when the camera pulls back to show the whole route.

function shadow(ctx, x, y, rx) {
  ctx.fillStyle = "rgba(35,55,35,0.35)";
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 6, rx, rx * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
}

// The courier: teal coat, cream scarf, brown satchel with a parcel peeking
// out, and a saffron cap. `walk` advances the leg swing; `facing` is radians.
export function drawCourier(ctx, x, y, facing, walk, options = {}) {
  const { riding = false, swimming = false, carrying = true } = options;
  shadow(ctx, x, y + 26, 30);
  const bob = riding ? Math.sin(walk * 9) * 1.6 : Math.abs(Math.sin(walk * 6)) * -4;
  const flip = Math.cos(facing) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(flip, 1);

  if (swimming) {
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 22, 34 + Math.sin(walk * 7) * 5, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Legs with a proper stride, tucked when riding.
  const stride = riding ? 6 : Math.sin(walk * 6) * 17;
  ctx.strokeStyle = "#5b4636";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-6, 8);
  ctx.lineTo(-6 + stride, riding ? 30 : 34);
  ctx.moveTo(8, 8);
  ctx.lineTo(8 - stride, riding ? 30 : 34);
  ctx.stroke();
  ctx.fillStyle = "#3d2c20";
  ctx.beginPath();
  ctx.ellipse(-6 + stride + 4, riding ? 32 : 37, 10, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(8 - stride + 4, riding ? 32 : 37, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Coat body.
  ctx.fillStyle = "#177e89";
  ctx.beginPath();
  ctx.roundRect(-19, -26, 40, 42, 14);
  ctx.fill();
  ctx.fillStyle = "#12616b";
  ctx.fillRect(-19, 2, 40, 7);
  ctx.fillStyle = "#f4d35e";
  ctx.fillRect(-3, -24, 6, 38); // brass-button placket

  // Satchel across the back with the parcel inside.
  if (carrying) {
    ctx.strokeStyle = "#7a4a1e";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-14, -22);
    ctx.lineTo(16, 12);
    ctx.stroke();
    ctx.fillStyle = "#a9713d";
    ctx.beginPath();
    ctx.roundRect(6, 2, 30, 27, 6);
    ctx.fill();
    ctx.fillStyle = "#e0a458";
    ctx.fillRect(12, -8, 20, 14);
    ctx.strokeStyle = "#7a4a1e";
    ctx.lineWidth = 3;
    ctx.strokeRect(12, -8, 20, 14);
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(6, 2, 30, 9);
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(17, 8, 8, 8);
  }

  // Arms swinging opposite the legs (forward to the handlebars when riding).
  ctx.strokeStyle = "#14636e";
  ctx.lineWidth = 10;
  ctx.beginPath();
  if (riding) {
    ctx.moveTo(10, -16);
    ctx.lineTo(30, 2);
  } else {
    ctx.moveTo(12, -16);
    ctx.lineTo(16 - stride * 0.7, 12);
    ctx.moveTo(-14, -16);
    ctx.lineTo(-18 + stride * 0.7, 12);
  }
  ctx.stroke();
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath();
  ctx.arc(riding ? 31 : 16 - stride * 0.7, riding ? 3 : 14, 7, 0, Math.PI * 2);
  ctx.fill();

  // Head, scarf and saffron cap.
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath();
  ctx.arc(2, -42, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5b3a24";
  ctx.beginPath();
  ctx.arc(-3, -50, 14, Math.PI * 0.9, Math.PI * 1.9);
  ctx.fill();
  ctx.fillStyle = "#e76f51";
  ctx.beginPath();
  ctx.roundRect(-14, -30, 34, 11, 6);
  ctx.fill();
  ctx.fillRect(-18, -26, 10, 20 + Math.sin(walk * 6) * 3);
  ctx.fillStyle = "#f4a259";
  ctx.beginPath();
  ctx.arc(2, -52, 18, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(2, -56, 26, 7); // cap peak
  ctx.fillStyle = "#33302a";
  ctx.beginPath();
  ctx.arc(11, -43, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b5654a";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(10, -36, 6, 0.15, Math.PI * 0.55);
  ctx.stroke();
  ctx.restore();
}

// A villager in one of several outfits, with an optional speech bubble.
const VILLAGER_OUTFITS = [
  { coat: "#c8553d", hat: "#f4d35e" },
  { coat: "#7d5ba6", hat: "#f8f3e3" },
  { coat: "#4f772d", hat: "#e0a458" },
  { coat: "#457b9d", hat: "#c8553d" },
  { coat: "#bc6c25", hat: "#2a9d8f" },
];

export function drawVillager(ctx, npc, time) {
  const outfit = VILLAGER_OUTFITS[npc.outfit % VILLAGER_OUTFITS.length];
  shadow(ctx, npc.x, npc.y + 22, 24);
  const bob = Math.abs(Math.sin(npc.walk * 6)) * -3;
  const flip = Math.cos(npc.facing) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(npc.x, npc.y + bob);
  ctx.scale(flip, 1);
  const stride = Math.sin(npc.walk * 6) * 13;
  ctx.strokeStyle = "#4a3b30";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-5, 6);
  ctx.lineTo(-5 + stride, 30);
  ctx.moveTo(6, 6);
  ctx.lineTo(6 - stride, 30);
  ctx.stroke();
  ctx.fillStyle = outfit.coat;
  ctx.beginPath();
  ctx.roundRect(-16, -22, 34, 36, 12);
  ctx.fill();
  ctx.strokeStyle = outfit.coat;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(10, -14);
  ctx.lineTo(14 - stride * 0.6, 10);
  ctx.stroke();
  ctx.fillStyle = npc.skin;
  ctx.beginPath();
  ctx.arc(1, -37, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = outfit.hat;
  ctx.beginPath();
  ctx.ellipse(1, -47, 21, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1, -47, 12, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#33302a";
  ctx.beginPath();
  ctx.arc(9, -38, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (npc.say && npc.sayUntil > time) drawSpeechBubble(ctx, npc.x, npc.y - 86, npc.say);
}

export function drawSpeechBubble(ctx, x, y, text) {
  ctx.font = "bold 21px Georgia, serif";
  const w = ctx.measureText(text).width + 30;
  ctx.fillStyle = "rgba(255,250,238,0.96)";
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 22, w, 44, 14);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 20);
  ctx.lineTo(x + 8, y + 20);
  ctx.lineTo(x, y + 36);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,70,50,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 22, w, 44, 14);
  ctx.stroke();
  ctx.fillStyle = "#3d3428";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1);
}
