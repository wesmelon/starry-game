import * as T from 'three';
import { pet } from './characters';
import { bloom, tree } from './garden';
import { parasol } from './props';
import { badge, ball, batch, box, cream, gold, hoop, mint, pink, rod, sides, tube, wood } from './shapes';
import { smile } from './toys';

const blue = '#49afe7', brown = '#713b32', yellow = '#ffdb39';
const rainbow = ['#f4476d', '#ff882b', yellow, '#7cc653', mint, blue, '#a27adc'];
export function apple(g: T.Group, color: string) {
  for (const s of sides) ball(g, color, .148 * s, 0, 0, .51, .609, .559, true).rotation.z = -s * .179;
  rod(g, '#82472d', 0, .405, 0, .079, .879, .016, .048);
  ball(g, '#30934f', .307, .748, 0, .324, .135, .104, true).rotation.z = .398;
  ball(g, '#fff5c8', -.34, .251, .474, .064, .131, .037, true).rotation.z = -.434;
}

/** The word, initial and object travel together. Each model is built
    only when its wagon is needed, never all 26 at once. */
const cargo = {
  apple: g => apple(g, '#f13d38'),
  ball(g) {
    ball(g, blue, 0, 0, 0, .7, .7, .7, true);
    for (const s of sides) hoop(g, cream, 0, s * .27, 0, .619).rotation.x = Math.PI / 2;
    badge(g, gold, 0, 0, .703, .253);
  },
  cat: g => pet(g, 'cat'),
  duck: g => pet(g, 'duck'),
  egg(g) {
    ball(g, '#fff5dc', 0, 0, 0, .68, .906, .68, true);
    smile(g, 0, -.095, .669, .64);
  },
  flower(g) {
    rod(g, '#479a3d', 0, 0, 0, 0, 1, 0, .037);
    for (const s of sides) ball(g, '#7bcf42', .173 * s, .21, 0, .225, .091, .095).rotation.z = s * .56;
    bloom(g, 0, .95, 0, pink, .69, -.19);
  },
  gift(g) {
    box(g, pink, 0, 0, 0, 1.4, 1.14, 1.05, true);
    box(g, '#ee427e', 0, .432, 0, 1.47, .319, 1.12, true);
    box(g, yellow, 0, .019, 0, .211, 1.19, 1.14);
    for (const s of sides) hoop(g, yellow, .196 * s, .751, 0, .209).rotation.z = s * .46;
  },
  hat(g) {
    tube(g, gold, 0, .1, 0, 1, .13); tube(g, '#ffd574', 0, .453, 0, .668, .671, .832);
    tube(g, pink, 0, .307, 0, .661, .172); bloom(g, .33, .347, .62, pink, .238, -.19);
  },
  'ice cream'(g) {
    tube(g, '#efa24d', 0, .45, 0, .057, 1, 7.2);
    ball(g, pink, 0, 1.116, 0, .55, .524, .55, true);
    ball(g, '#f6314d', 0, 1.672, 0, .122);
    smile(g, 0, 1.141, .54, .453);
  },
  jam(g) {
    tube(g, '#d7295d', 0, .509, 0, .539, 1.03); tube(g, cream, 0, .54, 0, .554, .546);
    tube(g, pink, 0, 1.079, 0, .594, .177); ball(g, '#ed3240', 0, .508, .561, .152);
    ball(g, '#72b43b', .082, .682, .551, .129, .061, .088);
  },
  kite(g) {
    box(g, blue, 0, 1, 0, 1.05, 1.05, .092, true).rotation.z = .785;
    for (const s of sides) rod(g, cream, 0, 1, .054, .685 * s, 1, .054, .026);
    rod(g, cream, 0, 1.68, .054, 0, .324, .054, .024);
    rod(g, brown, 0, .297, 0, -.22, -.384, 0, .017);
    for (const s of sides) ball(g, pink, -.119 + .109 * s, -.063, 0, .132, .095, .046);
  },
  lemon(g) {
    ball(g, yellow, 0, 0, 0, .762, .524, .524, true);
    for (const s of sides) ball(g, yellow, s * .732, 0, 0, .091);
    ball(g, '#67b630', -.43, .417, 0, .33, .109, .126).rotation.z = -.3;
    smile(g, 0, 0, .529, .55);
  },
  moon(g) {
    ball(g, '#ffe27a', 0, 0, 0, .7, .7, .7, true);
    for (const x of [-.41, .34, -.13]) ball(g, gold, x, .519 - Math.abs(x) * .27, .451, .128, .124, .116);
    smile(g, 0, -.07, .69, .596);
  },
  nest(g) {
    for (let j = 0; j < 3; j++) tube(g, j % 2 ? wood : '#d09552', 0, j * .142, 0, .58 + .081 * j, .151, 1.17);
    for (let j = -1; j <= 1; j++) ball(g, '#a5e9fa', .429 * j, .535, 0, .2, .293, .2).rotation.z = -.26 * j;
  },
  orange(g) {
    ball(g, '#ff9222', 0, 0, 0, .668, .639, .668, true);
    ball(g, '#529f3c', .171, .675, 0, .294, .119, .122).rotation.z = .366;
    smile(g, 0, 0, .659, .583);
  },
  pig: g => pet(g, 'pig'),
  quilt(g) {
    box(g, cream, 0, 0, 0, 1.62, 1.62, .113, true);
    for (let j = 0; j < 9; j++) box(g, rainbow[j % 7], (j % 3 - 1) * .489, (Math.floor(j / 3) - 1) * .489, .092, .466, .466, .085, true);
    badge(g, cream, 0, 0, .154, .203);
  },
  rabbit: g => pet(g, 'bunny'),
  star(g) { badge(g, yellow, 0, 0, 0, .943); smile(g, 0, 0, .144, .48); },
  tree: g => tree(g, 0, 0, 1, .644, true),
  umbrella: g => parasol(g, 1.36, pink),
  vase(g) {
    ball(g, blue, 0, .569, 0, .587, .607, .587, true);
    tube(g, blue, 0, 1.018, 0, .347, .619, .79); tube(g, gold, 0, 1.315, 0, .32, .094);
    bloom(g, 0, .578, .598, cream, .258, -.07);
  },
  whale(g) {
    ball(g, blue, 0, 0, 0, .768, .52, .495, true);
    ball(g, cream, -.053, -.289, .081, .623, .262, .397);
    for (const s of sides) ball(g, blue, .736 + s * .121, .351, 0, .257, .124, .089).rotation.z = .742 * s;
    ball(g, brown, -.384, .06, .443, .055); ball(g, '#7ee6ff', -.16, .709, 0, .079, .155, .083);
  },
  xylophone(g) {
    for (const s of sides) box(g, brown, 0, .225 * s, 0, 1.81, .072, .118);
    rainbow.forEach((c, i) => {
      box(g, c, (i - 3) * .239, 0, .095, .214, 1.308 - .112 * i, .142, true);
      for (const s of sides) ball(g, cream, (i - 3) * .239, .225 * s, .173, .032);
    });
  },
  'yo-yo'(g) {
    rod(g, brown, 0, .172, -.12, .34, 1.302, -.12, .025); hoop(g, brown, .384, 1.447, -.12, .144);
    for (const s of sides) ball(g, s === 1 ? pink : mint, 0, 0, .161 * s, .611, .611, .152, true);
    badge(g, yellow, 0, 0, .317, .296);
  },
  zebra(g) {
    ball(g, cream, 0, 0, 0, .61, .69, .429, true);
    ball(g, '#65526c', 0, -.333, .352, .489, .331, .319, true);
    for (const s of sides) {
      ball(g, plum, s * .211, .141, .402, .052, .082, .046);
      ball(g, plum, s * .15, -.299, .651, .046);
      ball(g, cream, s * .493, .585, 0, .117, .228, .117).rotation.z = -s * .544;
      for (let j = 0; j < 3; j++) ball(g, plum, s * .454, .38 - j * .212, .24, .176, .048, .103).rotation.z = s * .431;
    }
    for (let j = -1; j <= 1; j++) ball(g, plum, .122 * j, .63, .115, .081, .214, .123);
  },
} satisfies Record<string, (g: T.Group) => void>;
const plum = '#41334b';
export type CargoWord = keyof typeof cargo;
export const alphabet = Object.keys(cargo) as CargoWord[];
export function cargoModel(word: CargoWord) {
  const model = new T.Group(); cargo[word](model);
  const bounds = new T.Box3().setFromObject(model);
  const size = bounds.getSize(new T.Vector3());
  const pivot = new T.Group(); pivot.add(model);
  model.position.set(-.5 * (bounds.max.x + bounds.min.x), -bounds.min.y, -.5 * (bounds.max.z + bounds.min.z));
  pivot.scale.setScalar(Math.min(2.23 / size.x, 1.79 / size.y, 1.83 / size.z));
  return batch(pivot, true);
}
