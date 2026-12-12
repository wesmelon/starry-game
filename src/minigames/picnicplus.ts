import type { Group } from 'three';
import { AudioSys } from '../audio';
import { pet } from '../three/characters';
import { apple } from '../three/alphabet';
import { bush, flowers, tree } from '../three/garden';
import { batch, box, cream, group, mint, pink, shadow, sides, tube } from '../three/shapes';
import { ToyScene } from '../three/toys';
import { BlockLesson, choices, countAloud } from './learning';
import type { Ctx, MinigameDone } from './shared';
import { clamp, flatBackground, oval, paper, pill, plum, title } from './toy';

const red = '#ef3e3d', green = '#81c739';
export function picnicBear(g: Group) {
  const bear = group(g);
  pet(bear, 'teddy');
  return batch(bear, true);
}
export function flatApple(g: Ctx, x: number, y: number, color = red) {
  g.fillStyle = '#75462e'; g.fillRect(x - 4, y - 72, 8, 43);
  oval(g, x + 20, y - 60, 23, 11, '#319649');
  for (const s of sides) oval(g, x + s * 13, y, 42, 50, color);
  oval(g, x - 28, y - 21, 7, 12, paper);
}
export function flatBear(g: Ctx, x: number, y: number) {
  for (const s of sides) oval(g, x + s * 82, y - 69, 45, 45, '#994c31');
  oval(g, x, y, 118, 102, '#d18b4c');
  for (const s of sides) oval(g, x + s * 42, y - 11, 10, 15, plum);
  oval(g, x, y + 31, 43, 29, paper); oval(g, x, y + 16, 15, 10, plum);
}

export class PicnicPlusMinigame extends BlockLesson {
  static readonly label = 'Picnic Plus';
  readonly name = PicnicPlusMinigame.label;
  readonly duration = 2.28;
  readonly celebration = 'A picnic for Teddy!';
  private readonly sums = [[1, 1], [1, 2], [2, 2], [1, 3], [2, 3]].map(([a, b]) => {
    const [left, right] = Math.random() < .5 ? [a, b] : [b, a];
    const answer = String(a + b);
    return { left, right, answer, options: choices(answer, ['1', '2', '3', '4', '5']) };
  });
  protected hintAfter = 6.65; // Let the helper reach the fifth apple first.
  protected get helpAt() { return 9.25; }
  private countStart = -1;
  private spoken = 0;
  constructor(done: MinigameDone) { super(done); AudioSys.speak(this.instruction()); }
  get sum() { return this.sums[this.round]; }
  get answer() { return this.sum.answer; }
  get options() { return this.sum.options; }
  private get together() { return clamp(this.motion / .83); }
  private get counted() {
    if (this.busy || this.countStart < 0) return 0;
    return Math.min(+this.answer, Math.floor((this.t - this.countStart) / .76) + 1);
  }
  protected instruction() { return this.sum.left + ' plus ' + this.sum.right + '. How many apples?'; }
  protected reward() { return this.sum.left + ' plus ' + this.sum.right + ' is ' + this.answer + '!'; }
  protected replay() {
    if (this.countStart >= 0 && this.t - this.countStart < +this.answer * .76) return;
    this.countStart = this.t;
    this.spoken = 0;
  }
  protected next() {
    this.countStart = -1;
    super.next();
  }
  updatePlay(dt: number) {
    super.updatePlay(dt);
    // Even without a tap, count through both plates before showing the sum.
    if (!this.busy && this.countStart < 0 && this.idle > 3.5) this.replay();
    if (this.counted > this.spoken) {
      this.spoken = this.counted;
      countAloud(this.spoken);
    }
  }
  prompt() {
    const equation = this.sum.left + ' + ' + this.sum.right + ' = ';
    return this.busy ? equation + this.answer : this.help ? 'Count them together!' : equation + '?';
  }
  // The two groups converge into a single row, retaining their colours.
  private fruit(i: number) {
    const { left, right } = this.sum;
    const start = i < left ? -3.58 + (i - (left - 1) / 2) * 1.44 : 3.58 + (i - left - (right - 1) / 2) * 1.44;
    const end = (i - (left + right - 1) / 2) * 1.42;
    const p = this.together;
    const hop = this.countStart < 0 || this.busy ? 0 : Math.sin(Math.PI * clamp((this.t - this.countStart - .76 * i) / .62));
    return { x: start + (end - start) * p, lift: hop * .39 + Math.sin(p * Math.PI) * (1.02 + .18 * (i % 2)) };
  }
  createScene() {
    const set = new ToyScene(.18, 1.4, 21), root = set.root, picnic = group(root);
    box(picnic, '#8cd857', 0, -1.11, 0, 50, .24, 35);
    for (let j = -10; j <= 10; j++) {
      tree(picnic, j * 2.74, -13, 1.55, j % 3 ? .712 : .97);
      bush(picnic, j * 1.72, -.26, -9.91, 1.46);
      flowers(picnic, j * 1.59, -8.28, j % 2 ? pink : cream, 2.5);
      for (let k = 0; k < 10; k++)
        box(picnic, (k + j) % 2 ? '#ffac99' : '#ffe3cc', j * 1.21, -1, k * 1.21 - 5, 1.21, .05, 1.21);
    }
    box(picnic, '#cc7546', 0, -.123, -3.9, 14.22, 1.56, 4.55, true);
    box(picnic, '#ffe599', 0, .708, -3.9, 14.48, .231, 4.76, true);
    for (const s of sides) {
      tube(picnic, s === -1 ? pink : mint, 3.58 * s, .891, -3, 2.404, .092).scale.z = 1.63;
      tube(picnic, cream, 3.58 * s, .969, -3, 2.207, .092).scale.z = 1.51;
    }
    batch(picnic, true);
    const bear = picnicBear(root); bear.scale.setScalar(4.25);
    const apples = Array.from({ length: 5 }, () => {
      const shade = shadow(root, 0, -2.87, 1.66, 1.66, 1.03);
      const pair = [red, green].map(c => { const fruit = group(root); apple(fruit, c); return batch(fruit, true); });
      return { shade, pair };
    });
    const blocks = this.blocks(set);
    set.animate = t => {
      blocks();
      bear.position.set(0, .766 + .05 * Math.sin(t * 2) + .36 * Math.sin(this.together * Math.PI), -4.57);
      bear.rotation.z = .036 * Math.sin(t * 2);
      apples.forEach(({ shade, pair }, i) => {
        const { x, lift } = this.fruit(i);
        shade.visible = i < +this.answer; shade.position.x = x;
        pair.forEach((model, j) => {
          model.visible = shade.visible && j === Number(i >= this.sum.left);
          model.position.set(x, 1.632 + lift, -2.87);
          model.rotation.z = Math.sin(t * 2 + i) * .045;
        });
      });
    };
    return set;
  }
  drawFlat(g: Ctx) {
    flatBackground(g, '#bdedbc', '#ffb9a8'); flatBear(g, 624, 212);
    for (const s of sides) oval(g, 624 + 313 * s, 364, 212, 40, paper);
    for (let i = 0; i < +this.answer; i++) {
      const { x, lift } = this.fruit(i);
      flatApple(g, 624 + x * 88, 308 - lift * 88, i < this.sum.left ? red : green);
    }
  }
  protected question(g: Ctx) {
    if (this.busy) return;
    if (this.countStart < 0) {
      title(g, '+', 624, 345, 88, plum, true);
      [this.sum.left, this.sum.right].forEach((n, i) => {
        const x = i ? 937 : 311;
        pill(g, x, 162, 101, 84);
        title(g, String(n), x, 162, 64, i ? '#26734a' : '#c53644');
      });
    } else for (let i = 0; i < this.counted; i++) {
      const x = 624 + this.fruit(i).x * 88;
      pill(g, x, 163, 85, 78, i === this.counted - 1 ? '#ffe252' : paper);
      title(g, String(i + 1), x, 163, 58);
    }
  }
}
