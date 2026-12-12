import { AudioSys } from '../audio';
import { Touch } from '../touch';
import type { ToyScene } from '../three/toys';
import { BaseMinigame, type Ctx, rr, starPath } from './shared';

export const plum = '#5a304e', paper = '#fff9e9', berry = '#e74679';
export const centers = [254, 624, 994];
export const lane = (x: number) => x < 439 ? 0 : x < 809 ? 1 : 2;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export function oval(g: Ctx, x: number, y: number, w: number, h: number, fill: string) {
  g.beginPath(); g.ellipse(x, y, w, h, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
}
export function pill(g: Ctx, x: number, y: number, w: number, h: number, fill = paper, base = '#c48267') {
  for (const [dy, color] of [[8, '#53224f3d'], [5, base], [0, fill]] as const) {
    rr(g, x - w / 2, y - h / 2 + dy, w, h, h / 2); g.fillStyle = color; g.fill();
  }
}
export function title(g: Ctx, value: string, x: number, y: number, size: number, color = plum, outline = false) {
  g.font = `${size}px Lilita, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center';
  if (outline) {
    g.lineJoin = 'round'; g.strokeStyle = plum; g.lineWidth = size * .33; g.strokeText(value, x, y + 3);
    g.strokeStyle = paper; g.lineWidth = size * .21; g.strokeText(value, x, y);
  }
  g.fillStyle = color; g.fillText(value, x, y);
}
export function star(g: Ctx, x: number, y: number, r: number) {
  starPath(g, x, y, r); g.lineJoin = 'round'; g.lineWidth = r * .225;
  g.strokeStyle = '#ec8d20'; g.stroke(); g.fillStyle = '#ffe345'; g.fill();
}
export function flatBackground(g: Ctx, sky: string, floor: string) {
  g.fillStyle = sky; g.fillRect(0, 0, 1248, 768);
  g.fillStyle = floor; g.fillRect(0, 407, 1248, 361);
}
export const backHit = (x: number, y: number) => x < 124 && y < 124;
export function backButton(g: Ctx) {
  pill(g, 65, 62, 78, 78);
  g.lineWidth = 9; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = plum;
  g.beginPath(); g.moveTo(61, 46); g.lineTo(45, 62); g.lineTo(61, 78);
  g.moveTo(45, 62); g.lineTo(81, 62); g.stroke();
}
/** Bouncing finger: no reading or colour matching required. */
export function point(g: Ctx, x: number, y: number, t: number) {
  g.save(); g.translate(x, y + Math.sin(t * 5) * 9); g.rotate(-.28);
  g.strokeStyle = plum; g.fillStyle = paper; g.lineWidth = 6;
  g.beginPath(); g.moveTo(-10, 40); g.lineTo(-10, 9); g.bezierCurveTo(-10, -4, 9, -4, 9, 9);
  g.lineTo(9, 30); g.bezierCurveTo(50, 27, 44, 51, 34, 73); g.lineTo(-5, 73);
  g.lineTo(-30, 48); g.bezierCurveTo(-39, 37, -24, 26, -10, 40); g.closePath(); g.stroke(); g.fill();
  pill(g, 14, 75, 47, 14, '#ff86ad', '#b63a68'); g.restore();
}
export function keyHint(g: Ctx, y: number) {
  if (Touch.on()) return;
  pill(g, 624, y, 282, 35, '#643655', '#412a45');
  g.font = '600 20px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = paper;
  g.fillText('←  →   Choose       E   Play', 624, y);
}

/** The picker is the intro. Arrow keys move the hand; E plays with
    the indicated toy. Most games use three wide lanes. */
export abstract class ToyGame extends BaseMinigame {
  abstract readonly name: string;
  abstract readonly total: number;
  abstract readonly duration: number;
  abstract readonly celebration: string;
  abstract createScene(): ToyScene;
  abstract prompt(): string;
  abstract drawFlat(g: Ctx): void;
  abstract play(i: number): void;
  phase = 'play';
  selected = 1;
  count = 0;
  motion = -1; // seconds into the current hop, roll or scoop; negative while waiting
  idle = 0;
  protected hintY = 435;
  protected minY = 135;
  protected hintAfter = 1.8;
  private played = 0;
  protected perfectRun = true;

  get busy() { return this.motion >= 0; }
  protected guide() { return this.selected; }
  protected get choices() { return centers.length; }
  protected get hinting() { return this.idle > this.hintAfter; }
  protected get helpAt() { return 8; }
  protected target(i: number) { return { x: centers[i], y: this.hintY }; }
  protected drawExtras(_g: Ctx, _in3D: boolean) {}
  protected accepts(_i: number) { return true; }
  protected advance(_previous: number) {}
  protected next() {}
  protected choose(i: number, helper = false) {
    if (this.busy || this.phase !== 'play') return;
    this.selected = i;
    if (!this.accepts(i)) return;
    if (!helper) this.played++;
    this.motion = 0;
    this.play(i);
    this.count++;
  }
  handleInput(act: string) {
    if (this.phase !== 'play' || this.busy) return;
    if (act === 'left' || act === 'right') {
      this.selected = (this.selected + (act === 'left' ? this.choices - 1 : 1)) % this.choices;
      AudioSys.sfx('blip');
    }
    if (act === 'action') this.choose(this.selected);
  }
  touch(x: number, y: number) {
    if (this.phase === 'result') { super.touch(x, y); return; }
    if (y >= this.minY) this.choose(lane(x));
  }
  updatePlay(dt: number) {
    if (!this.busy) {
      this.idle += dt;
      if (this.idle >= this.helpAt) this.choose(this.guide(), true);
      return;
    }
    const previous = this.motion;
    this.motion = Math.min(this.duration, this.motion + dt);
    this.advance(previous);
    if (this.motion < this.duration) return;
    if (this.count === this.total) {
      const all = this.played === this.total;
      this.complete(all ? 3 : this.played ? 2 : 1, all && this.perfectRun);
    } else {
      this.motion = -1; this.idle = 0;
      this.next();
    }
  }
  draw(g: Ctx, in3D = false) {
    g.save();
    if (!in3D) this.drawFlat(g);
    this.drawExtras(g, in3D);
    backButton(g);
    if (this.phase === 'result') {
      const pop = clamp(this.rt * 3);
      for (let i = 0; i < this.stars; i++) {
        const offset = i - (this.stars - 1) / 2;
        star(g, 624 + offset * 89, 69 + Math.abs(offset) * 16, (.1 + .9 * pop) * (47 - 9 * Math.abs(offset)));
      }
      title(g, this.celebration, 624, 613, 56, berry, true);
      if (this.rt > 1) {
        pill(g, 624, 701, 326, 64, '#ffe355', '#e58823');
        title(g, Touch.on() ? 'Tap to finish' : 'Click or press E', 624, 702, 32);
      }
    } else {
      g.font = '42px Lilita, sans-serif';
      title(g, this.name, 134 + g.measureText(this.name).width / 2, 64, 42, berry, true);
      const w = 44 * this.total + 32;
      pill(g, 1220 - w / 2, 60, w, 62);
      for (let i = 0; i < this.total; i++) {
        const x = 1220 - w + 38 + i * 44;
        if (i < this.count) star(g, x, 60, 18);
        else oval(g, x, 60, 13, 13, '#e9cebd');
      }
      if (!this.busy && (!Touch.on() || this.hinting)) {
        const pt = this.target(Touch.on() ? this.guide() : this.selected);
        point(g, pt.x, pt.y, this.t);
      }
      const text = this.prompt();
      pill(g, 624, Touch.on() ? 698 : 662, 508, 66);
      title(g, text, 624, Touch.on() ? 699 : 663, 37);
      keyHint(g, 729);
    }
    g.restore();
  }
}
