import type { Group } from 'three';
import { AudioSys } from '../audio';
import { pet } from '../three/characters';
import { bloom, blossoms, bush, fence, flowers, tree } from '../three/garden';
import { ball, batch, box, cream, group, pink, random, shadow, sides } from '../three/shapes';
import { butterfly } from '../three/title';
import { sparkles, ToyScene } from '../three/toys';
import type { Ctx } from './shared';
import { centers, clamp, flatBackground, oval, ToyGame } from './toy';

export function bunny(parent: Group) {
  const toy = group(parent);
  pet(toy, 'bunny'); batch(toy, true);
  return toy;
}
export function flatBunny(g: Ctx, x: number, y: number) {
  oval(g, x, y + 73, 65, 74, cream);
  for (const s of sides) {
    oval(g, x + s * 46, y - 90, 29, 88, '#fff9ef');
    oval(g, x + s * 46, y - 94, 16, 65, '#ff95b3');
  }
  oval(g, x, y, 99, 82, '#fff9ef');
  for (const s of sides) {
    oval(g, x + s * 35, y, 9, 14, '#513044'); oval(g, x + s * 35 - 3, y - 5, 3, 4, 'white');
    oval(g, x + s * 62, y + 21, 14, 7, '#ff9795');
  }
  oval(g, x, y + 14, 9, 7, '#513044');
}

export class PeekabooMinigame extends ToyGame {
  static readonly label = 'Bunny Peekaboo';
  readonly name = PeekabooMinigame.label;
  readonly celebration = 'You found Bunny!';
  readonly total = 5;
  readonly duration = 1.45;
  hiding = Math.floor(Math.random() * 3);
  private rustle = -1;
  private missed = 0;
  protected hintY = 353;
  protected guide() { return this.hiding; }
  protected accepts(i: number) {
    if (i === this.hiding) return true;
    this.perfectRun = false;
    this.rustle = this.t;
    this.missed = i;
    AudioSys.sfx('deny');
    return false;
  }
  play() { AudioSys.sfx('hop'); }
  protected next() {
    this.hiding = (this.hiding + (Math.random() < .5 ? 1 : 2)) % 3;
    this.rustle = -1;
  }
  prompt() {
    if (this.busy) return 'Peekaboo!';
    if (this.rustle >= 0 || this.idle > 3) return 'Look for wiggly ears!';
    return 'Where’s Bunny?';
  }
  private get lift() {
    if (!this.busy) {
      if (this.rustle >= 0 || this.idle > 3) return .45;
      return this.count ? -1.2 * (1 - clamp(this.idle / .25)) : 0;
    }
    const up = clamp(this.motion / .37), down = this.count === this.total ? 0 : clamp((this.motion - 1.07) / .38);
    return (1 - down) * (1.19 * Math.sin(up * Math.PI / 2) + .28 * Math.sin(up * Math.PI)) - 1.2 * down;
  }
  createScene() {
    const set = new ToyScene(.18, 1.91, 18), root = set.root, land = group(root), rand = random(178);
    box(land, '#a4d846', 0, -.12, 0, 53, .23, 26);
    for (let i = -7; i <= 7; i++) {
      ball(land, i % 2 ? '#78cd93' : '#8bda6d', 3 * i, 0, -16, 4.6, 2.5 + rand() * 2, 4.9);
      tree(land, 2.94 * i, -9, 1 + rand() * .6, i % 3 ? .62 : .97, i % 3 === 1);
    }
    for (let i = -13; i <= 13; i++) {
      fence(land, i, -4, false, true);
      bush(land, i, .24, -5, .84 + rand() * .47);
    }
    for (const s of sides) tree(land, s * 6.85, -1.8, 1.82, .97);
    for (let i = 0; i < 160; i++) {
      const x = (rand() - .5) * 18, z = rand() * 10 - 3.65;
      if (z < 1.6 && z > -1.8) continue;
      if (i % 3) flowers(land, x, z, blossoms[i % 5], .83 + .66 * rand(), -.34);
      else ball(land, '#94cd3b', x, 0, z, .61, .013, .36);
    }
    batch(land, true);
    const xs = [-3.6, 0, 3.6];
    const hedges = xs.map((x, i) => {
      shadow(root, x, .62, 4.35, 2.9);
      const hedge = group(root, x, 0, .74);
      ball(hedge, '#47ac4c', 0, .63, 0, 1.22, 1.11, .84, true);
      for (const s of sides) {
        ball(hedge, '#68bc37', 1.02 * s, .54, .1, .56, .63, .57, true);
        ball(hedge, '#73c832', .54 * s, .47, .48, .64, .55, .52, true);
        bloom(hedge, s * .87, .87, .86, blossoms[(i + 1) % 3], .224, -.25);
      }
      bloom(hedge, 0, .54, 1, blossoms[i], .297, -.13);
      for (let j = -2; j <= 2; j++) {
        ball(hedge, '#91d535', j * .254, 1.41 - j * j * .044, .573, .149, .061, .093).rotation.z = .37 - j * .21;
      }
      return batch(hedge, true);
    });
    const bun = bunny(root), bug = butterfly(root, pink), burst = sparkles(root);
    bun.scale.setScalar(3.08); bug.root.scale.setScalar(2.88);
    set.animate = t => {
      const x = xs[this.hiding];
      bun.position.set(x * 1.056, this.lift + .057 * Math.sin(t * 6), -.52);
      bun.rotation.set(-.07, -.05 * x, Math.sin(t * 4.3) * (this.busy ? .08 : .13));
      const dt = this.t - this.rustle;
      const shake = this.rustle >= 0 && dt < .6 ? .064 * Math.sin(dt * 32) : 0;
      hedges.forEach((h, i) => { h.rotation.z = this.missed === i ? shake : 0; });
      bug.root.position.set(4.68 * Math.sin(t * .46), 3.87 + .24 * Math.sin(t * 2), -3);
      bug.root.rotation.x = .5; bug.flap(t);
      burst(x, 2.56, .49, (this.motion - .07) / .92);
    };
    return set;
  }
  drawFlat(g: Ctx) {
    flatBackground(g, '#97dbfa', '#a8de67');
    g.save(); g.beginPath(); g.rect(0, 0, 1248, 511); g.clip();
    flatBunny(g, centers[this.hiding] + Math.sin(this.t * 5) * 13, 435 - this.lift * 121);
    g.restore();
    centers.forEach((x, i) => {
      oval(g, x, 469, 161, 108, '#48b25d');
      for (const s of sides) oval(g, x + s * 97, 508, 78, 66, '#68c648');
      for (const s of [-1, 0, 1]) {
        oval(g, x + 106 * s, 448 + Math.abs(s) * 47, 28, 27, blossoms[i]);
        oval(g, x + 106 * s, 448 + Math.abs(s) * 47, 12, 12, '#ffae29');
      }
    });
  }
}
