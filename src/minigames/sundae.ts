import type { Group } from 'three';
import { AudioSys } from '../audio';
import { badge, ball, batch, box, cream, gold, group, mint, pink, rod, shadow, sides, TAU, tube } from '../three/shapes';
import { awning, smile, sparkles, ToyScene } from '../three/toys';
import type { Ctx } from './shared';
import { centers, clamp, flatBackground, oval, star, ToyGame } from './toy';

const flavors = ['#ff85aa', '#5ce1b7', '#a45737'];
const names = ['Berry!', 'Mint!', 'Chocolate!', 'Cherries!', 'A cookie star!', 'Stripy wafers!'];
const scoopY = (i: number) => 1.14 + i * .57 + (i === 4 ? .23 : 0);
const landAt = .66;

function cup(g: Group) {
  tube(g, '#cc6937', 0, .426, 0, .54, .837, 1.45);
  tube(g, '#f4a848', 0, .49, 0, .583, .736, 1.37);
  for (let j = 0; j < 21; j++) {
    const a = j / 21 * TAU;
    for (const s of sides) rod(g, '#ffca6a', .6 * Math.sin(a), .17, .6 * Math.cos(a),
      .79 * Math.sin(a + .51 * s), .798, .79 * Math.cos(a + .51 * s), .029);
  }
  tube(g, '#ffce76', 0, .821, 0, .835, .139);
  badge(g, pink, 0, .48, .749, .33);
  badge(g, '#fff071', 0, .48, .807, .226);
}
function treat(g: Group, kind: number) {
  if (kind < 3) {
    const paint = flavors[kind];
    ball(g, paint, 0, .029, 0, .766, .589, .766, true);
    for (let j = 0; j < 11; j++) {
      const a = TAU * j / 11;
      ball(g, paint, .646 * Math.cos(a), -.135, .646 * Math.sin(a), .172, .151, .172);
    }
    for (let j = 0; j < 22; j++) {
      const a = j * 2.4, r = .281 + .4 * (j % 4) / 3;
      const color = kind === 1 ? '#753e35' : [cream, gold, mint, '#f33764'][j % 4];
      const dot = ball(g, color, r * Math.sin(a), .027 + .59 * Math.sqrt(1 - r * r / .586), r * Math.cos(a), .038, .036, .083);
      dot.rotation.set(.32 * Math.sin(a), j * 1.15, .3);
    }
  } else if (kind === 3) {
    for (const s of sides) {
      ball(g, '#f6234c', .236 * s, -.091, 0, .316, .307, .32, true);
      ball(g, '#ffb9ae', .236 * s - .119, .025, .252, .062, .078, .038);
      rod(g, '#7d593c', .236 * s, .082, 0, 0, .526, 0, .029);
    }
    ball(g, '#59ba46', .24, .485, 0, .283, .109, .097).rotation.z = -.241;
  } else if (kind === 4) {
    badge(g, '#bc6137', 0, .061, 0, .621);
    badge(g, '#ffe343', 0, .061, .092, .55);
    smile(g, 0, .06, .183, .305);
  } else {
    for (const s of sides) {
      const stick = group(g, .207 * s, .039, 0);
      stick.rotation.z = -.436 * s;
      tube(stick, cream, 0, 0, 0, .145, 1.161);
      for (let j = -2; j <= 2; j++) tube(stick, s === 1 ? '#ef4280' : '#8d4932', 0, j * .213, 0, .15, .108).rotation.z = .342;
      tube(stick, '#965535', 0, .58, 0, .105, .012);
    }
  }
}
export function sundae(g: Group) {
  cup(g);
  [2, 1, 0, 3].forEach((kind, i) => treat(group(g, 0, scoopY(i) + (i === 3 ? .215 : 0), 0), kind));
  return batch(g, true);
}
export function flatScoop(g: Ctx, kind: number, x: number, y: number) {
  if (kind < 3) {
    oval(g, x, y, 89, 55, flavors[kind]);
    for (let i = -2; i <= 2; i++) oval(g, x + i * 30, y - 23 + Math.abs(i) * 6, 7, 6, i % 2 ? gold : cream);
  } else if (kind === 3) {
    for (const s of sides) {
      g.save(); g.translate(x, y - 49); g.rotate(-s * .43); g.fillStyle = '#87452c'; g.fillRect(-4, 0, 8, 58); g.restore();
      oval(g, x + s * 23, y + 9, 29, 29, '#e63753');
    }
  } else if (kind === 4) star(g, x, y, 57);
  else for (const s of sides) {
    g.save(); g.translate(x + s * 22, y); g.rotate(s * -.37); g.fillStyle = cream; g.fillRect(-16, -50, 32, 100);
    for (let j = -2; j <= 2; j++) { g.fillStyle = s === 1 ? pink : '#8d4932'; g.fillRect(-16, 20 * j - 6, 32, 12); }
    g.restore();
  }
}

export class SundaeMinigame extends ToyGame {
  static readonly label = 'Sundae Stack';
  readonly name = SundaeMinigame.label;
  readonly celebration = 'Yum, yum!';
  readonly total = 5;
  readonly duration = 1.03;
  readonly scoops: number[] = [];
  protected hintY = 539;
  protected minY = 365;
  private get topping() { return this.count - Number(this.busy) === 4; }
  private get travel() { return this.busy ? clamp(this.motion / landAt) : 1; }
  play(i: number) {
    this.scoops.push(this.count === 4 ? i + 3 : i);
    AudioSys.sfx('scoop');
  }
  protected next() { this.selected = (this.selected + 1) % 3; }
  protected advance(previous: number) {
    if (previous < landAt && this.motion >= landAt) AudioSys.sfx('note', ['C5', 'E5', 'G5', 'A5', 'C6'][this.count - 1]);
  }
  prompt() {
    if (this.busy) return names[this.scoops[this.count - 1]];
    return this.topping ? 'Pick a topping!' : 'Pick a scoop!';
  }
  createScene() {
    const set = new ToyScene(.245, 1.23), root = set.root, shop = group(root);
    for (let i = -16; i <= 16; i++) {
      box(shop, i % 2 ? '#ffcfcc' : '#ffdcd6', i, 3, -6, 1, 12, .2);
    }
    awning(shop, -5, 4.12, pink);
    for (const s of sides) {
      const x = s * 5.09;
      box(shop, '#b35358', x, 1.04, -5.05, 4.82, .31, 1.2, true);
      box(shop, cream, x, 1.21, -5.05, 5.02, .154, 1.26, true);
      for (let j = -1; j <= 1; j++) {
        const jar = group(shop, x + j * 1.41, 1.32, -5.05);
        tube(jar, cream, 0, .61, 0, .534, 1.21);
        tube(jar, [pink, mint, '#a979e6'][j + 1], 0, 1.22, 0, .586, .168);
        ball(jar, gold, 0, 1.41, 0, .14);
        badge(jar, [pink, mint, '#a979e6'][j + 1], 0, .64, .56, .356);
      }
    }
    for (let i = -9; i <= 9; i++) {
      for (let j = -5; j <= 8; j++) {
        box(shop, (i + j) % 2 ? '#fff3d7' : '#ffe7bc', i * 1.13, -.125, j * 1.13, 1.13, .24, 1.13);
      }
    }
    batch(shop, true);
    const tray = group(root, 0, 0, -1.46), dish = group(tray);
    shadow(tray, 0, 0, 4.5, 3.6);
    tube(dish, '#1a9d9e', 0, .05, 0, 1.52, .083);
    tube(dish, '#77e4d2', 0, .131, 0, 1.57, .122);
    tube(dish, cream, 0, .195, 0, 1.351, .04);
    cup(group(dish, 0, .21)); batch(dish, true);
    shadow(tray, 0, 0, 2.3, 2.23, .23);
    const choices = centers.map((x, i) => {
      const tub = group(root, (x - 624) / 124, 0, 3.59);
      shadow(tub, 0, 0, 3.39, 2.82);
      const bowl = group(tub);
      tube(bowl, [pink, mint, '#b184fa'][i], 0, .341, 0, .687, .668, 1.4);
      tube(bowl, cream, 0, .671, 0, 1, .127);
      smile(bowl, 0, .392, .866, .561); batch(bowl, true);
      const items = [i, i + 3].map(k => {
        const item = group(tub, 0, 1.14);
        treat(item, k); return batch(item, true);
      });
      return { tub, items };
    });
    const stack: Group[] = [], burst = sparkles(root);
    set.animate = t => {
      const finish = clamp(this.rt * 1.5);
      // Bring the finished sundae forward without hiding the topping
      // behind the result stars or the cup behind the finish button.
      tray.position.z = -1.46 + finish * 3.02;
      tray.scale.setScalar(1 - .155 * finish);
      for (const [i, { tub, items }] of choices.entries()) {
        tub.position.y = -finish * 2.2;
        items.forEach((item, j) => {
          item.visible = j === Number(this.topping);
          item.position.y = (this.topping ? 1.266 : 1.053) + .053 * Math.sin(t * 3.8 + i);
          item.rotation.z = .075 * Math.sin(t * 3 + i);
        });
      }
      this.scoops.forEach((kind, i) => {
        if (!stack[i]) {
          const scoop = group(tray); treat(scoop, kind); stack.push(batch(scoop, true));
        }
        const item = stack[i], p = i === this.count - 1 ? this.travel : 1;
        const sway = .014 * i * Math.sin(t * 2.45 + i * .33);
        const squash = i === this.count - 1 ? .16 * Math.sin(clamp((this.motion - landAt) * 4) * Math.PI) : 0;
        item.position.set((this.selected - 1) * 2.98 * (1 - p) + sway, 1.09 * (1 - p) + (scoopY(i) + .21) * p + 1.29 * Math.sin(p * Math.PI), 5.05 * (1 - p));
        item.rotation.z = sway + (1 - this.selected) * .63 * Math.sin(p * Math.PI);
        item.scale.set(1 + squash, 1 - squash, 1);
      });
      burst(0, scoopY(this.count - 1), tray.position.z, (this.motion - landAt) / .36);
    };
    return set;
  }
  drawFlat(g: Ctx) {
    flatBackground(g, '#ffd5e3', '#ffeacc');
    oval(g, 624, 445, 150, 33, mint); oval(g, 624, 409, 84, 52, '#ffb45e');
    this.scoops.forEach((kind, i) => {
      const p = i === this.count - 1 ? this.travel : 1;
      flatScoop(g, kind, 624 + (this.selected - 1) * 370 * (1 - p), 516 * (1 - p) + (348 - 57 * i + clamp(this.rt) * 60) * p - 113 * Math.sin(p * Math.PI));
    });
    if (this.phase !== 'result') centers.forEach((x, i) => {
      oval(g, x, 557, 137, 51, [pink, mint, '#ad79e6'][i]); flatScoop(g, i + (this.topping ? 3 : 0), x, 499);
    });
  }
}
