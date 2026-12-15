# Aether Island

A browser-based 3D island experience built with Three.js. This project preserves the original Residents' Tower and its 24-flat apartment claiming flow.

## Current project features

- Procedural island terrain with a beach, mountain, volcano, waterfall and lagoon
- Animated ocean, waterfall and volcano smoke/lava
- Walk mode with keyboard and mobile joystick controls
- Drone camera presets
- Residents' Tower with 6 floors and 24 selectable flats
- Flat claim/release modal and browser-local persistence

## First visual upgrade

- ACES filmic tone mapping and sRGB output
- Improved daylight, sky fill and shadow quality
- Adaptive rendering resolution and shadow-map size for mobile vs desktop
- Smoother terrain shading, richer water material, tropical palms/broadleaf trees and scattered rocks
- Residents' Tower facade trims, balcony details and glass railings
- Pause the render loop while the browser tab is hidden

## Run locally

The page uses an import map to load Three.js from unpkg. From this folder, run:

```bash
npm install
npm run start
```

Then open the local URL printed by the server. For best results, use a current desktop or mobile browser with WebGL enabled.

## Important data limitation

Apartment claims are currently stored in `localStorage` on the visitor's device. They are not yet shared between devices or players. Shared ownership requires a backend service and server-side validation; multiplayer is a later development milestone.

## Suggested next milestones

1. Replace the placeholder explorer with a rigged, animated character and third-person camera controls.
2. Add terrain texture layers, better shoreline, detailed buildings, roads and points of interest.
3. Add swimming, vehicles and interaction prompts.
4. Add server-backed accounts and apartment ownership.
5. Add multiplayer presence, chat and moderation.
6. Add missions, inventory, NPC routines, wildlife and save/load.
7. Profile and tune quality presets for low/mid/high-end phones and PCs.


## Updating the existing GitHub repository

This archive is intended to replace the matching project files in your existing `aether-island` repository, not create a new repository. Keep the same folder structure (`css/` and `js/`). Before replacing files, download a copy of the current repository as a backup. Upload the extracted files and folders, then commit the changes.

The `localStorage` apartment claim data lives in each browser and is not part of the source files. Replacing the project files does not create shared ownership or a multiplayer database.
