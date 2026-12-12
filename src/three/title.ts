import * as T from 'three';
import { Doll, pet } from './characters';
import { blossoms, bush, cottage, fence, flags, flowers, tree } from './garden';
import { ball, batch, bud, canvasTexture, cream, dynamic, ground, group, mint, pink, random, shadow, sides, TAU } from './shapes';

export function butterfly(parent: T.Group, c: string) {
  const root = group(parent);
  const wings = sides.map(s => {
    const wing = group(root);
    ball(wing, c, s * .08, 0, -.041, .1, .024, .088).rotation.y = s * .43;
    ball(wing, c, s * .053, 0, .062, .063, .02, .076);
    bud(wing, cream, s * .125, .022, -.057, .025);
    return { wing, s };
  });
  bud(root, '#803f3e', 0, 0, 0, .018, .022, .091);
  dynamic(root);
  return { root, flap: (t: number) => { for (const { wing, s } of wings) wing.rotation.z = s * (.64 + .61 * Math.sin(t * 12)); } };
}

/** A close, low-angle shot in Starry's garden. It uses the same models
    and lighting as the walkable town, without advancing the simulation. */
export function gardenScene(parent: T.Group) {
  const rand = random(887);
  const garden = group(parent);
  const lawn = canvasTexture(1024, 1024, g => {
    g.fillStyle = '#93d346'; g.fillRect(0, 0, 1024, 1024);
    g.beginPath(); g.moveTo(725, 0); g.bezierCurveTo(728, 753, 420, 523, 636, 1080);
    g.lineWidth = 112; g.strokeStyle = '#ffd688'; g.stroke();
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = rand() > .5 ? '#fea42b3b' : '#ffffa936';
      g.beginPath(); g.ellipse(rand() * 1024, rand() * 1024, rand() * 10, rand() * 5, 0, 0, TAU); g.fill();
    }
  });
  ground(parent, lawn, 0, -4, 20, 20);
  // Rolling hills and soft clumps of cloud at different depths.
  for (let i = 0; i < 12; i++) {
    ball(garden, i % 2 ? '#52bba2' : '#82c589', -20 + i * 3.4, -1, -16 - rand() * 8, 4.6, 2.4 + rand() * 1.42, 4.8);
  }
  for (let i = 0; i < 8; i++) {
    const cloud = group(garden, -13 + i * 3.96, 3 + rand() * 2.27, -13 - rand() * 4);
    for (let j = -2; j <= 2; j++) ball(cloud, '#fffdf4', j * .59, 0, .23, .891, .47 + rand() * (1.2 - .5 * Math.abs(j)), .884);
  }
  const house = group(garden, 4.494, 0, -6.72);
  house.rotation.y = -.38; house.scale.setScalar(.79);
  cottage(house, 7, 4, '<', 'H');
  flags(group(house, 0, 2.425, .736), 6.64);
  for (let i = 0; i < 10; i++) tree(garden, -11 + 1.39 * i, -10 - rand() * 2, .597 + rand() * .4, rand());
  tree(garden, -4.147, -2.879, 1.175, .94);
  tree(garden, 5.371, -1.611, 1.44, .47);
  for (let i = -8; i <= 9; i++) {
    if (i > 1 && i < 4) continue;
    fence(garden, i, -3.19, false, true);
    bush(garden, i, .369, -4.15, .62 + rand() * .47);
  }
  for (let i = -18; i <= 18; i++) {
    const x = .36 * i;
    if (x < 1 || x > 3.46) {
      bush(garden, x, .069, -1.776 - .61 * rand(), .214 + rand() * .367, i % 2 ? '#63bd32' : '#48ae42');
      flowers(garden, x, -1.27 - rand() * .487, blossoms[Math.floor(rand() * 5)], .7 + rand() * 1.31, -.214);
    }
  }
  for (let i = 0; i < 258; i++) {
    const x = rand() * 9 - 4.5, z = rand() * 3.6 - 1.48;
    if ((x > .154 && x < 2.789 && z < 1.29) || (z < .78 && x < 0)) continue;
    const size = .63 + rand() * .98;
    if (i % 5 === 0) flowers(garden, x, z, blossoms[i % 3], size, -.357);
    else bud(garden, i % 2 ? '#77c931' : '#aedc44', x, 0, z, .06 * size, .108 * size, .048 * size).rotation.z = rand() * 1.7 - .85;
  }
  batch(garden, true);
  const doll = new Doll('starry', true);
  doll.root.position.set(1.018, -.021, .014); doll.root.scale.setScalar(1.575);
  doll.root.rotation.y = -.29; parent.add(doll.root);
  shadow(parent, 1.018, .052, 1.75, 1.622);
  const bunny = group(parent, 2.213, 0, .393);
  pet(bunny, 'bunny'); batch(bunny, true); bunny.rotation.y = -.548; bunny.scale.setScalar(1.332);
  shadow(parent, 2.208, .356, 1.018, .873);
  const bugs = [butterfly(parent, pink), butterfly(parent, '#ffd52c'), butterfly(parent, mint)];
  const petals = Array.from({ length: 32 }, (_, i) => {
    const m = bud(parent, i % 2 ? '#ffb7cf' : '#fffbd4', rand() * 11 - 5, 0, rand() * 6 - 4, .034, .017, .045);
    m.castShadow = false;
    return { m, offset: rand() * 5, x: m.position.x };
  });
  return (t: number) => {
    doll.pose(t, 0, true);
    bunny.position.y = Math.max(0, Math.sin(t * 2.35) - .744) * .693;
    bunny.rotation.z = Math.sin(t * 2.2) * .065;
    for (const [i, b] of bugs.entries()) {
      b.root.position.set([-.17, 2.474, -2.671][i] + .202 * Math.sin(t * 1.334 + i),
        [1.514, 1.488, 1.163][i] + .16 * Math.sin(t * 2.158 + i), .25 + .28 * Math.sin(t + i));
      b.root.rotation.set(.391, Math.sin(t * 1.52 + i), .33);
      b.flap(t + i);
    }
    for (const { m, x, offset } of petals) {
      m.position.y = 4.816 - (t * .321 + offset) % 5;
      m.position.x = x + .756 * Math.sin(t + offset);
      m.rotation.set(t * 2 + offset, t, offset);
    }
  };
}

type Ctx = CanvasRenderingContext2D;
function circle(g: Ctx, x: number, y: number, r: number, fill: string) {
  g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
function sparkle(g: Ctx, x: number, y: number, r: number, fill: string) {
  g.beginPath(); g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y - 2, x + r * .76, y); g.quadraticCurveTo(x, y + 2, x, y + r);
  g.quadraticCurveTo(x, y + 2, x - r * .76, y); g.quadraticCurveTo(x, y - 2, x, y - r);
  g.fillStyle = fill; g.fill();
}
const plum = '#682e60';
function shootingStar(g: Ctx) {
  const rainbow = ['#fffbe6', '#ff7074', '#ffd43e', '#67d99c', '#6ccded', '#fffbe6'];
  rainbow.forEach((color, i) => {
    g.strokeStyle = color; g.lineWidth = 14; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-286, 131); g.bezierCurveTo(-197, -90 + i * 21, -37, -25 + i * 10, 0, 12 + i * 4); g.stroke();
  });
  g.rotate(.212);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 38 : 64, a = i * Math.PI / 5;
    g.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
  }
  g.closePath(); g.lineJoin = 'round';
  for (const [color, w] of [[plum, 35], ['#fff9db', 26], ['#ffb320', 15]] as const) {
    g.strokeStyle = color; g.lineWidth = w; g.stroke();
  }
  g.fillStyle = '#ffdf4c'; g.fill();
  for (const s of sides) {
    g.fillStyle = plum; g.beginPath(); g.ellipse(17 * s, 0, 4.3, 7, 0, 0, TAU); g.fill();
    circle(g, 26 * s, 10, 5, '#ff9480');
  }
  g.strokeStyle = plum; g.lineWidth = 3.5; g.beginPath(); g.arc(0, 5, 7.3, .25, Math.PI - .25); g.stroke();
  sparkle(g, -12, -27, 10, '#fffbe9');
}

/** The outline is painted for the entire line before filling individual
    letters, so the logo reads as one cut-out even on a busy backdrop. */
function lettering(g: Ctx, label: string, x: number, y: number, size: number, top: string, bottom: string) {
  g.save(); g.translate(x, y); g.rotate(-.064); g.lineJoin = 'round';
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `${size}px Lilita, sans-serif`;
  const widths = [...label].map(c => g.measureText(c).width - size * .023);
  const w = widths.reduce((a, b) => a + b);
  const gradient = g.createLinearGradient(0, -size * .651, 0, 0);
  gradient.addColorStop(0, top); gradient.addColorStop(1, bottom);
  for (const [fill, stroke, dy] of [[plum, 33, 11], [plum, 34, 0], ['#fff8da', 25, 0], [bottom, 5, 3], [gradient, 0, 0]] as const) {
    let left = -w / 2;
    [...label].forEach((letter, i) => {
      const mid = left + widths[i] / 2, a = mid / w;
      g.save(); g.translate(mid, dy + 89 * a * a); g.rotate(.31 * a + Math.sin(i * 4) * .037);
      if (stroke) {
        g.lineWidth = stroke * Math.min(1, size / 120); g.strokeStyle = fill; g.strokeText(letter, 0, 0);
      } else { g.fillStyle = fill; g.fillText(letter, 0, 0); }
      left += widths[i]; g.restore();
    });
  }
  g.restore();
}
const center = 337;
const optionY = (hasSave: boolean, i: number) => hasSave ? 517 + i * 96 : 551;
export function titlePick(x: number, y: number, hasSave: boolean) {
  if (Math.abs(x - center) > 143) return -1;
  return [0, ...(hasSave ? [1] : [])].find(i => Math.abs(y - optionY(hasSave, i)) < 46) ?? -1;
}
export function titleArt(g: Ctx, t: number, hasSave: boolean, sel: number) {
  g.save();
  g.translate(0, Math.sin(t * 1.81) * 4);
  g.save(); g.translate(419, 156); shootingStar(g); g.restore();
  lettering(g, 'Starry', center, 308, 184, '#ff92aa', '#f23971');
  lettering(g, 'Little Days', center, 413, 95, '#fff285', '#ffad29');
  for (const [i, [x, y, r]] of [[135, 183, 24], [180, 132, 13], [526, 139, 22], [579, 368, 16], [87, 400, 23], [494, 473, 10]].entries()) {
    const rad = r * (1 + .19 * Math.sin(t * 3 + i));
    sparkle(g, x, y, rad + 5, 'white'); sparkle(g, x, y, rad, '#ffd337');
  }
  g.restore();
  const opts = hasSave ? ['Continue', 'New Game'] : ['Play'];
  opts.forEach((label, i) => {
    const y = optionY(hasSave, i), active = sel === i;
    g.save(); g.translate(center, y); if (!active) g.scale(.856, .856);
    const face = g.createLinearGradient(0, -28, 0, 35);
    face.addColorStop(0, active ? '#52e8c3' : '#fffbea'); face.addColorStop(1, active ? '#0bbb9d' : '#ffe5bd');
    for (const [fill, offset, r] of [['#54275873', 9, 48], ['#fffbed', 2, 48], [active ? '#087f83' : '#c38169', 2, 42], [face, -3, 39]] as const) {
      g.beginPath(); g.roundRect(-95 - r, offset - r, 190 + r * 2, r * 2, r); g.fillStyle = fill; g.fill();
    }
    g.fillStyle = g.strokeStyle = active ? 'white' : plum; g.lineJoin = 'round'; g.lineWidth = 7;
    const x = hasSave ? -96 : -72;
    g.beginPath(); g.moveTo(x, -16); g.lineTo(x + 20, -3); g.lineTo(x, 10); g.closePath(); g.stroke(); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${hasSave ? 39 : 49}px Lilita, sans-serif`;
    if (active) { g.strokeStyle = '#138e89'; g.lineWidth = 4; g.strokeText(label, 19, 1); }
    g.fillText(label, 19, -1);
    circle(g, -111, -22, 5, '#ffffffa3'); g.restore();
  });
}
