# Starry ☆ Little Days — agent guide

A cozy life-sim about a toddler named Starry. Strict TypeScript in
`src/`. A Three.js WebGL 2 world sits beneath the 1248×768 UI canvas;
`?classic` or no WebGL uses the original pixel world. Art and sound are
generated in code; fonts are in `css/fonts/`. esbuild bundles
`src/main.ts` → `dist/game.js` (generated, gitignored) — the only
script `index.html` loads.

## Commands

```sh
npm run build     # tsc --noEmit + esbuild bundle  (dist/ is stale until you run this)
npm run watch     # rebuild on save; refresh the browser to see changes
npm run check     # build + data checks + headless playthrough + tests/world.js (3D)
```

**A change is done only when `npm run check` is green.** The smoke test
boots the real bundle with a stubbed canvas and plays every registered
minigame to completion. In a browser, `window.Starry.*` exposes all
modules for console debugging.

## Iron rules (violating these breaks players or the build)

- **Kindness invariants** — the player is a toddler. Always ≥1 star, no
  fail states, misses get a gentle chime and encouraging words, timeouts
  move the player forward, every state has an exit. Key repeat is OFF in
  minigames: design for taps, never holds.
- **Keys and fingers stay in step.** The game is played on an iPad as
  well as a keyboard: both go through `doAction()` in main.ts, and
  `src/touch.ts` draws the on-screen buttons for whatever the current
  screen accepts. A new key needs a button; a new screen needs a tap
  answer (`tapAt`); a new minigame gets its buttons from `meta.keys`.
  Toy Box games use `meta.direct` for tappable models instead of pads.
  A game with `createScene()` still needs a classic canvas fallback.
  Keep the bottom corners of any new screen free — buttons live there.
- **Save keys are forever.** NPC ids, sticker ids, `funReward`/game ids
  live in `localStorage` saves — never rename or reuse. Any new field on
  `G` goes in BOTH `freshG()` and the old-save defaults in `load()`
  (src/main.ts).
- **One character = one tile.** Map tiles are single string characters.
  Cover the 3D version in `src/three/land.ts` and its model helpers as
  well as the six classic registries (see the `add-area` skill). Printable ASCII
  is exhausted — only `` ` `` and `\` remain. Use single-code-unit
  Unicode (`'¤'.length === 1`); never emoji (`length === 2` corrupts
  grids).
- **Capacity cliffs**: the sticker book holds exactly 48 stickers
  (currently 48/48 — the 49th needs a `drawBook` layout change); the
  journal fits 5 friend rows (4 used).
- **Never edit `dev/` to onboard new content** — the validators discover
  minigames, tiles, NPCs, and stickers from the registries automatically.

## Where the knowledge lives

Skills in `.claude/skills/` are the maintainer's handbook; every claim
in them is verified against this codebase. Route by task:

| Task | Skill |
| --- | --- |
| First non-trivial task / "where is X?" | `architecture` |
| Something is broken / check fails | `debugging` |
| "Am I done?" / before committing | `verifying-changes` |
| Designing any new feature or content | `design-principles` |
| New minigame or launcher | `add-minigame` (+ `MINIGAMES.md` at repo root) |
| New map, interior, or tile type | `add-area` |
| New NPC or feedable critter | `add-character` |
| New E-interaction, sticker, animation, shop item | `add-activity` |
| New song or sound effect | `add-music` |
| Sprite/tile/icon art | `pixel-art` |
| Picking what to build next | `ROADMAP.md` at repo root |

If you change a convention, update the matching skill in the same
commit — the skills are load-bearing documentation.

## Working conventions

- The human owner commits to `main` concurrently — run `git status` and
  `git log --oneline -5` before assuming tree state, and never revert
  changes you didn't make.
- Small fixes: commit directly on `main`. Large features: a branch,
  merged with `--no-ff`, branch deleted after. Subjects are short and
  imperative; bodies are concrete bullets.
- `README.md` is player-facing — update it when gameplay changes,
  not for internals.
