/* ======================================================================
   Starry ☆ Little Days — touch.ts
   On-screen controls for tablets (an iPad is the target): a chunky d-pad,
   a big E button, the menu buttons, and an alphabet keyboard for the
   letter minigames. Everything is drawn in canvas space (1248×768) and
   scaled by the browser along with the rest of the game, so the buttons
   are always the same size relative to the picture.

   This is a leaf module — it imports nothing from the game, so ui.ts and
   the minigames can ask `Touch.on()` whether to say "tap" instead of
   "press" without any import cycle. main.ts wires it to the input model.
   ====================================================================== */

export type TouchKind = 'dpad' | 'round' | 'wide' | 'key';

export interface TouchButton {
  id: string;
  /** action dispatched on press: a direction, 'action', 'back',
      'book' | 'journal' | 'map' | 'music', or a single letter */
  act: string;
  kind: TouchKind;
  /** hit box in canvas pixels */
  x: number; y: number; w: number; h: number;
  glyph?: string;
  /** held (walking) rather than tapped (menus, minigames) */
  hold?: boolean;
  /** pink face instead of cream — for buttons that sit on light panels */
  warm?: boolean;
}

/** What main.ts tells us about the moment, so we can lay out the right
    buttons for it. */
export interface TouchCtx {
  state: string;            // title | play | toybox | minigame | book | journal | map | debug | summary
  dialog?: boolean;         // a speech bubble is up
  keys?: string[];          // running minigame's MinigameMeta.keys
  direct?: boolean;         // toys use their whole picture as buttons
  letters?: boolean;        // running minigame wants letter keys
  phase?: string;           // running minigame's phase
  back?: boolean;           // running minigame reacts to 'back'
  musicOn?: boolean;
}

export interface TouchHandlers {
  context: () => TouchCtx;
  /** key-down equivalent */
  press: (act: string) => void;
  /** key-up equivalent (only fires for held buttons) */
  release: (act: string) => void;
  /** a tap that missed every button — the screen itself handles it */
  tap: (x: number, y: number) => void;
  /** first touch of the session: unlock the audio */
  wake: () => void;
  /** 3D only: horizontal movement in canvas pixels, pinch or wheel ratio. */
  orbit?: (dx: number, zoom: number) => void;
}

type Ctx = CanvasRenderingContext2D;

export const Touch = (() => {

  // ---------- looks ----------
  const FACE = 'rgba(255,250,240,.80)';
  const FACE_DOWN = 'rgba(255,183,210,.95)';
  const WARM = 'rgba(255,183,210,.94)';        // reads on cream panels
  const WARM_DOWN = 'rgba(255,143,184,.98)';
  const RING = 'rgba(184,92,138,.45)';
  const GLYPH = '#b85c8a';
  const GLYPH_DOWN = '#7a3a5a';
  const FONT = (s: number, w = 700) => `${w} ${s}px "Comic Sans MS", "Chalkboard SE", "Segoe UI", sans-serif`;

  // ---------- layout ----------
  const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const DIRS = ['up', 'down', 'left', 'right'];
  const ARROW: Record<string, string> = { up: '▲', down: '▼', left: '◀', right: '▶' };

  let cw = 1248, ch = 768;

  function dpad(hold: boolean): TouchButton {
    const r = 122, cx = 30 + r, cy = ch - 38 - r;
    return { id: 'dpad', act: 'dpad', kind: 'dpad', x: cx - r, y: cy - r, w: r * 2, h: r * 2, hold };
  }
  // The E button is pink-faced: cream would vanish against the cream
  // panels it often sits on (quiz cards, the speech box).
  function actionBtn(cx: number, cy: number, r = 74): TouchButton {
    return { id: 'action', act: 'action', kind: 'round', x: cx - r, y: cy - r, w: r * 2, h: r * 2, glyph: 'E', warm: true };
  }
  function round(id: string, act: string, cx: number, cy: number, r: number, glyph: string): TouchButton {
    return { id, act, kind: 'round', x: cx - r, y: cy - r, w: r * 2, h: r * 2, glyph };
  }
  // bottom right, clear of the HUD and of every overlay panel
  const closeBtn = () => round('close', 'back', cw - 50, ch - 54, 32, '×');

  function paddles(): TouchButton[] {
    const w = 300, h = 168, y = ch - 40 - h;
    return [
      { id: 'left', act: 'left', kind: 'wide', x: 36, y, w, h, glyph: ARROW.left },
      { id: 'right', act: 'right', kind: 'wide', x: cw - 36 - w, y, w, h, glyph: ARROW.right },
    ];
  }
  function keyboard(): TouchButton[] {
    const cols = 13, kw = 88, kh = 72, gx = 4, gy = 6;
    const ox = Math.round((cw - (cols * kw + (cols - 1) * gx)) / 2), oy = ch - 158;
    return LETTERS.map((ln, i) => ({
      id: 'k' + ln, act: ln, kind: 'key' as TouchKind,
      x: ox + (i % cols) * (kw + gx), y: oy + Math.floor(i / cols) * (kh + gy),
      w: kw, h: kh, glyph: ln.toUpperCase(),
    }));
  }
  function menuColumn(musicOn: boolean): TouchButton[] {
    const x = cw - 50, r = 33;
    return [
      round('book', 'book', x, 150, r, 'book'),
      round('journal', 'journal', x, 226, r, 'heart'),
      round('map', 'map', x, 302, r, 'map'),
      round('music', 'music', x, 378, r, musicOn ? '♪' : 'mute'),
    ];
  }

  /** The buttons for this moment. Order matters: later entries sit on
      top of earlier ones when two overlap. */
  function build(c: TouchCtx): TouchButton[] {
    if (c.state === 'toybox' || c.direct) return []; // tap the model or the return arrow
    if (c.state === 'title' || c.state === 'summary') return [];   // tap anywhere
    if (c.state === 'journal' || c.state === 'map') return [closeBtn()];
    if (c.state === 'book') return [closeBtn()];
    if (c.state === 'debug') return [dpad(false), actionBtn(cw - 148, ch - 112), closeBtn()];
    if (c.state === 'minigame') {
      const phase = c.phase || 'play';
      if (phase === 'intro' || phase === 'result') return [actionBtn(cw / 2, ch - 108, 76)];
      const keys = c.keys || DIRS.concat('action');
      const out: TouchButton[] = [];
      if (c.letters) out.push(...keyboard());
      else {
        const dirs = DIRS.filter(d => keys.includes(d));
        const sideways = dirs.length === 2 && dirs.includes('left') && dirs.includes('right');
        if (sideways) out.push(...paddles());
        else if (dirs.length) out.push(dpad(false));
        if (keys.includes('action')) {
          // between the paddles, but above whoever is cheering from the
          // bottom edge of a quiz screen
          out.push(sideways ? actionBtn(cw / 2, ch - 142, 62) : actionBtn(cw - 140, ch - 144));
        }
      }
      if (c.back) out.push(round('pause', 'back', 62, 62, 34, '❚❚'));
      return out;
    }
    // walking around — while someone is talking the buttons step aside
    // so nothing covers the words: a tap anywhere turns the page, and a
    // tap on a choice picks it (UI.dialogTap)
    if (c.dialog) return [];
    return [dpad(true), actionBtn(cw - 140, ch - 144), ...menuColumn(c.musicOn !== false)];
  }

  // ---------- state ----------
  let on = false;
  let handlers: TouchHandlers | null = null;
  let canvasEl: HTMLCanvasElement | null = null;
  let cache: { sig: string; list: TouchButton[] } | null = null;
  const live = new Map<number, { btn: TouchButton; dirs: string[] }>();

  function buttons(): TouchButton[] {
    if (!handlers) return [];
    const c = handlers.context();
    const sig = [c.state, c.dialog ? 1 : 0, c.phase || '', c.letters ? 1 : 0,
                 (c.keys || []).join(','), c.direct ? 1 : 0, c.back ? 1 : 0, c.musicOn === false ? 0 : 1].join('|');
    if (!cache || cache.sig !== sig) cache = { sig, list: build(c) };
    return cache.list;
  }

  // ---------- pointer plumbing ----------
  const gestures = new Map<number, { x: number; y: number; moved: boolean }>();
  function orbiting() {
    const c = handlers?.context();
    return handlers?.orbit && c?.state === 'play' && !c.dialog;
  }
  function toCanvas(e: { clientX: number; clientY: number }, extended = false): { x: number; y: number } | null {
    if (!canvasEl || !canvasEl.getBoundingClientRect) return null;
    const r = canvasEl.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const x = (e.clientX - r.left) * (cw / r.width);
    const y = (e.clientY - r.top) * (ch / r.height);
    if (!extended && (x < 0 || y < 0 || x > cw || y > ch)) return null;
    return { x, y };
  }
  function hit(x: number, y: number): TouchButton | null {
    const list = buttons();
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        // the d-pad's dead corners are not part of the cross
        if (b.kind === 'dpad' && !dirsAt(b, x, y, true).length) continue;
        return b;
      }
    }
    return null;
  }
  /** Which way is this touch pushing the d-pad? Sliding a thumb around
      the pad steers, and the diagonals hold two directions at once. */
  function dirsAt(b: TouchButton, x: number, y: number, diagonals: boolean): string[] {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const dx = x - cx, dy = y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < b.w * 0.14) return [];                 // resting in the middle
    if (dist > b.w * 0.75) return [];                 // the thumb wandered off
    const sector = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
    if (!diagonals) return [['right', 'down', 'down', 'down', 'left', 'up', 'up', 'up'][sector]];
    return [['right'], ['right', 'down'], ['down'], ['left', 'down'],
            ['left'], ['left', 'up'], ['up'], ['right', 'up']][sector];
  }

  function down(e: PointerEvent) {
    if (!handlers) return;
    const isMouse = e.pointerType === 'mouse';
    if (!isMouse) on = true;
    handlers.wake();
    const p = toCanvas(e, !!orbiting());
    if (!p) return;
    const b = on ? hit(p.x, p.y) : null;
    if (!b) {
      if (orbiting()) {
        // Only commit a walk on release; a drag or pinch never takes
        // a step or activates the object under the first finger.
        const moved = gestures.size > 0 || (isMouse && e.button !== 0);
        for (const prev of gestures.values()) prev.moved = true;
        gestures.set(e.pointerId, { ...p, moved });
      } else if (!isMouse || e.button === 0) handlers.tap(p.x, p.y);
      return;
    }
    let dirs: string[] = [];
    if (b.kind === 'dpad') {
      dirs = dirsAt(b, p.x, p.y, !!b.hold);
      for (const d of dirs) handlers.press(d);
    } else {
      handlers.press(b.act);
    }
    live.set(e.pointerId, { btn: b, dirs });
  }
  function move(e: PointerEvent) {
    const start = gestures.get(e.pointerId);
    if (start && handlers?.orbit) {
      const p = toCanvas(e, true);
      if (!p || (!start.moved && Math.hypot(p.x - start.x, p.y - start.y) < 8)) return;
      const other = [...gestures.values()].find(g => g !== start);
      if (other) {
        const dist = (a: typeof p) => Math.max(12, Math.hypot(a.x - other.x, a.y - other.y));
        handlers.orbit(0, dist(p) / dist(start));
      } else handlers.orbit(p.x - start.x, 1);
      gestures.set(e.pointerId, { ...p, moved: true });
      return;
    }
    const l = live.get(e.pointerId);
    if (!l || !handlers || l.btn.kind !== 'dpad' || !l.btn.hold) return;
    const p = toCanvas(e);
    const next = p ? dirsAt(l.btn, p.x, p.y, true) : [];
    for (const d of l.dirs) if (!next.includes(d)) handlers.release(d);
    for (const d of next) if (!l.dirs.includes(d)) handlers.press(d);
    l.dirs = next;
  }
  function up(e: PointerEvent) {
    const start = gestures.get(e.pointerId);
    gestures.delete(e.pointerId);
    if (start && !start.moved && e.type !== 'pointercancel' && orbiting()) handlers?.tap(start.x, start.y);
    const l = live.get(e.pointerId);
    if (!l || !handlers) return;
    live.delete(e.pointerId);
    for (const d of l.dirs) handlers.release(d);
    if (l.btn.hold && l.btn.kind !== 'dpad') handlers.release(l.btn.act);
  }

  function attach(canvas: HTMLCanvasElement, h: TouchHandlers) {
    canvasEl = canvas;
    handlers = h;
    cw = canvas.width || cw;
    ch = canvas.height || ch;
    // a tablet gets the controls before the first tap, so the title
    // screen can already say "tap to start"
    const mm = typeof window !== 'undefined' && (window as any).matchMedia;
    if (mm && window.matchMedia('(pointer: coarse)').matches) on = true;
    window.addEventListener('pointerdown', down as EventListener);
    window.addEventListener('pointermove', move as EventListener);
    window.addEventListener('pointerup', up as EventListener);
    window.addEventListener('pointercancel', up as EventListener);
    // no scrolling, no pinch zoom, no double-tap zoom, no long-press menu
    const swallow = (e: Event) => e.preventDefault();
    const swallowTouch = (e: Event) => { if (on) e.preventDefault(); };
    window.addEventListener('touchmove', swallow, { passive: false });
    window.addEventListener('gesturestart', swallow);
    window.addEventListener('dblclick', swallowTouch);
    window.addEventListener('contextmenu', h.orbit ? swallow : swallowTouch);
    if (h.orbit) window.addEventListener('wheel', e => {
      if (!orbiting()) return;
      e.preventDefault();
      h.orbit!(0, Math.exp(-Math.max(-150, Math.min(150, e.deltaY)) * .0018));
    }, { passive: false });
  }

  /** A thumb resting on the d-pad keeps walking, even across a doorway:
      the game drops its held keys when the world changes, and a held
      key on a keyboard comes back by auto-repeat, so this is the same
      thing for fingers. Called once a frame. */
  function sync() {
    if (!handlers) return;
    const list = buttons();
    for (const l of live.values())
      // only while that very pad is still the one on screen — when the
      // screen changes under the thumb (a chat opens, a game starts)
      // the directions must stop, not leak into the new screen
      if (l.btn.hold && l.btn.kind === 'dpad' && list.indexOf(l.btn) >= 0)
        for (const d of l.dirs) handlers.press(d);
  }

  /** Let go of everything — used when the world changes under the
      player's thumb (a warp, a minigame starting). */
  function clear() {
    if (handlers) for (const l of live.values()) for (const d of l.dirs) handlers.release(d);
    live.clear(); gestures.clear();
  }

  // ---------- drawing ----------
  function rr(g: Ctx, x: number, y: number, w: number, h: number, r: number) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function plate(g: Ctx, x: number, y: number, w: number, h: number, r: number, pressed: boolean) {
    rr(g, x, y, w, h, r);
    g.fillStyle = pressed ? FACE_DOWN : FACE;
    g.fill();
    g.strokeStyle = RING; g.lineWidth = 3; g.stroke();
  }
  function glyphText(g: Ctx, txt: string, cx: number, cy: number, size: number, pressed: boolean) {
    g.font = FONT(size);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = pressed ? GLYPH_DOWN : GLYPH;
    g.fillText(txt, cx, cy);
  }
  function bookGlyph(g: Ctx, cx: number, cy: number, pressed: boolean) {
    const c = pressed ? GLYPH_DOWN : GLYPH;
    g.fillStyle = c;
    rr(g, cx - 15, cy - 13, 30, 26, 4); g.fill();
    g.fillStyle = 'rgba(255,250,240,.9)';
    g.fillRect(cx - 12, cy - 9, 10, 18);
    g.fillRect(cx + 2, cy - 9, 10, 18);
  }
  function heartGlyph(g: Ctx, cx: number, cy: number, pressed: boolean) {
    const r = 14;
    g.fillStyle = pressed ? GLYPH_DOWN : GLYPH;
    g.beginPath();
    g.moveTo(cx, cy + r * .9);
    g.bezierCurveTo(cx - r * 1.4, cy - r * .1, cx - r * .7, cy - r, cx, cy - r * .35);
    g.bezierCurveTo(cx + r * .7, cy - r, cx + r * 1.4, cy - r * .1, cx, cy + r * .9);
    g.fill();
  }
  /** a little framed map with Starry's gold star on it, the same way
      the M screen marks her */
  function mapGlyph(g: Ctx, cx: number, cy: number, pressed: boolean) {
    g.strokeStyle = pressed ? GLYPH_DOWN : GLYPH; g.lineWidth = 3;
    rr(g, cx - 17, cy - 14, 34, 28, 5); g.stroke();
    g.fillStyle = '#ffb84f';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 4 : 9;
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath(); g.fill();
  }
  function muteGlyph(g: Ctx, cx: number, cy: number, pressed: boolean) {
    glyphText(g, '♪', cx, cy, 30, pressed);
    g.strokeStyle = pressed ? GLYPH_DOWN : GLYPH; g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx - 15, cy + 15); g.lineTo(cx + 15, cy - 15); g.stroke();
  }
  function arrow(g: Ctx, cx: number, cy: number, dir: string, s: number, pressed: boolean) {
    const d = ({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as Record<string, number[]>)[dir];
    g.save();
    g.translate(cx, cy);
    g.rotate(Math.atan2(d[1], d[0]));
    g.fillStyle = pressed ? GLYPH_DOWN : GLYPH;
    g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * .7, -s * .8); g.lineTo(-s * .7, s * .8);
    g.closePath(); g.fill();
    g.restore();
  }

  function heldDirs(): string[] {
    const out: string[] = [];
    for (const l of live.values()) for (const d of l.dirs) if (!out.includes(d)) out.push(d);
    return out;
  }
  function isDown(b: TouchButton): boolean {
    for (const l of live.values()) if (l.btn === b) return true;
    return false;
  }

  function drawDpad(g: Ctx, b: TouchButton) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const pressedDirs = heldDirs();
    plate(g, b.x, b.y, b.w, b.h, b.w * 0.3, false);
    const off = b.w * 0.32, cap = b.w * 0.15;
    for (const d of DIRS) {
      const ax = cx + (d === 'left' ? -off : d === 'right' ? off : 0);
      const ay = cy + (d === 'up' ? -off : d === 'down' ? off : 0);
      const pressed = pressedDirs.includes(d);
      g.beginPath(); g.arc(ax, ay, cap, 0, 7);
      g.fillStyle = pressed ? FACE_DOWN : 'rgba(255,255,255,.5)';
      g.fill();
      arrow(g, ax, ay, d, cap * 0.62, pressed);
    }
  }

  function draw(g: Ctx) {
    if (!on || !handlers) return;
    const list = buttons();
    if (!list.length) return;
    g.save();
    for (const b of list) {
      const pressed = isDown(b);
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      if (b.kind === 'dpad') { drawDpad(g, b); continue; }
      if (b.kind === 'round') {
        g.beginPath(); g.arc(cx, cy, b.w / 2, 0, 7);
        g.fillStyle = b.warm ? (pressed ? WARM_DOWN : WARM) : (pressed ? FACE_DOWN : FACE);
        g.fill();
        g.strokeStyle = RING; g.lineWidth = 3; g.stroke();
      } else {
        plate(g, b.x, b.y, b.w, b.h, b.kind === 'key' ? 12 : 26, pressed);
      }
      const size = b.kind === 'key' ? 34 : b.kind === 'wide' ? 60 : Math.round(b.w * 0.42);
      const dark = pressed || !!b.warm;
      if (b.glyph === 'book') bookGlyph(g, cx, cy, pressed);
      else if (b.glyph === 'heart') heartGlyph(g, cx, cy, pressed);
      else if (b.glyph === 'map') mapGlyph(g, cx, cy, pressed);
      else if (b.glyph === 'mute') muteGlyph(g, cx, cy, pressed);
      else if (b.glyph === '♪') glyphText(g, '♪', cx, cy, 30, dark);
      else if (b.glyph) glyphText(g, b.glyph, cx, cy + (b.kind === 'wide' ? 0 : 2), size, dark);
    }
    g.restore();
  }

  return {
    attach, draw, clear, sync, buttons,
    /** true once the game is being played with fingers */
    on: () => on,
    /** dev harness / debugging hook */
    _hit: hit,
  };
})();
