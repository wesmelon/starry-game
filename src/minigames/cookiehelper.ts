import { AudioSys } from '../audio';
import { Touch } from '../touch';
import { BaseMinigame, drawShape, drawStars, label, panel, pickN, rr, sprite, starPath, type Ctx, type MinigameDone } from './shared';

/* ================= BAKERY : Cookie Helper ================= */
export interface BakeryTopping { name: string; kind: string; color: string; }
const BAKERY_TOPPINGS: BakeryTopping[] = [
  { name: 'frosting', kind: 'frosting', color: '#f08ab8' },
  { name: 'sprinkles', kind: 'sprinkles', color: '#5a8ae8' },
  { name: 'berries', kind: 'berries', color: '#e85a5a' },
  { name: 'choc chips', kind: 'chips', color: '#6b4328' },
  { name: 'sugar stars', kind: 'stars', color: '#ffd95f' },
  { name: 'hearts', kind: 'hearts', color: '#f06a8a' },
  { name: 'banana', kind: 'banana', color: '#ffe9a0' },
  { name: 'caramel', kind: 'caramel', color: '#e8963c' },
  { name: 'coco', kind: 'coco', color: '#4a2f1d' },
];

const COOKIES = 3;      // cookies to bake
const TOPPERS = 3;      // topping spots on each cookie
const BAKE_TIME = 2.4;  // seconds in the oven
const IDLE_TIMEOUT = 4; // no input? time still moves the baker forward
const CARDS = 9;        // 8 topping cards + the oven card
const OVEN_CARD = 8;    // the card that bakes the cookie as it is
const CARD_W = 124, CARD_H = 160, CARD_GAP = 136, CARD_Y = 400;

function drawCookieTopping(g: Ctx, kind: string, cx: number, cy: number, r: number, col: string) {
  if (kind === 'frosting') {
    g.fillStyle = col;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.25;
      g.beginPath(); g.arc(cx + Math.cos(a) * r * .34, cy + Math.sin(a) * r * .24, r * .18, 0, 7); g.fill();
    }
    g.beginPath(); g.arc(cx, cy, r * .34, 0, 7); g.fill();
  } else if (kind === 'sprinkles') {
    const cols = ['#e85a5a', '#5a8ae8', '#6ab85f', '#ffd95f', '#9a7ad0'];
    g.lineWidth = Math.max(3, r * .08);
    for (let i = 0; i < 10; i++) {
      const a = i * 1.7;
      const x = cx + Math.cos(a) * r * (0.18 + (i % 3) * .16);
      const y = cy + Math.sin(a * .8) * r * .48;
      g.strokeStyle = cols[i % cols.length];
      g.beginPath(); g.moveTo(x - r * .09, y - r * .04); g.lineTo(x + r * .09, y + r * .04); g.stroke();
    }
  } else if (kind === 'berries') {
    g.fillStyle = col;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
      g.beginPath(); g.arc(cx + Math.cos(a) * r * .42, cy + Math.sin(a) * r * .34, r * .13, 0, 7); g.fill();
    }
  } else if (kind === 'chips') {
    g.fillStyle = col;
    for (let i = 0; i < 7; i++) {
      const a = i * 2.2;
      const x = cx + Math.cos(a) * r * (0.2 + (i % 2) * .22);
      const y = cy + Math.sin(a) * r * .38;
      g.beginPath(); g.moveTo(x, y - r * .11); g.lineTo(x + r * .12, y + r * .1); g.lineTo(x - r * .12, y + r * .1); g.closePath(); g.fill();
    }
  } else if (kind === 'stars') {
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      starPath(g, cx + Math.cos(a) * r * .42, cy + Math.sin(a) * r * .35, r * .12);
      g.fillStyle = col; g.fill();
    }
  } else if (kind === 'hearts') {
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5 + .3;
      drawShape(g, 'heart', cx + Math.cos(a) * r * .42, cy + Math.sin(a) * r * .35, r * .13, col);
    }
  } else if (kind === 'banana') {
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + .6;
      const x = cx + Math.cos(a) * r * .38, y = cy + Math.sin(a) * r * .32;
      g.fillStyle = col;
      g.beginPath(); g.arc(x, y, r * .16, 0, 7); g.fill();
      g.fillStyle = '#d9b23c';
      g.beginPath(); g.arc(x, y, r * .07, 0, 7); g.fill();
    }
  } else if (kind === 'caramel') {
    g.save();
    g.strokeStyle = col; g.lineWidth = Math.max(3, r * .09); g.lineCap = 'round';
    for (const dy of [-.2, .25]) {
      g.beginPath();
      for (let i = 0; i <= 6; i++) {
        const x = cx - r * .55 + i * r * .183;
        const y = cy + dy * r + (i % 2 ? -r * .12 : r * .12);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    g.restore();
  } else { // coco
    g.fillStyle = col;
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + .5;
      const x = cx + Math.cos(a) * r * (0.15 + (i % 3) * .18);
      const y = cy + Math.sin(a * .9) * r * .45;
      g.beginPath(); g.arc(x, y, r * .05, 0, 7); g.fill();
    }
  }
}

function drawCookie(g: Ctx, cx: number, cy: number, r: number, toppings: BakeryTopping[] = [], baked = false) {
  g.fillStyle = baked ? '#c9863f' : '#d69a5b';
  g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = '#9d673d'; g.lineWidth = Math.max(3, r * .08); g.stroke();
  g.fillStyle = '#8a5432';
  for (let i = 0; i < 5; i++) {
    const a = i * 1.45 + .4;
    g.beginPath(); g.arc(cx + Math.cos(a) * r * .48, cy + Math.sin(a) * r * .38, r * .08, 0, 7); g.fill();
  }
  for (const t of toppings) drawCookieTopping(g, t.kind, cx, cy, r, t.color);
}

export class CookieHelperMinigame extends BaseMinigame {
  cookie = 0;
  onCookie: BakeryTopping[] = [];
  cards: BakeryTopping[] = [];
  sel = 1;
  sub: 'decorate' | 'bake' = 'decorate';
  bakeT = 0;
  idle = 0;
  baked: BakeryTopping[][] = [];
  distinct = 0;
  /** canvas width of the last frame drawn — the tap test needs it */
  vw = 1248;

  constructor(done: MinigameDone) { super(done); }

  start() {
    this.phase = 'play';
    this.sub = 'decorate';
    this.cards = pickN(BAKERY_TOPPINGS, CARDS - 1);
    this.sel = 1;
    this.idle = 0;
    AudioSys.sfx('confirm');
  }

  handleInput(act: string) {
    if (this.phase !== 'play' || this.sub !== 'decorate') return;
    if (act === 'left') { this.sel = (this.sel + CARDS - 1) % CARDS; this.idle = 0; AudioSys.sfx('blip'); }
    if (act === 'right') { this.sel = (this.sel + 1) % CARDS; this.idle = 0; AudioSys.sfx('blip'); }
    if (act === 'action') {
      this.idle = 0;
      if (this.sel === OVEN_CARD) this.startBaking();
      else this.addTopping();
    }
  }

  addTopping() {
    if (this.phase !== 'play' || this.sub !== 'decorate') return;
    this.onCookie.push(this.cards[this.sel]);
    this.idle = 0;
    AudioSys.sfx('pop');
    if (this.onCookie.length >= TOPPERS) this.startBaking();
  }

  /** the oven card — bake the cookie as it is, whenever you like */
  startBaking() {
    if (this.phase !== 'play' || this.sub !== 'decorate') return;
    this.sub = 'bake';
    this.bakeT = 0;
  }

  updatePlay(dt: number) {
    if (this.phase !== 'play') return;
    if (this.sub === 'decorate') {
      this.idle += dt;
      if (this.idle > IDLE_TIMEOUT) this.addTopping();
    } else {
      this.bakeT += dt;
      if (this.bakeT >= BAKE_TIME) this.finishBaking();
    }
  }

  finishBaking() {
    this.baked.push(this.onCookie.slice());
    const kinds = new Set<string>();
    for (const c of this.baked) for (const t of c) kinds.add(t.kind);
    this.distinct = kinds.size;
    AudioSys.sfx('bell');
    this.cookie++;
    this.onCookie = [];
    if (this.cookie >= COOKIES) {
      this.complete(this.distinct >= 7 ? 3 : this.distinct >= 5 ? 2 : 1, this.distinct === BAKERY_TOPPINGS.length);
    } else {
      this.sub = 'decorate';
      this.cards = pickN(BAKERY_TOPPINGS, CARDS - 1);
      this.sel = 1;
      this.idle = 0;
      AudioSys.sfx('sparkle');
    }
  }

  /** which card is under this point, or -1 */
  cardAt(x: number, y: number) {
    for (let i = 0; i < CARDS; i++) {
      const cx = this.vw / 2 + (i - (CARDS - 1) / 2) * CARD_GAP - CARD_W / 2;
      const cy = CARD_Y + (i === this.sel ? -12 : 0);
      if (x >= cx && x <= cx + CARD_W && y >= cy && y <= cy + CARD_H) return i;
    }
    return -1;
  }
  /** Tap a card to point at it, tap it again to add it — one tap never
      spoons the sprinkles by accident. */
  touch(x: number, y: number) {
    if (this.phase !== 'play' || this.sub !== 'decorate') { super.touch(x, y); return; }
    const i = this.cardAt(x, y);
    if (i < 0) return;
    if (i === this.sel) { this.addTopping(); return; }
    this.sel = i;
    this.idle = 0;
    AudioSys.sfx('blip');
  }

  draw(g: Ctx) {
    const W = g.canvas.width, H = g.canvas.height;
    this.vw = W;
    this.drawBackground(g, W, H);
    if (this.phase === 'intro') { this.drawIntro(g, W, H); return; }
    if (this.phase === 'result') { this.drawResult(g, W, H); return; }
    this.drawPlay(g, W, H);
  }

  drawBackground(g: Ctx, W: number, H: number) {
    g.fillStyle = '#f8e7c8'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e4b384'; g.fillRect(0, H - 155, W, 155);
    g.fillStyle = '#b9774d'; g.fillRect(0, 270, W, 52);
    g.fillStyle = '#fff0d2'; rr(g, 120, 92, 180, 120, 14); g.fill();
    g.fillStyle = '#b9774d'; rr(g, 142, 122, 136, 56, 10); g.fill();
    g.fillStyle = '#fff6e8'; rr(g, W - 305, 88, 190, 112, 14); g.fill();
    g.fillStyle = '#d69a5b'; rr(g, W - 275, 120, 130, 24, 10); g.fill();
    g.fillStyle = '#c48455'; rr(g, W - 255, 152, 90, 20, 10); g.fill();
    sprite(g, 'honey', 'down', Math.floor(this.t * 2) % 2 ? 1 : 0, 92, 316, 3.5);
  }

  drawIntro(g: Ctx, W: number, H: number) {
    label(g, 'Cookie Helper!', W / 2, 86, 40, '#b85c8a');
    panel(g, W / 2 - 300, 200, 600, 220, '#fff8ee');
    const lines = ['Mrs. Honey baked three plain little cookies.',
                   'Pick a topping, press E to add it.',
                   'The pink oven card bakes it when you\'re ready!'];
    lines.forEach((txt, i) => label(g, txt, W / 2, 265 + i * 45, 22, i === lines.length - 1 ? '#b85c8a' : '#5a4a6a'));
    sprite(g, 'honey', 'down', 0, W / 2, 590, 5);
  }

  drawPlay(g: Ctx, W: number, H: number) {
    // the batch, across the top: baked cookies keep their toppings
    for (let i = 0; i < COOKIES; i++) {
      const x = W / 2 + (i - 1) * 110, y = 64;
      if (i < this.cookie) drawCookie(g, x, y, 24, this.baked[i], true);
      else if (i === this.cookie) drawCookie(g, x, y, 24, this.onCookie);
      else { g.fillStyle = 'rgba(184,120,70,.3)'; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill(); }
    }
    label(g, 'Cookie ' + (this.cookie + 1) + ' of ' + COOKIES, W / 2, 118, 20, '#7a4a34');
    const prompt = this.sub === 'bake' ? 'Mmm... baking...'
      : this.sel === OVEN_CARD ? 'Ready? Into the oven!' : 'Add a topping!';
    label(g, prompt, W / 2, 150, 26, '#b85c8a');
    // the decorating table
    g.fillStyle = '#b9774d'; rr(g, W / 2 - 150, 172, 300, 118, 18); g.fill();
    g.fillStyle = '#e0c4a2'; rr(g, W / 2 - 125, 188, 250, 86, 16); g.fill();
    if (this.sub === 'decorate') {
      drawCookie(g, W / 2, 231, 52, this.onCookie);
      for (let i = 0; i < TOPPERS; i++) {
        g.fillStyle = i < this.onCookie.length ? '#b85c8a' : 'rgba(184,92,138,.25)';
        g.beginPath(); g.arc(W / 2 - 36 + i * 36, 322, 9, 0, 7); g.fill();
      }
      label(g, 'toppings', W / 2, 350, 16, '#7a4a34');
    } else {
      this.drawBaking(g, W);
    }
    for (let i = 0; i < CARDS; i++) this.drawCard(g, i, W);
    sprite(g, 'starry', 'up', Math.floor(this.t * 2) % 2 ? 1 : 2, W / 2, H - 18, 4);
  }

  /** the cookie slides into the glowing oven, bakes, and hops out to the
      bakery shelf — then a fresh plain cookie pops onto the table */
  drawBaking(g: Ctx, W: number) {
    const heat = 0.5 + 0.5 * Math.sin(this.bakeT * 7);
    g.fillStyle = 'rgba(255,' + Math.round(140 + 60 * heat) + ',60,' + (0.35 + 0.3 * heat).toFixed(2) + ')';
    rr(g, 142, 122, 136, 56, 10); g.fill();
    g.strokeStyle = 'rgba(232,116,44,.7)'; g.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const x = 165 + i * 45;
      g.beginPath();
      for (let j = 0; j <= 10; j++) {
        const xx = x + Math.sin(j * .9 + this.bakeT * 6 + i) * 6;
        const y = 88 - j * 4;
        j ? g.lineTo(xx, y) : g.moveTo(xx, y);
      }
      g.stroke();
    }
    const tx = W / 2, ty = 231, ox = 210, oy = 150;
    const sx = W - 265 + this.cookie * 55, sy = 132;
    let x: number, y: number, r: number;
    if (this.bakeT < 0.5) {
      const e = this.bakeT / 0.5, q = e * e;
      x = tx + (ox - tx) * q; y = ty + (oy - ty) * q; r = 52 - 18 * q;
    } else if (this.bakeT < 1.8) {
      x = ox; y = oy + Math.sin(this.bakeT * 9) * 2; r = 34;
    } else {
      const e = Math.min(1, (this.bakeT - 1.8) / 0.6), q = 1 - (1 - e) * (1 - e);
      x = ox + (sx - ox) * q; y = oy + (sy - oy) * q; r = 34 - 8 * q;
    }
    drawCookie(g, x, y, r, this.onCookie, true);
    if (this.bakeT > 1.8) {
      const p = Math.min(1, (this.bakeT - 1.8) / 0.6);
      drawCookie(g, W / 2, 231, 52 * Math.min(1, p * 1.15));
    }
  }

  drawCard(g: Ctx, i: number, W: number) {
    const isOven = i === OVEN_CARD;
    const isSel = i === this.sel;
    const x = W / 2 + (i - (CARDS - 1) / 2) * CARD_GAP - CARD_W / 2;
    const y = CARD_Y + (isSel ? -12 : 0);
    panel(g, x, y, CARD_W, CARD_H, isOven ? '#ffe0ec' : isSel ? '#fff' : '#fff8ee');
    if (isSel) { rr(g, x, y, CARD_W, CARD_H, 18); g.strokeStyle = '#ffb84f'; g.lineWidth = 5; g.stroke(); }
    const cx = x + CARD_W / 2, cy = y + CARD_H / 2;
    if (isOven) {
      drawCookie(g, cx, cy - 14, 34);
      g.save();
      g.strokeStyle = '#e8742c'; g.lineWidth = 4; g.lineCap = 'round';
      for (let s = -1; s <= 1; s++) {
        g.beginPath();
        for (let j = 0; j <= 3; j++) {
          const xx = cx + s * 20 + Math.sin(j * 1.6 + this.t * 5 + s) * 5;
          const yy = cy - 56 - j * 6;
          j ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
        }
        g.stroke();
      }
      g.restore();
      label(g, 'in the oven!', cx, cy + 48, 14, '#b85c8a');
    } else {
      drawCookie(g, cx, cy - 22, 34, [this.cards[i]]);
      label(g, this.cards[i].name, cx, cy + 46, 13, '#5a4a6a');
    }
  }

  drawResult(g: Ctx, W: number, H: number) {
    panel(g, W / 2 - 330, H / 2 - 190, 660, 390, '#fff8ee');
    label(g, 'Fresh from the oven!', W / 2, H / 2 - 145, 32, '#b85c8a');
    for (let i = 0; i < COOKIES; i++)
      drawCookie(g, W / 2 + (i - 1) * 170, H / 2 - 35, 46, this.baked[i], true);
    drawStars(g, W / 2, H / 2 + 85, this.stars, this.rt);
    label(g, this.resultSub(), W / 2, H / 2 + 148, 18, '#7a6a8a');
    if (this.rt > 1.2 && Math.floor(this.rt * 2) % 2 === 0)
      label(g, Touch.on() ? 'Tap to finish' : 'Press E to finish', W / 2, H / 2 + 178, 16, '#9a8ab8');
  }

  resultSub() {
    if (this.distinct === BAKERY_TOPPINGS.length)
      return 'Every single topping on three cookies — what a baker!';
    return COOKIES + ' cookies with ' + this.distinct + ' kinds of topping — yummy!';
  }
}
