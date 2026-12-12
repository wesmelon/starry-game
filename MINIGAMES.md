# Minigame Developer Guide

How to add a minigame to Starry ☆ Little Days. Written so that a developer
(human or AI agent) can build, wire up, and verify a new game **without
reading the rest of the codebase first**. A minigame is split across a small
set of focused files:

1. `src/minigames/<id>.ts` — the game class and any private constants/helpers.
2. `src/minigames/shared.ts` — shared bases, drawing helpers, common types.
3. `src/minigames.ts` — the registry import plus `api.register(...)` metadata.
4. One launcher in the world — an NPC or a tile (see "Launching from the
   world" below).

The headless smoke test picks up new games automatically from the registry,
so there is nothing to update in `dev/`.

## The 60-second recipe

1. Create `src/minigames/fireflies.ts` and export a class extending
   `BaseMinigame` (or `ChoiceQuizMinigame` for three-card quizzes).
2. Import the class in `src/minigames.ts` and register it with metadata:

   ```ts
   api.register('fireflies', FirefliesMinigame, {
     label: 'Firefly Catch',            // shown in menus & day summaries
     energy: 8,                         // energy Starry spends (default 12)
     minutes: 25,                       // in-game minutes spent (default 40)
     minEnergy: 10,                     // needed to start (default 15)
     keys: ['left', 'right', 'action'], // inputs the smoke test mashes
                                        // (and the touch buttons offer)
     back: true,                        // only if Esc / ❚❚ does something
     description: 'Catch blinking fireflies in a jar at dusk.',
   });
   ```

3. Give it a launcher (NPC `game:`/`freeGames:` in `src/entities.ts`, or a
   tile interaction in `src/main.ts` — examples below).
4. `npm run check` — typecheck, bundle, data checks, and the smoke test,
   which plays your game to completion using `keys`.

That's it. `dev/check.js` will fail loudly if a launcher references an
unregistered name or a registration is missing `label`/`keys`/`description`.

## Contract

A minigame instance must expose (the `Minigame` interface in
`src/types.ts`):

```ts
key(act: string): void;      // 'left' | 'right' | 'up' | 'down' | 'action' | 'back'
update(dt: number): void;    // dt is seconds (~0.016)
draw(g: CanvasRenderingContext2D, in3D?: boolean): void;   // 1248×768 canvas
createScene?(): ToyScene;                 // optional 3D layer under draw()
touch?(x: number, y: number): void;        // optional: a tap that missed the buttons
```

and call `done(stars, perfect)` exactly once when the player leaves the
result screen. Extending `BaseMinigame` gives you all of that plumbing.
Set `inputMode = 'letters'` only for games that need raw alphabet keys
instead of the normal action mapping.

**Input model — important:** the game receives discrete keydown events
only. Key **repeat is disabled** while a minigame is open, so "hold to
move" does not work. Design around taps: lane switching (`shells`,
`bubblepop`), alternating mashes (`swim`), matching prompts
(`ballet`, `balloonbop`, `veggies`), or letter prompts (`hopscotch`).

**Touch (iPad) comes free** — `src/touch.ts` builds the on-screen
buttons from your registration, so a new game is playable with fingers
the moment it is registered:

| Registered `keys` | Buttons the player gets |
| --- | --- |
| two side keys (`left`, `right`) | two big paddles |
| any other arrows | the d-pad, bottom left |
| `action` | the big E button |
| `back: true` | a small ❚❚ button, top left |
| `inputMode = 'letters'` | the A–Z keyboard along the bottom |

The intro and result screens show one big E instead, and a tap anywhere
on them counts as E (`BaseMinigame.touch`). Override `touch(x, y)` if
something *inside* your game should be tappable — `ChoiceQuizMinigame`
does it so a tap points at an answer card and a second tap on the same
card chooses it. Keep the bottom ~200px and the bottom corners free of
anything the player must see: that is where the buttons sit.

**Rules (all games follow these):**

- Award 1–3 stars via `complete(stars, perfect)`; `perfect` earns a bonus
  star from the launcher. Everyone gets at least one star — this is a
  kind game (`complete` clamps for you).
- The game must always have a path to finish under its registered
  `keys`. Timed games can advance on a miss; toddler-paced games can wait
  indefinitely, but every prompt must accept one of the registered keys.
- Keep it under a minute of real play.
- Randomness is fine, but never randomize away winnability.

## BaseMinigame

```ts
class BaseMinigame {
  phase: string;    // 'intro' → 'play' → 'result' (add your own like 'show'/'wait')
  t: number;        // seconds since creation (update() advances it)
  rt: number;       // seconds on the result screen
  start(): void;                                // intro → play; play a start sfx
  handleInput(act: string): void;               // input during play — override
  updatePlay(dt: number): void;                 // per-frame logic — override
  complete(stars: number, perfect: boolean);    // → result screen + fanfare/yay sfx
  draw(g: Ctx): void;                           // you write this one entirely
}
```

`key()` already handles: `action` on the intro calls `start()`; `action`
on the result screen (after 1s) calls `done`. Everything else lands in
`handleInput`. A typical `draw()` looks like:

```ts
draw(g: Ctx) {
  const W = g.canvas.width, H = g.canvas.height;
  /* background */
  if (this.phase === 'intro') { /* panel + how-to-play + "Press E!" */ return; }
  if (this.phase === 'result') {
    resultScreen(g, W, H, 'Nice title!', this.score + ' of ' + this.total + '!', this.stars, this.rt);
    return;
  }
  /* play scene */
}
```

## 3D games and the Toy Box

A game can implement `createScene()` to return a `ToyScene` from
`src/three/toys.ts`. Build the scene once and animate its objects from
the game's state in `set.animate(t)`. `main.ts` renders it through the
existing WebGL renderer and disposes it on exit. Never update gameplay
or trigger sounds from the render path: classic mode and the smoke test
skip scene creation entirely. Draw the controls in both versions and a
full background when `in3D` is false. See `swim.ts` for a game using
the normal intro, paddles and finish screen with this setup.

Toy Box games extend `ToyGame` in `src/minigames/toy.ts`.
The shelf is their intro: play starts immediately. `direct: true`
replaces the stock pads with tappable toys and a return arrow.
Keep `keys` for keyboard and smoke tests. Use `play(i)` to begin a
turn and `advance(previous)` for timed events. Repeated taps during
motion are ignored. After `helpAt` idle seconds (default 8), `guide()`
chooses a real helper move. The player gets 1–3 stars according to
participation. `tests/world.js` exercises the scenes, repeated taps
and idle finish.

`LearningToy` in `src/minigames/learning.ts` adds five turns and a replay
control (↑ or the circular arrow). Ducky Count varies `choices` and
`target(i)` with the flock. `BlockLesson` handles three randomized
answers and same-question retries for ABC Express and Picnic Plus.
The train’s cursor advances only on a completed match, stays in memory
between rides and never touches a save. `src/three/alphabet.ts` pairs
each word with a lazily built wagon model; `flatcargo.ts` supplies the
matching classic pictures. `AudioSys.speak()` only uses installed English
voices. Never rely on speech for instructions, timing or progress.

## ChoiceQuizMinigame (three-card quizzes)

`school`, `math`, and `art` are ~60 lines each because this base class does
the whole quiz loop: card selection with ←/→, answer feedback colors,
scoring (3★ all correct, 2★ ≥60%, 1★ otherwise, perfect = all), intro and
result screens. You provide:

```ts
class MyQuiz extends ChoiceQuizMinigame {
  constructor(done: MinigameDone) {
    super(done, {
      title: 'Quiz Time!',                    // intro heading
      introLines: ['...', '...', 'Press E to start!'],
      introSprite: 'doodle',                  // teacher on the intro screen
      footerSprite: 'starry',                 // Starry at the bottom during play
      resultTitle: 'All done!',
      // optional layout: rounds, cardY/cardW/cardH/cardGap, promptSize...
    });
  }
  buildQuestion(): QuizQuestion {
    // return { prompt: 'Find the X!', opts: [a, b, c], ans: indexOfCorrect }
    // extra fields are allowed and come back via this.q!
  }
  drawOption(g: Ctx, opt: any, cx: number, cy: number) { /* draw one card */ }
  drawBackground(g: Ctx, W: number, H: number) { /* scene behind everything */ }
  drawPlayExtras(g: Ctx, W: number, H: number) { /* e.g. the objects to count */ }
}
```

## Drawing toolkit

Helpers live in `src/minigames/shared.ts` — prefer these over new utilities:

| Helper | What it does |
| --- | --- |
| `panel(g, x, y, w, h, fill)` | rounded soft-shadow card (use `'#fff8ee'`) |
| `label(g, txt, x, y, size, col, align?, weight?)` | outlined text, centered by default |
| `rr(g, x, y, w, h, r)` | rounded-rect path (then `g.fill()`/`g.stroke()`) |
| `starPath(g, cx, cy, r)` | 5-point star path |
| `drawStars(g, cx, cy, n, t)` | the 3-star result row (resultScreen calls it) |
| `resultScreen(g, W, H, title, sub, stars, rt)` | complete result overlay |
| `sprite(g, name, dir, frame, x, y, scale)` | draw a character, feet at (x, y) |
| `pickN(arr, n)` | n random distinct elements |
| `DIRS`, `ARROW_GLYPHS` | `['up','down','left','right']` and `↑ ↓ ← →` |

Characters for `sprite()`: `starry`, `mom`, `msbloom`, `coach`, `madame`,
`mrscoop`, `luna`, `mia`, `theo`, `paige`, `bram`, `honey`, `rosie`,
`sandy`, `fern`, `doodle` (dirs `down/up/left/right`, frames 0–2).
16×16 pixel icons via `SpriteLib.icon(name)` — `shells` rains
`icon('shell')`, `veggies` pops `icon('carrot')`.

House style: pastel scenes, chunky rounded shapes, `'#fff8ee'` panels,
headings in `'#b85c8a'`, body text `'#5a4a6a'`, gold accents `'#ffd95f'`.
Sounds via `AudioSys.sfx(...)`: `blip` (move), `star`/`pop` (success),
`deny` (gentle miss), `confirm`, `yay`, `fanfare`, `sparkle`, `whee`.

## Launching from the world

**A. An NPC hosts one game** (`src/entities.ts`) — talk to them, get a
play/chat choice:

```ts
{ id: 'sandy', ..., game: 'shells',
  gamePrompt: 'The tide washed in a WHOLE bunch of shells! Want to play?' }
```

**B. An NPC offers extra games besides talking/teaching** (`freeGames`):

```ts
{ id: 'msbloom', ..., teaches: 'school',
  freeGames: [{ game: 'math', label: 'Play Number Time' }],
  freeGamePrompt: 'Want to play a little number game?' }
```

**C. A tile launches it** (`interact()` in `src/main.ts`) — keep the
original simple interaction as a menu option:

```ts
if (ch === 'V') {
  UI.choose('Bubble Stand', 'A tray of bubble wands glitters in the sun.', [
    { label: 'Play Bubble Pop', value: 'game' },
    { label: 'Blow bubbles', value: 'blow' },
    { label: 'Not now', value: null },
  ], v => {
    if (v === 'game') startFunGame({ name: 'Bubble Stand' }, 'bubblepop');
    else if (v === 'blow') { /* the old interaction */ }
  });
  return;
}
```

Fun games pay stars **once per day** (state key `game_<id>` — ids are
forever, don't reuse them) and always cost `meta.energy` and
`meta.minutes`. Repeat plays are "just for fun".

**D. A scheduled class** is the heavyweight option: add a `CLASS_INFO`
entry in `src/main.ts` (label, skill, firstSticker, prompt, days 0=Mon…6=Sun,
from/to hours), a skill ladder in `Entities.SKILLS`, milestone stickers in
`endClass`, and a teacher NPC with `teaches: '<type>'`. Classes grant
skill XP and follow the weekly schedule; follow `art` end-to-end as the
reference.

**E. Toy Box** — `src/toybox.ts` groups ids into shelves of three.
The top-right button or ↑/↓ switches between Playtime and ABC & 123.
P or the gift button opens the box from the title (no save or day
changes) or play (normal `startFunGame` rewards). Finish or back out to
return to the same shelf; going back again restores the original screen.

## Current games

| id | label | launched by |
| --- | --- | --- |
| `school` | Letter Time | Ms. Bloom, weekday mornings (class) |
| `swim` | Splash Dash | Coach Finn, Tue/Thu (class) |
| `ballet` | Waltz Steps | Madame Plié, Mon/Wed/Fri (class) |
| `art` | Painting Time | Mr. Doodle, weekends (class) |
| `math` | Number Time | Ms. Bloom, `freeGames` |
| `stampstudio` | Stamp Studio | Mr. Doodle, `freeGames` |
| `cookiehelper` | Cookie Helper | Mrs. Honey, `freeGames` in the bakery shop menu |
| `rollerlab` | Roller Lab | Wonder Roll Park in Starbright City |
| `shells` | Shell Splash | Sandy at the beach |
| `veggies` | Veggie Round-up | Farmer Fern |
| `bubblepop` | Bubble Pop | city bubble-stand tile |
| `balloonbop` | Balloon Bop | city balloon-cart tile |
| `hopscotch` | Hopscotch Hero | city hopscotch tile, alphabet prompts |
| `acrostars` | Acro Stars | wonder roll park gymnastics mat, sequence memory |
| `peekaboo` | Bunny Peekaboo | Toy Box, left |
| `rainbowroll` | Rainbow Roll | Toy Box, middle |
| `sundae` | Sundae Stack | Toy Box, right |
| `duckcount` | Ducky Count | Toy Box → ABC & 123, left |
| `abcexpress` | ABC Express | Toy Box → ABC & 123, middle |
| `picnicplus` | Picnic Plus | Toy Box → ABC & 123, right |

The single source of truth for the playable list is the block of
`api.register(...)` calls in `src/minigames.ts` — each game's label,
economics, `keys`, and description live there. Keep each game's implementation
in its matching `src/minigames/<id>.ts` file.

## Verifying

```sh
npm run check
```

- `tsc --noEmit` — your class compiles under strict mode.
- `dev/check.js` — registration metadata is complete; every `game`,
  `freeGames`, `startFunGame(...)`, and `teaches` reference resolves to a
  registered game.
- `dev/smoke.js` — boots the real bundle headlessly and plays **every
  registered game to its result screen**, mashing your declared `keys`
  and poking `touch(x, y)` at random spots. If your game can stall
  without input, this is what catches it.

Then play it once in a browser, and once with the mouse-as-finger
(Chrome DevTools device toolbar, or a real iPad) to see the on-screen
buttons land where you expect.
