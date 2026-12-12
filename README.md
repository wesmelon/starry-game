# Starry ☆ Little Days

A cozy Stardew-style life sim about a toddler girl named Starry — going to
school, splashing through swim class, twirling at ballet, painting at art
class, making friends, and collecting stickers in the little town of
Starview Meadow. Hop a bus and three more places open up: **Starbright
City** (library, toy store, bakery, carousel, petting zoo), **Shelly
Shores** (a sunny beach with shells, palm trees, and a crab named Snippy),
and **Sunny Hooves Farm** (a pony, chickens, a piglet, and Daisy the cow in
her big red barn).

Explore from above in **3D**. Turn the camera around Starry’s cottage,
zoom in on her pink bike or look inside the little shops. Roofs and trees
move out of the way when they would hide her. Try the six **Toy Box**
games or race Ducky in 3D. The sticker book, journal and other minigames
keep their original illustrated look.

The 3D models, pixel art and soundtrack are made in code. Three.js ships
inside the game, and the fonts are local too. No downloads during play.

## How to run

Build once, then open `index.html` in any modern browser — it works
straight from disk:

```
npm install
npm run build

# Linux
xdg-open index.html

# macOS
open index.html

# Windows / WSL
explorer.exe index.html
```

Or serve it if you prefer:

```
python3 -m http.server 8000
# then visit http://localhost:8000
```

Choose **Play** or press **Enter**. A new 3D game starts just outside
Starry’s front door. Tap the pink bike to get riding, or the door to go
inside. **Continue** wakes Starry up at home.

Prefer pixels? Open `index.html?classic` (or add `?classic` to the
server URL). This version also opens automatically without WebGL 2.
Both views use the same save when played in the same browser at the
same address. Sound starts on the first key press or tap.

## Open the Toy Box

Tap the yellow **Toy Box** on the title screen for a quick game without
starting a day or touching a save. Or tap it under the clock while out
and about: each game takes ten in-game minutes, costs no energy and
earns stars the first time you play it each day.

- **Bunny Peekaboo** — Spot the wiggly ears and tap the bush. Peekaboo!
  If you need a clue, Bunny peeks a little higher.
- **Rainbow Roll** — Tap the pins to bowl. Two sets to knock down, and
  the ball can bounce over to help with the ones still standing.
- **Sundae Stack** — Tap four scoops in any order, then top your tower
  with cherries, a cookie star or stripy wafers.

Tap **ABC & 123** at the top right to find three more toys:

- **Ducky Count** — Tap each duckling once. Each one hops and gets a
  number. The flock grows from one to five, and a second tap on the
  same duck just repeats its number.
- **ABC Express** — Look at the picture and letter pair on the train,
  then tap the matching big or little letter. A is for apple! Each
  ride visits five letters. Play again to pick up where you left off
  and go all the way to Z. Reloading the page starts at A.
- **Picnic Plus** — How many apples are on Teddy’s two plates? Tap an
  apple to count them together, then pick a number block. The dots
  help too. The apples hop into one row to show the answer, up to five.

The circular arrow repeats a clue or counts the apples. If your browser
offers a local English voice, you’ll hear the letters and numbers too.
There’s no reading or racing the clock needed: a little hand points
the way on a touchscreen, and the game helps if you pause.

Tap **Playtime** to see the first shelf again. On a keyboard, use **↑ ↓**
to switch shelves, **← →** to choose and **E** to play. **↑** repeats
a clue during a learning game. The top-left arrow or **Esc** takes you
back. All six toys work in classic mode too.

## Controls

| Key | Action |
| --- | --- |
| Arrow keys / WASD | Walk (or swim, or pedal) in the direction you see on screen |
| Click or tap | Walk there, talk to a friend, or use a door or bus stop |
| Drag left/right or Q / R | Turn the 3D camera |
| Scroll or pinch | Zoom the 3D camera in and out |
| C or tap the compass | Reset the 3D camera and zoom |
| E / Enter / Space | Talk, interact, feed, hop on/off the bike |
| P | Open the Toy Box |
| B | Sticker book |
| J | Journal (skills & friendship hearts) |
| M | Town map (see where Starry is) |
| N | Toggle music |
| Esc | Close menus |

## Playing on an iPad

Starry plays with fingers too. Open the page on the tablet and on-screen
controls appear by themselves — no keyboard needed:

- **drag** across the world to turn it, or tap the arrows beside the
  compass. **Pinch** to zoom. Tap the needle to return to the usual view
- **tap where you want to go** and Starry toddles there by herself. A
  little pink ring shows the spot. Tap a person, a critter or the bike
  and she walks over and says hello all on her own — she follows them if
  they wander off
- a chunky **d-pad** in the bottom left walks Starry the careful way;
  slide your thumb around it to change direction, corners walk
  diagonally. Touching the d-pad always takes over from a tap-walk
- a big pink **E** button in the bottom right talks, pokes, feeds and
  hops on the bike, exactly like the E key
- the four little buttons down the right edge are the **sticker book**,
  the **journal**, the **map** and **music on/off**
- tap anywhere to turn a page of chatter, and tap an answer in a choice
  menu to pick it
- in a minigame the buttons change to suit it: two big paddles for
  Splash Dash, a d-pad for Waltz Steps, a whole alphabet for Hopscotch
  Hero. The first tap of the day also unlocks the sound
- **✕** in the bottom right closes the book, the journal and the map —
  or just tap the page beside them

Hold the iPad sideways (landscape) for the biggest picture. For the
full-screen version, tap Share → **Add to Home Screen** and start Starry
from the home screen icon: no browser bars, just the meadow.

## A day in Starview Meadow

The clock runs from 7:00am to 10:00pm (1 real second = 2 game minutes), then
Starry falls asleep and a new day begins. Days follow a weekly schedule:

- **School** (Sunny Sprouts School) — weekdays, 8:00–11:30am. Letter Time:
  answer Ms. Bloom's letter, shape, and color questions. Ms. Bloom also
  offers **Number Time**, a simple math minigame, whenever you visit school.
- **Swim** (Splashy Swim Center) — Tuesday & Thursday, 1:00–4:00pm. Splash
  Dash: alternate ← → or tap the lit paddle to race Ducky. A friendly
  current brings you in if you need a hand.
- **Ballet** (Twinkle Toes Studio) — Monday, Wednesday & Friday, 1:00–4:00pm.
  Waltz Steps: watch Madame Plié's routine, then repeat it with the arrows.
- **Art** (Rainbow Art Room, by the town square) — Saturday & Sunday,
  9:00–11:30am. Painting Time: answer Mr. Doodle's color questions
  (what do red and yellow make?). Mr. Doodle also offers **Stamp Studio**
  whenever you visit the art room.
- **Any day** — Sandy on the beach hosts **Shell Splash** (catch falling
  shells in a bucket) and Farmer Fern hosts **Veggie Round-up** (pick each
  carrot with the matching arrow). Each pays stars once a day.
- **Dinnertime** — every evening from 6:00–9:30pm, head home and talk to
  Mom or Dad to sit down for **family dinner**, a gold star and a good
  energy refill.
- **Bath time** — after dinner starts (6:00pm onward), press E at the
  bathtub in Starry's room for a bubbly little splash, a gold star, and
  some energy back before bed.
- **Wardrobe time** — press E at the little wardrobe in Starry's room to
  change her outfit to a sparkly star dress, a cozy cloud sweater, or a
  pattern favorite: strawberry dots, meadow flowers, or rainbow stripes;
  the first outfit of the day gives a gold star.

Classes earn **stars** (the currency) and **skill XP**. Spend stars at
Mr. Scoop's Sweets for energy treats, Ducky Snacks, and Critter Treats. Talk
to Luna, Mia, and Theo every day to fill friendship hearts. There are
**48 stickers** to collect, from "First Day!" to "Big Moo!". Progress saves
automatically when Starry goes to sleep — and she can climb into bed any
time to nap, or to sleep the rest of the day away and start a fresh one.

Most little play activities — the carousel, swings, see-saw, hopscotch,
bubbles, fountain wishes and so on — give a **gold star** the first time you do
them each day (the carousel and pony give two!), and apples and carrots are
free energy snacks. So free-play afternoons are worth filling with fun. The
slide, swings, see-saw, carousel, hopscotch, and pony each play a **little
animation** — Starry actually clambers up the ladder, pumps the swing, and
trots around the paddock.

## Take the bus!

Three bus stops connect Starview Meadow to the wider world — walk onto a
stop to ride, and onto the matching stop to ride home again:

- The **blue stop** at the east end of main street goes to **Starbright
  City**.
- The **teal stop** on the town square goes to **Shelly Shores** beach.
- The **green stop** at the west end of main street goes to **Sunny Hooves
  Farm**.

### Starbright City

- **Read a story** with Miss Paige at the Storytime Library — or buy a
  **picture book** of Starry's very own.
- **Buy toys** at Tippy Top Toys: a huggy teddy, a wind-up froggy, a bouncy
  ball. Every toy you bring home appears on Starry's bedroom floor.
- **Buy a bakery treat** — muffins, cozy cocoa, and twisty pretzels — or
  help Mrs. Honey decorate three cookies at the Honey Bun Bakery: pick the
  toppings, pop them in the oven, and enjoy the batch.
- **Ride the carousel**, grab a **balloon** from the cart, play **Balloon
  Bop**, and **make a wish** at the plaza fountain.
- **Hop the sidewalk hopscotch**, play alphabet **Hopscotch Hero**, **blow bubbles**
  at the bubble stand, play **Bubble Pop**, and pump the **city swings**.
- Visit **Wonder Roll Park** and play **Roller Lab**, a rolling marble puzzle
  table with gravity, bounce pads, push boxes, six floor courses, and a small
  build-and-test map maker.
- **Make friends with Rosie**, the baker's granddaughter who lives by the
  carousel — fill her hearts for the "City Pal" sticker.
- **Feed the petting zoo** — Smudge, Cottonball, and Pepper love Critter
  Treats; feed all three for a sticker.

### Shelly Shores

- **Play Shell Splash** with Sandy the lifeguard.
- **Collect seashells**, **bop the beach ball**, **build a sandcastle**, and
  swim in the sea (after swim class, of course).
- **Feed Snippy the crab** — he does a sideways happy dance.

### Sunny Hooves Farm

- **Ride Buttercup the pony** in her paddock (two gold stars, like the
  carousel!).
- **Play Veggie Round-up** with Farmer Fern, and **pull a crunchy carrot**
  from the veggie patch for free energy.
- **Say hello to Daisy the cow** in the big red barn — moo!
- **Feed the farm friends** — Peep, Nugget, and Wiggles the piglet (and
  Hazel the barn cat) — feed all three yard critters for a sticker.

## Little things to do around town

Beyond the classes, Starview Meadow is full of toddler-sized fun:

- **Pick apples** from the apple trees and **pick flowers** from the garden
  patches (both towns have them).
- **Build a sandcastle** on the lake beach.
- **Bounce on the see-saw**, zoom down the slide, and pump the swings in
  Sunnybank Park.
- **Make a wish** at the town-square fountain.

## Around town

- **Ride the bike** — Starry's pink bike is parked beside the house. Press E
  next to it to hop on and zoom around town. It can ride the bus between
  outdoor areas, waits outside buildings, and Mom parks it back home each
  morning.
- **Go swimming** — once Starry has taken a swim class, she can paddle in the
  town lake, swim center pool and sea. Watch her kick up a little wake,
  then stop to float. Before the lesson, the water says no.
- **Feed the critters** — Mochi the cat, Biscuit the puppy, Clover the bunny,
  and Pip the squirrel live around town and show a little thought bubble when
  they're hungry. Buy Critter Treats at the sweet shop; feed all four in one
  day for a sticker. The lake ducks still love their Ducky Snacks.
- **Read the signs** — every building has a signpost out front (an apple for
  school, a water drop for the pool, a bow for the ballet studio, an ice
  cream cone for the sweet shop) — press E to have Starry read it.

## Soundtrack

Listen for birds in the meadow, waves at the beach, crickets after dark,
and different little footsteps on wood, grass, paths and sand. Turn near
the pond and the water moves between your headphones. **N** switches
just the music on or off. The speaker button in 3D mutes everything.

| Song | Where | Feel |
| --- | --- | --- |
| Starview Meadow | Town, daytime | Sunny C-major stroll |
| Downtown Skip | Starbright City, daytime | Busy, marching D-major |
| Pillow Stars | Home | Music-box lullaby |
| Crayon March | School | Bouncy staccato march |
| Bubble Float | Pool | Dreamy and weightless |
| Petite Étoile | Ballet studio | A-minor waltz in 3/4 |
| Sprinkle Rag | Sweet shop | Cheery little rag |
| Night Lights | Town after dark / day's end | Soft and starry |

## Development

The game is strict-mode TypeScript in `src/` — `audio.ts`, `sprites.ts`,
`maps.ts`, `entities.ts`, `minigames.ts`, `ui.ts`, `main.ts`, plus shared
types in `types.ts`. The 3D view lives in `src/three/`, the tap paths
in `route.ts`, and the environmental audio in `soundscape.ts`. esbuild bundles `src/main.ts` into `dist/game.js`,
which is the only script `index.html` loads.

```
npm run build       # typecheck (tsc --noEmit) + bundle
npm run watch       # rebuild the bundle on every save
npm run typecheck   # types only
npm run check       # build, then run all checks below
```

Headless checks (no browser needed):

- `node dev/check.js` — data checks: map geometry, warps, NPC schedules,
  song note data, sprite templates, sticker definitions, minigame
  registrations.
- `node dev/smoke.js` — boots the whole game with a stubbed canvas, plays
  every registered minigame to completion, and mashes keys in the live
  game loop.
- `npm run check:world` — builds every 3D scene and checks model
  transforms, camera rotation, picking, a route around the table,
  swimming and the Toy Box games.
  To see the lighting and hear the mix, use `npm run serve` and play in
  a browser.

The title and controls use Lilita One and Fredoka. Both are bundled
under the SIL Open Font License (see `css/fonts/`).

Adding a minigame? Read `MINIGAMES.md` — games are self-contained classes
registered with their metadata in one place, and the validators pick new
ones up automatically.

Working with Claude Code? Project skills in `.claude/skills/` are the
maintainer's knowledge base — start with `architecture` (orientation),
then `debugging` and `verifying-changes` (how to operate), the extension
recipes (`add-minigame`, `add-area`, `add-character`, `add-activity`,
`add-music`, `pixel-art`), and `design-principles` (the quality bar every
new feature must meet). Every claim in them is verified against this
codebase; if you change a convention, update the matching skill.
