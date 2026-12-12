import type { Group } from 'three';
import { AudioSys } from '../audio';
import { badge, ball, batch, box, cream, gold, group, hoop, mint, pink, shadow, sides, tube } from '../three/shapes';
import { smile, sparkles, ToyScene } from '../three/toys';
import type { Ctx } from './shared';
import { centers, clamp, flatBackground, oval, star, ToyGame } from './toy';

const stripes = ['#ff5377', '#16bfa5', '#9865e9'];
const impact = .65;
export function pin(parent: Group, stripe: string) {
  const p = group(parent);
  ball(p, '#fffcf0', 0, .48, 0, .41, .53, .41, true);
  tube(p, '#fff8e9', 0, .94, 0, .31, .64, .56);
  for (const y of [1, 1.16]) tube(p, stripe, 0, y, 0, y === 1 ? .246 : .208, .112, .93);
  ball(p, '#fff8e9', 0, 1.44, 0, .298, .33, .298, true);
  smile(p, 0, .536, .409, .325);
  return batch(p, true);
}
export function bowlingBall(parent: Group) {
  const toy = group(parent);
  ball(toy, '#3485ef', 0, 0, 0, .64, .64, .64, true);
  for (const s of sides) {
    const band = hoop(toy, s === 1 ? '#4ce7e5' : '#4bc8ff', 0, 0, .25 * s, .55);
    band.scale.z = 1.17;
  }
  badge(toy, gold, 0, 0, .637, .235);
  ball(toy, '#c3ffff', -.325, .357, .42, .11, .067, .059).rotation.z = .65;
  return batch(toy, true);
}
export function flatPin(g: Ctx, x: number, y: number, color: string) {
  oval(g, x, y, 35, 52, '#fffaf4'); oval(g, x, y - 66, 22, 48, '#fffaf4');
  g.fillStyle = color; g.fillRect(x - 22, y - 57, 44, 15);
  for (const s of sides) oval(g, x + s * 12, y, 4, 7, '#573444');
}

/** Each round clears a whole little family of pins. A tap on a lane
    already cleared banks the ball towards its nearest neighbour. */
export class RainbowRollMinigame extends ToyGame {
  static readonly label = 'Rainbow Roll';
  readonly name = RainbowRollMinigame.label;
  readonly celebration = 'All down!';
  readonly total = 6;
  readonly duration = 1.54;
  private down = [false, false, false];
  protected hintY = 345;
  private get travel() { return clamp(this.motion / impact); }
  private get tumble() { return clamp((this.motion - impact) / .83); }
  private get laneX() { return (this.selected - 1) * 3.45; }
  play(i: number) {
    if (this.down[i]) this.selected = this.down[1] ? this.down.indexOf(false) : 1;
    AudioSys.sfx('roll');
  }
  protected advance(previous: number) {
    if (previous < impact && this.motion >= impact) AudioSys.sfx('pins');
  }
  protected next() {
    this.down[this.selected] = true;
    if (this.count % 3 === 0) {
      this.down.fill(false);
      AudioSys.sfx('bell');
    }
    this.selected = this.down.indexOf(false);
  }
  protected guide() { return this.down[this.selected] ? this.down.indexOf(false) : this.selected; }
  prompt() {
    if (this.busy) return this.travel === 1 ? 'Ka-plonk!' : 'Rrrroll!';
    return this.count === 3 ? 'More pins!' : 'Tap the pins!';
  }
  createScene() {
    const set = new ToyScene(.425, .86, 14), root = set.root, lane = group(root);
    // A little polished maple alley floating between the clouds.
    for (let j = -11; j <= 11; j++) {
      box(lane, ['#ffd178', '#ffda8f', '#ffcb70'][(j + 12) % 3], j * .46, -.17, 1.7, .459, .34, 12);
    }
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 3.45;
      box(lane, cream, x, .012, 1.98, .091, .035, 12.4);
    }
    const xs = [-3.45, 0, 3.45];
    for (const [i, x] of xs.entries()) {
      tube(lane, stripes[i], x, .025, -1.9, 1.52, .07);
      tube(lane, '#fff3cf', x, .068, -1.9, 1.36, .03);
      for (let j = 0; j < 3; j++) {
        badge(lane, stripes[i], x, .022, .61 + j * .99, .206).rotation.x = -Math.PI / 2;
      }
    }
    for (const s of sides) {
      box(lane, '#c34f66', s * 5.32, .063, 1.68, .47, .35, 12.4, true);
      box(lane, pink, s * 5.32, .244, 1.68, .5, .22, 12.4, true);
      for (let i = 0; i < 11; i++) ball(lane, cream, 5.32 * s, .36, 7 - i, .095);
      for (let i = 0; i < 14; i++) {
        ball(lane, i % 2 ? '#ffeaff' : '#fff5ea', s * (6.84 + Math.sin(i * 2.26)), -1.32, i - 7, 1.69, 1.41, 2.2, true);
      }
    }
    for (const [i, color] of [pink, '#ff9940', gold, mint, '#52abf6', '#b37ee5'].entries()) {
      hoop(lane, color, 0, -3.59, -9 - .56 * i, 7.42 - i * .62);
    }
    for (let i = -12; i <= 12; i++) {
      ball(lane, '#fff7f4', 1.34 * i, -.76, -6.7 + .7 * Math.sin(i), 1.61, 1.21 + .32 * Math.cos(2 * i), 1.6, true);
    }
    batch(lane, true);
    const pins = xs.flatMap((x, i) => [-1, 0, 1].map(j => ({
      body: pin(root, stripes[i]), shade: shadow(root, x + j * .698, j ? -2.28 : -1.24, 1.36, 1.37, .09),
      i, j, x: x + j * .698, z: j ? -2.28 : -1.24,
    })));
    const toy = bowlingBall(root), shade = shadow(root, 0, 0, 1.88, 1.73, .095), burst = sparkles(root);
    set.animate = t => {
      const p = this.travel, fly = this.tumble;
      const x = this.laneX * p, z = 2.74 - 3.2 * p - fly * 3;
      const size = clamp(1 - fly * 1.6);
      toy.position.set(x, .73 + .14 * Math.sin(p * Math.PI) + .67 * Math.sin(fly * Math.PI), z);
      toy.rotation.set(-.27 - p * 5.1 - fly * 4, -.18, -.28 + Math.sin(t * 2) * .12 - x * 1.38);
      toy.scale.setScalar(size); shade.position.set(x, .1, z); shade.visible = size > .25;
      for (const { body, shade, i, j, x, z } of pins) {
        const fall = i === this.selected ? clamp((fly - Math.abs(j) * .13) * 1.18) : 0;
        const extra = !j && this.count - Number(this.busy) >= 3 ? .17 : 0;
        body.visible = !this.down[i] && fall < 1;
        shade.visible = body.visible && fall < .38;
        const bounce = Math.sin(Math.PI * fall);
        body.scale.setScalar((1 + extra) * clamp((1 - fall) * 2.67));
        body.position.set(x + j * 1.66 * fall, .09 + bounce * (j ? 1.38 : 1.87), z - 1.58 * fall);
        body.rotation.set(-.11 - fall * 3.3, -.044 * x, .042 * Math.sin(t * 3 + i + j) - j * fall * 4);
      }
      burst(this.laneX, 1.23, -.56, fly);
    };
    return set;
  }
  drawFlat(g: Ctx) {
    flatBackground(g, '#8fdbff', '#ffda8a');
    centers.forEach((x, i) => {
      oval(g, x, 389, 155, 59, stripes[i]);
      if (this.down[i]) return;
      const fall = i === this.selected ? this.tumble : 0;
      if (fall === 1) return;
      for (const j of [-1, 1, 0]) {
        g.save(); g.translate(x + j * (78 + 90 * fall), 328 - Math.abs(j) * 29 - 130 * Math.sin(Math.PI * fall));
        g.rotate((j || 1) * fall * 5); flatPin(g, 0, 0, stripes[i]); g.restore();
      }
    });
    const x = 624 + (this.selected - 1) * this.travel * 370, y = 555 - this.travel * 149;
    oval(g, x, y, 63, 63, '#438cff'); star(g, x, y, 31);
  }
}
