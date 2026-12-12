import type { Group } from 'three';
import { AudioSys } from '../audio';
import { bloom, bush } from '../three/garden';
import { badge, ball, batch, box, cream, gold, group, hoop, pink, random, rod, sides } from '../three/shapes';
import { ToyScene } from '../three/toys';
import { countAloud, LearningToy } from './learning';
import type { Ctx, MinigameDone } from './shared';
import { clamp, flatBackground, oval, paper, pill, plum, star, title } from './toy';

export function duckling(parent: Group) {
  const duck = group(parent);
  const yellow = '#ffda32';
  ball(duck, yellow, 0, .49, -.18, .61, .514, .781, true);
  ball(duck, yellow, 0, 1.07, .095, .702, .638, .59, true);
  ball(duck, yellow, -.053, 1.67, .043, .105, .172, .101).rotation.z = .42;
  for (const s of sides) {
    ball(duck, '#ffb61f', .56 * s, .52, -.094, .209, .279, .398, true).rotation.z = s * .65;
    ball(duck, '#462539', .277 * s, 1.136, .64, .065, .097, .052, true);
    ball(duck, 'white', .277 * s - .016, 1.169, .685, .024);
    ball(duck, '#ff9171', .426 * s, 1.009, .568, .11, .053, .036).rotation.y = s * .52;
  }
  ball(duck, '#ff7626', 0, .93, .702, .207, .074, .159, true);
  ball(duck, '#ff992b', 0, .993, .704, .237, .078, .167, true);
  return batch(duck, true);
}
export function flatDuck(g: Ctx, x: number, y: number, size: number) {
  g.save(); g.translate(x, y); g.scale(size, size);
  oval(g, 0, -45, 64, 49, '#ffcf29'); oval(g, 0, -107, 73, 63, '#ffe047');
  for (const s of sides) {
    oval(g, 27 * s, -108, 7, 10, plum); oval(g, 43 * s, -94, 10, 5, '#ff8675');
    oval(g, 62 * s, -42, 17, 27, gold);
  }
  oval(g, 0, -91, 21, 9, '#ff8e25'); g.restore();
}

/** One-to-one counting, not a quiz. The first tap numbers a duck;
    another tap on that duck repeats its number but never counts it twice. */
export class DuckCountMinigame extends LearningToy {
  static readonly label = 'Ducky Count';
  readonly name = DuckCountMinigame.label;
  readonly duration = 1.73;
  readonly celebration = 'Five little ducks!';
  selected = 0;
  readonly order: number[] = [];
  private tapped: number[] = [];
  private helped = false;
  private joined = false;
  protected hintAfter = 1.6;
  constructor(done: MinigameDone) { super(done); AudioSys.speak(this.instruction()); }
  get flock() { return this.count + (this.busy ? 0 : 1); }
  protected get choices() { return this.flock; }
  protected get helpAt() { return this.order.length ? 2.75 : 4; }
  protected instruction() { return 'Tap each duck once. Let’s count!'; }
  protected guide() {
    for (let i = 0; i < this.flock; i++) if (!this.order.includes(i)) return i;
    return 0;
  }
  protected target(i: number) {
    return { x: 624 + (i - (this.flock - 1) / 2) * Math.min(351, 1060 / this.flock), y: 435 };
  }
  private get size() { return Math.min(1.75, 6.07 / this.flock); }
  private hop(i: number) { return Math.sin(Math.PI * clamp((this.t - (this.tapped[i] ?? -1)) / .57)); }
  touch(x: number, y: number) {
    if (this.phase === 'result' || y > 620) { super.touch(x, y); return; }
    if (y < 94) return;
    let near = 0;
    for (let i = 1; i < this.flock; i++) {
      if (Math.abs(x - this.target(i).x) < Math.abs(x - this.target(near).x)) near = i;
    }
    if (Math.abs(x - this.target(near).x) <= 185) this.choose(near);
  }
  protected choose(i: number, helper = false) {
    if (this.busy) return;
    this.tapped[i] = this.t;
    const prior = this.order.indexOf(i);
    if (prior >= 0) { AudioSys.speak(String(prior + 1)); AudioSys.sfx('blip'); return; }
    this.order.push(i);
    this.idle = 0;
    if (helper) { this.helped = true; this.perfectRun = false; }
    else this.joined = true;
    countAloud(this.order.length);
    if (this.order.length === this.flock) super.choose(i, !this.joined);
    else this.selected = this.guide();
  }
  play() { AudioSys.sfx('quack'); }
  protected next() {
    this.order.length = this.tapped.length = 0;
    this.selected = 0; this.helped = this.joined = false;
  }
  prompt() {
    if (this.busy) return this.flock === 1 ? '1 duck!' : this.flock + ' ducks!';
    return this.helped ? 'Let’s count together!' : 'Tap each duck!';
  }
  createScene() {
    const set = new ToyScene(.239, 1.11, 20), pond = group(set.root), rand = random(61);
    box(pond, '#35c2db', 0, -.162, 0, 55, .318, 42);
    for (let i = -14; i <= 14; i++) {
      bush(pond, i, .29, -9.3, 1.52 + .7 * rand(), i % 2 ? '#53be74' : '#7bce58');
      for (let j = 0; j < 2; j++) {
        const x = i + .47 * j, y = .37 + rand() * .99;
        rod(pond, '#58a33c', x, 0, -6, x + .18, y, -6, .031);
        ball(pond, '#ad6334', x + .18, y, -6, .081, .262, .081).rotation.z = -.15;
      }
    }
    for (let i = 0; i < 105; i++) ball(pond, '#7fe4eb', rand() * 22 - 11, 0, rand() * 13 - 7, .29, .016, .076);
    for (const s of sides) for (let j = 0; j < 10; j++) {
      const x = s * (2.91 + rand() * 5.79), z = j % 2 ? 3.81 + rand() * 2.49 : -4.51 - rand();
      ball(pond, '#52b948', x, .04, z, .719, .085, .609);
      if (j % 3) bloom(pond, x, .189, z, j % 2 ? pink : cream, .379, -1.16);
    }
    batch(pond, true);
    const ducks = Array.from({ length: 5 }, () => {
      const row = group(set.root), duck = duckling(row);
      const medal = badge(duck, '#ffd33e', 0, .44, .61, .231);
      const ring = hoop(row, '#d6fcff', 0, .038, 0, .793); ring.rotation.x = -Math.PI / 2;
      return { row, duck, ring, medal };
    });
    set.animate = t => ducks.forEach(({ row, duck, ring, medal }, i) => {
      row.visible = i < this.flock;
      if (!row.visible) return;
      const hop = this.hop(i), wave = Math.sin(t * 3.2 + i);
      row.position.x = (this.target(i).x - 624) * .01;
      row.scale.setScalar(this.size);
      duck.position.y = -.1 + .033 * wave + .32 * hop;
      duck.rotation.set(-.085, -.052 * row.position.x + .119 * wave, .053 * wave + .11 * hop);
      medal.visible = this.order.includes(i);
      ring.scale.set(.78 + .045 * wave + .21 * hop, .69 + .15 * hop, .114);
    });
    return set;
  }
  drawFlat(g: Ctx) {
    flatBackground(g, '#a4eaff', '#43c5d6');
    for (let i = 0; i < this.flock; i++) {
      const x = this.target(i).x;
      oval(g, x, 492, 83 * this.size, 19, '#aef6ff');
      flatDuck(g, x, 490 - this.hop(i) * 44 + 4 * Math.sin(this.t * 3 + i), this.size);
      if (this.order.includes(i)) star(g, x, 448 - this.hop(i) * 44, 21);
    }
  }
  protected drawExtras(g: Ctx) {
    this.order.forEach((duck, n) => {
      const x = this.target(duck).x, y = Math.max(142, 427 - 187 * this.size);
      pill(g, x, y, 91, 91, paper);
      title(g, String(n + 1), x, y, 66, plum);
    });
  }
}
