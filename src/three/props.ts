/* Small sets, furniture and things Starry can poke. Each one is built
   around the centre of its map tile; placement never changes collision. */
import * as T from 'three';
import { pet } from './characters';
import { bloom, blossoms, bush, fence, flowers } from './garden';
import { badge, ball, box, bud, cream, gold, group, hoop, mint, pink, rod, sides, TAU, tube, wood } from './shapes';

const red = '#f0524e', blue = '#59badd', white = '#fffbef', dark = '#663348', honey = '#e59b58';
const candy = [red, gold, mint, pink, blue, '#ab89e6'];
export function toy(g: T.Group, id: string) {
  if (id === 'teddy' || id === 'froggy') { pet(g, id); g.scale.setScalar(.677); }
  else if (id === 'storybook') {
    box(g, pink, 0, .048, 0, .32, .096, .426, true);
    badge(g, gold, 0, .102, 0, .12).rotation.x = -Math.PI / 2;
  } else {
    ball(g, red, 0, .209, 0, .216); hoop(g, white, 0, .209, 0, .208).rotation.y = .481;
  }
}
function table(g: T.Group, w: number, d: number, height: number, c: string) {
  for (const i of sides) for (const j of sides) box(g, wood, (w - .18) * .5 * i, height / 2, (d - .18) * .5 * j, .095, height, .097);
  box(g, c, 0, height, 0, w, .141, d, true);
}
function cushion(g: T.Group, y: number, z: number) {
  box(g, white, 0, y, z, .808, .188, .485, true).rotation.x = .213;
}
export function furniture(g: T.Group, ch: string, index: number, map: string) {
  switch (ch) {
    case 'b': {
      table(g, 1, 1.93, .281, wood); g.position.z += .5;
      box(g, cream, 0, .447, 0, .988, .251, 1.92, true);
      box(g, '#c27650', 0, .616, -.902, 1.024, .99, .131, true);
      badge(g, gold, 0, .917, -.824, .14);
      cushion(g, .624, -.556);
      box(g, pink, 0, .584, .302, 1.003, .212, 1.313, true);
      box(g, '#ffb2bd', 0, .695, -.225, 1.009, .062, .195, true);
      for (let i = 0; i < 5; i++) badge(g, cream, Math.sin(i * 4) * .321, .694, .104 + .167 * i, .081).rotation.x = -Math.PI / 2;
      return;
    }
    case '¤':
    case 'm': {
      const tall = ch === '¤', h = tall ? 1.912 : 1.38;
      box(g, wood, 0, h / 2, -.156, .99, h, .55, true);
      for (const y of [.085, h]) box(g, honey, 0, y, -.164, 1, .129, .685, true);
      if (tall) {
        for (const s of sides) {
          box(g, '#ffafbc', s * .221, .994, .158, .414, 1.588, .113, true);
          ball(g, gold, s * .091, .926, .251, .046);
        }
        badge(g, gold, 0, 1.655, .252, .166);
      } else for (let j = 0; j < 3; j++) {
        box(g, honey, 0, .151 + j * .394, .084, .911, .056, .301);
        for (let i = 0; i < 6; i++) {
          const bh = .219 + .109 * Math.abs(Math.sin(26 * i + j + index));
          box(g, candy[(i + j + index) % 6], (i - 2.5) * .138, .18 + j * .394 + bh / 2, .156, .115, bh, .154);
          box(g, cream, (i - 2.5) * .138, .237 + j * .394, .236, .084, .025, .016);
        }
      }
      return;
    }
    case 'k':
      box(g, mint, 0, .411, 0, .99, .836, .816, true);
      box(g, cream, 0, .855, 0, 1, .133, .977, true);
      for (const s of sides) {
        box(g, '#89d6af', s * .235, .445, .421, .436, .625, .066, true);
        ball(g, gold, s * .123, .637, .463, .045);
      }
      if (index % 2 === 0) {
        tube(g, '#6c6385', 0, .926, 0, .322, .037);
        tube(g, red, 0, 1.064, 0, .24, .25); tube(g, cream, 0, 1.195, 0, .271, .045); ball(g, red, 0, 1.243, 0, .056);
      } else {
        ball(g, white, 0, .952, 0, .322, .104, .265);
        for (let i = 0; i < 3; i++) ball(g, candy[i], i * .145 - .145, 1.04, 0, .106);
      }
      return;
    case '♨':
      box(g, white, 0, .253, 0, 1.203, .551, .928, true);
      box(g, blue, 0, .527, 0, 1.049, .06, .773, true);
      for (let i = 0; i < 13; i++) ball(g, '#cdfaff', .44 * Math.sin(i * .937), .562, .304 * Math.cos(i * .937), .078 + (i % 3) * .018);
      hoop(g, gold, -.419, .636, -.314, .222);
      ball(g, gold, .351, .656, .123, .121); ball(g, gold, .282, .751, .165, .091);
      return;
    case 'y':
      box(g, red, 0, .207, 0, .919, .414, .715, true);
      box(g, gold, 0, .426, 0, .971, .109, .785, true);
      badge(g, cream, 0, .221, .368, .121);
      toy(group(g, 0, .454, 0), 'teddy');
      for (const i of sides) box(g, i < 0 ? mint : blue, .292 * i, .568, .169, .229, .219, .222, true).rotation.y = i * .273;
      return;
    case 'c':
      table(g, .664, .597, .372, honey);
      box(g, '#f27878', 0, .442, 0, .597, .098, .588, true);
      box(g, honey, 0, .69, -.26, .619, .651, .116, true);
      badge(g, cream, 0, .85, -.192, .103);
      if (map === 'home') g.rotation.y = index < 5 ? Math.PI / 2 : -Math.PI / 2;
      return;
    case 'T': case 't': case 'D':
      table(g, ch === 't' ? 1.29 : .97, .831, .697, honey);
      if (ch === 'T') {
        tube(g, white, 0, .786, .024, .259, .044); tube(g, '#ffd698', 0, .837, .024, .173, .069);
        ball(g, red, 0, .905, .024, .072);
        tube(g, mint, .29, .858, -.213, .08, .201);
      } else {
        box(g, white, 0, .78, .02, .441, .035, .376).rotation.y = .24;
        rod(g, gold, -.297, .815, -.083, -.139, .815, .19, .022);
        table(group(g, 0, 0, .387), .444, .464, .374, mint);
      }
      return;
    case 'M': case 'A':
      box(g, wood, 0, 1.117, -.207, 1, 1.842, .12);
      box(g, ch === 'M' ? '#a6e2f3' : '#287465', 0, 1.129, -.122, .978, 1.682, .065);
      if (ch === 'A') {
        badge(g, cream, 0, 1.327, -.07, .238);
        for (let i = 0; i < 2; i++) box(g, white, 0, .816 - .123 * i, -.074, .621 - i * .125, .04, .027);
      } else {
        box(g, '#e4ffff', .04, 1.38, -.076, .088, 1, .024).rotation.z = -.589;
        box(g, honey, 0, .74, .14, 1, .098, .109);
      }
      return;
    case '/': // Roller Lab marble table
      table(g, 1.06, .91, .573, blue);
      box(g, '#cfe6fa', 0, .655, 0, .953, .052, .802, true);
      for (const s of sides) {
        box(g, pink, 0, .721, s * .386, .999, .126, .071, true);
        box(g, mint, s * .244, .728, s * .083, .059, .108, .381, true);
        ball(g, s < 0 ? gold : '#9a7ad0', s * .368, .785, -s * .163, .109);
      }
      return;
    case 'Q':
      box(g, dark, 0, .607, -.139, 1.108, 1.22, .522, true);
      box(g, dark, 0, .625, .206, 1.098, .206, .325);
      for (let i = 0; i < 9; i++) {
        box(g, white, (i - 4) * .111, .744, .247, .098, .05, .274);
        if (i % 3) box(g, dark, (i - 4) * .111 - .054, .8, .193, .061, .053, .144);
      }
      badge(g, gold, 0, 1, .128, .144); return;
    case 'G': case 'h':
      box(g, '#f18c97', 0, .388, 0, 1, .785, .829, true);
      box(g, cream, 0, .791, 0, 1, .137, .931);
      for (const s of sides) {
        tube(g, white, .202 * s, .873, 0, .195, .029);
        tube(g, honey, .202 * s, .951, 0, .109, .133, 1.27);
        ball(g, s < 0 ? pink : mint, .202 * s, 1.028, 0, .157, .11, .142);
        bud(g, red, .209 * s, 1.153, 0, .049);
      }
      return;
    case '}':
      for (const s of sides) rod(g, wood, .387 * s, 0, 0, 0, 1.709, 0, .044);
      box(g, white, 0, 1, .082, .94, .978, .11);
      for (let i = 0; i < 4; i++) hoop(g, candy[i], 0, 1, .158, .318 - .06 * i);
  }
}

export function parasol(g: T.Group, h: number, c: string) {
  tube(g, honey, 0, h / 2, 0, .054, h);
  tube(g, cream, 0, h, 0, 1, .45, .053);
  for (let i = 0; i < 12; i++) {
    const s = group(g); s.rotation.y = i * TAU / 12;
    ball(s, i % 2 ? c : cream, 0, h - .028, .587, .213, .102, .514).rotation.x = .409;
    ball(s, i % 2 ? c : cream, 0, h - .238, .936, .25, .16, .115);
  }
  ball(g, gold, 0, h + .221, 0, .094);
}
function sign(g: T.Group, ch: string) {
  box(g, wood, 0, .536, 0, .134, 1.09, .143);
  box(g, honey, 0, 1.046, 0, .881, .729, .164, true);
  box(g, cream, 0, 1.046, .084, .755, .614, .053, true);
  if (ch === 'i') {
    box(g, gold, 0, 1.052, .134, .614, .33, .075, true);
    for (const s of sides) {
      ball(g, dark, s * .18, .891, .163, .081);
      box(g, blue, s * .138, 1.095, .18, .219, .142, .027);
    }
  } else if (ch === '/') {
    box(g, blue, 0, 1.046, .119, .651, .486, .04, true);
    for (const s of sides) ball(g, s < 0 ? gold : '#9a7ad0', s * .147, 1.05, .164, .111);
  } else if (ch === 'q' || ch === 'N') {
    tube(g, honey, 0, .949, .113, .016, .258, 7);
    ball(g, pink, 0, 1.151, .114, .149);
  } else if (ch === 'u') {
    ball(g, blue, 0, 1, .151, .169); tube(g, blue, 0, 1.172, .151, .147, .25, 0);
  } else if (ch === 'n') {
    for (const s of sides) ball(g, pink, s * .139, 1.054, .142, .132, .159, .065);
  } else if (ch === 'a' || ch === 'l') {
    for (const s of sides) box(g, ch === 'a' ? red : mint, s * .139, 1, .134, .262, .334, .057).rotation.z = s * .15;
  } else badge(g, pink, 0, 1.054, .147, .239);
}
export function prop(g: T.Group, ch: string) {
  if ('iaunqeljN(/'.includes(ch)) { sign(g, ch); return; }
  switch (ch) {
    case 'f': case '%': fence(g, 0, 0, ch === '%'); return;
    case 'z':
      box(g, wood, 0, .416, 0, .158, .844, .155);
      box(g, pink, 0, .847, 0, .548, .467, .667, true);
      ball(g, pink, 0, 1.029, 0, .28, .239, .345);
      box(g, dark, 0, .956, .344, .323, .074, .021);
      rod(g, red, .278, .924, 0, .278, 1.394, 0, .03);
      box(g, red, .372, 1.328, 0, .218, .147, .051);
      flowers(g, -.154, .166, white); return;
    case 'B': case '6': case '7': case 'x':
      box(g, ch === 'x' ? '#ec636b' : '#18a993', 0, .032, 0, .956, .062, .874, true);
      badge(g, gold, 0, .074, 0, .257).rotation.x = -Math.PI / 2; return;
    case 'd':
      for (const s of sides) {
        rod(g, mint, -.295, 0, -.339 + s * .18, -.295, 1.356, -.339 + s * .18, .045);
        rod(g, gold, -.26 + .19 * s, 1.23, -.213 - .19 * s, .75 + .19 * s, .171, .866 - .19 * s, .066);
      }
      for (let i = 0; i < 5; i++) rod(g, mint, -.295, i * .243, -.519, -.295, i * .243, -.154, .037);
      box(g, red, .227, .605, .308, .541, .128, 1.826, true).rotation.set(.628, .753, 0, 'YXZ'); return;
    case 'F':
      tube(g, '#c7bbce', 0, .213, 0, .872, .428); tube(g, blue, 0, .434, 0, .78, .031);
      tube(g, cream, 0, .734, 0, .218, .675, .71); tube(g, '#d1cbe2', 0, 1.076, 0, .451, .208, 1.24);
      ball(g, blue, 0, 1.193, 0, .471, .112, .471); badge(g, gold, 0, 1.646, 0, .336);
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6;
        rod(g, '#87ddff', .472 * Math.cos(a), 1.185, .472 * Math.sin(a), .619 * Math.cos(a), .438, .619 * Math.sin(a), .041);
      }
      return;
    case 'V': case 'I':
      box(g, mint, 0, .465, 0, .919, .496, .639, true);
      for (const s of sides) hoop(g, dark, .313 * s, .223, .329, .195);
      for (let i = 0; i < 6; i++) {
        const x = Math.sin(i * 2.47) * .429, y = 1.281 + i * .194, z = Math.cos(i * 2.47) * .341;
        if (ch === 'I') rod(g, cream, 0, .652, 0, x, y, z, .012);
        ball(g, ch === 'I' ? candy[i] : '#8eddeb', x, y, z, .235, .295, .235);
        bud(g, white, x - .1, y + .106, z + .18, .052);
      }
      return;
    case 'U':
      for (let i = 0; i < 5; i++) box(g, candy[i], i % 2 ? .164 : -.164, .024, .401 - i * .213, .289, .042, .188); return;
    case '&':
      for (const s of sides) for (const j of sides) tube(g, '#d69748', s * .294, .201, j * .294, .142, .416, .785);
      box(g, '#efb95c', 0, .147, 0, .616, .29, .593);
      tube(g, '#eaa452', 0, .407, 0, .215, .613, .75);
      tube(g, wood, 0, .869, 0, .024, .374); box(g, pink, .108, .998, 0, .216, .14, .01); return;
    case 'Z':
      for (let i = -3; i <= 3; i++) ball(g, i % 2 ? '#ff967e' : '#ffd9a7', i * .054, .094, 0, .062, .089, .153).rotation.y = i * -.245; return;
    case '[': parasol(g, 1.617, red); return;
    case ']': ball(g, gold, 0, .323, 0, .323); hoop(g, red, 0, .323, 0, .313).rotation.y = -.484; return;
    case ')':
      tube(g, honey, 0, 1.261, 0, .192, 2.521, .62);
      for (let i = 0; i < 8; i++) {
        const branch = group(g, 0, 2.411, 0); branch.rotation.y = i * .789;
        ball(branch, i % 2 ? '#48b255' : '#99ca39', .725, -.088, 0, .893, .165, .314).rotation.z = -.176 - (i % 2) * .371;
      }
      for (const s of sides) ball(g, wood, s * .192, 2.183, .119, .174); return;
    case '8':
      box(g, gold, 0, .343, 0, .961, .716, .831, true);
      for (const s of sides) box(g, honey, .262 * s, .349, 0, .099, .759, .859, true); return;
    case '$':
      box(g, wood, 0, .019, 0, 1, .046, 1);
      for (const s of sides) {
        ball(g, '#fd822b', .219 * s, .041, 0, .18);
        bush(g, .219 * s, .242, 0, .131);
      } return;
    case '?':
      tube(g, wood, 0, .813, 0, .065, 1.711); box(g, blue, 0, 1, 0, 1.274, .236, .222, true);
      tube(g, blue, 0, .907, 0, .271, .509, .64); ball(g, cream, 0, 1.45, 0, .341);
      for (const s of sides) ball(g, dark, .132 * s, 1.446, .309, .039);
      tube(g, gold, 0, 1.673, 0, .488, .085); tube(g, gold, 0, 1.831, 0, .264, .283, .75); return;
    case '"':
      tube(g, mint, 0, .664, 0, .036, 1.381);
      bloom(g, 0, 1.283, 0, blossoms[2], .382, -.164); ball(g, wood, 0, 1.296, .144, .136); return;
    case '9': case '{':
      pet(g, ch === '9' ? 'pony' : 'cow'); g.scale.setScalar(1.53); g.rotation.y = .911; return;
  }
}
