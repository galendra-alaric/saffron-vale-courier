# Saffron Vale Courier

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/galendra-alaric/saffron-vale-courier/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/galendra-alaric/saffron-vale-courier/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An original open-world delivery adventure in the browser. You are the courier of
Saffron Vale: ten parcels must cross a handcrafted vale — harbor town, market
village, windmill hill, lighthouse point, pinewood forest, a bridged river,
Mirror Lake, purple saffron terraces, castle ruins, Emberpeak volcano and the
sunbaked desert road. Travel on foot, by cherry-red scooter, or by rowboat.
Roads are fast, fields are slow, sand is slowest, and the lake rewards a boat —
so every delivery is a route-choosing decision.

![Riding the coast road toward Lighthouse Point, gold route dots ahead](screenshots/1-cover-vale-route.jpg)

## How to play

Open `game/index.html` through any static file server (for example
`python3 -m http.server` inside `game/`) in desktop Chrome. No network, no
libraries, no build step: all art and sound are generated in code.

| Control | Action |
| --- | --- |
| WASD / arrow keys | Walk, ride, row |
| Shift | Sprint (stamina) |
| E | Pick up, deliver, mount scooter, board/step ashore from boat |
| M / Tab | Open the parchment world map |
| Mouse click | Set a walk-to marker; click minimap or map to set a waypoint flag |
| P / Esc | Pause |
| N | Mute sound |

## Features

- **A complete open world**: ten named landmarks joined by a road network, a
  river with three bridges, a western sea with docks and fishing boats, a lake
  with a rowboat, terraced saffron fields, forest, ruins, volcano and desert.
- **A ten-parcel quest chain** that tours the whole vale, with a task banner,
  gold route dots, a beacon pillar, compass ribbon, distance readout, coins
  and delivery stamps, celebrations, and an ending screen with your stats —
  then free roam.
- **Three ways to travel**: foot (sprint + stamina, slow swimming), scooter
  (fast on roads, bogged in fields and sand, refuses water), rowboat (crosses
  Mirror Lake and the river).
- **Discovery systems**: twelve golden feathers off the beaten track, five
  viewpoints that clear map fog, and a parchment world map whose explored fog
  lifts as you travel. The minimap always shows the route.
- **A living vale**: twenty villagers wander and greet you with local tips,
  birds cross the sky, cloud shadows drift, a day cycle turns dawn to lantern-
  lit night, the lighthouse beam sweeps, the windmill turns, and rain showers
  pass over.
- **Procedural audio**: footsteps, scooter putter, oar splashes, chimes,
  fanfares, birdsong and waves — all synthesised with WebAudio.

## Source layout

| File | Job |
| --- | --- |
| `game/src/world-map.js` | Geography: landmarks, roads, river, fields, houses, trees, terrain queries |
| `game/src/terrain-render.js` | Painting the vale: pre-rendered landscape, structures, route, beacons, labels |
| `game/src/character.js` | The courier and villagers, speech bubbles |
| `game/src/vehicles.js` | Scooter and rowboat art plus surface-speed rules |
| `game/src/quests.js` | The ten-delivery chain and quest state |
| `game/src/npcs.js` | Villager wandering and greetings |
| `game/src/minimap.js` | Corner minimap, parchment world map, explored fog |
| `game/src/hud.js` | Task banner, compass, stats, title/pause/ending, day-night, rain |
| `game/src/audio.js` | Synthesised sound effects and ambience |
| `game/src/input.js` | Keyboard and mouse |
| `game/src/main.js` | Game loop, movement, camera, interactions, screenshot scenes |
| `main.ts` | Hand-in program: copies the game and writes the dossier |

## License

MIT — see [LICENSE](LICENSE).
