# War Start • Sunset Cay

A browser-based, third-person solo battle royale built with React, Three.js and Vite. Matches run locally against 15 bots. A WebGL 2 browser is required.

## Play locally

Run `npm ci` and `npm run dev` from this folder. Open the URL printed by Vite.

Select a character, change the hair and outfit colors, and drag to rotate the preview. Continue saves the look in this browser. Play starts the flight over Sunset Cay.

| Action | Desktop | Touch |
| --- | --- | --- |
| Leave the plane | Space or Jump | Jump |
| Steer or move | WASD or arrow keys | Drag on the left |
| Turn | Click the scene to capture the mouse, then move it | Drag on the right |
| Fire | Hold left click | Hold Fire and drag to aim |
| Sprint or hop | Shift or Space | Push beyond the stick ring or tap the up arrow |
| Crouch or go prone | C or Z | Crouch or Prone |
| Use med kit or shield | 1 or 2 | Tap the corresponding inventory slot |
| Enter or leave a buggy | E | Drive or Exit |
| Drive | WASD or arrows, Space to brake | Left stick and Brake |
| Pulse shield | F | Shield button |
| Pause | Escape or pause button | Pause button |

The canopy opens automatically at 28 m. Enter houses through the open doorways. Walk over supplies to store them. Green kits restore up to 40 HP and blue cells give up to 25 shield points. Orange boots increase speed by 14%. Purple packs increase the capacity of each consumable slot by two. Equipment activates on pickup. The river slows movement away from bridges. The purple boundary starts closing 12 seconds after landing. The last surviving player wins.

## Project guide

- `src/pages` contains the lobby and match HUD.
- `src/components/Preview.jsx` renders the rotatable character.
- `src/game/models.js` builds the avatar, plane, canopy and shared scene objects.
- `src/game/island.js` generates the island, loot, safe zone and building collision bounds.
- `src/game/run.js` handles the match loop, controls, camera, opponents and results.

Run `npm run lint` and `npm run build` for static checks and the production bundle. With Chrome installed, `node check.mjs` starts a temporary Vite server and tests customization, deployment, ground controls, pause, results, replay and the mobile lobby. It writes screenshots to `/tmp/br-*.png`.

On phones, use landscape orientation. Portrait pauses play until you rotate back. Run `node tests/controls.mjs` for keyboard mapping, motion and emulated multitouch tests.

## Animation and combat

The data used in this project was obtained from [mocap.cs.cmu.edu](https://mocap.cs.cmu.edu/). The database was created with funding from NSF EIA-0196217. The walking (07_01), running (09_01) and jumping (16_01) samples use the [Bruce Hahne / cgspeed BVH conversion](https://github.com/una-dinosauria/cmu-mocap). To regenerate the derived joint samples, place the three BVH files in one directory and run `node scripts/capture.mjs /path/to/directory` from the frontend folder. The animation code blends the sampled joint angles on a 23-bone character rig. Crouch, prone, gliding, steering and landing adjustments are procedural.

Each player hit deals 14 damage. Shields absorb damage before health drops. A full unshielded opponent needs eight hits. Opponents may already have taken damage from other players or the shrinking zone.

Run `node tests/gameplay.mjs` for health, shield, equipment, terrain, doorway and skeleton checks. Run `node tests/interior.mjs` to exercise stances, loot collection and damage in Chrome against a stationary test opponent.

## Loading, terrain and sound

The match loader reports setup milestones, including generating the island, rigging the players, preparing audio and compiling shaders. The percentage tracks completed work stages rather than elapsed time. The flight clock starts after the warm-up render.

The movement system samples the same triangles as the visible terrain. Run `node tests/environment.mjs` with Chrome installed to compare those heights against ray intersections and capture the loader, hill climb, descent and river crossing. It saves screenshots to `/tmp/war-start-*.png`.

Use the speaker button in the lobby to enable or mute the synthesized Web Audio soundtrack and effects. Footstep sounds change with surface type. The wind changes with altitude, and river ambience fades with distance.

## War Start match systems

Eight buggies are marked in yellow on the minimap. Acceleration, braking, steering, slope, water resistance and wet grip affect handling. High-speed impacts or three direct player hits break the orange timber barricades. Houses remain intact. The pulse shield blocks incoming combat damage for three seconds, recharges in 26 seconds and offers no protection from the storm.

The weather and lighting clock starts on landing. A day lasts 76 seconds. Rain cycles separately, reduces visibility and quiets indoors. Bots initially cooperate in groups of three, sharing recent sightings and approaching from different directions. They become independent when five or fewer players remain or the zone radius reaches 60 metres.

The six-second elimination feed identifies the source and victim. Open the match log on the result screen for the full history. Completed matches award 25 XP plus 20 per elimination. First place adds 75 XP and second through fifth add 25 XP. Each 100 XP earns a level. Classic and Circuit are available immediately. Solar, Frost and Eclipse unlock at levels 2, 3 and 5. Changing the body or leg color switches back to Classic. XP and outfit choices are stored locally in the browser.

Run `node tests/war-start.mjs` for the driving, destruction, weather, elimination and progression scenarios.
