import * as T from 'three';
import { SpriteLib } from '../sprites';
import { badge, ball, batch, box, bud, cream, gold, group, hoop, mint, pink, rod, sides, TAU, tube } from './shapes';

const skin = '#ffbd8e', cocoa = '#421e2a', milk = '#fff9e9';

function bow(g: T.Group, c: string, x: number, y: number, z: number, size: number) {
  const b = group(g, x, y, z);
  for (const s of sides) {
    ball(b, c, .77 * s, .08, 0, .72, .7, .36).rotation.z = s * .28;
    ball(b, '#ffb0c4', .95 * s, .46, .24, .24, .105, .07).rotation.z = -s * .38;
  }
  ball(b, c, 0, 0, .23, .43, .47, .32);
  b.scale.setScalar(size);
  return b;
}

/** Each doll has a simple articulated rig. The wardrobe uses the exact
    same swatches and pattern identifiers as the sprite in the book. */
export class Doll {
  readonly root = new T.Group();
  private body = group(this.root);
  private head = group(this.body, 0, 1.015, 0);
  private eyes = group(this.head);
  private arms: T.Group[] = [];
  private legs: T.Group[] = [];
  private phase = Math.random() * TAU;
  readonly height: number;
  constructor(id: string, portrait = false) {
    const { pal, kind, pattern } = SpriteLib.CHARDEFS[id];
    const isStarry = id === 'starry', kid = kind === 'kid', adult = kind === 'adult';
    const shorts = ['dad', 'coach', 'bram', 'doodle', 'mrscoop', 'theo', 'isaac'].includes(id);
    const cloth = isStarry && !pattern ? '#ff6397' : pal.D || pal.T;
    const hair = isStarry ? '#743624' : pal.H, ribbon = pal.P || pink;
    const face = group(this.head);
    const suit = group(this.body);
    ball(face, skin, 0, 0, 0, .447, .405, .41, true);
    ball(face, hair, 0, .056, -.092, .482, .445, .423, true);
    ball(face, hair, 0, .265, -.025, .442, .254, .414, true);
    // Overlapping fringe and side curls, rather than a solid helmet.
    for (const s of sides) {
      ball(face, hair, s * .375, .136, .095, .105, .234, .15, true).rotation.z = s * .29;
      ball(face, hair, s * .304, .237, .219, .104, .205, .109, true).rotation.z = s * .66;
      ball(face, skin, s * .433, -.066, .028, .072, .099, .071);
      ball(face, '#f3897c', s * .453, -.066, .087, .033, .048, .014);
      // Round, glassy eyes with two little catchlights.
      const eye = group(this.eyes, s * .165, -.005, .379);
      eye.rotation.y = s * .34;
      ball(eye, cocoa, 0, 0, 0, .046, .069, .022, true);
      ball(eye, '#a7522c', 0, -.035, .013, .033, .025, .008);
      ball(eye, '#ffffff', -.012, .027, .02, .016, .017, .007);
      ball(eye, milk, .014, -.02, .021, .007);
      ball(face, '#ff847e', s * .246, -.085, .332, .067, .035, .014, true).rotation.y = s * .57;
      ball(face, '#ffd1ae', s * .26, -.078, .339, .009, .007, .008);
      if (kid) {
        const bun = group(face, s * .397, .333, -.043);
        ball(bun, hair, 0, 0, 0, .18, .184, .174, true);
        ball(bun, hair, s * .09, -.034, -.04, .115, .124, .126, true);
        ball(bun, isStarry ? '#a95633' : hair, -.04, .112, .111, .055, .02, .021).rotation.z = .21;
        bow(bun, ribbon, s * .011, .012, .161, .085).rotation.z = -s * .32;
      }
      if (id === 'paige' || id === 'dad') hoop(face, '#643e48', .161 * s, -.008, .392, .099).rotation.y = s * .28;
    }
    if (id === 'paige' || id === 'dad') rod(face, '#643e48', -.07, .013, .419, .07, .013, .419, .01);
    ball(face, hair, -.144, .274, .284, .23, .122, .115, true).rotation.z = .53;
    ball(face, hair, .125, .284, .295, .227, .139, .112, true).rotation.z = -.46;
    ball(face, hair, .004, .28, .338, .114, .094, .083, true).rotation.z = .67;
    if (isStarry) {
      for (let i = 0; i < 3; i++) ball(face, '#ac5a36', -.168 + .034 * i, .367 + .01 * i, .371, .012, .022, .007).rotation.z = -.45;
      badge(face, '#ffcf38', .292, .19, .362, .092).rotation.set(-.21, .52, -.14);
      ball(face, '#fffba4', .274, .21, .39, .012);
    } else if (adult && !shorts) {
      ball(face, hair, 0, .425, -.139, .197, .184, .178);
      bow(face, cloth, 0, .455, .032, .078);
    }
    if (['fern', 'sandy', 'bram'].includes(id)) {
      tube(face, gold, 0, .34, 0, .59, .054);
      tube(face, '#fbd575', 0, .435, 0, .393, .23, .83);
      tube(face, cloth, 0, .408, 0, .383, .069);
    }
    if (['honey', 'mrscoop'].includes(id)) {
      tube(face, milk, 0, .404, 0, .333, .17);
      for (let i = -1; i <= 1; i++) ball(face, milk, i * .22, .554, 0, .195, .185, .33);
    }
    if (id === 'doodle') ball(face, '#fb6352', 0, .419, 0, .442, .161, .441).rotation.z = .19;
    if (portrait) {
      ball(face, '#762336', 0, -.117, .392, .055, .048, .014);
      ball(face, '#ff7480', 0, -.136, .4, .038, .021, .008);
    } else for (const s of sides) rod(face, cocoa, s * .046, -.094, .398, 0, -.112, .397, .011);
    ball(face, '#ffa778', 0, -.057, .407, .02, .015, .013);
    batch(face, portrait); batch(this.eyes, portrait);

    const extra = adult ? .19 : 0;
    this.head.position.y += extra;
    const hem = pal.d || cloth;
    tube(suit, cloth, 0, .484 + extra / 2, 0, shorts ? .19 : .252, .367 + extra, shorts ? .8 : .56);
    if (shorts) {
      box(suit, pal.O || '#53658b', 0, .271, 0, .38, .153, .343, true);
    } else {
      for (let i = 0; i < 14; i++) {
        const a = TAU * i / 14;
        ball(suit, milk, .198 * Math.cos(a), .294, .198 * Math.sin(a), .067, .04, .066);
      }
      tube(suit, hem, 0, .336, 0, .259, .07, .93);
      if (pattern === 'rainbow') ['#8b85ed', '#57ceef', '#6cdc9d', '#ffe05a', '#ff817a'].forEach((c, i) =>
        tube(suit, c, 0, .37 + i * .041, 0, .24 - i * .012, .043, .95));
      if (pattern && pattern !== 'rainbow') for (let i = 0; i < 8; i++) {
        const a = TAU * i / 8;
        const mark = group(suit, Math.sin(a) * .224, .415, Math.cos(a) * .224);
        mark.rotation.set(-.285, a, 0, 'YXZ');
        if (pattern === 'sparks') badge(mark, milk, 0, 0, 0, .048);
        else if (pattern === 'flowers') {
          for (const s of sides) { bud(mark, milk, s * .021, 0, 0, .017); bud(mark, milk, 0, s * .021, 0, .017); }
          bud(mark, gold, 0, 0, .013, .015);
        } else ball(mark, milk, 0, 0, 0, pattern === 'puffs' ? .05 : .016, .022, .014);
      }
    }
    if (pal.A) ball(suit, pal.A, 0, .54, .138, .165, .245, .103);
    for (const s of sides) {
      ball(suit, milk, s * .076, .619 + extra, .128, .092, .055, .063).rotation.z = .32 * s;
      const arm = group(this.body, s * .176, .6 + extra, 0);
      ball(arm, kid ? milk : cloth, 0, -.058, 0, .086, .11, .091);
      ball(arm, skin, 0, -.177, 0, .062, .109 + extra * .25, .065);
      ball(arm, skin, 0, -.27 - extra * .35, 0, .075, .081, .076);
      bud(arm, skin, 0, -.235 - extra * .35, .064, .034, .046, .033);
      this.arms.push(batch(arm, portrait));
      const leg = group(this.body, .106 * s, .278, 0);
      tube(leg, milk, 0, -.101, 0, .068, .177);
      tube(leg, milk, 0, -.071, 0, .081, .034);
      ball(leg, pal.B, 0, -.191, .028, .094, .083, .132);
      ball(leg, milk, 0, -.241, .029, .095, .035, .13);
      if (kid) bow(leg, ribbon, s * .008, -.16, .142, .025);
      this.legs.push(batch(leg, portrait));
    }
    if (isStarry) {
      badge(suit, gold, 0, .54, .201, .064).rotation.x = -.2;
      bow(suit, ribbon, 0, .494, -.214, .08);
    }
    batch(suit, portrait);
    this.root.scale.setScalar(kind === 'baby' ? .68 : adult ? 1.07 : 1);
    this.height = this.root.scale.y * (1.54 + extra);
  }
  pose(t: number, step: number, wave = false, riding = false) {
    const idle = t * 2.6 + this.phase;
    this.body.position.set(0, Math.abs(step) * .066 + .011 * (1 + Math.sin(idle)), 0);
    this.body.rotation.set(0, 0, .042 * step);
    this.head.rotation.x = (wave ? -.022 : -.235) + Math.sin(idle) * .022;
    this.head.rotation.z = Math.sin(idle * .47) * (wave ? .065 : .037);
    this.eyes.scale.y = Math.min(1, .06 + Math.abs(Math.sin(t * .98 + this.phase)) * 21);
    sides.forEach((s, i) => {
      this.arms[i].scale.y = 1;
      this.arms[i].rotation.set(riding ? -1.1 : s * step * .5 - .12, 0, s * (.26 + Math.sin(idle) * .041));
      if (wave && !i) this.arms[i].rotation.set(-.77, -.36, -1.71 - Math.sin(t * 4.4) * .24);
      this.legs[i].rotation.x = s * step * .63 - (riding ? .55 : 0);
    });
  }

  /** Pitch the torso around the shoulders, not the feet: her face stays
      out of the water as she goes from treading to a flutter kick. */
  swim(t: number, stroke: number, power: number) {
    const tilt = .33 + power * .78;
    const bob = .042 * Math.sin(t * 3.3) + .026 * power * Math.sin(2 * stroke);
    const neck = this.head.position.y;
    this.body.position.set(0, .445 + bob - neck * Math.cos(tilt), .19 * power - neck * Math.sin(tilt));
    this.body.rotation.set(tilt, 0, .051 * Math.sin(stroke));
    this.head.rotation.set(-tilt - .247 + .034 * Math.sin(stroke), 0, -.068 * Math.sin(stroke));
    this.eyes.scale.y = Math.min(1, .06 + Math.abs(Math.sin(t * .98 + this.phase)) * 21);
    sides.forEach((s, i) => {
      const sweep = s * Math.sin(stroke);
      const lift = s * Math.cos(stroke);
      this.arms[i].scale.y = 1.25 + .26 * power;
      this.arms[i].rotation.set(-tilt, -s * (.32 + sweep * (.32 + .6 * power)),
        s * (1.23 - .18 * power + lift * (.18 + .49 * power)));
      this.legs[i].rotation.x = s * Math.sin(stroke * 2) * (.12 + .54 * power);
    });
  }
}

export function pet(g: T.Group, kind: string) {
  const c = ({ cat: '#ff9c45', bunny: milk, pup: '#c3743d', crab: '#fa5944', pig: '#ff9caa',
    squirrel: '#cf6226', duck: cream, chick: '#ffe056', cow: milk, pony: '#ce7743', teddy: '#ce8048', froggy: mint } as Record<string, string>)[kind];
  const bird = kind === 'duck' || kind === 'chick', rabbit = kind === 'bunny', pig = kind === 'pig', farm = kind === 'pony' || kind === 'cow';
  const body = group(g);
  ball(body, c, 0, .23, -.077, .22, .2, .266);
  if (kind === 'crab') {
    for (const s of sides) {
      for (const z of [-.14, 0, .14]) rod(body, c, .1 * s, .21, z, .32 * s, .03, z, .044);
      ball(body, c, .264 * s, .29, .126, .118);
      ball(body, cocoa, .094 * s, .436, .018, .038);
    }
    return;
  }
  if (farm) {
    const horse = kind === 'pony';
    ball(body, cocoa, 0, .331, -.352, .061, .181, .081).rotation.x = .618;
    if (horse) {
      for (let i = 0; i < 4; i++) ball(body, cocoa, 0, .564 - .061 * i, -.061 - i * .038, .102, .106, .075);
      box(body, '#bb4164', 0, .394, -.132, .412, .084, .217, true);
    }
    for (const s of sides) {
      if (horse) tube(body, c, s * .146, .642, .074, .067, .182, .135).rotation.z = -s * .332;
      else {
        tube(body, gold, s * .168, .624, .037, .057, .137, .17).rotation.z = -s * .44;
        ball(body, cocoa, s * .194, .237, -.094, .043, .124, .118);
      }
    }
  }
  ball(body, c, 0, .435, .088, .267, .226, .224, true);
  ball(body, milk, 0, .219, .088, .164, .128, .119);
  for (const s of sides) {
    ball(body, cocoa, s * .104, .431, .294, .027, .038, .015);
    bud(body, milk, s * .104 - .007, .441, .307, .009);
    ball(body, '#ff9383', s * .161, .387, .263, .039, .019, .014).rotation.y = s * .59;
    ball(body, bird ? gold : farm ? cocoa : c, s * .112, .061, .074, .077, .059, .11);
    if (farm) ball(body, cocoa, s * .112, .061, -.239, .077, .059, .11);
    if (rabbit) {
      ball(body, milk, s * .12, .729, .033, .081, .233, .079).rotation.z = -s * .24;
      ball(body, '#ffadb7', s * .124, .734, .089, .05, .175, .036).rotation.z = -s * .24;
    } else if (bird) {
      ball(body, c, s * .184, .233, -.074, .075, .12, .182);
    } else if (kind === 'pony') {
      ball(body, c, s * .197, .562, .051, .087, .062, .064);
    } else if (kind === 'pup' || farm) {
      ball(body, cocoa, s * .247, .493, .069, .093, farm ? .112 : .168, .095).rotation.z = s * .48;
    } else if (kind === 'teddy' || kind === 'froggy') ball(body, c, s * .164, .622, .093, .092);
    else {
      tube(body, c, s * .163, .638, .085, .108, .176, .16).rotation.z = -s * .31;
      ball(body, '#f48781', s * .174, .636, .144, .045, .064, .02).rotation.z = -s * .31;
    }
  }
  if (bird) ball(body, '#ff922c', 0, .381, .313, .1, .042, .069);
  else if (pig || farm) {
    ball(body, kind === 'pony' ? '#ffe1bd' : '#ff8993', 0, .346, .288, .121, .078, .059);
    for (const s of sides) bud(body, cocoa, .042 * s, .345, .338, .019);
    if (farm) ball(body, cocoa, .067, .601, .18, .144, .072, .097);
  } else {
    for (const s of sides) ball(body, milk, s * .034, .362, .293, .049, .036, .024);
    ball(body, cocoa, 0, .387, .317, .026, .019, .015);
    if (!rabbit) ball(body, c, .124, .36, -.347, .085, .23, .077).rotation.z = -.51;
    bow(body, rabbit ? '#30c3ac' : pink, 0, .223, .218, .046);
  }
}

export function bicycle(g: T.Group) {
  for (const s of sides) {
    const z = s * .404;
    const wheel = group(g, 0, .246, z);
    wheel.rotation.y = Math.PI / 2;
    hoop(wheel, '#493550', 0, 0, 0, .219);
    hoop(wheel, cream, 0, 0, 0, .187);
    for (let i = 0; i < 4; i++) box(wheel, milk, 0, 0, 0, .015, .37, .016).rotation.z = Math.PI * i / 4;
    ball(wheel, gold, 0, 0, 0, .053);
    rod(g, pink, 0, .246, z, 0, .235, -.05, .031);
    rod(g, pink, 0, .246, z, 0, .552, z * .64, .034);
  }
  rod(g, pink, 0, .56, -.235, 0, .235, -.05, .039);
  rod(g, pink, 0, .588, .262, 0, .235, -.05, .038);
  rod(g, cream, 0, .517, .27, 0, .764, .232, .029);
  rod(g, pink, -.282, .756, .225, .282, .756, .225, .037);
  box(g, '#703752', 0, .616, -.22, .215, .091, .238, true);
  tube(g, '#edab53', 0, .595, .432, .105, .185, 1.45);
  badge(g, milk, 0, .613, .569, .073);
}
