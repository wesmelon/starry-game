import { SpriteLib } from '../sprites';
import type { CargoWord } from '../three/alphabet';
import { cream, gold, mint, pink, sides, wood } from '../three/shapes';
import type { Ctx } from './shared';
import { oval, paper, plum, star } from './toy';

// The wagon needs a picture even when neither WebGL nor speech is
// available. Reuse the classic sticker book and animal sprites where possible.
const blue = '#3d8bd9', green = '#4ba34d', red = '#e9496d';
const rainbow = [red, '#fb8834', gold, green, mint, blue, '#9c67cb'];
const sticker = (id: string) => (g: Ctx) => g.drawImage(SpriteLib.icon(id), -88, -88, 176, 176);
const animal = (id: string) => (g: Ctx) => g.drawImage(SpriteLib.animal(id, 'right'), -76, -68, 152, 136);
function bar(g: Ctx, color: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = color; g.fillRect(x - w / 2, y - h / 2, w, h);
}
const pictures: Record<CargoWord, (g: Ctx) => void> = {
  apple: sticker('apple'), ball: sticker('ball'), cat: animal('cat'), duck: sticker('duck'),
  egg: g => oval(g, 0, 0, 51, 69, paper),
  flower: sticker('bouquet'),
  gift(g) {
    for (const s of sides) oval(g, s * 24, -51, 23, 18, gold);
    bar(g, pink, 0, 11, 119, 104); bar(g, red, 0, -31, 137, 26); bar(g, gold, 0, 10, 22, 108);
  },
  hat(g) {
    oval(g, 0, 37, 93, 22, gold); bar(g, '#ffdb65', 0, 0, 114, 77);
    oval(g, 0, -36, 57, 20, '#ffdb65'); bar(g, pink, 0, 23, 114, 16);
  },
  'ice cream': sticker('cream'),
  jam(g) {
    bar(g, red, 0, 8, 98, 106); bar(g, pink, 0, -50, 110, 24);
    bar(g, paper, 0, 8, 98, 58); oval(g, 0, 11, 19, 18, red); oval(g, 9, -9, 11, 6, green);
  },
  kite(g) {
    bar(g, wood, 0, 42, 4, 66); bar(g, pink, 0, 59, 38, 11);
    g.translate(0, -18); g.rotate(Math.PI / 4); bar(g, red, 0, 0, 78, 78);
    bar(g, gold, -19, -19, 38, 38); bar(g, gold, 19, 19, 38, 38);
  },
  lemon(g) {
    oval(g, 0, 8, 73, 43, '#ffdc33'); oval(g, -35, -38, 31, 11, green);
  },
  moon: sticker('moon'),
  nest(g) {
    oval(g, 0, 6, 87, 36, wood);
    for (const x of [-46, 0, 46]) oval(g, x, -12, 21, 34, paper);
    oval(g, 0, 32, 83, 32, '#c3854c'); bar(g, wood, 0, 31, 134, 8);
  },
  orange(g) {
    oval(g, 0, 10, 58, 58, '#ff8c27'); oval(g, 18, -49, 27, 13, green);
  },
  pig: animal('pig'),
  quilt(g) {
    bar(g, cream, 0, 0, 145, 145);
    for (let i = 0; i < 9; i++) bar(g, rainbow[i % 7], (i % 3 - 1) * 44, (Math.floor(i / 3) - 1) * 44, 41, 41);
  },
  rabbit: animal('bunny'), star: g => star(g, 0, 0, 69),
  tree(g) {
    bar(g, wood, 0, 25, 25, 92); oval(g, 0, -21, 65, 54, green);
  },
  umbrella(g) {
    bar(g, wood, 0, 18, 9, 105); bar(g, wood, -12, 65, 32, 9);
    g.beginPath(); g.arc(0, 6, 77, Math.PI, 2 * Math.PI); g.fillStyle = pink; g.fill();
    for (const x of [-50, 0, 50]) oval(g, x, 5, 26, 12, red);
  },
  vase(g) {
    oval(g, 0, 20, 55, 50, blue); bar(g, blue, 0, -29, 57, 58);
    bar(g, gold, 0, -58, 66, 13); star(g, 0, 20, 25);
  },
  whale(g) {
    for (const s of sides) oval(g, 64 + s * 17, -10, 23, 13, blue);
    oval(g, -8, 10, 76, 49, blue); oval(g, -41, 7, 7, 7, plum); oval(g, -12, -56, 8, 14, blue);
  },
  xylophone(g) {
    for (const s of sides) bar(g, wood, 0, s * 21, 185, 10);
    rainbow.forEach((c, i) => bar(g, c, (i - 3) * 25, 0, 21, 138 - i * 12));
  },
  'yo-yo'(g) {
    bar(g, wood, 0, -36, 6, 74); oval(g, 0, 19, 54, 54, pink); star(g, 0, 19, 30);
  },
  zebra(g) {
    for (const s of sides) oval(g, s * 45, -50, 15, 24, paper);
    oval(g, 0, 0, 57, 66, paper); oval(g, 0, 32, 46, 35, plum);
    for (const s of sides) {
      oval(g, s * 19, -16, 6, 9, plum); oval(g, s * 16, 32, 5, 8, paper);
      for (const y of [-28, -10, 8]) bar(g, plum, s * 49, y, 23, 8);
    }
    for (const x of [-14, 0, 14]) bar(g, plum, x, -54, 8, 31);
  },
};
export function flatCargo(g: Ctx, word: CargoWord, x: number, y: number) {
  g.save(); g.translate(x, y); pictures[word](g); g.restore();
}
