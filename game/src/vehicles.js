// vehicles.js — the courier's scooter and the lake rowboat: how fast each
// surface lets you travel, and how the machines look. Roads reward the
// scooter, water rewards the boat, and feet go anywhere slowly.

export const SCOOTER = { name: "Vale Scooter", roadSpeed: 430, grassSpeed: 215, sandSpeed: 150 };
export const BOAT = { name: "Mirror Lake Rowboat", waterSpeed: 265 };

// Speed multiplier for a traveller on a given terrain. This table is the
// heart of route choice: the long road often beats the short field.
export function surfaceSpeedFactor(mode, terrain) {
  if (mode === "scooter") {
    if (terrain === "road" || terrain === "bridge") return 1;
    if (terrain === "sand" || terrain === "rock") return 0.34;
    if (terrain === "field" || terrain === "forest") return 0.46;
    return 0.55;
  }
  if (mode === "boat") return 1;
  if (mode === "swim") return 0.34;
  // On foot.
  if (terrain === "road" || terrain === "bridge") return 1.12;
  if (terrain === "sand" || terrain === "rock") return 0.68;
  if (terrain === "field" || terrain === "forest") return 0.82;
  return 1;
}

export function baseSpeed(mode) {
  if (mode === "scooter") return SCOOTER.roadSpeed;
  if (mode === "boat") return BOAT.waterSpeed;
  if (mode === "swim") return 150;
  return 235;
}

// A cherry-red step-through scooter with a parcel crate and a round headlamp.
// Drawn side-on, flipped by facing, wheels turning with `wheelSpin`.
export function drawScooter(ctx, x, y, facing, wheelSpin, parked = false) {
  const flip = Math.cos(facing) < 0 ? -1 : 1;
  ctx.fillStyle = "rgba(35,55,35,0.35)";
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 30, 52, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  if (parked) ctx.rotate(-0.045);

  const wheel = (wx) => {
    ctx.fillStyle = "#2b2b30";
    ctx.beginPath();
    ctx.arc(wx, 22, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d9d9d9";
    ctx.beginPath();
    ctx.arc(wx, 22, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#8d99ae";
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = wheelSpin + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(wx, 22);
      ctx.lineTo(wx + Math.cos(a) * 14, 22 + Math.sin(a) * 14);
      ctx.stroke();
    }
  };
  wheel(-38);
  wheel(40);

  // Curved bodywork.
  ctx.fillStyle = "#c0392b";
  ctx.beginPath();
  ctx.moveTo(-52, 14);
  ctx.quadraticCurveTo(-58, -22, -30, -26);
  ctx.lineTo(-6, -22);
  ctx.quadraticCurveTo(14, -6, 26, 8);
  ctx.lineTo(44, 12);
  ctx.quadraticCurveTo(50, 22, 38, 24);
  ctx.lineTo(-30, 24);
  ctx.quadraticCurveTo(-48, 24, -52, 14);
  ctx.fill();
  ctx.fillStyle = "#e74c3c";
  ctx.beginPath();
  ctx.moveTo(-50, 8);
  ctx.quadraticCurveTo(-52, -18, -28, -22);
  ctx.lineTo(-12, -19);
  ctx.quadraticCurveTo(-30, -4, -34, 10);
  ctx.closePath();
  ctx.fill();
  // Floorboard and front shield.
  ctx.fillStyle = "#922b21";
  ctx.fillRect(-8, 12, 34, 9);
  ctx.fillStyle = "#c0392b";
  ctx.beginPath();
  ctx.moveTo(24, 16);
  ctx.quadraticCurveTo(34, -26, 46, -40);
  ctx.lineTo(56, -34);
  ctx.quadraticCurveTo(44, -8, 42, 18);
  ctx.closePath();
  ctx.fill();
  // Seat, handlebar, headlamp.
  ctx.fillStyle = "#5b3a24";
  ctx.beginPath();
  ctx.roundRect(-34, -36, 44, 13, 7);
  ctx.fill();
  ctx.strokeStyle = "#3d3d44";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(48, -38);
  ctx.lineTo(36, -52);
  ctx.stroke();
  ctx.fillStyle = "#ffe9a3";
  ctx.beginPath();
  ctx.arc(54, -36, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8d99ae";
  ctx.lineWidth = 3;
  ctx.stroke();
  // Parcel crate on the back rack, with a parcel inside.
  ctx.fillStyle = "#8a5a2b";
  ctx.fillRect(-62, -44, 34, 26);
  ctx.strokeStyle = "#6f4527";
  ctx.lineWidth = 3;
  ctx.strokeRect(-62, -44, 34, 26);
  ctx.beginPath();
  ctx.moveTo(-62, -31);
  ctx.lineTo(-28, -31);
  ctx.stroke();
  ctx.fillStyle = "#e0a458";
  ctx.fillRect(-56, -56, 22, 15);
  ctx.strokeRect(-56, -56, 22, 15);
  ctx.restore();
}

// A wooden rowboat with oars; `rowPhase` swings the oars and bobs the hull.
export function drawBoat(ctx, x, y, facing, rowPhase, moving) {
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 3.5;
  const ripple = 58 + Math.sin(rowPhase * 3) * 7;
  ctx.beginPath();
  ctx.ellipse(x, y + 12, ripple, ripple * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (moving) {
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.beginPath();
    ctx.ellipse(x - Math.cos(facing) * 46, y + 14 - Math.sin(facing) * 20, 40, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const flip = Math.cos(facing) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y + Math.sin(rowPhase * 2.4) * 2.5);
  ctx.scale(flip, 1);
  ctx.fillStyle = "#8a5a3b";
  ctx.beginPath();
  ctx.moveTo(-62, -6);
  ctx.quadraticCurveTo(-40, 26, 0, 28);
  ctx.quadraticCurveTo(44, 26, 66, -10);
  ctx.quadraticCurveTo(30, 4, 0, 4);
  ctx.quadraticCurveTo(-34, 4, -62, -6);
  ctx.fill();
  ctx.fillStyle = "#a9744f";
  ctx.beginPath();
  ctx.moveTo(-56, -6);
  ctx.quadraticCurveTo(0, 10, 60, -9);
  ctx.quadraticCurveTo(30, 2, 0, 2);
  ctx.quadraticCurveTo(-30, 2, -56, -6);
  ctx.fill();
  ctx.fillStyle = "#6f4527";
  ctx.fillRect(-34, -4, 68, 8);
  ctx.fillRect(-8, -14, 30, 9);
  // Oars dipping in turn.
  const dip = moving ? Math.sin(rowPhase * 5.2) * 0.5 : 0.15;
  ctx.strokeStyle = "#7a5230";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(-30, 30 + dip * 18);
  ctx.moveTo(8, 0);
  ctx.lineTo(34, 30 - dip * 18);
  ctx.stroke();
  // A lantern on the bow for dusk crossings.
  ctx.fillStyle = "#ffd97a";
  ctx.beginPath();
  ctx.arc(56, -20, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5b3a24";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(56, -12);
  ctx.lineTo(60, -4);
  ctx.stroke();
  ctx.restore();
}
