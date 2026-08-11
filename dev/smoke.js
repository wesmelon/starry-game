/* Headless smoke test: boots the whole game with a stubbed canvas + audio,
   drives the title screen into a new game, mashes keys for a while, runs
   every minigame to completion, and draws every overlay for every map.
   Catches runtime errors that the data checks in check.js can't see.
   Run: node dev/smoke.js                                                */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let failures = 0;
function check(ok, msg) {
  if (!ok) { failures++; console.log('  FAIL  ' + msg); }
}

// ---- a canvas just real enough to draw into ----
const noop = () => {};
function fakeCtx(canvas) {
  return new Proxy({ canvas }, {
    get(t, k) {
      if (k === 'canvas') return t.canvas;
      if (k === 'measureText') return () => ({ width: 42 });
      if (k === 'createLinearGradient') return () => ({ addColorStop: noop });
      return noop;
    },
    set() { return true; },
  });
}
function fakeCanvas(w = 300, h = 150) {
  const c = { width: w, height: h };
  c.getContext = () => fakeCtx(c);
  // the touch controls map finger positions through this
  c.getBoundingClientRect = () => ({ left: 0, top: 0, width: w, height: h, right: w, bottom: h });
  return c;
}

// ---- window / document / storage stubs ----
const listeners = {};
const store = {};
let rafCb = null;
const windowStub = {
  addEventListener: (ev, fn) => { listeners[ev] = fn; },
  // pretend to be a tablet, so the on-screen controls turn themselves on
  matchMedia: () => ({ matches: true }),
};
const sandbox = {
  console, setInterval: () => 0, setTimeout: (fn) => { fn(); return 0; },
  performance: { now: () => simTime * 1000 },
  window: windowStub,
  document: {
    createElement: () => fakeCanvas(),
    getElementById: () => fakeCanvas(1248, 768),
  },
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
  },
  requestAnimationFrame: (cb) => { rafCb = cb; },
};
sandbox.globalThis = sandbox;
windowStub.requestAnimationFrame = sandbox.requestAnimationFrame;
let simTime = 0;
vm.createContext(sandbox);

const root = path.join(__dirname, '..');
const bundlePath = path.join(root, 'dist/game.js');
if (!fs.existsSync(bundlePath)) {
  console.log('dist/game.js not found — run `npm run build` first.');
  process.exit(1);
}
try { vm.runInContext(fs.readFileSync(bundlePath, 'utf8'), sandbox, { filename: 'dist/game.js' }); }
catch (e) { console.log('  FAIL  bundle threw at load: ' + e.message); process.exit(1); }

// the bundle exposes its modules on window.Starry for dev tooling
const { Game, Maps, Entities, SpriteLib, AudioSys, Minigames, UI, Touch } = windowStub.Starry;

// no real audio in a stub world
for (const k of ['init', 'play', 'stop', 'sfx', 'resume', 'toggleMusic']) AudioSys[k] = noop;

// ---- sprites build & registries ----
console.log('build:');
try { SpriteLib.build(); } catch (e) { failures++; console.log('  FAIL  SpriteLib.build threw: ' + e.message); }
Maps.init();
for (const [name, m] of Object.entries(Maps.DATA)) {
  for (const row of m.rows) for (const ch of row)
    check(!!SpriteLib.tile(ch, 0) && !!SpriteLib.tile(ch, 1), `tile "${ch}" (${name}) built`);
}
for (const name of Object.keys(SpriteLib.CHARDEFS))
  for (const dir of ['down', 'up', 'left', 'right'])
    check(!!SpriteLib.chr(name, dir, 0), `char sprite ${name}/${dir} built`);
for (const n of Entities.NPCS) check(!!SpriteLib.chr(n.sprite, 'down', 0), `NPC ${n.id} has sprite "${n.sprite}"`);
for (const a of Entities.ANIMALS)
  check(!!SpriteLib.animal(a.kind, 'left') && !!SpriteLib.animal(a.kind, 'right'), `animal kind "${a.kind}" built`);
for (const s of Entities.STICKERS) check(!!SpriteLib.icon(s.icon), `sticker ${s.id} icon "${s.icon}" built`);

// ---- overlays for every map ----
console.log('overlays:');
const g = fakeCtx(fakeCanvas(1248, 768));
for (const name of Object.keys(Maps.DATA)) {
  try { UI.drawMap(g, { map: name, px: 2.5, py: 2.5, dir: 'down', t: 1, npcs: [{ x: 3, y: 3, friend: true }] }); }
  catch (e) { failures++; console.log(`  FAIL  drawMap(${name}) threw: ` + e.message); }
}
try {
  UI.drawBook(g, { stickers: Entities.STICKERS.map(s => s.id) }, Entities.STICKERS.length - 1);
  UI.drawJournal(g, { day: 3, dow: 5, stars: 7, skills: { letters: 3, swim: 1, ballet: 0, art: 2 }, hearts: { luna: 40 } });
  UI.drawHUD(g, { day: 1, dow: 0, tmin: 9 * 60, stars: 2, energy: 80, treats: 1, duckFood: 2 });
} catch (e) { failures++; console.log('  FAIL  overlay draw threw: ' + e.message); }

// ---- every minigame, played to the end with mashy toddler input ----
console.log('minigames:');
// every registered minigame is played to completion, mashing the input
// keys its registration declares (MinigameMeta.keys) — new games are
// covered automatically the moment they call Minigames.register(...)
for (const name of Minigames.types()) {
  let finished = false, err = null;
  try {
    const mg = Minigames[name]((stars, perfect) => {
      finished = true;
      check(stars >= 1 && stars <= 3, `${name} awards 1-3 stars (got ${stars})`);
      check(typeof perfect === 'boolean' || perfect === undefined || perfect === false || perfect === true,
        `${name} perfect flag ok`);
    });
    mg.key('action');                       // leave the intro
    const keys = (Minigames.meta(name) || {}).keys || ['up', 'down', 'left', 'right', 'action'];
    for (let i = 0; i < 12000 && !finished; i++) {
      mg.update(0.05);
      mg.draw(g);
      if (i % 7 === 0) mg.key(keys[i % keys.length]);
      if (i % 9 === 0) mg.key(keys[Math.floor(Math.random() * keys.length)]);
      if (i % 31 === 0) mg.key('action');
      // toddler fingers land on the picture too, not just the buttons
      if (i % 13 === 0) mg.touch(Math.random() * 1248, Math.random() * 768);
    }
  } catch (e) { err = e; }
  check(!err, `${name} ran without throwing` + (err ? ': ' + err.message : ''));
  check(finished, `${name} reaches its result screen and finishes`);
}

// ---- boot the real game loop and mash keys for a simulated hour ----
console.log('boot:');
try {
  listeners.load();                          // window 'load' -> Game.init()
  const frame = () => { const cb = rafCb; rafCb = null; simTime += 1 / 30; cb(simTime * 1000); };
  const key = (code) => listeners.keydown({ code, repeat: false, preventDefault: noop });
  const keyUp = (code) => listeners.keyup && listeners.keyup({ code, repeat: false, preventDefault: noop });
  frame();
  key('Enter'); frame();                     // wake the title
  key('Enter');                              // New Game
  for (let i = 0; i < 90; i++) frame();      // fade + Mom's welcome
  for (let i = 0; i < 10; i++) { key('Enter'); frame(); frame(); }   // skim dialogue

  // ---- the on-screen controls, driven by a simulated fingertip ----
  console.log('touch:');
  const finger = (type, x, y, id = 1) =>
    listeners['pointer' + type]({ pointerId: id, pointerType: 'touch', clientX: x, clientY: y, preventDefault: noop });
  const tap = (x, y) => { finger('down', x, y); frame(); finger('up', x, y); frame(); };
  const btn = (id) => Touch.buttons().find(b => b.id === id);
  const tapBtn = (b) => tap(b.x + b.w / 2, b.y + b.h / 2);
  const fits = (where) => {
    for (const b of Touch.buttons())
      check(b.x >= 0 && b.y >= 0 && b.x + b.w <= 1248 && b.y + b.h <= 768,
        `touch button "${b.id}" fits on screen (${where})`);
    Touch.draw(g);
  };
  // the welcome chat may still be up (or a poke may have started another)
  for (let i = 0; i < 20 && !btn('dpad'); i++) { key('Enter'); frame(); frame(); }
  check(Touch.on(), 'a tablet gets the on-screen controls');
  check(!!btn('dpad') && !!btn('action'), 'walking around shows a d-pad and an E button');
  fits('walking around');
  const book = btn('book');
  check(!!book, 'walking around shows the sticker book button');
  if (book) tapBtn(book);
  check(!!btn('close'), 'the sticker book button opens the book, which has a ✕');
  fits('sticker book');
  const close = btn('close');
  if (close) tapBtn(close);
  check(!!btn('dpad'), '✕ closes the book and hands the world back');
  // a thumb held on the pad walks, and sliding it steers without lifting
  const pad = btn('dpad');
  if (pad) {
    const cx = pad.x + pad.w / 2, cy = pad.y + pad.h / 2;
    finger('down', cx, cy + pad.h * 0.4);
    for (let i = 0; i < 30; i++) frame();
    finger('move', cx + pad.w * 0.4, cy);
    for (let i = 0; i < 30; i++) frame();
    finger('up', cx + pad.w * 0.4, cy);
    frame();
  }
  tap(624, 300);                             // a poke at the picture itself
  frame();
  fits('after a walk and a poke');
  // a thumb parked on the pad must not leak into a screen that opens on
  // top of it (second finger taps the book button meanwhile)
  const pad2 = btn('dpad');
  if (pad2) {
    const px = pad2.x + pad2.w / 2, py = pad2.y + pad2.h * 0.88;
    finger('down', px, py, 3);
    for (let i = 0; i < 10; i++) frame();
    const b2 = btn('book');
    if (b2) tapBtn(b2);
    for (let i = 0; i < 30; i++) frame();
    check(!!btn('close'), 'the book still opens with a thumb on the d-pad');
    const c2 = btn('close');
    if (c2) tapBtn(c2);
    finger('up', px, py, 3);
    frame();
    check(!!btn('dpad'), 'and the world comes back afterwards');
  }

  // ---- tap the world: Starry walks there, and always stops walking ----
  // (a toddler poking the screen must never leave her shoving a wall)
  let started = 0, walked = 0;
  for (const [tx, ty] of [[760, 404], [500, 330], [700, 250], [420, 470], [820, 300]]) {
    const from = Game.peek();
    tap(tx, ty);
    if (!Game.peek().walking) continue;         // that poke hit scenery off the map
    started++;
    let stopped = false;
    for (let i = 0; i < 600 && !stopped; i++) { frame(); stopped = !Game.peek().walking; }
    check(stopped, `tap-to-walk at ${tx},${ty} finishes instead of pushing forever`);
    const now = Game.peek();
    if (now.map === from.map && Math.hypot(now.x - from.x, now.y - from.y) > 0.2) walked++;
    // she may have arrived at something chatty — hear it out
    for (let i = 0; i < 40 && Game.peek().talking; i++) { key('Enter'); frame(); frame(); }
  }
  check(started > 0, 'a poke at the world starts Starry walking');
  check(walked > 0, 'and she actually gets somewhere');
  check(!!btn('dpad'), 'the d-pad is still there after walking about');
  // the d-pad must win over a walk in progress
  tap(760, 404);
  const pad3 = btn('dpad');
  if (pad3 && Game.peek().walking) {
    finger('down', pad3.x + pad3.w / 2, pad3.y + pad3.h * 0.88, 4);
    frame();
    check(!Game.peek().walking, 'a thumb on the d-pad calls off a tap-to-walk');
    finger('up', pad3.x + pad3.w / 2, pad3.y + pad3.h * 0.88, 4);
    frame();
  }

  console.log('game loop:');
  const codes = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  for (let i = 0; i < 3600; i++) {           // ~2 game hours of toddling
    const c = codes[Math.floor(Math.random() * 4)];
    key(c);
    frame(); frame();
    keyUp(c);
    if (i % 11 === 0) { key('KeyE'); frame(); key('KeyE'); frame(); }
    if (i % 149 === 0) { key('KeyM'); frame(); key('KeyM'); frame(); }
    if (i % 151 === 0) { key('KeyB'); frame(); key('KeyB'); frame(); }
    if (i % 153 === 0) { key('KeyJ'); frame(); key('KeyJ'); frame(); }
  }
} catch (e) { failures++; console.log('  FAIL  game loop threw: ' + e.message + '\n' + e.stack.split('\n')[1]); }

console.log(failures === 0 ? '\nSmoke test passed ✓' : `\n${failures} check(s) failed`);
process.exit(failures ? 1 : 0);
