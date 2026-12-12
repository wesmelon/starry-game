import * as T from 'three';
import type { Doll } from './characters';
import { bud, dynamic, group, hoop, TAU } from './shapes';

/** Shared by the pool race and free swimming. The wake sits on the
    surface in the swimmer's local frame, never on a tap destination. */
export class Swimmer {
  private wake = group(this.doll.root);
  private ripples = [0, 1].map(() => hoop(this.wake, '#abf5ff', 0, .029, 0, 1));
  private drops = Array.from({ length: 14 }, (_, i) =>
    bud(this.wake, i % 3 ? '#ffffff' : '#85eafa', 0, 0, 0, .05));
  private stroke = 0;
  private power = 0;
  private last = 0;

  constructor(private doll: Doll) {
    dynamic(this.wake);
    this.rest();
  }
  rest() {
    this.wake.visible = false;
    this.power = 0;
  }
  paddle(t: number, speed: number) {
    const dt = Math.min(.15, Math.max(0, t - this.last));
    this.last = t;
    this.power = T.MathUtils.damp(this.power, Math.min(1, speed), 8, dt);
    this.stroke += dt * (2.6 + 4.1 * this.power);
    const p = this.power;
    this.doll.swim(t, this.stroke, p);
    this.wake.visible = true;
    this.ripples.forEach((ring, i) => {
      const age = (this.stroke / TAU + i * .5) % 1;
      ring.position.z = -p * age * .81;
      ring.rotation.x = -Math.PI / 2;
      ring.scale.set(.36 + age * .38, .32 + age * .27 + p * .31, .14 * (1 - age));
      ring.position.y = .029 - .11 * age;
    });
    this.drops.forEach((drop, i) => {
      const side = i % 2 ? 1 : -1, kick = i >= 8;
      const age = (this.stroke / TAU + (i % 2) * .5 + Math.floor(i / 2) * .137) % 1;
      const arc = Math.sin(Math.PI * age);
      drop.position.set(side * (kick ? .086 + age * .31 : .42 + .29 * age),
        .018 + arc * (.025 + p * (.095 + .069 * (i % 3))), kick ? -.72 - age * .84 : .042 - age * .71);
      drop.scale.setScalar((kick ? p : .45 + .55 * p) * arc * (.038 + .016 * (i % 3)));
    });
  }
}
