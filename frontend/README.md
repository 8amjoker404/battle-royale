# Outlaw • Sunset Cay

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
| Pause | Escape or pause button | Pause button |

The canopy opens automatically at 28 m. Blue crates give shields and green crates restore health. Houses provide exterior cover. The purple boundary starts closing 12 seconds after landing. The last surviving player wins.

## Project guide

- `src/pages` contains the lobby and match HUD.
- `src/components/Preview.jsx` renders the rotatable character.
- `src/game/models.js` builds the avatar, plane, canopy and shared scene objects.
- `src/game/island.js` generates the island, loot, safe zone and building collision bounds.
- `src/game/run.js` handles the match loop, controls, camera, opponents and results.

Run `npm run lint` and `npm run build` for static checks and the production bundle. With Chrome installed, `node check.mjs` starts a temporary Vite server and tests customization, deployment, ground controls, pause, results, replay and the mobile lobby. It writes screenshots to `/tmp/br-*.png`.

On phones, use landscape orientation. Portrait pauses play until you rotate back. Run `node tests/controls.mjs` for keyboard mapping, motion and emulated multitouch tests.
