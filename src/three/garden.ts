import * as T from 'three';
import { badge, ball, box, bud, cream, glazing, gold, group, hoop, mint, pink, rod, sides, TAU, tube, wood } from './shapes';

export const blossoms = ['#fffdf2', '#ff7896', '#ffbb24', '#ffa7ce', '#c197ff'];
export const foliage = ['#479c50', '#83c943', '#69be4c', '#59b956', '#92d347'];
const timber = '#86422e';

export function bloom(g: T.Group, x: number, y: number, z: number, c: string, size: number, tilt = -.9) {
  const flower = group(g, x, y, z);
  flower.scale.setScalar(size);
  flower.rotation.x = tilt;
  for (let i = 0; i < 5; i++) {
    const a = TAU * i / 5;
    bud(flower, c, Math.sin(a) * .53, Math.cos(a) * .53, 0, .389, .51, .26).rotation.z = -a;
  }
  bud(flower, c === blossoms[2] ? '#fc6c25' : '#ffb31d', 0, 0, .24, .38, .38, .25);
}
export function flowers(g: T.Group, x: number, z: number, c: string, size = 1, tilt = -.9) {
  for (const s of sides) {
    bud(g, '#409940', x + .065 * s * size, .095 * size, z, .05 * size, .13 * size, .044 * size).rotation.z = -s * .68;
  }
  bloom(g, x, .224 * size, z, c, .112 * size, tilt);
}
export function bush(g: T.Group, x: number, y: number, z: number, r: number, c = '#57b553') {
  bud(g, c, x, y, z, r, r * .91, r);
  for (const s of sides) bud(g, c, x + s * r * .66, y - .12 * r, z + r * .14, r * .64, r * .66, r * .7);
  for (let i = 0; i < 4; i++) bud(g, '#a6dc48', x + r * (.4 - i * .26), y + r * (.745 - i % 2 * .14), z + r * (.32 + i % 2 * .26), r * .115, r * .052, r * .127);
}
export function tree(g: T.Group, x: number, z: number, size: number, seed: number, apple = false) {
  const t = group(g, x, 0, z);
  t.scale.setScalar(size);
  tube(t, wood, 0, .735, 0, .153, 1.47, .62);
  for (const s of sides) rod(t, wood, 0, .75, 0, .46 * s, 1.36, .076, .082);
  const cherry = !apple && seed > .86;
  const colors = cherry ? ['#ed778e', '#ffacb6', '#ffccd0'] : seed < .41 ? ['#268753', '#3eae5f', '#74c846'] : ['#469742', '#83c436', '#a6d937'];
  ball(t, colors[0], 0, 1.57, 0, .89, .73, .866);
  for (let i = 0; i < 6; i++) {
    const a = TAU * i / 6 + seed;
    bud(t, colors[1], .537 * Math.cos(a), 1.71 + .2 * seed + .12 * Math.sin(a * 4), .537 * Math.sin(a), .54, .57, .537);
    if (apple) ball(t, '#f94536', 1.036 * Math.cos(a), 1.623 + .11 * i, 1.036 * Math.sin(a), .136);
  }
  ball(t, colors[2], 0, 2.235, 0, .736, .636, .732);
  for (let i = 0; i < 6; i++) {
    const a = TAU * i / 6;
    bud(t, cherry ? '#fff2de' : '#bfe356', .624 * Math.cos(a), 2.51, .624 * Math.sin(a), .102, .05, .084);
  }
  bush(t, .14, .159, .071, .377, colors[0]);
}
export function fence(g: T.Group, x: number, z: number, vertical = false, white = false) {
  const f = group(g, x, 0, z);
  if (vertical) f.rotation.y = Math.PI / 2;
  for (const y of [.213, .479]) box(f, white ? '#ffdfb2' : '#bf6d3e', 0, y, 0, 1.018, .116, .097);
  for (const s of sides) {
    box(f, white ? cream : '#de8c4c', .25 * s, .324, .05, .202, .68, .15, true);
    for (const y of [.213, .479]) bud(f, white ? '#de9b62' : '#90442f', .25 * s, y, .13, .019);
  }
}
export function flags(g: T.Group, w: number) {
  for (let i = 0; i < 12; i++) {
    const x = (i / 12 - .5) * w, y = -.35 * Math.sin(i * Math.PI / 12);
    const b = -.35 * Math.sin((i + 1) * Math.PI / 12);
    rod(g, wood, x, y, 0, x + w / 12, b, 0, .012);
    tube(g, [pink, gold, mint, '#bd81ed'][i % 4], x + w / 24, (y + b) / 2 - .123, 0, w / 30, .245, 0).rotation.x = Math.PI;
  }
}
function flowerBox(g: T.Group, x: number) {
  box(g, '#c3603e', x, .656, .183, 1.29, .275, .364, true);
  box(g, '#ef9660', x, .785, .183, 1.345, .085, .404, true);
  for (let i = -3; i <= 3; i++) {
    const xx = x + i * .172, y = .89 + .048 * Math.sin(i * 3.9);
    bud(g, '#489f3d', xx, y, .236, .149);
    bloom(g, xx, y + .049, .38, blossoms[(i + 4) % 3], .117, -.42);
  }
}
const roofs: Record<string, string[]> = {
  '<': ['#7952aa', '#ac79da', '#e05b80'], '1': ['#bc602b', '#f3953b', '#6dccbd'],
  '2': ['#2e71ad', '#52bbe2', '#ffb33b'], '3': ['#c13a41', '#f66251', '#4dad99'],
  '4': ['#b64780', '#f382af', '#8f6ad0'], '5': ['#258581', '#49c9ae', '#f2749a'],
};
/** A roof is built from overlapping courses with a rolled eave. */
function roof(g: T.Group, width: number, depth: number, rise: number, colors: string[]) {
  const slope = Math.atan2(rise, depth / 2), span = Math.hypot(depth / 2, rise);
  for (const s of sides) {
    const plane = group(g, 0, rise / 2, depth * s / 4);
    plane.rotation.x = slope * s;
    box(plane, colors[0], 0, 0, 0, width, .211, span + .13);
    const rows = Math.ceil(span / .463), count = Math.ceil(width / .557);
    for (let i = 0; i < rows; i++) {
      const z = ((i + .5) / rows - .5) * span;
      box(plane, colors[1], 0, .133, z, width, .086, span / rows - .01);
      for (let j = 0; j < count; j++) {
        const x = ((j + .5) / count - .5) * width;
        if (i === (s > 0 ? rows - 1 : 0)) ball(plane, colors[1], x, .105, z + s * .168, width / count * .514, .157, .267);
        else box(plane, colors[0], x, .178, z, .014, .009, span / rows);
      }
    }
    for (const end of sides) box(plane, cream, width / 2 * end, -.023, 0, .125, .234, span + .32, true);
  }
  rod(g, colors[0], -width / 2, rise + .138, 0, width / 2, rise + .138, 0, .134);
}

/** Front edge is z=0; the entire solid rectangle extends behind the door. */
export function cottage(g: T.Group, w: number, d: number, roofTile: string, door: string, doorX = 0) {
  const colors = roofs[roofTile], barn = door === 'X';
  const wall = barn ? '#ec5941' : '#ffde9e';
  box(g, wall, 0, 1.21, -d / 2, w, 2.42, d);
  box(g, '#bb7152', 0, .187, -d / 2, w + .09, .375, d + .084);
  box(g, cream, 0, .373, -d / 2, w + .132, .105, d + .126);
  box(g, wood, 0, 2.34, -d / 2, w + .125, .192, d + .115);
  const rise = d * .419;
  // Side gables, with a round attic light at each end.
  for (let i = 0; i < 14; i++) box(g, wall, 0, 2.4 + rise * (i + .5) / 14, -d / 2, w - .02, rise / 14 + .005, d * (1 - i / 14));
  for (const s of sides) {
    for (const z of [0, -d]) box(g, cream, s * (w / 2 - .09), 1.354, z, .224, 2.097, .25);
    const side = group(g, w / 2 * s, 2.934, -d / 2);
    side.rotation.y = s * Math.PI / 2;
    ball(side, '#6cbdcd', 0, 0, 0, .304, .304, .066); hoop(side, cream, 0, 0, .06, .302);
    for (const a of [0, Math.PI / 2]) box(side, cream, 0, 0, .069, .577, .05, .044).rotation.z = a;
    for (const back of [false, true]) {
      const window = group(g, s * w * .297, 1.357, back ? -d : 0);
      if (back) window.rotation.y = Math.PI;
      box(window, wood, 0, 0, .04, 1.314, 1.352, .124, true);
      box(window, '#7bcee1', 0, 0, .116, 1.077, 1.122, .072).material = glazing;
      for (const h of sides) {
        box(window, colors[2], .736 * h, 0, .129, .294, 1.195, .11, true);
        for (let i = -2; i <= 2; i++) box(window, cream, .736 * h, .186 * i, .183, .211, .024, .03);
      }
      for (const a of [0, Math.PI / 2]) box(window, cream, 0, 0, .176, 1.147, .069, .067).rotation.z = a;
      box(window, cream, 0, .641, .05, 1.489, .158, .31, true);
    }
    flowerBox(g, s * w * .297);
  }
  roof(group(g, 0, 2.46, -d / 2), w + .49, d + .74, rise + .204, colors);
  const chimney = group(g, .316 * w, 3.714, -.638 * d);
  box(chimney, '#b75446', 0, 0, 0, .63, 2.93, .664);
  box(chimney, cream, 0, 1.38, 0, .804, .203, .821, true);
  for (let i = 0; i < 4; i++) box(chimney, '#eb8460', .127 * (i % 2 ? 1 : -1), 1.129 - .263 * i, .334, .252, .125, .019);
  const porch = group(g, doorX, 0, .065);
  const gable = group(porch, 0, 2.44, -.835);
  gable.rotation.y = Math.PI / 2;
  roof(gable, 2.889, 2.506, 1.24, colors);
  for (let i = 0; i < 12; i++) box(porch, cream, 0, 2.414 + i * .108, .005, 2.34 - .184 * i, .119, .886);
  ball(porch, '#b66349', 0, 2.77, .46, .425, .427, .073);
  hoop(porch, gold, 0, 2.77, .513, .392);
  badge(porch, '#ffdb54', 0, 2.788, .558, .322);
  for (const [r, c, z] of [[.774, timber, .05], [.68, cream, .117], [.574, colors[2], .182]] as const) {
    box(porch, c, 0, .766, z, r * 2, 1.5, .114);
    ball(porch, c, 0, 1.479, z, r, r, .071);
  }
  ball(porch, '#76b7cb', 0, 1.518, .26, .315, .315, .05).material = glazing;
  hoop(porch, cream, 0, 1.518, .31, .318);
  for (const a of [0, Math.PI / 2]) box(porch, cream, 0, 1.518, .316, .625, .043, .022).rotation.z = a;
  for (let i = -1; i <= 1; i++) box(porch, cream, .238 * i, .496, .251, .017, .886, .019);
  ball(porch, gold, .431, .844, .315, .082);
  box(porch, '#efb486', 0, .076, .448, 1.885, .152, .988, true);
  for (const s of sides) {
    const pot = group(porch, s * 1.066, 0, .259);
    tube(pot, '#cd5a39', 0, .206, 0, .217, .416, 1.32);
    tube(pot, cream, 0, .4, 0, .32, .095);
    bush(pot, 0, .6, 0, .336);
    bloom(pot, .063, .712, .297, blossoms[1], .143, -.37);
  }
}
