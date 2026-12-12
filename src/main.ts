/* ======================================================================
   Starry ☆ Little Days — main.js
   Game loop, world simulation, schedule, rewards, save/load, rendering.
   ====================================================================== */

import { AudioSys } from './audio';
import { SpriteLib } from './sprites';
import { drawSwimmer } from './swimming';
import { Maps } from './maps';
import { Entities } from './entities';
import { Minigames } from './minigames';
import { backHit, lane } from './minigames/toy';
import { drawToyBox, shelfHit, shelfSize, shelfStart, toyButton, toyShelf, toys } from './toybox';
import type { ToyScene } from './three/toys';
import { Touch } from './touch';
import { UI } from './ui';
import { WorldView } from './three/world';
import { route } from './route';
import type { ChoiceOpt } from './ui';
import type { Animal, Dir, Minigame, Npc, Warp } from './types';

type OutfitId = 'default' | 'star' | 'cloud' | 'berry' | 'meadow' | 'rainbow';
interface OutfitStyle { pal: Record<string, string>; pattern?: string; }
interface GState {
  day: number; tmin: number; stars: number; energy: number;
  skills: Record<string, number>;
  hearts: Record<string, number>;
  stickers: string[];
  duckFood: number;
  treats: number;
  toys: string[];
  fedDay: Record<string, number>;
  done: Record<string, boolean>;
  talked: Record<string, number>;
  counts: Record<string, number>;
  fun: Record<string, number>;
  flags: Record<string, boolean>;
  outfit: OutfitId;
}
export interface NpcState {
  map: string; x: number; y: number; dir: Dir;
  homeX: number; homeY: number; wT: number; animT: number;
  moving: boolean; pauseT: number;
  tx: number | null; ty: number | null;
}
export interface Anim {
  type: string; t: number; dur: number;
  tx: number; ty: number; ox: number; oy: number;
  after?: () => void;
  fired: Record<string, boolean>;
  land?: { x: number; y: number };
  ang?: number;
  lastHop?: number;
}
export interface Part {
  kind: string; x: number; y: number; vx: number; vy: number;
  t: number; dur: number; r?: number;
}
interface Cam { x: number; y: number; }
export type AnimState = { a: Animal; x: number; y: number; t: number; dir: Dir };

export const Game = (() => {

  const T = SpriteLib.TILE * SpriteLib.SCALE; // 48 px per tile
  const SAVE_KEY = 'starry-little-days';
  const MIN_PER_SEC = 2;        // 1 real second = 2 game minutes
  const DAY_START = 7 * 60, DAY_END = 22 * 60;

  let canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D;
  let state = 'title';          // title | play | toybox | minigame | book | journal | map | debug | summary
  let titleStarted = false, titleSel = 0;
  let view: WorldView | null = null;
  let audioReady = false;
  let time = 0, last = 0;
  let mg: Minigame | null = null;   // active minigame
  let mgName = '';                  // ...and which one it is (the touch controls read its meta)
  let toyOrigin: 'title' | 'play' | null = null;
  let toySel = 0;
  let toyScene: ToyScene | undefined;
  let bookSel = 0;
  let debugCol = 0, debugSel = 0;   // 0 = places, 1 = minigames
  const DEBUG_PLACES = () => Object.keys(Maps.DATA).map(id => ({ id, label: Maps.get(id).label }));
  const DEBUG_GAMES = () => Minigames.types().map((id: string) => ({ id, label: Minigames.meta(id)?.label || id }));
  let fade: { t: number; dur: number; mid: () => void; fired: boolean } | null = null;
  let locT = 0, locLabel = '';
  let summaryInfo: { day: number; lines: string[] } | null = null, summaryT = 0;
  let prevTmin = 0;
  let stepT = 0;
  let anim: Anim | null = null;     // the little play cutscene, when one is running
  const parts: Part[] = [];         // sparkles & bubbles

  // ---------- persistent state ----------
  let G: GState = freshG();
  function freshG(): GState {
    return {
      day: 1, tmin: DAY_START, stars: 0, energy: 100,
      skills: { letters: 0, swim: 0, ballet: 0, art: 0 },
      hearts: {}, stickers: [], duckFood: 0, treats: 0, toys: [], fedDay: {},
      done: { school: false, swim: false, ballet: false, art: false },
      talked: {}, counts: { school: 0, swim: 0, ballet: 0, art: 0 },
      fun: {},
      flags: {},
      outfit: 'default',
    };
  }
  function dow() { return (G.day - 1) % 7; }      // 0 = Monday
  function hour() { return G.tmin / 60; }
  function gview() { return { day: G.day, dow: dow(), hour: hour(), tmin: G.tmin, stars: G.stars, energy: G.energy, skills: G.skills, hearts: G.hearts, stickers: G.stickers, duckFood: G.duckFood, treats: G.treats }; }

  let stats: { stars: number; lines: string[] } = { stars: 0, lines: [] };

  // ---------- player & npcs ----------
  const player: { map: string; x: number; y: number; dir: Dir; heading?: number; moving: boolean; animT: number; swimming: boolean; riding: boolean } =
    { map: 'home', x: 4.5, y: 6.6, dir: 'down', moving: false, animT: 0, swimming: false, riding: false };
  const BIKE_HOME = { map: 'town', x: 12.5, y: 6.8 };
  const bike = { map: BIKE_HOME.map, x: BIKE_HOME.x, y: BIKE_HOME.y };
  let waterHintT = 0;
  const npcState: Record<string, NpcState> = {};
  // critters drift gently around their home spot on the town map
  const animState: AnimState[] = Entities.ANIMALS.map(a => ({ a, x: a.x, y: a.y, t: (a.x * 7) % 6, dir: 'left' as Dir }));

  function placeNPCs() {
    const gv = gview();
    for (const n of Entities.NPCS) {
      const loc = n.where(gv);
      let ns = npcState[n.id];
      if (!ns || ns.map !== loc.map) {
        ns = npcState[n.id] = {
          map: loc.map, x: loc.x + 0.5, y: loc.y + 0.85, dir: 'down',
          homeX: loc.x + 0.5, homeY: loc.y + 0.85, wT: Math.random() * 3,
          animT: 0, moving: false, pauseT: 0, tx: null, ty: null,
        };
      } else { ns.homeX = loc.x + 0.5; ns.homeY = loc.y + 0.85; }
    }
  }

  // ---------- save / load ----------
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, G })); } catch (e) { /* private mode */ }
  }
  function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!raw || !raw.G) return false;
      G = Object.assign(freshG(), raw.G);
      G.skills = Object.assign({ letters: 0, swim: 0, ballet: 0, art: 0 }, raw.G.skills);
      G.done = Object.assign({ school: false, swim: false, ballet: false, art: false }, raw.G.done);
      G.counts = Object.assign({ school: 0, swim: 0, ballet: 0, art: 0 }, raw.G.counts);
      if (!Array.isArray(G.toys)) G.toys = [];
      if (!outfitStyle(G.outfit)) G.outfit = 'default';
      return true;
    } catch (e) { return false; }
  }

  // ---------- helpers ----------
  function fadeTo(mid: () => void) { fade = { t: 0, dur: 0.45, mid, fired: false }; }
  function setLocation(label: string) { locLabel = label; locT = 2.4; }
  function award(id: string) {
    if (G.stickers.includes(id)) return;
    const st = Entities.STICKERS.find(s => s.id === id);
    if (!st) return;
    G.stickers.push(id);
    stats.lines.push('New sticker: ' + st.name);
    UI.toast('New sticker: ' + st.name + '!', st.icon);
    AudioSys.sfx('sticker');
  }
  function gainStars(n: number) { G.stars += n; stats.stars += n; }
  // a little play activity: the first time each day it gives stars (and/or a
  // snack of energy); after that it's just for fun. Returns true the first time.
  function funReward(id: string, stars: number, energy?: number) {
    const first = G.fun[id] !== G.day;
    if (first) {
      G.fun[id] = G.day;
      if (stars) { gainStars(stars); UI.toast('+' + stars + ' star' + (stars > 1 ? 's' : '') + '!', 'star'); }
      if (energy) G.energy = Math.min(100, G.energy + energy);
    }
    return first;
  }
  const OUTFITS: Record<OutfitId, OutfitStyle> = {
    default: { pal: { D: '#ff9ec5', d: '#ee7fae', P: '#ff5f9e', B: '#e0567f' } },
    star:    { pal: { D: '#ffd95f', d: '#e0b83c', P: '#ff5f9e', B: '#e0567f' }, pattern: 'sparks' },
    cloud:   { pal: { D: '#bfe6f2', d: '#8fc3dd', P: '#7fb8e8', B: '#e0567f' }, pattern: 'puffs' },
    berry:   { pal: { D: '#ff8fa3', d: '#e56a82', P: '#ff5f9e', B: '#e0567f' }, pattern: 'dots' },
    meadow:  { pal: { D: '#9adb7a', d: '#7fc25e', P: '#ffd95f', B: '#e0567f' }, pattern: 'flowers' },
    rainbow: { pal: { D: '#ffd95f', d: '#ff9aa2', P: '#ff5f9e', B: '#e0567f' }, pattern: 'rainbow' },
  };
  const OUTFIT_LINES: Record<OutfitId, [string, string]> = {
    default: ['Starry feels just right in her favorite pink.', 'Starry feels just right in her favorite pink.'],
    star:    ['Starry tries on the star dress. She feels brave and sparkly!',
              'The star dress still fits perfectly. Hee hee!'],
    cloud:   ['The cloud sweater is soft, soft, soft. So cozy!',
              'Cloud sweater again! So soft and cozy.'],
    berry:   ['The strawberry dress has sweet little dots. Yum-yum colors!',
              'Strawberry dots again! Starry feels sweet and sparkly.'],
    meadow:  ['The meadow dress has tiny flowers. Hello, little daisies!',
              'Meadow dress again! The flowers sway, sway, sway.'],
    rainbow: ['Rainbow stripes! Red, yellow, green, and blue. Wooo!',
              'Rainbow stripes again! Starry feels like a little comet.'],
  };
  function outfitStyle(id: string): OutfitStyle | null {
    const key = (Object.keys(OUTFITS) as OutfitId[]).find(k => k === id);
    return key ? OUTFITS[key] : null;
  }
  function applyOutfit() {
    const style = OUTFITS[G.outfit] || OUTFITS.default;
    Object.assign(SpriteLib.CHARDEFS.starry.pal, style.pal);
    SpriteLib.CHARDEFS.starry.pattern = style.pattern;
    SpriteLib.rebuildChar('starry');
  }
  function tryOnOutfit(v: string | null, at: { x: number; y: number }) {
    if (!v || !outfitStyle(v)) return;
    G.outfit = v as OutfitId;
    applyOutfit();
    const first = funReward('wardrobe', 1);
    AudioSys.sfx('sparkle');
    sparkles(at.x + 0.5, at.y + 0.2);
    UI.say('Starry', [OUTFIT_LINES[G.outfit][first ? 0 : 1]]);
  }
  function musicFor() {
    if (toyOrigin) return 'shop';
    if (state === 'title') return titleStarted ? 'meadow' : 'home';
    if (state === 'summary') return 'night';
    const m = Maps.get(player.map);
    if (m.outdoor) return (hour() >= 19.5 || hour() < 6.5) ? 'night' : (m.music || 'meadow');
    return m.music || 'meadow';
  }
  function crossed(min: number) { return prevTmin < min && G.tmin >= min; }

  // ---------- class logic ----------
  const CLASS_INFO: Record<string, { label: string; skill: string; firstSticker: string; prompt: string; days: number[]; from: number; to: number }> = {
    school: { label: 'School', skill: 'letters', firstSticker: 'firstday',
              prompt: 'Good morning, Starry! Ready for circle time?',
              days: [0, 1, 2, 3, 4], from: 8, to: 11.5 },
    swim:   { label: 'Swim', skill: 'swim', firstSticker: 'splash',
              prompt: 'Ready to make a big splash today?',
              days: [1, 3], from: 13, to: 16 },
    ballet: { label: 'Ballet', skill: 'ballet', firstSticker: 'twirl',
              prompt: 'Shall we dance, petite étoile?',
              days: [0, 2, 4], from: 13, to: 16 },
    art:    { label: 'Art', skill: 'art', firstSticker: 'painter',
              prompt: 'The paints are ready! Shall we make something colorful?',
              days: [5, 6], from: 9, to: 11.5 },
  };
  function classAvailable(type: string) {
    const c = CLASS_INFO[type];
    return c.days.includes(dow()) && hour() >= c.from && hour() < c.to && !G.done[type];
  }

  // ---------- family dinner ----------
  const DINNER_FROM = 18, DINNER_TO = 21.5;
  const DINNER_TABLE = { x: 5, y: 5 };
  function dinnerAvailable() {
    return hour() >= DINNER_FROM && hour() < DINNER_TO && G.fun.dinner !== G.day;
  }
  function haveDinner(npc: Npc) {
    startAnim('dinner', DINNER_TABLE, 4.6, () => {
      funReward('dinner', 1, 35);
      stats.lines.push('Dinner with Mom, Dad, and Isaac');
      UI.say('Family Dinner', [npc.id === 'dad' ? 'Dad tells a very silly joke. Isaac squeals and Starry giggles with a mouth full of peas.'
                                                : 'Mom passes the peas. Dad tells a very silly joke, and Isaac claps his sticky hands.',
                              'Yum yum, all gone! Full tummy, happy heart.']);
    });
  }
  // Free play from the title never touches a save or starts the day.
  // Opening the same box while out in town uses the usual fun rewards.
  function showToyBox() {
    state = 'toybox';
    toyScene?.dispose();
    if (view) toyScene = toyShelf(() => toySel);
  }
  function toyBoxKey(act: string) {
    if (act === 'back' || act === 'toybox') {
      toyScene?.dispose(); toyScene = undefined;
      state = toyOrigin!;
      toyOrigin = null;
      AudioSys.sfx('blip');
    } else if (act === 'left' || act === 'right' || act === 'up' || act === 'down') {
      const previous = shelfStart(toySel);
      const step = act === 'left' ? -1 : act === 'right' ? 1 : act === 'up' ? -shelfSize : shelfSize;
      toySel = (toySel + step + toys.length) % toys.length;
      if (shelfStart(toySel) !== previous) showToyBox();
      AudioSys.sfx('blip');
    } else if (act === 'action') {
      AudioSys.sfx('confirm');
      if (toyOrigin === 'title') runGame(toys[toySel], leaveGame);
      else startFunGame({ name: 'Toy Box' }, toys[toySel]);
    }
  }
  /** Start a registered minigame. Everything the game needs afterwards
      (rewards, and the touch button layout) hangs off its name. */
  function runGame(name: string, done: (stars: number, perfect: boolean) => void) {
    mgName = name;
    state = 'minigame';
    const game: Minigame = Minigames.create(name, done);
    mg = game;
    toyScene?.dispose();
    toyScene = view ? game.createScene?.() : undefined;
  }
  function leaveGame() {
    AudioSys.stopSpeech();
    toyScene?.dispose(); toyScene = undefined;
    mg = null;
    mgName = '';
    if (toyOrigin) showToyBox();
    else state = 'play';
  }
  function startClass(type: string) {
    runGame(type, (stars: number, perfect: boolean) => endClass(type, stars, perfect));
  }
  function endClass(type: string, stars: number, perfect: boolean) {
    const c = CLASS_INFO[type];
    const total = stars + (perfect ? 1 : 0);
    gainStars(total);
    G.energy = Math.max(0, G.energy - 20);
    G.done[type] = true;
    G.counts[type]++;
    const before = Entities.skillLevel(G.skills[c.skill]);
    G.skills[c.skill]++;
    const after = Entities.skillLevel(G.skills[c.skill]);
    if (type === 'school' || type === 'art') G.tmin = Math.max(G.tmin, 12 * 60);
    else G.tmin = Math.min(G.tmin + 75, DAY_END - 10);
    award(c.firstSticker);
    stats.lines.push(c.label + ' class: ' + '★'.repeat(stars) + (perfect ? ' (perfect!)' : ''));
    UI.toast('+' + total + ' stars!', 'star');
    if (after > before) {
      const sk = Entities.SKILLS[c.skill];
      UI.toast(sk.label + ' is now Lv ' + after + ': ' + sk.titles[after - 1] + '!', 'medal');
      const milestones = ({
        letters: { 3: 'abc', 5: 'scholar' }, swim: { 3: 'goldfish', 5: 'dolphin' },
        ballet: { 3: 'tutu', 5: 'prima' }, art: { 3: 'rainbow', 5: 'artist' },
      } as Record<string, Record<number, string>>)[c.skill];
      if (milestones && milestones[after]) award(milestones[after]);
    }
    leaveGame();
  }

  // ---------- shop ----------
  const TOY_ICONS: Record<string, string> = { teddy: 'teddy', froggy: 'froggy', bball: 'ball', storybook: 'book' };
  function storyTime(npc: Npc) {
    const lines = npc.talk(gview()) || [];
    UI.say(npc.name, [lines[G.day % Math.max(1, lines.length)] || '...!']);
    funReward('story', 1);
    award('story');
    AudioSys.sfx('note', 'C5');
  }
  function openShop(npc: Npc) {
    const ids = npc.stock || Entities.SHOP_ITEMS.map(i => i.id);
    const stock = ids.map(id => Entities.SHOP_ITEMS.find(i => i.id === id))
      .filter((it): it is NonNullable<typeof it> => !!it)
      .filter(it => !(it.toy && G.toys.includes(it.id)));   // each toy comes home once
    const opts: ChoiceOpt[] = stock.map(it => ({ label: it.name + '  (' + it.cost + '★)', value: it.id }));
    for (const game of npc.freeGames || []) {
      opts.push({ label: game.label || funGameInfo(game.game).label, value: '__game:' + game.game });
    }
    if (npc.story) opts.push({ label: 'Read a story ♪', value: '__story' });
    opts.push({ label: 'Just looking!', value: null });
    const who = npc.shopName || npc.name;
    UI.choose(who, npc.greeting || 'What would you like?', opts, (val) => {
      if (val === '__story') return storyTime(npc);
      if (val && val.startsWith('__game:')) return startFunGame(npc, val.slice(7));
      if (!val) return;
      const it = Entities.SHOP_ITEMS.find(i => i.id === val);
      if (!it) return;
      if (G.stars < it.cost) {
        UI.say(who, ['Oh dear, that needs ' + it.cost + ' stars. Earn some shiny ones in class!']);
        AudioSys.sfx('deny');
        return;
      }
      G.stars -= it.cost;
      if (it.duckFood) {
        G.duckFood += 3;
        UI.say(who, ['Three scoops of ducky snacks! The lake is down south, past the big path.'], null);
      } else if (it.treats) {
        G.treats += 3;
        UI.say(who, ['Three crunchy critter treats! The furry little townsfolk will love you.'], null);
      } else if (it.toy) {
        G.toys.push(it.id);
        award('mytoy');
        stats.lines.push('Brought home a new toy: ' + it.name);
        UI.toast(it.name + ' will be waiting in your room!', TOY_ICONS[it.id]);
        AudioSys.sfx('pop');
        UI.say('Starry', [it.line]);
      } else {
        G.energy = Math.min(100, G.energy + (it.energy || 0));
        AudioSys.sfx('munch');
        award(npc.bakery ? 'baker' : 'sweet');
        UI.say('Starry', [it.line]);
      }
      AudioSys.sfx('confirm');
    });
  }

  // ---------- just-for-fun minigames ----------
  // label / energy / minutes / minEnergy live in each game's registration
  // (see MinigameMeta in minigames.ts) — one place to define a game.
  function funGameInfo(game: string) {
    return Minigames.meta(game) || { label: game, energy: 12, minutes: 40, minEnergy: 15 };
  }
  function startFunGame(npc: { name: string; game?: string }, game?: string) {
    game = game || npc.game || '';
    const info = funGameInfo(game);
    if (G.energy < info.minEnergy) {
      UI.say(npc.name, ['Ooh, those are sleepy eyes! Have a little snack or a nap first.']);
      return;
    }
    runGame(game, (stars: number, perfect: boolean) => endFunGame(npc, game!, stars, perfect));
  }
  function endFunGame(npc: { name: string; game?: string }, game: string, stars: number, perfect: boolean) {
    const info = funGameInfo(game);
    const total = stars + (perfect ? 1 : 0);
    G.energy = Math.max(0, G.energy - info.energy);
    G.tmin = Math.min(G.tmin + info.minutes, DAY_END - 10);
    const id = 'game_' + game;
    if (G.fun[id] !== G.day) {
      G.fun[id] = G.day;
      gainStars(total);
      stats.lines.push('Played ' + info.label + ': ' + '★'.repeat(stars) + (perfect ? ' (perfect!)' : ''));
      UI.toast('+' + total + ' stars!', 'star');
    } else {
      UI.toast('Again! That one is just for fun now.', 'sun');
    }
    leaveGame();
  }

  // ---------- sleeping ----------
  function goToSleep(napOnly: boolean) {
    AudioSys.sfx('sleep');
    fadeTo(() => {
      if (napOnly) {
        G.energy = Math.min(100, G.energy + 40);
        G.tmin = Math.min(G.tmin + 60, DAY_END - 30);
        UI.toast('A cozy little nap...', 'moon');
      } else {
        summaryInfo = { day: G.day, lines: stats.lines.slice() };
        if (stats.stars > 0) summaryInfo.lines.push('Stars earned today: ' + stats.stars);
        summaryT = 0;
        state = 'summary';
      }
    });
  }
  function newDay() {
    fadeTo(() => {
      G.day++;
      G.tmin = DAY_START;
      G.energy = 100;
      G.done = { school: false, swim: false, ballet: false, art: false };
      stats = { stars: 0, lines: [] };
      player.map = 'home'; player.x = 2.5; player.y = 2.7; player.dir = 'right';
      player.swimming = false; player.riding = false;
      bike.map = BIKE_HOME.map; bike.x = BIKE_HOME.x; bike.y = BIKE_HOME.y;   // Mom parks it back by the door
      placeNPCs();
      if (G.day >= 8) award('week');
      state = 'play';
      setLocation(UI.DAY_NAMES[dow()] + ' — Day ' + G.day);
      save();
    });
  }

  // ---------- little play animations ----------
  // when Starry uses the slide, swings, see-saw, carousel, hopscotch or
  // pony, a tiny cutscene takes over her position for a few seconds and
  // then hands back control (rewards & dialogue fire when it finishes).
  function sparkles(x: number, y: number) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + Math.random();
      parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.1 - 1.4, t: 0, dur: 0.6 });
    }
  }
  function bubbles(x: number, y: number) {
    for (let i = 0; i < 8; i++) {
      parts.push({ kind: 'bub', x: x + (Math.random() - 0.5) * 0.8, y: y - Math.random() * 0.4,
                   vx: (Math.random() - 0.5) * 0.5, vy: -0.9 - Math.random() * 0.8,
                   t: 0, dur: 1.2 + Math.random() * 0.6, r: 3 + Math.random() * 5 });
    }
  }
  function updateParts(dt: number) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'spark') p.vy += 3.5 * dt;
      if (p.t >= p.dur) parts.splice(i, 1);
    }
  }
  function drawParts(cam: Cam) {
    for (const p of parts) {
      const a = Math.max(0, 1 - p.t / p.dur);
      const x = p.x * T - cam.x, y = p.y * T - cam.y;
      if (p.kind === 'spark') {
        ctx.fillStyle = `rgba(255,220,110,${a.toFixed(2)})`;
        ctx.fillRect(x - 4, y - 1, 8, 3); ctx.fillRect(x - 1, y - 4, 3, 8);
      } else {
        ctx.strokeStyle = `rgba(215,240,255,${(a * 0.9).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, p.r || 4, 0, 7); ctx.stroke();
      }
    }
  }

  function landSpot(cands: [number, number][]) {
    for (const [x, y] of cands)
      if (!Maps.isSolid(player.map, Math.floor(x), Math.floor(y)) &&
          !Maps.isWater(player.map, Math.floor(x), Math.floor(y))) return { x, y };
    return { x: cands[cands.length - 1][0], y: cands[cands.length - 1][1] };
  }
  function startAnim(type: string, f: { x: number; y: number }, dur: number, after?: () => void) {
    dropInput();
    player.moving = false;
    anim = { type, t: 0, dur, tx: f.x, ty: f.y, ox: player.x, oy: player.y, after, fired: {} };
  }
  function cue(id: string, at: number, fn: () => void) {
    if (!anim || anim.fired[id] || anim.t < at) return;
    anim.fired[id] = true; fn();
  }
  const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

  function updateAnim(dt: number) {
    const a = anim!;
    a.t += dt;
    const p = clamp01(a.t / a.dur);
    if (a.type === 'slide') {
      const top = { x: a.tx + 0.25, y: a.ty + 0.5 };
      a.land = a.land || landSpot([[a.tx + 1.2, a.ty + 1.35], [a.tx + 0.5, a.ty + 1.35], [a.ox, a.oy]]);
      if (p < 0.35) {          // clamber up the ladder
        const q = p / 0.35;
        player.x = lerp(a.ox, top.x, q);
        player.y = lerp(a.oy, top.y, q) - Math.abs(Math.sin(q * 9)) * 0.06;
        player.dir = 'up';
        cue('c', 0, () => AudioSys.sfx('step'));
      } else if (p < 0.7) {    // WHEEE
        const q = (p - 0.35) / 0.35;
        player.x = lerp(top.x, a.land.x, q * q);
        player.y = lerp(top.y, a.land.y, q * q);
        player.dir = 'right';
        cue('w', a.dur * 0.35, () => AudioSys.sfx('whee'));
      } else {                 // a happy landing hop
        player.x = a.land.x;
        player.y = a.land.y - Math.abs(Math.sin((p - 0.7) / 0.3 * Math.PI)) * 0.25;
        player.dir = 'down';
        cue('l', a.dur * 0.7, () => { AudioSys.sfx('pop'); sparkles(a.land!.x, a.land!.y - 0.3); });
        if (p >= 1) player.y = a.land.y;
      }
    } else if (a.type === 'swing') {
      const px0 = a.tx + 0.5, py0 = a.ty + 0.15, L = 0.65;
      const ramp = Math.min(1, a.t / 0.9) * clamp01((a.dur - a.t) / 0.7);
      const th = Math.sin(a.t * 3.4) * 0.95 * ramp;
      player.x = px0 + Math.sin(th) * L * 1.5;
      player.y = py0 + Math.cos(th) * L;
      player.dir = 'down';
      cue('w1', 0.8, () => AudioSys.sfx('whee'));
      cue('w2', 1.9, () => AudioSys.sfx('whee'));
      if (p >= 1) {
        const land = landSpot([[a.tx + 0.5, a.ty + 1.35], [a.ox, a.oy]]);
        player.x = land.x; player.y = land.y;
        sparkles(land.x, land.y - 0.3);
      }
    } else if (a.type === 'seesaw') {
      const ramp = Math.min(1, a.t / 0.4) * clamp01((a.dur - a.t) / 0.4);
      player.x = a.tx + 0.3;
      player.y = a.ty + 0.75 - Math.abs(Math.sin(a.t * 5.5)) * 0.45 * ramp;
      player.dir = 'down';
      cue('w1', 0.4, () => AudioSys.sfx('whee'));
      cue('w2', 1.4, () => AudioSys.sfx('whee'));
      if (p >= 1) { player.x = a.ox; player.y = a.oy; }
    } else if (a.type === 'carousel') {
      const cx = a.tx + 0.5, cy = a.ty + 0.5, r = 1.05;
      if (a.ang === undefined) a.ang = Math.atan2(a.oy - cy, a.ox - cx);
      const sp = Math.min(1, a.t / 0.6) * clamp01((a.dur - a.t) / 0.6);
      a.ang += dt * 3.6 * sp;
      player.x = cx + Math.cos(a.ang) * r;
      player.y = cy + Math.sin(a.ang) * r * 0.65 - Math.abs(Math.sin(a.t * 5)) * 0.12;
      const vx = -Math.sin(a.ang), vy = Math.cos(a.ang) * 0.65;
      player.dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
      cue('r', 0, () => AudioSys.sfx('ride'));
      cue('w', 1.6, () => AudioSys.sfx('whee'));
      if (p >= 1) { player.x = a.ox; player.y = a.oy; sparkles(a.ox, a.oy - 0.5); }
    } else if (a.type === 'hop') {
      const hops = 5, q = p * hops;
      const i = Math.min(hops - 1, Math.floor(q));
      player.x = a.tx + 0.5 + [-0.22, 0.22, -0.22, 0.22, 0][i];
      player.y = a.ty + 0.7 - Math.abs(Math.sin(q * Math.PI)) * 0.3;
      player.dir = 'down';
      if (a.lastHop !== i) { a.lastHop = i; AudioSys.sfx('pop'); }
      if (p >= 1) { player.x = a.ox; player.y = a.oy; }
    } else if (a.type === 'pony') {
      player.x = a.tx + 0.4;
      player.y = a.ty + 0.55 - Math.abs(Math.sin(a.t * 4.5)) * 0.18;
      player.dir = 'right';
      cue('n', 0, () => AudioSys.sfx('neigh'));
      cue('r', 0.5, () => AudioSys.sfx('ride'));
      if (p >= 1) { player.x = a.ox; player.y = a.oy; sparkles(a.tx + 0.5, a.ty + 0.2); }
    } else if (a.type === 'bounce') {
      player.y = a.oy - Math.abs(Math.sin(a.t * 6)) * 0.35;
      cue('p1', 0, () => AudioSys.sfx('pop'));
      cue('p2', 0.55, () => AudioSys.sfx('pop'));
      if (p >= 1) player.y = a.oy;
    } else if (a.type === 'dinner') {
      const settle = clamp01(a.t / 0.5);
      player.x = lerp(a.ox, a.tx + 1.0, settle);
      player.y = lerp(a.oy, a.ty + 1.35, settle);
      player.dir = 'up';
      player.moving = false;
      player.animT = a.t;
      cue('sit', 0, () => AudioSys.sfx('confirm'));
      cue('m1', 0.8, () => AudioSys.sfx('munch'));
      cue('m2', 1.55, () => AudioSys.sfx('munch'));
      cue('baby', 2.25, () => AudioSys.sfx('pop'));
      cue('m3', 3.1, () => AudioSys.sfx('munch'));
      cue('laugh', 3.85, () => { AudioSys.sfx('whee'); sparkles(a.tx + 1.0, a.ty + 0.2); });
      if (p >= 1) { player.x = a.ox; player.y = a.oy; player.dir = 'down'; }
    } else if (a.type === 'bath') {
      const ramp = Math.min(1, a.t / 0.5) * clamp01((a.dur - a.t) / 0.5);
      player.x = a.tx + 0.5;
      player.y = a.ty + 0.9 - Math.abs(Math.sin(a.t * 5.4)) * 0.24 * ramp;
      player.dir = 'up';
      cue('s1', 0, () => { AudioSys.sfx('splash'); bubbles(a.tx + 0.5, a.ty + 0.6); });
      cue('s2', 0.75, () => { AudioSys.sfx('splash'); bubbles(a.tx + 0.25, a.ty + 0.7); });
      cue('duck', 1.45, () => AudioSys.sfx('quack'));
      cue('s3', 2.15, () => { AudioSys.sfx('splash'); bubbles(a.tx + 0.75, a.ty + 0.55); });
      cue('s4', 3.0, () => { AudioSys.sfx('sparkle'); bubbles(a.tx + 0.5, a.ty + 0.45); });
      if (p >= 1) { player.x = a.ox; player.y = a.oy; sparkles(a.ox, a.oy - 0.3); }
    }
    if (a.t >= a.dur) {
      anim = null;
      if (a.after) a.after();
    }
  }

  // ---------- interaction ----------
  // tiles that answer to an E press — the floating hint bubble and
  // tap-to-go both read these, so they always agree about what is worth
  // walking over to
  const POKE_TILES = 'bvyQdgwhFYJ@I*&UVZ]9${♨¤';
  const STAND_TILES = '*&UZ$';        // ...and these work from on top

  const FLAVOR: Record<string, string[]> = {
    k: ['Something smells yummy in the kitchen.'],
    m: ['So many picture books and bright little things!'],
    A: ['The board says: A is for Apple. And Adventure!'],
    T: ['The table is all set for snack time.'],
    h: ['Ooh... the sweets sparkle behind the glass.'],
    M: ['Starry checks her twirl in the big mirror. Hello, me!'],
    t: ["Ms. Bloom's desk. There's a box of gold star stickers!"],
    D: ['A tiny desk with a tiny chair. Just Starry-sized.'],
    E: ['The water sparkles. No running on the pool deck!'],
    c: ['A little chair for little sitting.'],
    a: ["The sign says: Sunny Sprouts School! ABC's and circle time inside."],
    u: ['The sign says: Splashy Swim Center! Kick kick kick!'],
    n: ['The sign says: Twinkle Toes Studio! Ballet with Madame Plié.'],
    q: ["The sign says: Mr. Scoop's Sweets! Ice cream and star cookies."],
    e: ['The sign says: Sunnybank Park! Slides, swings, and sandy toes.'],
    z: ['The mailbox is painted pink. Any letters for Starry? Not today!'],
    i: ['The sign says: Bus Stop! Little buses go to the city, the beach, and the farm.'],
    l: ['The sign says: Storytime Library! Pick a book and read with Miss Paige.'],
    j: ['The sign says: Tippy Top Toys! Blocks, balls, and wind-up froggies.'],
    N: ['The sign says: Honey Bun Bakery! Muffins, cocoa, and twisty pretzels.'],
    '/': ['The sign says: Wonder Roll Park! Tiny rolling puzzles and build-your-own mazes inside.'],
    '(': ['The sign says: Rainbow Art Room! Painting with Mr. Doodle on weekend mornings.'],
    '}': ['An easel with a half-painted rainbow. It needs two more colors!'],
    '[': ['A stripey umbrella makes a circle of cool shade. Ahhh.'],
    ')': ['A tall palm tree. Its big leaves go swish, swish, swish.'],
    '8': ['A big bouncy hay bale. It smells like sunshine.'],
    '?': ['The scarecrow tips his floppy hat. "Hello, Mr. Scarecrow!"'],
    '"': ['Sunflowers taller than Starry! They all turn to look at the sun.'],
  };

  function facingTile() {
    const tx = Math.floor(player.x), ty = Math.floor(player.y - 0.1);
    const d = ({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as Record<Dir, [number, number]>)[player.dir];
    return { x: tx + d[0], y: ty + d[1] };
  }
  function npcNearFace(): Npc | null {
    const f = facingTile();
    const fx = f.x + 0.5, fy = f.y + 0.5;
    let best: Npc | null = null, bd = 1.45;
    for (const n of Entities.NPCS) {
      const ns = npcState[n.id];
      if (!ns || ns.map !== player.map) continue;
      const dd = Math.hypot(ns.x - fx, (ns.y - 0.5) - fy);
      if (dd < bd) { bd = dd; best = n; }
    }
    return best;
  }

  function animalNear(): AnimState | null {
    let best: AnimState | null = null, bd = 1.5;
    for (const s of animState) {
      if (s.a.map !== player.map) continue;
      const dd = Math.hypot(s.x - player.x, s.y - player.y);
      if (dd < bd) { bd = dd; best = s; }
    }
    return best;
  }
  function bikeNear() {
    return bike.map === player.map && !player.swimming &&
      Math.hypot(bike.x - player.x, bike.y - player.y) < 1.4;
  }
  function dismountHere() {
    player.riding = false;
    bike.map = player.map;
    bike.x = player.x; bike.y = player.y;
    AudioSys.sfx('bell');
  }
  function feedAnimal(s: AnimState) {
    const a = s.a;
    AudioSys.sfx(a.sfx);
    if (G.fedDay[a.id] === G.day) { UI.say(a.name, [a.happy]); return; }
    if (G.treats > 0) {
      G.treats--;
      G.fedDay[a.id] = G.day;
      AudioSys.sfx('munch');
      UI.toast('♥ ' + a.name + ' loves it! (' + G.treats + ' treats left)', 'paw');
      UI.say(a.name, [a.fed]);
      const sameMap = Entities.ANIMALS.filter(an => an.map === a.map);
      const mapSticker = { town: 'critters', city: 'zoo', farm: 'barnpals' }[a.map];
      if (mapSticker && sameMap.every(an => G.fedDay[an.id] === G.day)) award(mapSticker);
    } else {
      UI.say(a.name, [a.hungry, 'Mr. Scoop sells Critter Treats at the sweet shop!']);
    }
  }

  function interact(goal?: WalkGoal) {
    if (anim) return;
    if (player.riding) return dismountHere();
    // A projected tap is more specific than a general E press. A nearby
    // friend shouldn't intercept a tap on the toy box or the bicycle.
    const target = goal?.target;
    const npc = goal ? (target?.kind === 'npc' && Entities.NPCS.find(n => n.id === target.id)) : npcNearFace();
    if (npc) return talkTo(npc);
    const animal = goal ? (target?.kind === 'animal' && animState.find(s => s.a.id === target.id)) : animalNear();
    if (animal) return feedAnimal(animal);
    if ((!goal || target?.kind === 'bike') && bikeNear()) {
      player.riding = true;
      AudioSys.sfx('bell');
      award('zoom');
      return;
    }
    const f = goal ? { x: Math.floor(goal.x), y: Math.floor(goal.y) } : facingTile();
    const ch = Maps.tileAt(player.map, f.x, f.y);
    if (ch === 'b' || ch === 'v') {
      // Starry can snuggle in any time — a quick nap, or sleep the whole
      // day away and wake up to a brand new one.
      const opts: ChoiceOpt[] = [];
      if (hour() < 20) opts.push({ label: 'Just a nap', value: 'nap' });
      opts.push({ label: hour() >= 18 ? 'Goodnight! ☆' : 'Sleep until tomorrow ☆', value: 'sleep' });
      opts.push({ label: 'Not yet', value: null });
      UI.choose('', hour() >= 18 ? 'All tucked in and sleepy?' : 'Snuggle into the cozy bed?', opts, v => {
        if (v === 'nap') goToSleep(true);
        else if (v === 'sleep') goToSleep(false);
      });
      return;
    }
    if (ch === '♨') {
      // ties to the same evening window dinner opens (DINNER_FROM = 6pm),
      // not to dinner actually being eaten -- nobody gets locked out of a
      // bath for skipping a meal
      if (hour() < DINNER_FROM) {
        UI.say('', ['Maybe after dinner — a warm bubbly bath sounds perfect for later!']);
        return;
      }
      UI.choose('', 'Bubbly bath time?', [
        { label: 'Take a bath', value: 'bath' },
        { label: 'Not now', value: null },
      ], v => {
        if (v === 'bath') {
          startAnim('bath', f, 3.7, () => {
            funReward('bath', 1, 20);
            UI.say('Starry', ['Splish splash! The ducky did a tiny parade, and Starry is all squeaky clean.']);
          });
        }
      });
      return;
    }
    if (ch === '¤') {
      UI.choose('', 'A little wardrobe full of favorite things. What shall Starry try?', [
        { label: 'The star dress ☆', value: 'star' },
        { label: 'The cloud sweater', value: 'cloud' },
        { label: 'Pattern clothes...', value: 'patterns' },
        { label: 'Maybe later', value: null },
      ], v => {
        if (v === 'patterns') {
          UI.choose('', 'The pattern shelf has so many colors! Pick one!', [
            { label: 'Strawberry dots', value: 'berry' },
            { label: 'Meadow flowers', value: 'meadow' },
            { label: 'Rainbow stripes', value: 'rainbow' },
            { label: 'Back', value: null },
          ], p => tryOnOutfit(p, f));
        } else {
          tryOnOutfit(v, f);
        }
      });
      return;
    }
    if (ch === 'y') {
      AudioSys.sfx('pop');
      funReward('toys', 1);
      if (player.map === 'toystore') award('playtime');
      UI.say('Starry', ['Starry stacks the blocks... taller... taller... CRASH! Hee hee.']);
      return;
    }
    if (ch === 'Q') {
      ['E5', 'G5', 'A5'].forEach((n, i) => setTimeout(() => AudioSys.sfx('note', n), i * 220));
      funReward('melody', 1);
      award('melody');
      UI.say('Starry', ['Plink plonk plink! Starry made a song!']);
      return;
    }
    if (ch === 'd') {
      startAnim('slide', f, 1.7, () => {
        funReward('slide', 1);
        award('whee');
        UI.say('Starry', ['Up the ladder... aaaand... WHEEEE!']);
      });
      return;
    }
    if (ch === 'g') {
      startAnim('swing', f, 3.4, () => {
        funReward('swing', 1);
        award('swing');
        UI.say('Starry', ['Higher! Higher! Starry can almost touch the clouds!']);
      });
      return;
    }
    if (ch === 'w') {
      if (G.duckFood > 0) {
        G.duckFood--;
        AudioSys.sfx('quack');
        award('ducky');
        UI.say('Starry', ['The duckies wiggle their tails for the snacks! (' + G.duckFood + ' left)']);
      } else {
        AudioSys.sfx('quack');
        UI.say('', ['The duckies paddle around happily. Maybe they would like a snack...']);
      }
      return;
    }
    if (ch === 'F') {
      AudioSys.sfx('sparkle');
      sparkles(f.x + 0.5, f.y + 0.1);
      const first = funReward('wish', 1);
      award('wish');
      UI.say('Starry', [first ? 'Starry makes a wish — and spots a lucky shiny coin by the rim!'
                              : 'Ripples spread out and out and out. Shh... make a quiet wish.']);
      return;
    }
    if (ch === 'Y') {
      AudioSys.sfx('munch');
      const first = funReward('apple', 0, 15);
      award('apple');
      UI.say('Starry', [first ? 'Up on tippy-toes... a shiny red apple! *crunch* Yummy AND good for you.'
                              : 'Still lots of apples up there, but Starry is all snacked out for now.']);
      return;
    }
    if (ch === 'J') {
      startAnim('seesaw', f, 2.3, () => {
        funReward('seesaw', 1);
        award('seesaw');
        UI.say('Starry', ['Up... and down... and UP! The see-saw goes wheee — bonk!']);
      });
      return;
    }
    if (ch === '@') {
      startAnim('carousel', f, 3.6, () => {
        const first = funReward('carousel', 2);
        award('carousel');
        UI.say('Starry', [first ? 'Round and round on a sparkly horsie! The ticket man gives Starry TWO gold stars!'
                                : 'Another loop on the carousel! Starry waves on every single turn.']);
      });
      return;
    }
    if (ch === '9') {
      startAnim('pony', f, 2.8, () => {
        const first = funReward('pony', 2);
        award('pony');
        UI.say('Starry', [first ? 'Clip, clop! Buttercup gives Starry a gentle little ride. Best pony EVER.'
                                : 'Buttercup nuzzles Starry\'s hair. One more little trot around the paddock!']);
      });
      return;
    }
    if (ch === ']') {
      startAnim('bounce', f, 1.3, () => {
        funReward('beachball', 1);
        award('beachball');
        UI.say('Starry', ['Boing! Boing! Starry bops the big stripey ball SO high!']);
      });
      return;
    }
    if (ch === '{') {
      AudioSys.sfx('moo');
      funReward('moo', 1);
      award('moo');
      UI.say('Daisy', ['Mooooo! (Daisy the cow says hello with her whole heart.)']);
      return;
    }
    if (ch === 'I') {
      UI.choose('Balloon Cart', 'The balloons bob up and down in the breeze.', [
        { label: 'Play Balloon Bop', value: 'game' },
        { label: 'Take a balloon', value: 'take' },
        { label: 'Not now', value: null },
      ], v => {
        if (v === 'game') startFunGame({ name: 'Balloon Cart' }, 'balloonbop');
        else if (v === 'take') {
          AudioSys.sfx('pop');
          funReward('balloon', 1);
          award('balloon');
          UI.say('Starry', ['A big shiny balloon, just for Starry! She holds the string SO tight.']);
        }
      });
      return;
    }
    if (ch === 'V') {
      UI.choose('Bubble Stand', 'A tray of bubble wands glitters in the sun.', [
        { label: 'Play Bubble Pop', value: 'game' },
        { label: 'Blow bubbles', value: 'blow' },
        { label: 'Not now', value: null },
      ], v => {
        if (v === 'game') startFunGame({ name: 'Bubble Stand' }, 'bubblepop');
        else if (v === 'blow') {
          AudioSys.sfx('sparkle');
          bubbles(player.x, player.y - 1.0);
          funReward('bubbles', 1);
          award('bubbles');
          UI.say('Starry', ['Big bubbles, little bubbles, a WHOLE bunch of bubbles! Pop! Pop! Pop!']);
        }
      });
      return;
    }
    if (player.map === 'rollerpark' && (ch === '/' || Maps.tileAt(player.map, Math.floor(player.x), Math.floor(player.y - 0.15)) === '/')) {
      UI.choose('Wonder Roll Park', 'A shiny puzzle table is ready for a rolling marble.', [
        { label: 'Play Roller Lab', value: 'game' },
        { label: 'Not now', value: null },
      ], v => {
        if (v === 'game') startFunGame({ name: 'Wonder Roll Park' }, 'rollerlab');
      });
      return;
    }
    if (player.map === 'rollerpark' && (ch === 'Q' || Maps.tileAt(player.map, Math.floor(player.x), Math.floor(player.y - 0.15)) === 'Q')) {
      UI.choose('Gymnastics Mat', 'A soft purple mat is laid out with arrows for poses.', [
        { label: 'Play Acro Stars', value: 'game' },
        { label: 'Not now', value: null },
      ], v => {
        if (v === 'game') startFunGame({ name: 'Gymnastics Mat' }, 'acrostars');
      });
      return;
    }
    // things you can be standing right on top of (flowers, shells, hopscotch...)
    const here = Maps.tileAt(player.map, Math.floor(player.x), Math.floor(player.y - 0.15));
    if (ch === '*' || here === '*') {
      AudioSys.sfx('pop');
      funReward('flowers', 1);
      award('bouquet');
      UI.say('Starry', ['Pink, yellow, and purple — Starry picks a little bouquet. For Mom!']);
      return;
    }
    if (ch === '&' || here === '&') {
      AudioSys.sfx('pop');
      funReward('castle', 1);
      award('castle');
      UI.say('Starry', ['Pat, pat, pat... a sandcastle with a flag on top! Nobody step on it.']);
      return;
    }
    if (ch === 'Z' || here === 'Z') {
      AudioSys.sfx('sparkle');
      sparkles(player.x, player.y - 0.6);
      const first = funReward('shells', 1);
      award('shell');
      UI.say('Starry', [first ? 'A swirly pink seashell! Starry holds it to her ear... it goes whoosh!'
                              : 'Another pretty shell for the bucket. This one sparkles!']);
      return;
    }
    if (ch === '$' || here === '$') {
      AudioSys.sfx('munch');
      const first = funReward('veggie', 0, 15);
      award('carrot');
      UI.say('Starry', [first ? 'Pull... pull... POP! A big orange carrot! *crunch crunch*'
                              : 'The other carrots need more sleep in the dirt, says Farmer Fern.']);
      return;
    }
    if (ch === 'U' || here === 'U') {
      const hx = ch === 'U' ? f : { x: Math.floor(player.x), y: Math.floor(player.y - 0.15) };
      UI.choose('Hopscotch', 'The chalk squares are ready for tiny feet.', [
        { label: 'Play Hopscotch Hero', value: 'game' },
        { label: 'Hop across', value: 'hop' },
        { label: 'Not now', value: null },
      ], v => {
        if (v === 'game') startFunGame({ name: 'Hopscotch' }, 'hopscotch');
        else if (v === 'hop') {
          startAnim('hop', hx, 2.1, () => {
            funReward('hop', 1);
            award('hop');
            UI.say('Starry', ['One foot, two foot, hop-hop-HOP! Starry did the whole hopscotch!']);
          });
        }
      });
      return;
    }
    if (FLAVOR[ch]) UI.say('', FLAVOR[ch]);
  }

  function talkTo(npc: Npc) {
    const ns = npcState[npc.id];
    // face each other
    ns.pauseT = 2.5;
    ns.dir = player.x < ns.x - 0.3 ? 'left' : player.x > ns.x + 0.3 ? 'right' : (player.y < ns.y ? 'up' : 'down');
    if (npc.shop) return openShop(npc);
    if (npc.family && dinnerAvailable()) {
      UI.choose(npc.name, 'Dinner is ready! Want to come eat?', [
        { label: 'Yes please!', value: 'eat' },
        { label: 'Not yet', value: null },
      ], v => { if (v === 'eat') haveDinner(npc); });
      return;
    }
    const freeGames = npc.freeGames || [];
    if (npc.teaches && classAvailable(npc.teaches)) {
      const c = CLASS_INFO[npc.teaches];
      const opts: ChoiceOpt[] = [{ label: "Let's go!", value: 'class' }];
      for (const game of freeGames) opts.push({ label: game.label || funGameInfo(game.game).label, value: game.game });
      opts.push({ label: 'Not yet', value: null });
      UI.choose(npc.name, c.prompt, opts, v => {
        if (v === 'class') {
          if (G.energy < 20) {
            UI.say(npc.name, ['Oh my, those are sleepy eyes! Have a snack or a nap first, little one.']);
            return;
          }
          startClass(npc.teaches!);
        } else if (v) startFunGame(npc, v);
      });
      return;
    }
    if (freeGames.length) {
      const opts: ChoiceOpt[] = freeGames.map(game => ({ label: game.label || funGameInfo(game.game).label, value: game.game }));
      opts.push({ label: 'Just saying hi', value: 'hi' });
      UI.choose(npc.name, npc.freeGamePrompt || 'What shall we play?', opts, v => {
        if (v === 'hi') chatWith(npc);
        else if (v) startFunGame(npc, v);
      });
      return;
    }
    if (npc.game) {
      UI.choose(npc.name, npc.gamePrompt || 'Want to play?', [
        { label: "Let's play!", value: 'play' },
        { label: 'Just saying hi', value: 'hi' },
      ], v => {
        if (v === 'play') startFunGame(npc);
        else if (v === 'hi') chatWith(npc);
      });
      return;
    }
    chatWith(npc);
  }

  function chatWith(npc: Npc) {
    const gv = gview();
    let lines = npc.talk(gv) || [];
    if (npc.id !== 'mom' && lines.length > 1) lines = [lines[G.day % lines.length]];
    if (npc.teaches && G.done[npc.teaches]) lines = ['That was lovely work today, Starry! See you next time.'];
    if (!lines.length) lines = ['...!'];
    UI.say(npc.name, lines);
    if (npc.story) { funReward('story', 1); award('story'); AudioSys.sfx('note', 'C5'); }
    if (npc.friend && G.talked[npc.id] !== G.day) {
      G.talked[npc.id] = G.day;
      G.hearts[npc.id] = Math.min(Entities.FRIEND_MAX, (G.hearts[npc.id] || 0) + 10);
      UI.toast('♥ ' + npc.name + ' likes playing with you!', 'heart');
      const friends = Entities.NPCS.filter(n => n.friend);
      if (friends.some(f => (G.hearts[f.id] || 0) >= Entities.FRIEND_MAX)) award('bestie');
      // the "social butterfly" sticker is still the three Starview Meadow kids
      if (['luna', 'mia', 'theo'].every(id => (G.hearts[id] || 0) >= 90)) award('butterfly');
      if ((G.hearts.rosie || 0) >= Entities.FRIEND_MAX) award('citypal');
    }
  }

  // ---------- tap to walk ----------
  // On a tablet you point at where you want to go and Starry toddles
  // there by herself. She slides along whatever she bumps into, does the
  // thing when she arrives, and gives up after a few seconds rather than
  // pushing at a wall forever. Any other input calls her off, so a
  // finger on the d-pad always wins.
  /** Who the finger was pointing at, if anyone — Starry follows them, so
      a wandering Mrs. Honey is still there when she arrives. */
  type WalkTarget = { kind: 'npc' | 'animal'; id: string } | { kind: 'bike' } | null;
  interface WalkGoal {
    x: number; y: number;         // where the finger landed, in tiles
    t: number;                    // how long she has been walking
    checkT: number;               // time since the last "am I getting anywhere?"
    px: number; py: number;       // where she was at that check
    poke: boolean;                // press E on arrival
    target: WalkTarget;
    turns: { x: number; y: number }[];
  }
  let walk: WalkGoal | null = null;
  const WALK_GIVE_UP = 8;         // seconds before she just stands still
  const WALK_STUCK = 0.4;         // ...or this long without making progress

  function stopWalking() { walk = null; }
  function walkToward(x: number, y: number) {
    const aim = aimAt(x, y);
    const turns = view ? route(player.map, player, { x, y }, blocked) : [];
    walk = { x, y, t: 0, checkT: 0, px: player.x, py: player.y, poke: aim.poke, target: aim.target, turns };
    sparkles(x, y);               // a little "here?" twinkle where she is headed
  }
  /** What did that finger mean? Generous on purpose: a toddler aiming at
      Mrs. Honey should not have to hit her exactly, so anywhere within
      about a sprite counts as "go and say hello". */
  const AIM = 1.25;
  function aimAt(x: number, y: number): { poke: boolean; target: WalkTarget } {
    if (Maps.warpAt(player.map, Math.floor(x), Math.floor(y))) return { poke: false, target: null };
    const ch = Maps.tileAt(player.map, Math.floor(x), Math.floor(y));
    const poke = POKE_TILES.includes(ch) || STAND_TILES.includes(ch) || !!FLAVOR[ch];
    if (view && poke && Maps.isSolid(player.map, Math.floor(x), Math.floor(y))) return { poke, target: null };
    for (const n of Entities.NPCS) {
      const ns = npcState[n.id];
      if (ns && ns.map === player.map && Math.hypot(ns.x - x, ns.y - y) < AIM)
        return { poke: true, target: { kind: 'npc', id: n.id } };
    }
    for (const s of animState)
      if (s.a.map === player.map && Math.hypot(s.x - x, s.y - y) < AIM)
        return { poke: true, target: { kind: 'animal', id: s.a.id } };
    if (bike.map === player.map && Math.hypot(bike.x - x, bike.y - y) < AIM)
      return { poke: true, target: { kind: 'bike' } };
    return { poke, target: null };
  }
  /** Where the thing she is chasing is right now, if it is still about. */
  function targetSpot(t: WalkTarget): { x: number; y: number } | null {
    if (!t) return null;
    if (t.kind === 'bike') return bike.map === player.map ? { x: bike.x, y: bike.y } : null;
    if (t.kind === 'npc') {
      const ns = npcState[t.id];
      return ns && ns.map === player.map ? { x: ns.x, y: ns.y } : null;
    }
    const s = animState.find(a => a.a.id === t.id);
    return s && s.a.map === player.map ? { x: s.x, y: s.y } : null;
  }
  /** One step of the walk; returns the direction to push this frame. */
  function walkStep(dt: number) {
    const w = walk!;
    const none = { dx: 0, dy: 0 };
    w.t += dt;
    // keep the goal on whoever she is going to see, even as they potter about
    const spot = targetSpot(w.target);
    if (spot) { w.x = spot.x; w.y = spot.y; }
    while (w.turns.length && Math.hypot(w.turns[0].x - player.x, w.turns[0].y - player.y) < (player.riding ? .19 : .12))
      w.turns.shift();
    const toward = w.turns[0] || w;
    const dx = toward.x - player.x, dy = toward.y - player.y;
    const dist = Math.hypot(dx, dy);
    // stop a little short of a thing, so she is beside it and can face it
    if (!w.turns.length && dist < (w.poke ? 0.85 : 0.25)) { arrive(w); return none; }
    if (w.t > WALK_GIVE_UP) { stopWalking(); return none; }
    // a wall she cannot get around: arrive where she is, kindly
    w.checkT += dt;
    if (w.checkT > WALK_STUCK) {
      const moved = Math.hypot(player.x - w.px, player.y - w.py);
      w.checkT = 0; w.px = player.x; w.py = player.y;
      if (moved < 0.06) { arrive(w); return none; }
    }
    return { dx: dx / dist, dy: dy / dist };
  }
  function arrive(w: WalkGoal) {
    stopWalking();
    if (!w.poke) return;
    // look at what she came for, then do exactly what E does
    const dx = w.x - player.x, dy = w.y - player.y;
    if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15)
      player.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    if (view && Math.hypot(dx, dy) > 1.16) return;
    if (!fade && !anim) interact(view ? w : undefined);
  }

  // ---------- movement ----------
  const held = new Set<string>();
  /** Let go of everything: held keys and any tap-to-walk goal. Used
      wherever the world changes under the player (a warp, a cutscene). */
  function dropInput() { held.clear(); stopWalking(); }
  function moveDir() {
    let dx = 0, dy = 0;
    if (held.has('left')) dx -= 1;
    if (held.has('right')) dx += 1;
    if (held.has('up')) dy -= 1;
    if (held.has('down')) dy += 1;
    return view ? view.stage.direction(dx, dy) : { dx, dy };
  }
  function canSwim() { return G.skills.swim >= 1; }
  function blocked(x: number, y: number) {
    const hw = 0.27;
    for (const [ox, oy] of [[-hw, -0.35], [hw, -0.35], [-hw, 0.02], [hw, 0.02]]) {
      const tx = Math.floor(x + ox), ty = Math.floor(y + oy);
      if (Maps.isSolid(player.map, tx, ty)) return true;
      // water needs a swim lesson first, and bikes stay on dry land
      if (Maps.isWater(player.map, tx, ty) && (player.riding || !canSwim())) return true;
    }
    return false;
  }
  function updatePlayer(dt: number) {
    let { dx, dy } = moveDir();
    if (dx || dy) stopWalking();            // a thumb on the d-pad takes over
    else if (walk) ({ dx, dy } = walkStep(dt));
    const speed = (player.riding ? 7.0 : player.swimming ? 2.6 : G.energy < 20 ? 2.4 : 4.0) * dt;
    player.moving = !!(dx || dy);
    if (player.moving) {
      const len = Math.hypot(dx, dy) || 1;
      const nx = player.x + (dx / len) * speed;
      const ny = player.y + (dy / len) * speed;
      const fromX = player.x, fromY = player.y;
      if (!blocked(nx, player.y)) player.x = nx;
      if (!blocked(player.x, ny)) player.y = ny;
      player.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : dx > 0 ? 'right' : player.dir)
                                                : (dy < 0 ? 'up' : 'down');
      player.heading = Math.atan2(dx, dy);
      player.animT += dt;
      stepT -= dt;
      if (stepT <= 0 && (fromX !== player.x || fromY !== player.y)) {
        if (player.riding) AudioSys.sfx('pedal');
        else {
          const tile = Maps.tileAt(player.map, Math.floor(player.x), Math.floor(player.y - .15));
          const surface = tile === '.' ? Maps.get(player.map).base : tile;
          AudioSys.sfx('step', player.swimming ? 'water' : surface);
        }
        stepT = player.swimming ? .484 : .312;
      }
      // a friendly word when bumping into water you can't enter
      if (waterHintT <= 0) {
        const f = facingTile();
        if (Maps.isWater(player.map, f.x, f.y)) {
          if (player.riding) { waterHintT = 4; UI.toast('No biking into the water, silly!', 'drop'); }
          else if (!canSwim()) { waterHintT = 4; UI.toast('Swim class first! Coach Finn teaches Tue & Thu at 2.', 'drop'); }
        }
      }
      // warp check
      const tx = Math.floor(player.x), ty = Math.floor(player.y - 0.1);
      const w = Maps.warpAt(player.map, tx, ty);
      if (w) {
        const carryBike = player.riding && !!Maps.get(player.map).outdoor && !!Maps.get(w.map).outdoor;
        if (player.riding && !carryBike) {   // bikes wait outside, next to the door
          dismountHere();
          bike.x = player.x - 1; bike.y = player.y + 1;
        }
        doWarp(w, carryBike);
      }
    } else player.animT = 0;
    // in or out of the water?
    const onWater = Maps.isWater(player.map, Math.floor(player.x), Math.floor(player.y - 0.15));
    if (onWater !== player.swimming) {
      player.swimming = onWater;
      AudioSys.sfx('splash');
      if (onWater && player.map === 'town') award('paddler');
    }
  }
  function doWarp(w: Warp, carryBike = false) {
    dropInput();
    AudioSys.sfx('door');
    fadeTo(() => {
      player.map = w.map;
      player.x = w.x + 0.5;
      player.y = w.y + 0.85;
      player.dir = w.dir;
      if (carryBike) {
        bike.map = player.map;
        bike.x = player.x;
        bike.y = player.y;
      }
      const trip = ({ city: 'citytrip', beach: 'beachtrip', farm: 'farmtrip' } as Record<string, string>)[w.map];
      if (trip) award(trip);
      setLocation(Maps.get(w.map).label);
    });
  }
  // ---------- dev debug menu ----------
  function debugWarpTo(mapId: string) {
    const e = Maps.entryPoint(mapId);
    if (!e) return;
    dropInput();
    state = 'play';
    AudioSys.sfx('select');
    fadeTo(() => {
      player.map = mapId;
      player.x = e.x + 0.5;
      player.y = e.y + 0.85;
      player.dir = e.dir;
      player.riding = false;
      placeNPCs();
      setLocation(Maps.get(mapId).label);
    });
  }
  function debugPlayGame(id: string) {
    AudioSys.sfx('select');
    runGame(id, () => leaveGame());
  }
  function playerFrame() {
    return player.moving ? 1 + Math.floor(player.animT * 6) % 2 : 0;
  }

  function updateNPCs(dt: number) {
    placeNPCs();
    for (const n of Entities.NPCS) {
      const ns = npcState[n.id];
      if (ns.map !== player.map) continue;
      ns.animT += dt;
      if (ns.pauseT > 0) { ns.pauseT -= dt; ns.moving = false; continue; }
      ns.wT -= dt;
      if (ns.wT <= 0) {
        ns.wT = 2 + Math.random() * 3.5;
        if (Math.random() < 0.65 && n.radius > 0) {
          ns.tx = ns.homeX + (Math.random() * 2 - 1) * n.radius;
          ns.ty = ns.homeY + (Math.random() * 2 - 1) * n.radius * 0.7;
        } else { ns.tx = null; }
      }
      if (ns.tx != null && ns.ty != null) {
        const ddx = ns.tx - ns.x, ddy = ns.ty - ns.y;
        const dist = Math.hypot(ddx, ddy);
        if (dist > 0.08) {
          ns.moving = true;
          const sp = 1.1 * dt;
          ns.x += (ddx / dist) * sp;
          ns.y += (ddy / dist) * sp;
          ns.dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx < 0 ? 'left' : 'right') : (ddy < 0 ? 'up' : 'down');
        } else { ns.moving = false; ns.tx = null; }
      } else ns.moving = false;
    }
  }

  function updateAnimals(dt: number) {
    for (const s of animState) {
      s.t += dt;
      const vx = Math.sin(s.t * 0.5 + 1) * 0.2;
      s.x += vx * dt;
      s.y += Math.cos(s.t * 0.31) * 0.1 * dt;
      s.x = Math.max(s.a.x - 0.7, Math.min(s.a.x + 0.7, s.x));
      s.y = Math.max(s.a.y - 0.4, Math.min(s.a.y + 0.4, s.y));
      if (Math.abs(vx) > 0.02) s.dir = vx < 0 ? 'left' : 'right';
    }
  }

  function updateDucks(dt: number) {
    for (const d of Entities.DUCKS) {
      d.t += dt;
      const vx = Math.sin(d.t * 0.4) * 0.25;
      d.x += vx * dt;
      d.y += Math.cos(d.t * 0.23 + 1) * 0.14 * dt;
      const P = Entities.POND;
      d.x = Math.max(P.x0 + 0.6, Math.min(P.x1 - 0.2, d.x));
      d.y = Math.max(P.y0 + 0.4, Math.min(P.y1 - 0.2, d.y));
      d.dir = vx < 0 ? 'left' : 'right';
    }
  }

  // ---------- world clock ----------
  function updateClock(dt: number) {
    prevTmin = G.tmin;
    G.tmin += dt * MIN_PER_SEC;
    const d = dow();
    if (crossed(8 * 60 + 40) && d <= 4 && !G.done.school) UI.toast('School starts at 9! Off to Sunny Sprouts!', 'block');
    if (crossed(8 * 60 + 40) && d >= 5 && !G.done.art) UI.toast('Art class with Mr. Doodle at 9!', 'palette');
    if (crossed(13 * 60 + 40)) {
      if ((d === 0 || d === 2 || d === 4) && !G.done.ballet) UI.toast('Ballet with Madame Plié at 2!', 'shoe');
      if ((d === 1 || d === 3) && !G.done.swim) UI.toast('Swim class with Coach Finn at 2!', 'drop');
    }
    if (crossed(12 * 60) && d <= 4 && !G.done.school) {
      UI.toast('Oops... circle time is over for today.', 'block');
      stats.lines.push('Missed school today. Tomorrow for sure!');
      G.done.school = true;
    }
    if (crossed(DINNER_FROM * 60) && G.fun.dinner !== G.day) UI.toast('Dinnertime! Head home to eat with Mom, Dad, and Isaac.', 'plate');
    if (player.map === 'town' && hour() >= 20) award('stargazer');
    if (G.tmin >= DAY_END) { UI.toast('*yaaawn* So sleepy...', 'moon'); goToSleep(false); }
  }

  // ---------- update ----------
  function update(dt: number) {
    Touch.sync();               // fingers still on the d-pad keep walking
    UI.toastUpdate(dt);
    if (fade) {
      fade.t += dt;
      if (fade.t >= fade.dur && !fade.fired) { fade.fired = true; if (fade.mid) fade.mid(); }
      if (fade.t >= fade.dur * 2) fade = null;
    }
    if (state === 'play') {
      UI.dialogUpdate(dt);
      if (!UI.active() && !fade) {
        if (anim) updateAnim(dt);      // a little play cutscene has the wheel
        else { updatePlayer(dt); updateClock(dt); }
      }
      updateNPCs(dt);
      updateAnimals(dt);
      updateParts(dt);
      if (player.map === 'town') updateDucks(dt);
      if (waterHintT > 0) waterHintT -= dt;
      if (locT > 0) locT -= dt * 0.6;
    } else if (state === 'minigame' && mg) {
      mg.update(dt);
      UI.dialogUpdate(dt);
    } else if (state === 'summary') {
      summaryT += dt;
    }
    if (audioReady) {
      AudioSys.play(musicFor());
      updateAmbience(dt);
    }
  }

  let listenT = 0;
  function updateAmbience(dt: number) {
    listenT -= dt;
    if (listenT > 0) return;
    listenT = .165;
    const id = state === 'title' && view ? 'town' : state === 'play' ? player.map : '';
    // The pond and shoreline move in the stereo field as the view turns.
    const beach = id === 'beach', pond = id === 'town';
    const dx = pond ? 10 - player.x : 0, dy = (beach ? 21 : 26) - player.y;
    const angle = view?.stage.yaw || 0;
    const pan = (dx * Math.cos(angle) - dy * Math.sin(angle)) / Math.max(1, Math.hypot(dx, dy));
    const water = beach ? Math.max(.26, 1 - Math.max(0, dy) / 18)
      : pond ? Math.min(.61, Math.max(0, 1 - Math.hypot(dx, dy) / 12)) : 0;
    AudioSys.listen(id && Maps.get(id).outdoor ? id : '', hour() >= 19.5, water, pan);
  }

  // ---------- drawing ----------
  function camera() {
    const m = Maps.size(player.map);
    const mw = m.w * T, mh = m.h * T;
    const W = canvas.width, H = canvas.height;
    let cx = player.x * T - W / 2, cy = player.y * T - H / 2 - 20;
    cx = mw <= W ? (mw - W) / 2 : Math.max(0, Math.min(mw - W, cx));
    cy = mh <= H ? (mh - H) / 2 : Math.max(0, Math.min(mh - H, cy));
    return { x: cx, y: cy };
  }

  function oval(x: number, y: number, rx: number, ry: number, col: string) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 7);
    ctx.fill();
  }
  function tableSeat(x: number, y: number, w: number, h: number, col: string) {
    ctx.fillStyle = col;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = 'rgba(90,60,40,.22)';
    ctx.fillRect(x - w / 2, y + h / 2 - 5, w, 5);
  }
  function plate(x: number, y: number, s: number) {
    oval(x, y, 16 * s, 9 * s, '#fffdf5');
    oval(x, y + 1 * s, 11 * s, 5 * s, '#efe3d4');
    ctx.fillStyle = '#62b84e';
    ctx.fillRect(x - 6 * s, y - 2 * s, 4 * s, 4 * s);
    ctx.fillRect(x + 4 * s, y + 1 * s, 3 * s, 3 * s);
    ctx.fillStyle = '#e8b86a';
    ctx.fillRect(x - 1 * s, y - 4 * s, 8 * s, 3 * s);
    ctx.fillStyle = '#e85a5a';
    ctx.fillRect(x - 9 * s, y + 2 * s, 4 * s, 3 * s);
  }
  function mealBite(px: number, py: number, mx: number, my: number, off: number, col: string) {
    if (!anim) return;
    const lift = Math.max(0, Math.sin(anim.t * 4.3 + off));
    if (lift < 0.18) return;
    const q = clamp01((lift - 0.18) / 0.82);
    const x = lerp(px, mx, q);
    const y = lerp(py, my, q) - Math.sin(q * Math.PI) * 12;
    ctx.strokeStyle = '#d8d0c0';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(x, y);
    ctx.stroke();
    oval(x, y, 4, 3, col);
  }
  function drawDinnerCutscene(cam: Cam) {
    if (!anim || anim.type !== 'dinner') return;
    const a = anim;
    const cx = (a.tx + 1.0) * T - cam.x;
    const cy = (a.ty + 0.82) * T - cam.y;
    const chewFrame = 1 + Math.floor(a.t * 5) % 2;

    ctx.fillStyle = 'rgba(45,30,55,.12)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    tableSeat(cx, cy - 54, 40, 34, '#c9935c');
    tableSeat(cx - 74, cy + 2, 34, 44, '#c9935c');
    tableSeat(cx + 74, cy + 2, 34, 44, '#c9935c');
    tableSeat(cx, cy + 60, 42, 28, '#c9935c');

    drawChar('isaac', { x: a.tx + 1.0, y: a.ty + 0.45, dir: 'down', moving: true, animT: a.t }, cam, chewFrame);
    drawChar('mom', { x: a.tx - 0.25, y: a.ty + 1.05, dir: 'right', moving: true, animT: a.t }, cam, chewFrame);
    drawChar('dad', { x: a.tx + 2.25, y: a.ty + 1.05, dir: 'left', moving: true, animT: a.t }, cam, chewFrame);

    ctx.fillStyle = 'rgba(40,28,35,.18)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 9, 86, 42, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#c98f54';
    ctx.beginPath(); ctx.ellipse(cx, cy, 86, 42, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#a87840';
    ctx.beginPath(); ctx.ellipse(cx, cy, 86, 42, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#dba368';
    ctx.beginPath(); ctx.ellipse(cx, cy - 9, 72, 26, 0, 0, 7); ctx.fill();

    const momPlate = [cx - 46, cy] as const;
    const dadPlate = [cx + 46, cy] as const;
    const isaacPlate = [cx, cy - 24] as const;
    const starryPlate = [cx, cy + 28] as const;
    plate(momPlate[0], momPlate[1], 0.92);
    plate(dadPlate[0], dadPlate[1], 0.92);
    plate(isaacPlate[0], isaacPlate[1], 0.78);
    plate(starryPlate[0], starryPlate[1], 0.95);

    mealBite(momPlate[0] - 6, momPlate[1] - 2, cx - 60, cy - 42, 0.2, '#62b84e');
    mealBite(dadPlate[0] + 6, dadPlate[1] - 1, cx + 62, cy - 42, 1.35, '#e8b86a');
    mealBite(isaacPlate[0] + 2, isaacPlate[1] - 2, cx + 1, cy - 58, 2.15, '#e85a5a');

    drawChar('starry', { x: a.tx + 1.0, y: a.ty + 1.95, dir: 'up', moving: true, animT: a.t }, cam, chewFrame);
    plate(starryPlate[0], starryPlate[1] + 10, 0.85);
    mealBite(starryPlate[0] - 2, starryPlate[1] + 11, cx, cy + 55, 2.8, '#62b84e');
  }
  function drawBathCutscene(cam: Cam) {
    if (!anim || anim.type !== 'bath') return;
    const a = anim;
    const cx = (a.tx + 0.5) * T - cam.x;
    const cy = (a.ty + 0.78) * T - cam.y;
    ctx.fillStyle = 'rgba(45,30,55,.08)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff5fa';
    ctx.fillRect(cx - 36, cy - 16, 72, 32);
    ctx.fillStyle = '#ffe0ec';
    ctx.fillRect(cx - 36, cy - 16, 72, 7);
    oval(cx, cy - 2, 30, 12, '#8fd4e8');
    oval(cx + Math.sin(a.t * 3.1) * 13, cy - 10 + Math.sin(a.t * 5) * 2, 10, 6, '#fff8e4');
    ctx.fillStyle = '#f2a444';
    ctx.fillRect(cx - 13 + Math.sin(a.t * 3.1) * 13, cy - 12 + Math.sin(a.t * 5) * 2, 5, 3);
    for (let i = 0; i < 7; i++) {
      const bx = cx - 28 + i * 9 + Math.sin(a.t * 2 + i) * 3;
      const by = cy - 20 - Math.abs(Math.sin(a.t * 3.4 + i)) * 12;
      ctx.strokeStyle = `rgba(220,245,255,${(0.35 + (i % 3) * 0.15).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, by, 3 + (i % 3), 0, 7); ctx.stroke();
    }
    ctx.fillStyle = '#ffb7d2';
    ctx.fillRect(cx - 66, cy + 14, 38, 15);
    ctx.fillStyle = '#fff5fa';
    ctx.fillRect(cx - 62, cy + 18, 30, 3);
  }

  function drawWorld() {
    const cam = camera();
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#241e3c'; ctx.fillRect(0, 0, W, H);
    const map = Maps.get(player.map);
    const size = Maps.size(player.map);
    const frame = Math.floor(time * 1.8) % 2;
    const x0 = Math.max(0, Math.floor(cam.x / T)), x1 = Math.min(size.w - 1, Math.ceil((cam.x + W) / T));
    const y0 = Math.max(0, Math.floor(cam.y / T)), y1 = Math.min(size.h - 1, Math.ceil((cam.y + H) / T));
    const baseTile = SpriteLib.tile(map.base, frame);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const sx = Math.floor(x * T - cam.x), sy = Math.floor(y * T - cam.y);
        ctx.drawImage(baseTile, sx, sy, T, T);
        const ch = map.rows[y][x];
        if (ch !== map.base) {
          const tc = SpriteLib.tile(ch, frame);
          if (tc) ctx.drawImage(tc, sx, sy, T, T);
        }
      }
    }
    // where a finger asked Starry to go — a soft ring on the ground,
    // under everyone's feet
    if (walk) {
      const mx = walk.x * T - cam.x, my = walk.y * T - cam.y;
      const pulse = 1 + Math.sin(time * 6) * 0.12;
      ctx.strokeStyle = 'rgba(255,183,210,.85)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(mx, my, 16 * pulse, 8 * pulse, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,214,232,.35)';
      ctx.beginPath(); ctx.ellipse(mx, my, 11 * pulse, 5.5 * pulse, 0, 0, 7); ctx.fill();
    }
    // toys Starry bought sit out on her bedroom floor
    if (player.map === 'home' && G.toys.length) {
      const TOY_SPOTS: Record<string, [number, number]> = { teddy: [2.4, 3.6], froggy: [3.4, 4.3], bball: [2.2, 5.0], storybook: [3.7, 3.3] };
      for (const id of G.toys) {
        const s = TOY_SPOTS[id], ic = SpriteLib.icon(TOY_ICONS[id]);
        if (s && ic) ctx.drawImage(ic, Math.floor(s[0] * T - 15 - cam.x), Math.floor(s[1] * T - 15 - cam.y), 30, 30);
      }
    }
    // entities sorted by y
    const dinnerScene = !!anim && anim.type === 'dinner';
    const ents: { y: number; draw: () => void }[] = [];
    for (const n of Entities.NPCS) {
      const ns = npcState[n.id];
      if (dinnerScene && ['mom', 'dad', 'isaac'].includes(n.id)) continue;
      if (ns && ns.map === player.map)
        ents.push({ y: ns.y, draw: () => drawChar(n.sprite, ns, cam) });
    }
    if (!dinnerScene) ents.push({ y: player.y, draw: () => drawPlayer(cam) });
    for (const s of animState) {
      if (s.a.map === player.map) ents.push({ y: s.y, draw: () => drawAnimal(s, cam) });
    }
    if (player.map === 'town') {
      for (const d of Entities.DUCKS) {
        ents.push({ y: d.y, draw: () => {
          const c = SpriteLib.duck(d.dir);
          const bob = Math.sin(d.t * 2.2) * 2;
          ctx.drawImage(c, Math.floor(d.x * T - 15 - cam.x), Math.floor(d.y * T - 18 - cam.y + bob), 30, 21);
        }});
      }
    }
    if (!player.riding && bike.map === player.map) {
      const c = SpriteLib.bike('left');
      ents.push({ y: bike.y, draw: () =>
        ctx.drawImage(c, Math.floor(bike.x * T - 24 - cam.x), Math.floor(bike.y * T - 33 - cam.y), 48, 33) });
    }
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) e.draw();
    drawDinnerCutscene(cam);
    drawBathCutscene(cam);
    drawParts(cam);
    drawButterflies(cam);
    // interaction hint
    if (showHint()) {
      const bx = player.x * T - cam.x, by = (player.y - 1) * T - cam.y - 46;
      ctx.fillStyle = 'rgba(255,250,240,.92)';
      ctx.beginPath(); ctx.arc(bx, by, 13, 0, 7); ctx.fill();
      ctx.font = '700 15px "Comic Sans MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#b85c8a'; ctx.fillText('E', bx, by + 1);
    }
    UI.drawTint(ctx, G.tmin, !!map.outdoor);
  }

  function showHint() {
    if (state !== 'play' || UI.active() || fade || player.riding || anim) return false;
    const f = facingTile();
    const ch = Maps.tileAt(player.map, f.x, f.y);
    const here = Maps.tileAt(player.map, Math.floor(player.x), Math.floor(player.y - 0.15));
    return !!(npcNearFace() || animalNear() || bikeNear() || POKE_TILES.includes(ch) ||
              STAND_TILES.includes(here) || FLAVOR[ch]);
  }

  function drawPlayer(cam: Cam) {
    const sx = player.x * T - cam.x, sy = player.y * T - cam.y;
    if (player.swimming) {
      drawSwimmer(ctx, player.dir, sx, sy - 4, SpriteLib.SCALE, time, player.moving);
      return;
    }
    if (player.riding) {
      ctx.fillStyle = 'rgba(40,30,50,.22)';
      ctx.beginPath(); ctx.ellipse(sx, sy + 4, 24, 6, 0, 0, 7); ctx.fill();
      const c = SpriteLib.chr('starry', player.dir, playerFrame());
      const cw = c.width * SpriteLib.SCALE, chh = c.height * SpriteLib.SCALE;
      ctx.drawImage(c, Math.floor(sx - cw / 2), Math.floor(sy - chh - 5), cw, chh);
      const bc = SpriteLib.bike(player.dir);
      const bw = bc.width * SpriteLib.SCALE, bh = bc.height * SpriteLib.SCALE;
      ctx.drawImage(bc, Math.floor(sx - bw / 2), Math.floor(sy - bh + 6), bw, bh);
      return;
    }
    drawChar('starry', { x: player.x, y: player.y, dir: player.dir, moving: player.moving, animT: player.animT }, cam, playerFrame());
  }

  function drawAnimal(s: AnimState, cam: Cam) {
    const c = SpriteLib.animal(s.a.kind, s.dir);
    const w = c.width * SpriteLib.SCALE, h = c.height * SpriteLib.SCALE;
    const bob = Math.sin(s.t * 2.5) * 1.5;
    const sx = s.x * T - cam.x, sy = s.y * T - cam.y;
    ctx.fillStyle = 'rgba(40,30,50,.18)';
    ctx.beginPath(); ctx.ellipse(sx, sy + 3, w * 0.32, 4, 0, 0, 7); ctx.fill();
    ctx.drawImage(c, Math.floor(sx - w / 2), Math.floor(sy - h + bob), w, h);
    if (G.fedDay[s.a.id] !== G.day) {   // a hungry thought bubble
      const by = sy - h - 16 + Math.sin(time * 3 + s.t) * 2;
      ctx.fillStyle = 'rgba(255,250,240,.92)';
      ctx.beginPath(); ctx.arc(sx, by, 12, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(sx - 6, by + 12, 3, 0, 7); ctx.fill();
      ctx.drawImage(SpriteLib.icon('cookie'), sx - 8, by - 8, 16, 16);
    }
  }

  function drawChar(sprite: string, ns: { x: number; y: number; dir: string; moving?: boolean; animT?: number }, cam: Cam, forcedFrame?: number) {
    const frame = forcedFrame !== undefined ? forcedFrame
      : (ns.moving ? 1 + Math.floor((ns.animT || 0) * 6) % 2 : 0);
    const c = SpriteLib.chr(sprite, ns.dir, frame);
    if (!c) return;
    const w = c.width * SpriteLib.SCALE, h = c.height * SpriteLib.SCALE;
    const sx = Math.floor(ns.x * T - w / 2 - cam.x), sy = Math.floor(ns.y * T - h - cam.y) + 4;
    ctx.fillStyle = 'rgba(40,30,50,.22)';
    ctx.beginPath();
    ctx.ellipse(ns.x * T - cam.x, ns.y * T - cam.y + 4, w * 0.34, 6, 0, 0, 7);
    ctx.fill();
    ctx.drawImage(c, sx, sy, w, h);
  }

  const BFLY: Record<string, { x: number; y: number; c: string; p: number }[]> = {
    town: [
      { x: 6.5, y: 9.5, c: '#ff9ec5', p: 0 }, { x: 14.5, y: 4.5, c: '#cdb0ee', p: 2.1 },
      { x: 24.5, y: 9.0, c: '#ffd166', p: 4.2 }, { x: 33.5, y: 17.5, c: '#ff9ec5', p: 1.3 },
      { x: 44.5, y: 9.5, c: '#a8d8e8', p: 3.3 }, { x: 22.5, y: 28.0, c: '#ffd166', p: 5.1 },
      { x: 43.5, y: 28.5, c: '#cdb0ee', p: 0.7 }, { x: 46.5, y: 36.0, c: '#ff9ec5', p: 2.6 },
    ],
    city: [
      { x: 16.5, y: 26.5, c: '#ff9ec5', p: 0.4 }, { x: 46.5, y: 30.5, c: '#ffd166', p: 2.0 },
      { x: 40.5, y: 33.5, c: '#cdb0ee', p: 4.0 }, { x: 9.5, y: 30.0, c: '#a8d8e8', p: 1.5 },
      { x: 52.5, y: 24.5, c: '#ff9ec5', p: 3.1 },
    ],
    beach: [
      { x: 8.5, y: 9.5, c: '#ffd166', p: 0.8 }, { x: 25.5, y: 6.5, c: '#ff9ec5', p: 2.4 },
      { x: 33.5, y: 13.5, c: '#a8d8e8', p: 4.4 },
    ],
    farm: [
      { x: 10.5, y: 12.5, c: '#ff9ec5', p: 0.3 }, { x: 24.5, y: 18.5, c: '#ffd166', p: 1.9 },
      { x: 33.5, y: 8.5, c: '#cdb0ee', p: 3.6 }, { x: 38.5, y: 24.5, c: '#a8d8e8', p: 5.2 },
    ],
  };
  function drawButterflies(cam: Cam) {
    const list = BFLY[player.map];
    if (!list) return;
    for (const b of list) {
      const x = (b.x + Math.sin(time * 0.7 + b.p) * 0.9) * T - cam.x;
      const y = (b.y + Math.sin(time * 1.1 + b.p * 2) * 0.5) * T - cam.y - 30;
      const flap = Math.abs(Math.sin(time * 9 + b.p));
      ctx.fillStyle = b.c;
      ctx.fillRect(x - 3 - flap * 2, y - 2, 3, 5);
      ctx.fillRect(x + 1 + flap * 2, y - 2, 3, 5);
      ctx.fillStyle = '#5a4a3a'; ctx.fillRect(x, y - 1, 1, 4);
    }
  }

  function draw() {
    const W = canvas.width, H = canvas.height;
    if (view) {
      ctx.clearRect(0, 0, W, H);
      view.stage.showWorld(!!toyScene || (state !== 'minigame' && state !== 'summary'));
      if (toyScene) {
        toyScene.animate(time);
        view.stage.renderToy(toyScene.scene, toyScene.camera);
      }
    }
    if (state === 'title') {
      if (view) view.title(ctx, time, hasSave(), titleSel);
      else UI.drawTitle(ctx, time, hasSave(), titleSel, titleStarted);
    } else if (state === 'toybox') {
      drawToyBox(ctx, toySel, !!toyScene, !UI.hasToast());
      ctx.save(); ctx.translate(0, 630); UI.drawToasts(ctx); ctx.restore();
    } else if (state === 'minigame' && mg) {
      mg.draw(ctx, !!toyScene);
      UI.drawToasts(ctx);
    } else if (state === 'summary') {
      UI.drawSummary(ctx, G, summaryInfo!, summaryT);
    } else {
      if (view) {
        view.draw(ctx, {
          time, day: gview(), outfit: G.outfit, toys: G.toys, fed: G.fedDay,
          player, animals: animState, npcs: npcState, bike, parts, anim, walk,
          butterflies: BFLY[player.map] || [], hint: showHint(),
          free: state === 'play' && !UI.active() && !fade && !anim,
        });
      } else {
        drawWorld();
        UI.drawHUD(ctx, { ...gview(), tmin: G.tmin });
        UI.drawLocation(ctx, locLabel, locT);
      }
      UI.drawDialog(ctx);
      UI.drawToasts(ctx, !!view);
      if (state === 'book') UI.drawBook(ctx, G, bookSel);
      if (state === 'journal') UI.drawJournal(ctx, gview());
      if (state === 'map') UI.drawMap(ctx, {
        map: player.map, px: player.x, py: player.y, dir: player.dir, t: time,
        npcs: Entities.NPCS
          .filter(n => npcState[n.id] && npcState[n.id].map === player.map)
          .map(n => ({ x: npcState[n.id].x, y: npcState[n.id].y, friend: !!n.friend })),
      });
      if (state === 'debug') UI.drawDebugMenu(ctx, { places: DEBUG_PLACES(), games: DEBUG_GAMES(), col: debugCol, sel: debugSel });
    }
    if (canOpenToys()) {
      toyButton(state === 'title', !view, state === 'title' && hasSave()).draw(ctx,
        state === 'title' && titleSel === (hasSave() ? 2 : 1));
    }
    Touch.draw(ctx);          // the on-screen d-pad and buttons, on tablets
    const opacity = fade ? 1 - Math.abs(1 - fade.t / fade.dur) : 0;
    if (view) view.stage.fade(opacity); // also fade the scenery outside the UI canvas
    else if (fade) {
      ctx.fillStyle = `rgba(20,16,38,${opacity.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ---------- input ----------
  // Keys and fingers both end up in doAction() with one of these:
  // left / right / up / down / action / back, one of the screen actions
  // below, or a single letter (the letter minigames).
  const CODE_MAP: Record<string, string> = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    KeyE: 'action', Enter: 'action', Space: 'action', Escape: 'back',
  };
  const SCREEN_MAP: Record<string, string> = {
    KeyB: 'book', KeyJ: 'journal', KeyM: 'map', KeyN: 'music', Backquote: 'debug',
    KeyQ: 'turnLeft', KeyR: 'turnRight', KeyC: 'resetView', KeyP: 'toybox',
  };
  const NAV = ['left', 'right', 'up', 'down', 'action', 'back'];
  function keyLetter(code: string): string | null {
    return /^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : null;
  }

  function newGame() {
    G = freshG();
    applyOutfit();
    stats = { stars: 0, lines: [] };
    // In 3D we start right outside the cottage, in the garden from the title.
    player.map = view ? 'town' : 'home';
    player.x = view ? 9.65 : 4.5; player.y = view ? 8.43 : 6.6; player.dir = 'down';
    player.swimming = false; player.riding = false;
    bike.map = BIKE_HOME.map; bike.x = BIKE_HOME.x; bike.y = BIKE_HOME.y;
    placeNPCs();
    fadeTo(() => {
      state = 'play';
      setLocation('Monday — Day 1');
      if (view) {
        UI.toast(Touch.on() ? 'Tap to walk · Drag to turn · Pinch to zoom' : 'Click to walk · Drag to turn · Scroll to zoom', 'star');
        UI.toast('Hop on your pink bike for a ride!', 'bike');
      } else UI.say('Mom', [
        'Good morning, my little star! ☆',
        'Today is Monday — a school day! Circle time with Ms. Bloom starts at 9.',
        'Walk with the arrow keys, and press E to talk to people and poke at things.',
        'Your little pink bike is parked outside — press E next to it to ride!',
        "Earn stars in class and spend them at Mr. Scoop's. Off you go, sweet pea!",
      ]);
      G.flags.intro = true;
    });
  }
  function continueGame() {
    if (!load()) return newGame();
    applyOutfit();
    stats = { stars: 0, lines: [] };
    player.map = 'home'; player.x = 2.5; player.y = 2.7; player.dir = 'right';
    player.swimming = false; player.riding = false;
    bike.map = BIKE_HOME.map; bike.x = BIKE_HOME.x; bike.y = BIKE_HOME.y;
    placeNPCs();
    fadeTo(() => {
      state = 'play';
      setLocation(UI.DAY_NAMES[dow()] + ' — Day ' + G.day);
    });
  }

  /** Browsers only make sound after the player has touched something. */
  function wakeAudio() {
    if (!audioReady) {
      AudioSys.init();
      audioReady = true;
    }
    AudioSys.resume();
  }
  function toggleMusic() {
    const on = AudioSys.toggleMusic();
    UI.toast(on ? 'Music on ♪' : 'Music off', 'note');
  }

  function canOpenToys() {
    return !fade && ((state === 'title' && titleStarted) || (state === 'play' && !anim && !UI.active()));
  }

  /** One action, from a key or from a finger. */
  function doAction(act: string, repeat = false) {
    if (repeat && state !== 'play') return;
    if (state === 'minigame' && mg) {
      // a game keeps the screen to itself: only music escapes, and the
      // sticker book and friends stay shut until it is over
      if (act === 'music') { toggleMusic(); return; }
      if (act === 'back' && Minigames.meta(mgName)?.direct) {
        if (mg.phase === 'result') mg.key('action');
        else leaveGame();
        return;
      }
      if (NAV.includes(act) || /^[a-z]$/.test(act)) mg.key(act);
      return;
    }
    if (act === 'music') { toggleMusic(); return; }
    if (act === 'sound') { AudioSys.toggleMute(); return; }
    if (act === 'full') {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      else void document.documentElement.requestFullscreen().catch(() => {});
      return;
    }
    if (state === 'toybox') { toyBoxKey(act); return; }
    if (act === 'toybox' && !repeat && canOpenToys()) {
      dropInput();
      toyOrigin = state === 'title' ? 'title' : 'play';
      AudioSys.sfx('select');
      showToyBox();
      return;
    }
    if (state === 'title') {
      if (fade) return;
      if (!titleStarted) { titleStarted = true; AudioSys.sfx('confirm'); return; }
      const n = hasSave() ? 2 : 1;
      if (act === 'up' || act === 'down') { titleSel = (titleSel + (act === 'up' ? n : 1)) % (n + 1); AudioSys.sfx('blip'); }
      if (act === 'action') {
        if (titleSel === n) { doAction('toybox'); return; }
        AudioSys.sfx('confirm');
        if (hasSave() && titleSel === 0) continueGame();
        else newGame();
      }
      return;
    }
    if (state === 'summary') {
      if (act === 'action' && summaryT > 0.8) { AudioSys.sfx('confirm'); newDay(); }
      return;
    }
    if (state === 'book') {
      const n = Entities.STICKERS.length, cols = 8;
      if (act === 'left') bookSel = (bookSel + n - 1) % n;
      if (act === 'right') bookSel = (bookSel + 1) % n;
      if (act === 'up') bookSel = (bookSel + n - cols) % n;
      if (act === 'down') bookSel = (bookSel + cols) % n;
      if (act === 'left' || act === 'right' || act === 'up' || act === 'down') AudioSys.sfx('blip');
      if (act === 'book' || act === 'back' || act === 'action') state = 'play';
      return;
    }
    if (state === 'journal') {
      if (act === 'journal' || act === 'back' || act === 'action') state = 'play';
      return;
    }
    if (state === 'map') {
      if (act === 'map' || act === 'back' || act === 'action') { state = 'play'; AudioSys.sfx('blip'); }
      return;
    }
    if (state === 'debug') {
      if (act === 'debug' || act === 'back') { state = 'play'; AudioSys.sfx('blip'); return; }
      const list = debugCol === 0 ? DEBUG_PLACES() : DEBUG_GAMES();
      if (act === 'left' || act === 'right') { debugCol = 1 - debugCol; debugSel = 0; AudioSys.sfx('blip'); }
      if (act === 'up') { debugSel = (debugSel + list.length - 1) % list.length; AudioSys.sfx('blip'); }
      if (act === 'down') { debugSel = (debugSel + 1) % list.length; AudioSys.sfx('blip'); }
      if (act === 'action') {
        const picked = list[debugSel];
        if (picked) { if (debugCol === 0) debugWarpTo(picked.id); else debugPlayGame(picked.id); }
      }
      return;
    }
    // play state
    if (UI.active()) { if (NAV.includes(act) && !repeat) UI.dialogKey(act); return; }
    if (view && !repeat && !fade && !anim) {
      if (act === 'turnLeft' || act === 'turnRight') {
        view.stage.turn((act === 'turnLeft' ? -1 : 1) * Math.PI / 4);
        AudioSys.sfx('turn'); return;
      }
      if (act === 'resetView') { view.stage.reset(); AudioSys.sfx('turn'); return; }
    }
    if (act === 'book') { state = 'book'; AudioSys.sfx('select'); return; }
    if (act === 'journal') { state = 'journal'; AudioSys.sfx('select'); return; }
    if (act === 'map') { state = 'map'; AudioSys.sfx('select'); return; }
    if (act === 'debug') { debugCol = 0; debugSel = 0; state = 'debug'; AudioSys.sfx('select'); return; }
    if (act === 'action' && !repeat && !fade) { interact(); return; }
    if (['left', 'right', 'up', 'down'].includes(act)) held.add(act);
  }

  /** A finger that landed on the picture instead of a button. Each
      screen decides what a poke there means. */
  function tapAt(x: number, y: number) {
    if (state === 'toybox') {
      if (backHit(x, y)) doAction('back');
      else if (shelfHit(x, y)) doAction('down');
      else if (y > 134 && y < 647) { toySel = shelfStart(toySel) + lane(x); doAction('action'); }
      return;
    }
    if (state === 'minigame') {
      if (Minigames.meta(mgName)?.direct && backHit(x, y)) doAction('back');
      else mg?.touch?.(x, y);
      return;
    }
    if (canOpenToys() && toyButton(state === 'title', !view, state === 'title' && hasSave()).hit(x, y)) {
      doAction('toybox'); return;
    }
    if (view && (state === 'title' || state === 'play') && !UI.active() && !fade && !anim) {
      const control = view.controls.hit(x, y);
      if (control) { doAction(control); return; }
    }
    if (state === 'title') {
      if (!titleStarted) { doAction('action'); return; }
      const i = view ? view.titleHit(x, y, hasSave()) : UI.titleHit(x, y, hasSave());
      if (i < 0) return;
      titleSel = i;
      doAction('action');
      return;
    }
    if (state === 'summary') { doAction('action'); return; }
    if (state === 'book') {
      const i = UI.bookHit(x, y);
      if (i >= 0) { bookSel = i; AudioSys.sfx('blip'); }
      else state = 'play';                       // a poke off the page closes it
      return;
    }
    if (state === 'journal' || state === 'map') { doAction('back'); return; }
    if (state === 'debug') return;               // dev menu: use the buttons
    if (UI.active()) { UI.dialogTap(x, y); return; }
    // a poke at the world itself: go there. The nudge downward aims at
    // the ground under whoever was tapped, not at their hat.
    if (anim || fade) return;
    const cam = camera();
    const { x: wx, y: wy } = view ? view.pick(x, y) : { x: (x + cam.x) / T, y: (y + 14 + cam.y) / T };
    if (wx < 0 || wy < 0) return;
    const size = Maps.size(player.map);
    if (wx > size.w || wy > size.h) return;
    walkToward(wx, wy);
  }

  function onKey(e: KeyboardEvent) {
    if (e.repeat && state !== 'play') return;
    // in a letters minigame the alphabet wins over everything else
    const letters = state === 'minigame' && !!mg && mg.inputMode === 'letters';
    const act = (letters && keyLetter(e.code)) || CODE_MAP[e.code] || SCREEN_MAP[e.code];
    if (act) e.preventDefault();
    wakeAudio();
    if (act) doAction(act, e.repeat);
  }
  function onKeyUp(e: KeyboardEvent) {
    const act = CODE_MAP[e.code];
    if (act) held.delete(act);
  }

  /** The on-screen controls: same actions, arriving from a fingertip. */
  function touchContext() {
    const meta = mgName ? Minigames.meta(mgName) : undefined;
    return {
      state,
      dialog: UI.active(),
      keys: meta ? meta.keys : undefined,
      back: !!(meta && meta.back),
      direct: !!meta?.direct,
      letters: !!mg && mg.inputMode === 'letters',
      phase: mg ? mg.phase : undefined,
      musicOn: AudioSys.musicOn,
    };
  }

  // ---------- boot ----------
  function loop(ts: number) {
    // A slower GPU shouldn't slow walking or fades to a crawl. Keep each
    // collision step <= 50 ms and don't catch up a whole backgrounded day.
    const elapsed = Math.max(0, (ts - last) / 1000 || .016);
    last = ts;
    const dt = Math.min(view && (state === 'play' || state === 'title' || toyScene) ? .15 : .05, elapsed);
    const steps = Math.max(1, Math.ceil(dt / .05));
    for (let i = 0; i < steps; i++) {
      time += dt / steps;
      update(dt / steps);
    }
    draw();
    requestAnimationFrame(loop);
  }

  function init() {
    canvas = document.getElementById('game') as HTMLCanvasElement;
    ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    SpriteLib.build();
    Maps.init();
    view = WorldView.open(canvas);
    if (view) titleStarted = true;
    G = freshG();
    applyOutfit();
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', () => { dropInput(); Touch.clear(); AudioSys.stopSpeech(); });
    Touch.attach(canvas, {
      context: touchContext,
      press: (act: string) => doAction(act),
      release: (act: string) => held.delete(act),
      tap: tapAt,
      wake: wakeAudio,
      orbit: view ? (dx, zoom) => {
        if (state !== 'play' || UI.active() || anim || fade) return;
        view?.stage.turn(-dx * .008);
        view?.stage.zoomBy(zoom);
      } : undefined,
    });
    requestAnimationFrame(loop);
  }

  /** A read-only look at the live world for dev/smoke.js and the browser
      console — never used by the game itself. */
  function peek() {
    return {
      state, game: mgName, phase: mg?.phase, map: player.map, swimming: player.swimming,
      x: player.x, y: player.y, dir: player.dir,
      walking: !!walk, talking: UI.active(), camera: view?.stage.yaw,
    };
  }

  return { init, peek };
})();

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('load', () => Game.init());
  // dev harness hook: check.js / smoke.js reach the modules through here
  (window as any).Starry = { Game, Maps, Entities, SpriteLib, AudioSys, UI, Minigames, Touch };
}
