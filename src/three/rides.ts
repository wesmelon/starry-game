import * as T from 'three';
import type { Anim } from '../main';
import { pet } from './characters';
import { parasol } from './props';
import { batch, box, dynamic, gold, group, mint, pink, rod, sides, tube, wood } from './shapes';

// One clock drives the original cutscene, the mechanical pivot and
// Starry's seat. The seat follows the pivot in 3D, not the sprite path.
export function playSet(parent: T.Group, x: number, y: number, ch: string) {
  const frame = group(parent, x + .5, 0, y + .5);
  const pivot = group(parent, x + .5, 0, y + .5);
  const seat = new T.Vector3();
  const red = '#f0524e', blue = '#59badd';
  if (ch === 'g') {
    pivot.position.y = 2.084;
    for (const s of sides) {
      for (const j of sides) rod(frame, blue, s * .454, 0, j * .421, s * .454, 2.084, 0, .045);
      rod(pivot, wood, s * .306, 0, 0, s * .306, -1.648, 0, .018);
    }
    rod(frame, gold, -.503, 2.084, 0, .503, 2.084, 0, .059);
    box(pivot, red, 0, -1.648, 0, .697, .09, .39, true);
    seat.set(0, -1.84, .07);
  } else if (ch === 'J') {
    pivot.position.y = .545;
    tube(frame, mint, 0, .247, 0, .25, .525, .4);
    box(pivot, gold, 0, 0, 0, 2.033, .131, .333, true);
    for (const s of sides) box(pivot, red, .824 * s, .096, 0, .397, .098, .413, true);
    seat.set(-.824, -.084, 0);
  } else {
    parasol(frame, 2.216, pink);
    tube(pivot, red, 0, .111, 0, 1.011, .212);
    for (const s of sides) {
      tube(pivot, gold, s * .685, 1, 0, .051, 1.779);
      const horse = group(pivot, .689 * s, .391, 0); pet(horse, 'pony'); horse.rotation.y = s < 0 ? Math.PI : 0;
    }
    seat.set(.864, .549, 0);
  }
  batch(frame); dynamic(batch(pivot));
  if (ch === '@') dynamic(frame);
  return (anim: Anim | null) => {
    const active = anim && anim.tx === x && anim.ty === y;
    const t = active ? anim.t : 0;
    if (ch === 'g') pivot.rotation.x = Math.sin(t * 3.4) * .65;
    else if (ch === 'J') pivot.rotation.z = active ? .362 * Math.cos(t * 5.5) : -.168;
    else {
      pivot.rotation.y = active ? -(anim.ang || 0) : 0;
      frame.visible = !active;
    }
    if (active) return pivot.localToWorld(seat.clone());
  };
}
