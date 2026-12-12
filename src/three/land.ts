import * as T from 'three';
import { Maps } from '../maps';
import { badge, ball, batch, box, bud, canvasTexture, cream, dynamic, ground, group, hoop, random, sides, TAU, wood } from './shapes';
import { blossoms, bush, cottage, flags, flowers, tree } from './garden';
import { playSet } from './rides';
import { furniture, prop, toy } from './props';
import { butterfly } from './title';
import type { Stage } from './stage';

/** A single painted surface per place. Paths meet at tile centres; the
    art follows the grid, including the pool and the edge of the sea. */
function floorTexture(id: string) {
  const { rows, outdoor, base } = Maps.get(id), { w, h } = Maps.size(id);
  const unit = outdoor ? 32 : 64, rand = random(754);
  return canvasTexture(w * unit, h * unit, ctx => {
    ctx.scale(unit, unit);
    const rect = (x: number, y: number, a: number, b: number, c: string) => {
      ctx.fillStyle = c; ctx.fillRect(x, y, a, b);
    };
    const dot = (x: number, y: number, a: number, b: number, c: string) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, TAU); ctx.fill();
    };
    const tile = (x: number, y: number) => rows[y]?.[x] || '#';
    if (!outdoor && '_^'.includes(base)) {
      for (let j = 0; j < h * 2; j++) for (let i = -1; i < w; i += 2) {
        const x = i + j % 2;
        rect(x, j / 2, 2, .5, '#cf8258');
        rect(x, j / 2, 1.976, .48, ['#ffc789', '#ffca90', '#f9be7f', '#fdb57c'][Math.floor(rand() * 4)]);
        dot(x + .3 + rand(), j / 2 + .19, .24, .021, '#ffe59b');
      }
    } else {
      const colors: Record<string, string> = { '.': '#90ce4e', ';': '#e1cdb5', s: '#ffdf90', '~': '#f9dba8', '-': '#ffd1c7' };
      rect(0, 0, w, h, colors[base]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const ch = tile(x, y);
        if (ch === 's' || ch === '&' || ch === 'd' || ch === 'J' || ch === 'g' && id === 'town') rect(x, y, 1, 1, colors.s);
        if (outdoor && base === ';' && (".,'*%fFYg@VI".includes(ch) || ch === '#' && y > 19)) rect(x, y, 1, 1, colors['.']);
        else if (!outdoor || ch === ';') {
          rect(x + .018, y + .018, .964, .964, (x + y) % 2 ? '#fff8ed54' : '#f8f8ff24');
        }
        if (':!+'.includes(ch)) {
          rect(x, y, 1, 1, '#888699');
          if (ch === ':') rect(x + .081, y + .456, .61, .088, cream);
          if (ch === '!') rect(x + .457, y + .077, .088, .61, cream);
        }
      }
      if (outdoor) {
        for (let i = 0; i < w * h * 3; i++) {
          const x = rand() * w, y = rand() * h;
          dot(x, y, rand() * .516, rand() * .291, i % 2 ? '#fff79826' : '#8d763010');
        }
        for (const c of ['#cab069', '#f7d088']) {
          const r = c === '#cab069' ? .69 : .636;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (tile(x, y) === 'p') {
            dot(x + .5, y + .5, r, r, c);
            if (tile(x + 1, y) === 'p') rect(x + .5, y + .5 - r, 1.01, 2 * r, c);
            if (tile(x, y + 1) === 'p') rect(x + .5 - r, y + .5, 2 * r, 1.01, c);
          }
        }
        for (let i = 0; i < w * h * 5; i++) dot(rand() * w, rand() * h, .035 + rand() * .078, .046, i % 3 ? '#fffd993d' : '#97694a29');
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = tile(x, y);
      if (ch === 'w' || ch === 'W') {
        rect(x, y, 1, 1, '#37bcdc');
        for (let i = 0; i < 6; i++) dot(x + .1 + rand() * .8, y + .1 + rand() * .8, .142, .039, '#89edff56');
        for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          if (tile(x + a, y + b) === ch || (id === 'beach' && y >= h - 1)) continue;
          for (let i = 0; i < 6; i++) dot(x + .5 + .51 * a + b * (.41 - i / 6), y + .5 + .51 * b + a * (.41 - i / 6), .161, .173, '#abf2e5');
        }
      }
      if (ch === 'E') rect(x + .016, y + .016, .968, .968, '#9cdcec');
      if (ch === 'r') {
        rect(x, y, 1, 1, '#f67988');
        for (let i = 0; i < 4; i++) dot(x + .25 + i % 2 * .5, y + (i < 2 ? .25 : .75), .121, .121, '#ffab99');
      }
      if (Maps.isSolid(id, x, y) || ch === 'p') {
        const r = ch === '#' ? 1.238 : .836;
        const shade = ctx.createRadialGradient(x + .5, y + .5, 0, x + .5, y + .5, r);
        shade.addColorStop(0, ch === 'p' ? '#fff6ad48' : '#592f427e'); shade.addColorStop(1, '#51274000');
        ctx.fillStyle = shade; ctx.fillRect(x + .5 - r, y + .5 - r, 2 * r, 2 * r);
      }
    }
  });
}

function wall(g: T.Group, length: number, id: string) {
  const c = id === 'barn' ? '#d27050' : id === 'pool' ? '#7ed9de' : '#ffa5a0';
  box(g, c, 0, 1.174, 0, length, 2.352, .329);
  for (const y of [.224, .782, 2.369]) box(g, cream, 0, y, 0, length + .036, .128, .439);
  for (let i = 0; i < length; i++) {
    const x = i - (length - 1) / 2;
    box(g, '#ffcb87', x, .464, 0, .98, .511, .354);
    if (i % 5 === 1) {
      box(g, cream, x, 1.567, .153, 1.346, 1.187, .118, true);
      box(g, '#81dafa', x, 1.567, .222, 1.167, 1.018, .058);
      ball(g, white, x - .246, 1.746, .253, .224, .093, .026);
      for (const a of [0, Math.PI / 2]) box(g, cream, x, 1.58, .27, 1.144, .071, .043).rotation.z = a;
      box(g, wood, x, 1.036, .224, 1.431, .085, .249);
    } else if (i % 5 === 3) badge(g, '#ffe578', x, 1.52, .183, .207);
  }
  if (id !== 'barn') flags(group(g, 0, 2.341, .323), Math.min(length, 6));
  batch(g);
}
const white = '#fffef3';

// A little peek inside, rather than a roof hiding the player. The
// flower border marks the same solid footprint as the full building.
function cutaway(g: T.Group, w: number, d: number, door: string) {
  box(g, '#b97655', 0, .119, -d / 2, w, .236, d);
  box(g, cream, 0, .24, -d / 2, w, .079, d);
  for (let i = 0; i < w; i++) {
    const x = i - (w - 1) / 2;
    box(g, '#ffbe79', x, .282, -d / 2, .976, .059, d - .16);
    bush(g, x, .364, .24 - d, .467);
    flowers(group(g, x - .19, .625, .51 - d), 0, 0, blossoms[i % 4], .948);
  }
  for (const s of sides) box(g, wood, s * (w - .22) / 2, .37, -d / 2, .221, .19, d, true);
  if (door === 'P') {
    box(g, white, 0, .32, -d / 2, w - 1.43, .071, d - 1.16, true);
    box(g, '#50d3e5', 0, .357, -d / 2, w - 1.76, .061, d - 1.48, true);
    for (let i = 0; i < 14; i++) bud(g, '#a2edff', 2.833 * Math.sin(i * 5), .399, -d / 2 + .868 * Math.cos(i * 3), .222, .021, .049);
    for (const s of sides) hoop(g, s < 0 ? '#ff5a74' : '#ffbc29', s * 1.611, .437, -d / 2, .346).rotation.x = -Math.PI / 2;
  } else {
    box(g, '#ee8497', 0, .332, -d / 2, w * .637, .055, d * .46, true);
    const ch = ({ H:'T', S:'D', R:'m', C:'h', O:'y', K:'G', X:'8', L:'Q', '0':'}', '>':'y' } as Record<string, string>)[door];
    for (const s of sides) {
      const obj = group(g, s * 1.4, .355, -d / 2);
      if (ch === '8') prop(obj, ch); else furniture(obj, ch, 2, '');
    }
  }
  return batch(g);
}
export interface Target { x: number; y: number; height: number; label?: string }
export class Land {
  readonly targets: Target[] = [];
  readonly rides: ReturnType<typeof playSet>[] = [];
  readonly room?: { w: number; h: number };
  private walls: T.Group[] = [];
  private tall: { root: T.Group; x: number; y: number; w: number; d: number; h: number; inside?: T.Group }[] = [];
  private glints: T.Group;
  private bugs: { b: ReturnType<typeof butterfly>; x: number; y: number }[] = [];
  constructor(parent: T.Group, id: string, toys: string[], butterflies: { x: number; y: number; c: string }[]) {
    const { rows, outdoor } = Maps.get(id), { w, h } = Maps.size(id);
    const rand = random(9392);
    ground(parent, floorTexture(id), w / 2, h / 2, w, h);
    const matte = group(parent);
    if (outdoor) {
      box(matte, id === 'beach' ? '#37bcdc' : '#8cc747', w / 2, -.071, h / 2, w + 60, .126, h + 60);
      for (const b of butterflies) this.bugs.push({ b: butterfly(parent, b.c), x: b.x, y: b.y });
    } else {
      this.room = { w, h };
      box(matte, '#c07757', w / 2, -.284, h / 2, w, .563, h, true);
      box(matte, '#9c8fce', w / 2, -.83, h / 2, 80, .843, 80);
      for (let i = 0; i < 600; i++) {
        const x = rand() * (w + 20) - 10, z = rand() * (h + 20) - 10;
        if (x < 0 || z < 0 || x > w || z > h) bud(matte, '#bca6e5', x, -.413, z, .075, .042, .075);
      }
      for (let i = 0; i < 4; i++) {
        const a = i * TAU / 4;
        const side = group(parent, w / 2 - Math.sin(a) * (w / 2 - .686), 0, h / 2 - Math.cos(a) * (h / 2 - .686));
        side.rotation.y = a;
        const length = (i % 2 ? h : w) - 1;
        wall(side, length, id); this.walls.push(side);
        const sill = group(matte, side.position.x, 0, side.position.z);
        sill.rotation.y = a;
        box(sill, wood, 0, .084, 0, length, .168, .331);
        box(sill, cream, 0, .176, 0, length, .063, .441);
      }
      if (id === 'home') {
        const spots: Record<string, number[]> = { teddy: [2.4, 3.6], froggy: [3.4, 4.3], bball: [2.2, 5], storybook: [3.7, 3.3] };
        for (const name of toys) if (spots[name]) toy(group(matte, spots[name][0], .01, spots[name][1]), name);
      }
    }
    batch(matte);
    this.glints = group(parent);
    // Batch by neighbourhood rather than issuing hundreds of draws for
    // blades of grass, or submitting a whole forest for one visible tree.
    const plots = new Map<number, T.Group>(), forest = new Map<number, T.Group>();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = rows[y][x], cx = x + .5, cy = y + .5;
      const key = Math.floor(x / 6) + Math.floor(y / 6) * 100;
      if (!plots.has(key)) plots.set(key, group(parent));
      const plot = plots.get(key)!;
      if (Maps.DOORS[ch]) {
        let l = x, r = x;
        while (rows[y][l - 1] === '=') l--;
        while (rows[y][r + 1] === '=') r++;
        const tile = rows[y - 2][x], depth = rows[y - 4]?.[x] === tile ? 5 : 4;
        const center = (l + r + 1) / 2;
        const house = group(parent, center, 0, y + .75);
        cottage(house, r - l + 1, depth, tile, ch, cx - center);
        const inside = cutaway(group(parent, center, 0, y + .75), r - l + 1, depth, ch);
        this.tall.push({ root: batch(house), inside, x: center, y: y + .75 - depth / 2, w: r - l + 1.76, d: depth + .801, h: 5.1 });
      } else if (ch === '#' || ch === 'Y') {
        const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
        if (edge && (x + y) % 2) continue;
        if (!edge && ch !== 'Y' && (x + y) % 3 === 0) bush(plot, cx, .35, cy, .628);
        else {
          const patch = Math.floor(x / 2) + 100 * Math.floor(y / 2);
          if (!forest.has(patch)) {
            const root = group(parent);
            forest.set(patch, root);
            this.tall.push({ root, x: x - x % 2 + 1, y: y - y % 2 + 1, w: 2.83, d: 2.83, h: 2.72 });
          }
          tree(forest.get(patch)!, cx, cy, .81 + rand() * .384, rand(), ch === 'Y');
          bush(plot, cx, .184, cy, .484);
        }
      } else if (outdoor && ".*,'".includes(ch)) {
        const density = ch === '*' ? 5 : ch === ',' ? 3 : rand() < .091 ? 2 : 0;
        for (let i = 0; i < density; i++) flowers(plot, x + rand(), y + rand(), blossoms[Math.floor(rand() * 5)], .6 + rand() * .589);
        if (density || rand() < .324) {
          const bx = x + rand(), bz = y + rand();
          for (let i = 0; i < 3; i++) bud(plot, i % 2 ? '#5dac34' : '#76b53a', bx + i * .079, .059, bz, .034, .072 + rand() * .071, .035).rotation.z = .6 - .6 * i;
        }
      } else if (ch === 'w' || ch === 'W') {
        if (rand() < .49) bud(this.glints, '#e5fcff', cx, .021, cy, .066 + rand() * .168, .017, .036);
      } else if ('gJ@'.includes(ch)) {
        this.rides.push(playSet(parent, x, y, ch));
      } else if (!'|.12345<o=;:!+psrvE'.includes(ch)) {
        const object = group(plot, cx, 0, cy);
        if (outdoor || 'VIUx89{'.includes(ch)) prop(object, ch);
        else furniture(object, ch, x, id);
      }
      const warp = Maps.warpAt(id, x, y);
      if (warp) {
        const label = ch === 'x' ? 'Exit' : Maps.get(warp.map).label;
        this.targets.push({ x: cx, y: cy, height: Maps.DOORS[ch] ? 2.48 : .18, label });
      } else if (Maps.isSolid(id, x, y) && !'#|12345<o=f%'.includes(ch)) {
        this.targets.push({ x: cx, y: cy, height: 'Y¤)'.includes(ch) ? 2 : 'mQ?@gAaiz'.includes(ch) ? 1.36 : .789 });
      }
    }
    dynamic(batch(this.glints));
    for (const plot of plots.values()) batch(plot);
    for (const patch of forest.values()) batch(patch);
  }
  update(stage: Stage, x: number, z: number, t: number) {
    this.walls.forEach((side, i) => {
      const visible = Math.cos(stage.yaw - i * TAU / 4) > .04;
      if (side.visible !== visible) stage.refreshShadows();
      side.visible = visible;
    });
    // Cut away a roof when it lies between Starry and the camera. Also
    // leave the threshold visible when looking at a house from behind.
    const s = Math.sin(stage.yaw), c = Math.cos(stage.yaw);
    for (const b of this.tall) {
      let hides = false;
      for (let i = .32; i < b.h * stage.slope; i += .32) {
        if (Math.abs(x + i * s - b.x) < b.w / 2 && Math.abs(z + i * c - b.y) < b.d / 2) { hides = true; break; }
      }
      if (b.root.visible === hides) stage.refreshShadows();
      b.root.visible = !hides;
      if (b.inside) b.inside.visible = hides;
    }
    this.glints.position.set(.19 * Math.sin(t * 1.42), 0, .144 * Math.cos(t * .925));
    this.bugs.forEach(({ b, x, y }, i) => {
      b.root.position.set(x + .945 * Math.sin(t * .81 + i), .954 + Math.sin(t * 2.3 + i) * .182, y + .622 * Math.cos(t + i));
      b.root.rotation.y = Math.sin(t + i); b.flap(t + i * .78);
    });
  }
}
