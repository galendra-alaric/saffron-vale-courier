// quests.js — the delivery chain that pulls the courier across the whole vale.
// Each job names a pickup and a destination landmark, the parcel, who it is
// for, a coin reward and a hint about the smartest way to travel.

import { landmarkById, METRES_PER_UNIT } from "./world-map.js";

export const QUESTS = [
  {
    from: "market", to: "lighthouse", parcel: "saffron parcel",
    giver: "Postmistress Wren", receiver: "Keeper Bram",
    reward: 40, hint: "The coast road is longer but your scooter loves it.",
    thanks: "Saffron for the lamp-room tea. You are a marvel!",
  },
  {
    from: "lighthouse", to: "harbor", parcel: "brass telescope lens",
    giver: "Keeper Bram", receiver: "Captain Lio",
    reward: 45, hint: "Follow the shore south; mind the gulls.",
    thanks: "Now I can spot the shoals before they spot me.",
  },
  {
    from: "harbor", to: "terraces", parcel: "crate of sea salt",
    giver: "Captain Lio", receiver: "Grower Ines",
    reward: 55, hint: "Cross the river by the low bridge, not through it.",
    thanks: "Salt for the crocus beds. The harvest thanks you.",
  },
  {
    from: "terraces", to: "windmill", parcel: "sack of saffron bulbs",
    giver: "Grower Ines", receiver: "Miller Ana",
    reward: 65, hint: "Through Market Village, then climb Windmill Hill.",
    thanks: "Bulbs for the mill garden. Fresh bread is on me.",
  },
  {
    from: "windmill", to: "pine", parcel: "millstone chisel",
    giver: "Miller Ana", receiver: "Woodcutter Fen",
    reward: 60, hint: "The east track runs straight through the wheat.",
    thanks: "Sharp tools, tall pines, happy woodcutter.",
  },
  {
    from: "pine", to: "ruins", parcel: "bundle of pine torches",
    giver: "Woodcutter Fen", receiver: "Historian Maud",
    reward: 70, hint: "South through the trees; the ruins rise ahead.",
    thanks: "Torches for the tower stair. History glows tonight.",
  },
  {
    from: "ruins", to: "lake", parcel: "sealed map tube",
    giver: "Historian Maud", receiver: "Ferryman Odde",
    reward: 75, hint: "The east road, then south — or row the lake itself.",
    thanks: "A map of sunken roads! The lake keeps secrets.",
  },
  {
    from: "lake", to: "desert", parcel: "flask of lake water",
    giver: "Ferryman Odde", receiver: "Innkeeper Saba",
    reward: 80, hint: "Sand slows wheels. Keep to the packed road.",
    thanks: "Cold lake water in the dunes. You are a legend.",
  },
  {
    from: "desert", to: "volcano", parcel: "obsidian kettle",
    giver: "Innkeeper Saba", receiver: "Hermit Corv",
    reward: 110, hint: "North past the ruins, then climb Emberpeak's path.",
    thanks: "A kettle that sings on warm stone. Perfect.",
  },
  {
    from: "volcano", to: "market", parcel: "ember-glass lantern",
    giver: "Hermit Corv", receiver: "Postmistress Wren",
    reward: 130, hint: "The grand tour home: ruins, east road, fountain.",
    thanks: "The vale's light, delivered. Every road knows your name.",
  },
];

// A fresh quest state: heading to the first pickup, satchel empty.
export function createQuestState() {
  return { index: 0, phase: "pickup", delivered: 0, coins: 0, stamps: 0 };
}

export function currentQuest(state) {
  return state.index < QUESTS.length ? QUESTS[state.index] : null;
}

// Where the courier should head right now, and what the banner should say.
export function questTarget(state) {
  const q = currentQuest(state);
  if (!q) return null;
  const place = landmarkById(state.phase === "pickup" ? q.from : q.to);
  return { x: place.x, y: place.y, landmark: place, quest: q };
}

export function questBannerText(state, distanceMetres) {
  const q = currentQuest(state);
  if (!q) return "Free roam — the vale is yours, courier";
  const place = landmarkById(state.phase === "pickup" ? q.from : q.to);
  const verb = state.phase === "pickup" ? `Pick up the ${q.parcel} at` : `Deliver the ${q.parcel} to`;
  return `${verb} ${place.name} · ${Math.round(distanceMetres)} m`;
}

export function distanceMetres(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay) * METRES_PER_UNIT;
}

// Advance the chain when the courier arrives; returns an event describing
// what happened so the main loop can celebrate, pay out and save stats.
export function advanceQuest(state) {
  const q = currentQuest(state);
  if (!q) return null;
  if (state.phase === "pickup") {
    state.phase = "deliver";
    return { type: "picked-up", quest: q, message: `${q.giver} hands you the ${q.parcel}.` };
  }
  state.phase = "pickup";
  state.index += 1;
  state.delivered += 1;
  state.coins += q.reward;
  state.stamps += 1;
  return {
    type: state.index >= QUESTS.length ? "finished" : "delivered",
    quest: q,
    message: q.thanks,
  };
}
