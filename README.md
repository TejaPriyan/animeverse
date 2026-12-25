# ANIMEVERSE · Cozy 2D Browser Anime RPG

**Live Game:** [tejapriyan-animeverse.vercel.app](https://tejapriyan-animeverse.vercel.app/)

[![CI](https://github.com/TejaPriyan/animeverse/actions/workflows/ci.yml/badge.svg)](https://github.com/TejaPriyan/animeverse/actions/workflows/ci.yml)

A browser 2D anime adventure: TypeScript + Vite + React (UI) + Phaser 3 (game). No backend, accounts, or paid APIs.

## Run
```
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
npm test         # Vitest (save validation, dialogue routing)
```
Controls: WASD/arrows to move, E to talk, Esc to pause. Touch devices get an on-screen pad and Talk button.

## Assets
Illustrations live in `public/assets/art/` (original filenames). `src/assets.ts` is the manifest: add a file, add one entry, reference its id from `src/content.ts`. Missing files fall back to a "?" tile.
Two uploads were intentionally NOT included because they depict recognizable third-party characters (a Spider-Man-style hero and a Doraemon-style duo). Add them only if you have the rights.
Map and sprite art in the game scene is procedurally drawn placeholder art; portraits are never used as walking sprites.

## Feature status
| Status | Systems |
|---|---|
| Implemented | Title screen, New/Continue, Sakura Coast map (movement, collisions, camera, interaction range), 3 NPCs (idle, patrol, conditional dialogue), branching dialogue with typewriter + choices that change state, multi-stage quest "The Whispering Portal" with reward, collectibles, inventory, XP/levels/coins, character collection (search, filter, locked states), world atlas, pause menu, settings, first-launch help, touch controls, autosave + backup + validation, save export/import |
| Partial | Audio (synthesized placeholder pad and blips, volume/mute work; no region tracks yet), saves use localStorage (IndexedDB and multiple slots planned), reduced-motion applies when the map loads |
| Planned | Bloomvale, Astral Frontier, Hoshimi Academy, Celestia regions (shown as locked), crafting, home customization, achievements, gallery, credits, mini-games, photo mode |

Saves are tied to this browser/device. Use Settings > Export save to move them.

## Known limits
This slice was written without the ability to run `npm install` (sandbox had no network), so it has not been built, type-checked, or played yet. Run the commands above first and fix anything the compiler reports.

## Phase 2 status
Implemented (shared systems + preview UI): friendship milestones and gift giving, branching festival side quest, crafting, 8 achievements, home grid with shop and wall/outfit choice, chibi sprites with walk frames and quest markers, save format v2 (v1 saves migrate by merging defaults).
Partial: the React UI (`App.tsx`) has not yet been updated with the Phase 2 panels; the single-file preview (vanilla UI) has them.
Planned: multiple rooms, garden planting, full furniture catalog, Bloomvale and later regions.

## Phase 3 status
Implemented: second playable region, Bloomvale Garden (unlocked by finishing The Whispering Portal via the Door of Light on the pier), reusable region hooks (`npcDefs`, `pickDefs`, `spots`, `drawWorld`) in `CoastScene`, world transitions with fade, a flower-order puzzle, a hidden area, the "The Lost Kitten" quest with a state-changing ending, three new characters, cat sprites, crafting and achievements for the region.
Planned: Astral Frontier, Hoshimi Academy, Celestia Realm (shown in the atlas as planned), region music, React UI port.

## Phase 4 status
Implemented (preview UI + shared systems): mini-game launcher with Memory Match (uses your portraits as card faces), Pier Fishing (timing) and Treasure Dig (hot/cold), results with coin/XP rewards and saved best scores, photo mode (HUD hidden, zoom control; use your device screenshot), visual polish (vignette, glow, light rays, sea sparkles, shadows, refined UI) with an Effects toggle, 2 new achievements.
Not built yet: obstacle course, rhythm game with local audio, turn-based combat arena, Astral Frontier / Hoshimi Academy / Celestia Realm, React port of the Phase 2-4 panels. No performance targets have been measured.

## Phase 3 complete (all five regions)
Sakura Coast, Bloomvale Garden, Astral Frontier, Hoshimi Academy and Celestia Realm are playable and chained by doors (each unlocked by finishing the previous region's quest). Astral, Academy and Celestia are data-driven: add a `RegionCfg` in `src/game/ThemedScene.ts`. Quest objective types in use: talk, collect, deliver, hidden object, puzzle, social, mini-game, multi-stage with choices. The main story ends in Celestia with a two-way final choice.
Still planned: obstacle course, rhythm game with local audio, turn-based combat arena, region music, React port of the Phase 2-4 panels, IndexedDB saves. Assets: 26 illustrations catalogued; one upload (a straw-hat character) was intentionally excluded as third-party IP.

## Phase 4 complete
All six mini-games: Memory Match, Pier Fishing, Treasure Dig, Cloud Hop (obstacle course), Rhythm Stage (your own audio file, analyzed locally in the browser; beat detection is approximate; demo beat included) and Star Arena (turn-based combat). Region music is generated per region (Web Audio). Three save slots. Pure logic lives in `src/rhythm.ts` and `src/combat.ts` (unit-tested).
Still planned: React port of the Phase 2-4 panels, IndexedDB-backed saves, authored music tracks, measured performance targets.

## Latest status
- The React UI (`src/App.tsx`) now includes every panel from the single-file preview: Home, Achievements, Mini-games, crafting, gifts, photo mode, chapter cards, save slots, all five regions. The six imperative mini-games live in `src/ui/minigames.ts` (plain DOM/canvas, mounted by React).
- Saves: localStorage is the fast path and every save is mirrored to IndexedDB; `hydrate()` restores a slot from IndexedDB if localStorage was cleared.
- Verified in this environment: the logic modules type-check under `tsc --strict`; the React bundle and the published preview were each driven through menus, dialogue, a quest step, all six mini-games, Home placement, photo mode and save/continue in headless Chromium (with Phaser stubbed, because Phaser is not installed offline). Not verified here: real Phaser rendering, `npm run build` with full React/Phaser type definitions, phone/touch behaviour, performance.

## Finished
Gallery (illustrations unlock through play), Credits, three home rooms, garden planting/harvesting (60 s growth), a collection shelf, and per-region ambient sound (filtered noise following the Effects volume) complete the original feature list. Remaining caveats: music is generated rather than authored, NPC daily schedules (marked optional) are not implemented, and real Phaser rendering, `npm run build` type-checking and device performance were not verifiable in the authoring environment (no network).
