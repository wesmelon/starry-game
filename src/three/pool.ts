import { Doll, pet } from './characters';
import { ball, batch, box, bud, cream, gold, group, hoop, pink, random, sides, tube } from './shapes';
import { Swimmer } from './swimming';
import { ToyScene } from './toys';

/** Look across two lanes. Keep both start and finish inside the UI
    frame, even at the nearer edge of the perspective view. */
export function splashDash(race: { dist: number; goal: number; time: number; duckTime: number; vel: number; phase: string }) {
  const set = new ToyScene(.602, .14, 27), root = set.root, pool = group(root), rand = random(337);
  box(pool, '#27bcdb', 0, -.111, 0, 36, .219, 16);
  for (const s of sides) {
    for (let j = -18; j <= 18; j++) {
      for (let i = 0; i < 6; i++) box(pool, (j + i) % 2 ? '#ffe6b8' : cream, j, .005, s * (3.45 + i), .985, .19, .985);
      box(pool, '#74e7e9', j, .11, s * 3.16, .989, .091, .377);
    }
    for (let j = -6; j <= 6; j++) {
      box(pool, j % 2 ? '#f4ffec' : '#44689a', s * 5.23, .012, j * .44, .237, .031, .441);
    }
    const stool = group(pool, s * 5.29, .1, -4.13);
    tube(stool, '#98c5e3', 0, .14, 0, .48, .28);
    box(stool, pink, 0, .34, 0, 1.31, .202, 1.12, true);
  }
  for (let j = -35; j <= 35; j++) {
    ball(pool, j % 2 ? '#fffef5' : Math.abs(j) > 13 ? pink : gold, j * .314, .066, 0, .147, .111, .11);
  }
  for (let i = 0; i < 157; i++) {
    bud(pool, i % 3 ? '#77e7f8' : '#bdfcff', rand() * 18 - 9, .009, rand() * 5.63 - 2.81, .06 + rand() * .21, .014, .035);
  }
  batch(pool, true);
  const starry = new Doll('starry', true), swimmer = new Swimmer(starry);
  root.add(starry.root); starry.root.scale.setScalar(1.46);
  const duck = group(root); pet(duck, 'duck'); batch(duck, true); duck.scale.setScalar(1.9);
  const ring = hoop(root, '#b9faff', 0, .027, -1.54, .61);
  ring.rotation.x = -Math.PI / 2;
  const coach = new Doll('coach'); root.add(coach.root); coach.root.position.set(-3.38, .117, -3.76);
  set.animate = t => {
    const done = race.phase === 'result';
    const progress = Math.min(1, race.dist / race.goal);
    starry.root.position.set(-4.91 + 9.82 * progress, 0, 1.586);
    starry.root.rotation.y = done ? .33 : 1.224;
    swimmer.paddle(t, done ? 0 : race.vel / 24);
    duck.position.set(-4.91 + 9.82 * Math.min(1, race.time / race.duckTime), -.31 + .056 * Math.sin(4 * t), -1.54);
    ring.position.x = duck.position.x - .14;
    ring.scale.set(.739 + .069 * Math.sin(t * 4), .455, .117);
    duck.rotation.set(0, 1.27, Math.sin(6 * t) * .09);
    coach.pose(t, 0, true);
  };
  return set;
}
