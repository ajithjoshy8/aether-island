# Aether Island 2.0

A redesigned, mobile-and-PC-ready 3D open-world browser game built with **Three.js**, preserving the 24-apartment **Residents' Tower** claiming system while expanding the island with dynamic weather, vehicles, quests, NPC residents, shops, outfits, and a live radar mini-map.

## Folder Structure

- `index.html` — Main HTML shell, HUD, radar mini-map, drawers, and modals
- `css/style.css` — Responsive PC & mobile glassmorphic UI and touch controls
- `js/world.js` — Multi-biome terrain heightmap, animated ocean, palms/pines, volcano, waterfall, and dynamic weather particles
- `js/tower.js` — 6-floor Residents' Tower with all 24 claimable apartments (`Flat 101`–`Flat 604`) and `localStorage` persistence
- `js/character.js` — Articulated explorer character rig, outfits, emotes, Hover-Buggy, Speedboat, and `assets/character.glb` support
- `js/gameplay.js` — Interactive NPCs, Harbor Market shop, collectible Aether Coins, and exploration quests
- `js/main.js` — Scene loop, weather/lighting controller, radar renderer, and UI state
- `assets/` — Drop any custom rigged `.glb` model here named `character.glb` to automatically override the built-in character rig
