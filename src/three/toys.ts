import * as T from 'three';
import { badge, ball, box, cream, discard, gold, group, pink, sides, TAU } from './shapes';

/** A tabletop shot, separate from the live town (or title garden). At
    the focus point one unit spans 100 UI pixels, even on wide phones. */
export class ToyScene {
  readonly scene = new T.Scene();
  readonly root = group(this.scene);
  readonly camera: T.PerspectiveCamera;
  animate: (t: number) => void = () => {};

  constructor(pitch: number, focus: number, distance = 16) {
    this.camera = new T.PerspectiveCamera(360 / Math.PI * Math.atan(3.84 / distance), 1, .1, 80);
    this.camera.position.set(0, focus + distance * Math.sin(pitch), distance * Math.cos(pitch));
    this.camera.lookAt(0, focus, 0);
    this.camera.updateMatrixWorld();
    const key = new T.DirectionalLight('#fff3d9', 1.98);
    key.position.set(-6, 9, 7);
    const rim = new T.DirectionalLight('#ffeab5', .96);
    rim.position.set(2, 4, -6);
    this.scene.add(new T.HemisphereLight('#fffffa', '#ffd4f3', 2.12), key, rim);
  }
  /** Label a moving toy in the same 1248 × 768 coordinates as a tap.
      The expanded camera sees extra scenery outside this rectangle. */
  project(x: number, y: number, z: number) {
    const camera = this.camera;
    const p = new T.Vector3(x, y, z).project(camera);
    return { x: 624 + p.x * 384 * camera.aspect / camera.zoom, y: 384 - p.y * 384 / camera.zoom };
  }
  dispose() { discard(this.root); }
}

/** Tiny toy eyes, blush and painted smile, facing the camera. */
export function smile(parent: T.Group, x: number, y: number, z: number, size: number) {
  const face = group(parent, x, y, z);
  face.scale.setScalar(size);
  for (const s of sides) {
    ball(face, '#53273e', s * .42, 0, -.074, .089, .143, .083);
    ball(face, '#ffffff', s * .42 - .019, .047, .002, .033);
    ball(face, '#ff8087', s * .68, -.139, -.167, .14, .072, .067).rotation.y = s * .42;
  }
  ball(face, '#66243b', 0, -.13, 0, .139, .108, .036);
  ball(face, '#ff7986', 0, -.165, .025, .085, .053, .02);
}

/** Scalloped shop awning, also frames the toy shelf. */
export function awning(g: T.Group, z: number, y: number, color: string) {
  for (let i = -16; i <= 16; i++) {
    const c = i % 2 ? color : cream;
    box(g, c, i * .88, y + .83, z, .88, 1.7, .29);
    ball(g, c, i * .88, y, z, .444, .423, .172, true);
  }
}

/** A burst of chunky wooden stars. Re-use a fixed set on every turn. */
export function sparkles(parent: T.Group) {
  const stars = Array.from({ length: 12 }, (_, i) => {
    return badge(parent, [gold, cream, pink, '#5befea'][i % 4], 0, 0, 0, .144);
  });
  return (x: number, y: number, z: number, p: number) => {
    stars.forEach((star, i) => {
      star.visible = p > 0 && p < 1;
      if (!star.visible) return;
      const a = i * TAU / stars.length, r = (.5 + (i % 3) * .21) * (1 + 1.7 * p);
      star.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r + 3 * p * (1 - p), z + Math.sin(a * 3) * p);
      star.rotation.set(0, Math.sin(i + p * 9), i + p * 4);
      star.scale.setScalar(.209 * Math.sin(Math.PI * Math.sqrt(p)));
    });
  };
}
