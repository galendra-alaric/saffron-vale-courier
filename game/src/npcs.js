// npcs.js — the vale's villagers. They wander their home landmark, pause to
// chat, and greet the courier with local tips when she passes close by.

import { LANDMARKS, seededRandom } from "./world-map.js";

const GREETINGS = {
  lighthouse: ["Mind the beam, courier!", "Bram keeps the lamp bright."],
  harbor: ["Fresh fish at dawn!", "The gulls stole my hat again."],
  market: ["Saffron buns, two for one!", "Wren has parcels for you."],
  windmill: ["The sails sing today.", "Ana's flour is the finest."],
  pine: ["Smell that pine resin.", "Fen fells only fallen trees."],
  volcano: ["Warm stones, warm heart.", "Corv brews ember tea."],
  ruins: ["Maud found a new stair!", "Old kings, older stories."],
  desert: ["Shade and sweet tea inside.", "Sand slows every wheel."],
  lake: ["The lake mirrors the sky.", "Odde rows at dusk."],
  terraces: ["Purple rows, golden threads.", "Ines picks at sunrise."],
};

const SKIN_TONES = ["#f2c49b", "#e0ac82", "#c68863", "#8d5a3b", "#f6d7b8"];

// Two villagers per landmark, each with a home patch to wander.
export function createVillagers() {
  const rand = seededRandom(24680);
  const villagers = [];
  for (const place of LANDMARKS) {
    for (let i = 0; i < 2; i++) {
      villagers.push({
        home: place.id,
        x: place.x + (rand() - 0.5) * 260,
        y: place.y + (rand() - 0.5) * 200,
        tx: place.x, ty: place.y,
        facing: rand() * Math.PI * 2,
        walk: rand() * 10,
        outfit: Math.floor(rand() * 5),
        skin: SKIN_TONES[Math.floor(rand() * SKIN_TONES.length)],
        pauseUntil: 0,
        say: "",
        sayUntil: 0,
        greetCooldown: rand() * 9, // staggered so a crowd never speaks at once
      });
    }
  }
  return villagers;
}

// Wander, pause, and greet. `player` is {x, y}; `time` is seconds.
export function updateVillagers(villagers, dt, time, player, rand) {
  for (const npc of villagers) {
    const home = LANDMARKS.find((l) => l.id === npc.home);
    const dx = npc.tx - npc.x, dy = npc.ty - npc.y;
    const dist = Math.hypot(dx, dy);
    if (time < npc.pauseUntil) {
      // Standing and chatting; face the courier if she is near.
      if (Math.hypot(player.x - npc.x, player.y - npc.y) < 170) {
        npc.facing = Math.atan2(player.y - npc.y, player.x - npc.x);
      }
    } else if (dist < 14) {
      npc.pauseUntil = time + 1.5 + rand() * 3.5;
      npc.tx = home.x + (rand() - 0.5) * 340;
      npc.ty = home.y + (rand() - 0.5) * 260;
    } else {
      const speed = 52;
      npc.x += (dx / dist) * speed * dt;
      npc.y += (dy / dist) * speed * dt;
      npc.facing = Math.atan2(dy, dx);
      npc.walk += dt * 1.6;
    }
    // A friendly word when the courier passes, then a polite silence.
    if (npc.greetCooldown > 0) npc.greetCooldown -= dt;
    if (npc.greetCooldown <= 0 && Math.hypot(player.x - npc.x, player.y - npc.y) < 150) {
      const lines = GREETINGS[npc.home] || ["Fine day, courier!"];
      npc.say = lines[Math.floor(rand() * lines.length)];
      npc.sayUntil = time + 3.2;
      npc.greetCooldown = 14 + rand() * 10;
    }
  }
}
