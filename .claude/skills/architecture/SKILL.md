---
name: architecture
description: Use when orienting in the Starry Little Days codebase — answering "how does X work" or "where is Y", starting a first task in this repo, tracing the boot/game loop, understanding the save system, warps, registries, or the dev harness, or judging whether a planned feature hits a capacity limit.
---

# Starry ☆ Little Days — architecture map

A toddler life-sim in strict TypeScript. The Three.js WebGL 2 canvas
sits behind the original 2D canvas. Models and pixel art are procedural;
audio is synthesized live. Fonts and their licenses are in `css/fonts/`. esbuild bundles `src/main.ts` into `dist/game.js`, the
only script `index.html` loads. `npm run build` = typecheck + bundle;
`npm run watch` rebuilds on save; `npm run check` = build + both
original validators and the 3D tests. Three.js is bundled locally.

## Modules (src/)

| File | Exported global | Owns |
| --- | --- | --- |
| `types.ts` | (types only) | shared interfaces: `GView`, `Npc`, `Animal`, `MapData`, `Warp`, `Minigame`, `Dir` |
| `audio.ts` + `soundscape.ts` | `AudioSys` | `SONGS`, lookahead, SFX, master mix, stereo ambience, footsteps and optional local narration |
| `three/` | internal `WorldView` | `stage.ts` camera and lighting; `land.ts` maps; `shapes.ts`, `characters.ts`, `garden.ts`, `props.ts`, `rides.ts` models; `title.ts`, `hud.ts` art and hit regions |
| `toybox.ts` + `three/toys.ts` | internal | Toy Box shelves (Playtime and ABC & 123) and button; independent 3D minigame sets rendered by the shared Stage |
| `swimming.ts` + `three/swimming.ts` | internal | classic and 3D swimming shared by the world and Splash Dash |
| `route.ts` | internal `route` | short obstacle detours for 3D taps, using the existing collision and warp tests |
| `sprites.ts` | `SpriteLib` | every tile painter (`PAINT`), character/animal pixel templates, sticker icons (`ICONS`), canvas cache built once by `build()` |
| `maps.ts` | `Maps` | map grids (`DATA`), solidity (`SOLID`), doors (`DOORS`), bus links (`LINKS`), warp resolution (`init()`/`warpAt`) |
| `entities.ts` | `Entities` | `NPCS` (schedules + dialogue), `ANIMALS`, `STICKERS`, `SHOP_ITEMS`, `SKILLS` |
| `minigames.ts` + `minigames/` | `Minigames` | registry (`register(name, Ctor, meta)`) in `minigames.ts`; one module per game in `src/minigames/<id>.ts`; shared bases + drawing helpers in `src/minigames/shared.ts` |
| `ui.ts` | `UI` | dialogue boxes, HUD, toasts, title, sticker book, journal, M-key map, day/night tint, and the tap tests that mirror those layouts (`dialogTap`, `bookHit`, `titleHit`) |
| `touch.ts` | `Touch` | the on-screen controls for tablets: button layout per screen, pointer plumbing, drawing. A **leaf module** — it imports nothing, so `ui.ts` and the minigames can call `Touch.on()` for "tap" vs "press" wording without a cycle |
| `main.ts` | `Game` | the game loop, world sim, save/load, interactions, play animations, input |

Modules never reach into each other's internals; everything crosses
through the exported objects above.

## Boot and loop

`index.html` → `dist/game.js` → (module init only) → `window` `load`
event → `Game.init()` (grep `function init` in main.ts) →
`SpriteLib.build()` pre-renders every sprite to offscreen canvases,
`Maps.init()` resolves all warps → `requestAnimationFrame(loop)` →
`loop` calls `update(dt)` then `draw()` forever. Each simulation step is at most 50ms.

`main.ts` runs a state machine in the `state` variable:
`title | play | toybox | minigame | book | journal | map | debug | summary`. `play` is
the walking-around world; `minigame` delegates `update/draw/key` to the
active `mg` object; `summary` is the end-of-day screen; `debug` is the
backtick-triggered dev warp menu (teleport to any map via
`Maps.entryPoint()`, or launch any minigame directly, bypassing
energy/star economics — see `debugWarpTo`/`debugPlayGame` in main.ts).
## Input (keys and fingers)

Both input paths funnel into **one** function, `doAction(act, repeat)`
in main.ts. `act` is `left | right | up | down | action | back`
(`CODE_MAP`), a screen action `book | journal | map | music | toybox | debug`
(`SCREEN_MAP`), or a single letter for a `inputMode = 'letters'`
minigame. `onKey` maps a `KeyboardEvent` to one and calls it; the
touch layer calls the same thing with `press`/`release` (held
directions land in the `held` set, exactly like keys).

`Touch.attach(canvas, handlers)` in `init()` wires pointer events to
`doAction`, plus `tapAt(x, y)` for taps that miss every button — those
are routed per screen (a dialogue page turn, a sticker, a title
option, or `mg.touch()`). In the `play` state a miss means "go there". In 3D the touch layer
distinguishes drag and pinch from tap before releasing a walk. Camera
buttons use `doAction` like keys (Q/R turn, C resets). `tapAt` uses
`WorldView.pick` (projected models then a ground ray), or `camera()`
in classic mode, to obtain tile coordinates and calls `walkToward`, which sets the `walk` goal that `updatePlayer` steers by
(grep `tap to walk` in main.ts). `aimAt` decides whether the tap meant a
thing rather than a patch of floor — within `AIM` tiles of an NPC,
critter or the bike it stores a `WalkTarget`, so `walkStep` re-aims at
them as they potter about and `arrive` faces them and calls `interact()`.
Held directions always win (`updatePlayer` drops the goal), and the walk
ends on arrival, on a stuck check, or after `WALK_GIVE_UP` seconds —
never a toddler shoving a wall forever. `dropInput()` clears keys and
the goal together wherever the world changes (warp, cutscene, blur). The buttons themselves are rebuilt from
`touchContext()` whenever the screen changes, and the on-screen layer
turns itself on when `matchMedia('(pointer: coarse)')` matches or the
first finger lands, so desktop play is untouched. `Touch.sync()` runs
each frame so a thumb resting on the d-pad keeps walking across a
warp (the touch answer to key auto-repeat).

## The tile-character registry

Every map is an array of equal-length strings; every character is a
tile. A character must be registered everywhere it matters:

| What | Where | Grep |
| --- | --- | --- |
| painter (required) | `src/sprites.ts` | `const PAINT` |
| impassable | `src/maps.ts` | `const SOLID` |
| M-key map color | `src/ui.ts` | `MAP_COLORS` |
| map name tag | `src/ui.ts` | `PLACE_NAMES` |
| E-press flavor text | `src/main.ts` | `const FLAVOR` |
| E-hint bubble | `src/main.ts` | grep `bvyQdgwh` |

Also check `src/three/land.ts` (terrain, interactive target and prop
dispatch), `props.ts` and `rides.ts`. Models face +Z, with height on
Y; map (x, y) maps to (x, 0, y) in world space. Keep a movable pivot
outside a `batch()`; rigid children are collapsed into instanced meshes.

Doors are chars in `Maps.DOORS` (outer map → interior; interiors exit
via the `x` mat tile). Bus stops link outdoor maps via `Maps.LINKS` —
town is the hub: `B`→city, `6`→beach, `7`→farm. See the `add-area`
skill before touching any of this.

## Save system

`localStorage['starry-little-days']` holds `{ v: 1, G }` where `G` is
the `GState` interface at the top of main.ts (day, tmin, stars, energy,
skills, hearts, stickers, duckFood, treats, toys, fedDay, done, talked,
counts, fun, flags). Saving happens on sleep (`newDay` → `save()`).
**Rule: every new `G` field must get a default in BOTH `freshG()` and
`load()`** — `load()` does `Object.assign(freshG(), raw.G)` plus
per-field merges for nested objects, so an old save missing your field
must still produce a complete `GState`.

## Minigames

Class registry in minigames.ts: `api.register(name, Ctor, meta)` where
`meta` (`MinigameMeta`) carries label, energy/minutes/minEnergy
economics, smoke-test `keys`, and a description. Launchers call
`Minigames[name](done)` or `Minigames.create(name, done)`; economics are
read via `Minigames.meta(name)`. `toybox` remembers its origin: P from
title opens free play; P from play uses normal day rewards. Games with
`createScene()` supply a separate scene while the world or title garden
stays mounted. The main loop renders it and disposes it on exit. Games
with `direct: true` provide touch targets instead of the stock pads.
`minigames/learning.ts` owns the five-turn lessons and answer blocks;
`three/alphabet.ts` and `minigames/flatcargo.ts` supply A–Z pictures.
`MINIGAMES.md` is the full guide.

## Dev harness

Both validators load the **built bundle** (`dist/game.js`) in a node
`vm` with stub canvas/window — build first. The bundle exposes
`window.Starry = { Game, Maps, Entities, SpriteLib, AudioSys, UI,
Minigames }` (grep `Starry =` in main.ts) as the tooling hook; it is
also available in a real browser console.

- `dev/check.js` — data validation: map row lengths, every char has a
  painter, warps/doors/bus links land on walkable tiles, NPC schedule
  spots walkable, critter wander ranges dry, song note syntax + track
  sync, sticker/icon/award integrity, minigame registration + launcher
  references.
- `dev/smoke.js` — behavior: builds every sprite, draws every overlay
  for every map, plays **every registered minigame to its result
  screen** by mashing its `meta.keys`, then boots the real game loop
  and mashes keys through simulated play.

The VM takes the classic branch. `npm run check:world` runs
`tests/world.js` against real scene graphs and camera math without a
GPU. Playtest WebGL rendering, gestures and audio in a browser as well.
Open `?classic` to compare the same save in the pixel view.

## Capacity cliffs (verified limits)

- **Tile characters: effectively exhausted.** 92 printable ASCII chars
  already have painters; only `` ` `` and `\` remain (both hostile in
  string literals). Escape hatch: single-code-unit Unicode chars
  (e.g. `¤`, `é`) work — grids index by UTF-16 code unit — but **never
  emoji** (2 code units; breaks row-length checks and indexing).
- **Sticker book: 48 of 48 slots used.** 8 cols × 6 rows at cell 84
  exactly fits the 768px canvas. Sticker 49 requires resizing the grid
  in `drawBook` (src/ui.ts, grep `cols = 8, cell = 84`) *and* the
  B-key nav constant in main.ts (grep `cols = 8`).
- **Journal friends: 5 rows fit, 4 used.** Panel is 640px tall from
  y=40; friend rows start ≈y=462 at 46px each (grep `drawJournal` in
  ui.ts). A 6th friend needs a layout change. Skills section is full at
  4 (rows of 62px).
- **UI canvas is fixed 1248×768** (index.html); every screen hardcodes
  those proportions. The browser scales it to fit (`aspect-ratio` +
  `max-width/height` in css/style.css), so on an iPad it letterboxes
  into ~1164×716 CSS px. The touch buttons are drawn in the same
  1248×768 space and scale with it — never size a control in CSS
  pixels, and keep the bottom corners free in new screens.
- Day runs 7:00–22:00 game time (`DAY_START`/`DAY_END` in main.ts),
  1 real second = 2 game minutes.

## Where to go next

| Task | Skill |
| --- | --- |
| new minigame | `add-minigame` (+ `MINIGAMES.md`) |
| new map / building / tile | `add-area` |
| new NPC or critter | `add-character` |
| new activity / sticker / animation / toy | `add-activity` |
| new song or sfx | `add-music` |
| pixel art conventions | `pixel-art` |
| the quality bar for new ideas | `design-principles` |
| something is broken | `debugging` |
| "am I done?" | `verifying-changes` |
