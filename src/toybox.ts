import { Minigames } from './minigames';
import { engine, flatEngine } from './minigames/abcexpress';
import { duckling, flatDuck } from './minigames/duckcount';
import { flatApple, flatBear, picnicBear } from './minigames/picnicplus';
import { apple } from './three/alphabet';
import { bunny, flatBunny } from './minigames/peekaboo';
import { bowlingBall, flatPin, pin } from './minigames/rainbowroll';
import { flatScoop, sundae } from './minigames/sundae';
import type { Ctx } from './minigames/shared';
import { backButton, berry, centers, flatBackground, keyHint, oval, paper, pill, plum, star, title } from './minigames/toy';
import { badge, ball, batch, box, cream, group, mint, pink, shadow, sides, tube } from './three/shapes';
import { awning, ToyScene } from './three/toys';
import { Touch } from './touch';

export const toys = ['peekaboo', 'rainbowroll', 'sundae', 'duckcount', 'abcexpress', 'picnicplus'];
export const shelfSize = centers.length;
export const shelfStart = (index: number) => index - index % shelfSize;
export const shelfHit = (x: number, y: number) => x > 872 && y < 135;
const colors = [pink, '#42bde6', mint];

/** Same gift and hit area on the title page and under the day clock. */
export function toyButton(onTitle: boolean, classic: boolean, saved: boolean) {
  const x = onTitle ? classic ? 624 : 337 : 113;
  const y = onTitle ? classic ? 607 : saved ? 703 : 665 : 144;
  const w = onTitle ? 251 : 180, h = onTitle ? 71 : 62;
  return {
    hit: (px: number, py: number) => Math.abs(x - px) < w / 2 + 4 && Math.abs(y - py) < h / 2 + 7,
    draw(g: Ctx, active: boolean) {
      g.save();
      if (active) pill(g, x, y, w + 19, h + 19, '#fffdee', plum);
      pill(g, x, y, w, h, '#ffe168', '#dd8628');
      title(g, 'Toy Box', x + (Touch.on() ? 25 : 10), y + 1, onTitle ? 36 : 26);
      if (!Touch.on()) {
        oval(g, x + w / 2 - 25, y, 15, 15, plum);
        title(g, 'P', x + w / 2 - 25, y, 19, paper);
      }
      g.translate(x - w / 2 + (onTitle ? 42 : 34), y); g.rotate(-.15);
      for (const s of sides) oval(g, s * 8, -13, 8, 7, '#e53c71');
      g.fillStyle = '#e64570'; g.fillRect(-16, 0, 32, 18);
      g.fillStyle = '#fa6d99'; g.fillRect(-19, -9, 38, 11);
      g.fillStyle = paper; g.fillRect(-4, -9, 8, 27);
      g.restore();
    },
  };
}

export function toyShelf(selected: () => number) {
  const page = shelfStart(selected());
  const set = new ToyScene(.177, 1.68, 20), root = set.root, shop = group(root);
  box(shop, page ? '#a8e4ee' : '#ffd27f', 0, 2, -3.65, 50, 18, .4);
  box(shop, '#ffe9bd', 0, -.21, 0, 48, .4, 22);
  awning(shop, -3, 4.96, page ? '#46c3c9' : '#ff7093');
  const figures = centers.map((cx, i) => {
    const x = (cx - 624) / 100, color = colors[i];
    for (const j of [0, 1]) {
      const arch = group(shop, x * 1.142, 0, -3.07 + j * .16);
      const r = 2.04 - j * .15, c = j ? ['#fea3b4', '#6accee', '#66d9b6'][i] : cream;
      box(arch, c, 0, 1.04, 0, r * 2, 2.08, .107);
      ball(arch, c, 0, 2.06, 0, r, r, .054, true);
    }
    for (const s of sides) {
      badge(shop, cream, x * 1.142 + s * 1.33, 2.66 + .32 * s, -2.76, s === -1 ? .182 : .129).rotation.z = .25 * s;
    }
    shadow(root, x, 0, 4.35, 4.25);
    tube(shop, color, x, .19, 0, 1.595, .38);
    tube(shop, cream, x, .411, 0, 1.66, .107);
    shadow(root, x, 0, 2.66, 2.46, .476);
    const figure = group(root, x, .47, 0);
    const id = toys[page + i];
    if (id === 'peekaboo') bunny(figure).scale.setScalar(2.88);
    if (id === 'rainbowroll') {
      for (const s of sides) {
        const p = pin(figure, s === 1 ? pink : mint);
        p.position.set(s * .618, .04, -.245); p.rotation.z = -s * .167; p.scale.setScalar(1.295);
      }
      const b = bowlingBall(figure); b.position.set(0, .794, .59); b.scale.setScalar(1.21); b.rotation.x = -.19;
    }
    if (id === 'sundae') sundae(figure).scale.setScalar(.779);
    if (id === 'duckcount') {
      duckling(figure).scale.setScalar(1.45);
      for (const s of sides) duckling(figure).position.set(.923 * s, 0, .68);
    }
    if (id === 'abcexpress') engine(figure).scale.setScalar(.808);
    if (id === 'picnicplus') {
      picnicBear(figure).scale.setScalar(3.45);
      const basket = group(figure);
      for (const s of sides) {
        const fruit = group(basket, .667 * s, .54, .729);
        apple(fruit, s < 0 ? '#f34543' : '#80c92d'); fruit.scale.setScalar(.819);
      }
      batch(basket, true);
    }
    return figure;
  });
  batch(shop, true);
  set.animate = t => figures.forEach((figure, i) => {
    const active = page + i === selected();
    figure.rotation.y = Math.sin(t * 1.78 + i) * (active ? .39 : .18);
    figure.position.y = .47 + (active ? .16 * Math.max(0, Math.sin(t * 3)) : 0);
  });
  return set;
}

export function drawToyBox(g: Ctx, selected: number, in3D: boolean, showHint: boolean) {
  g.save();
  const page = shelfStart(selected);
  if (!in3D && page) {
    flatBackground(g, '#a8e4ee', '#ffefce');
    centers.forEach((x, i) => oval(g, x, 477, 165, 52, colors[i]));
    flatDuck(g, centers[0], 481, 1.52);
    flatEngine(g, 624, 471);
    flatBear(g, centers[2], 336);
    for (const s of sides) flatApple(g, centers[2] + 69 * s, 451, s < 0 ? '#f34543' : '#80c92d');
  } else if (!in3D) {
    flatBackground(g, '#ffdba6', '#ffefce');
    centers.forEach((x, i) => oval(g, x, 477, 165, 52, colors[i]));
    flatBunny(g, centers[0], 346);
    for (const s of sides) flatPin(g, 624 + s * 64, 372, pink);
    oval(g, 624, 425, 67, 67, '#478ef9'); star(g, 624, 425, 32);
    [2, 1, 0, 3].forEach((kind, i) => flatScoop(g, kind, centers[2], 431 - i * 65));
  }
  backButton(g);
  title(g, page ? 'ABC & 123' : 'Toy Box', 624, 96, page ? 76 : 91, berry, true);
  for (const s of sides) star(g, 624 + s * 211, 94, 27);
  pill(g, 1064, 68, 310, 82, '#ffe568', '#e19030');
  title(g, page ? 'Playtime' : 'ABC & 123', 1031, 68, 42);
  oval(g, 1166, 68, 28, 28, plum);
  g.beginPath(); g.moveTo(1160, 55); g.lineTo(1173, 68); g.lineTo(1160, 81);
  g.strokeStyle = paper; g.lineWidth = 7; g.stroke();
  if (!Touch.on()) title(g, '↑ ↓', 1064, 135, 26);
  centers.forEach((x, i) => {
    const active = page + i === selected && !Touch.on();
    pill(g, x, 584, 335, 86);
    pill(g, x, 583, 321, 71, active ? '#ffe253' : paper, active ? '#ff9a25' : '#ffdfb7');
    oval(g, x - 121, 583, 23, 23, colors[i]);
    g.beginPath(); g.moveTo(x - 127, 571); g.lineTo(x - 110, 583); g.lineTo(x - 127, 595); g.fillStyle = paper; g.fill();
    title(g, Minigames.meta(toys[page + i]).label, x + 26, 584, 31);
  });
  if (showHint) {
    if (Touch.on()) title(g, 'Tap a toy!', 624, 695, 40, plum);
    else keyHint(g, 693);
  }
  g.restore();
}
