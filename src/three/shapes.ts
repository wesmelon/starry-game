/* The little wooden-toy construction kit. Y is height; (x,z) is the
   game's (x,y) in tiles. Models face +Z and stand on their local origin. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const cream = '#fff3cf', pink = '#ff6795', gold = '#ffbd37', wood = '#af633b', mint = '#48c6ad';
export const sides = [-1, 1];
export const TAU = Math.PI * 2;
export function random(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

const sphere = new T.SphereGeometry(1, 12, 9);
const small = new T.SphereGeometry(1, 8, 5);
const smooth = new T.SphereGeometry(1, 32, 22);
// Tiny, smooth-shaded petals and grass only span a few pixels in play.
const speck = new T.IcosahedronGeometry(1);
speck.setAttribute('normal', speck.getAttribute('position'));
const cube = new T.BoxGeometry();
const cushion = new RoundedBoxGeometry(1, 1, 1, 1, .14);
const ring = new T.TorusGeometry(1, .105, 8, 32);
const tubes = new Map<number, T.CylinderGeometry>();
const star = new T.Shape();
for (let i = 0; i < 10; i++) {
  const r = i % 2 ? .5 : .92, a = i * Math.PI / 5;
  const x = Math.sin(a) * r, y = Math.cos(a) * r;
  if (i) star.lineTo(x, y); else star.moveTo(x, y);
}
star.closePath();
const starGeo = new T.ExtrudeGeometry(star, { depth: .14, bevelThickness: .08, bevelSize: .07, bevelSegments: 2 });
starGeo.center();
const paints = new Map<string, T.MeshLambertMaterial>();
const white = paint('#ffffff');
// Glazing shares a single emissive material so every cottage can light
// up together, independently of the sun and the colour of the walls.
export const glazing = new T.MeshLambertMaterial({ color: '#80c8ed', emissive: '#ffae4f', emissiveIntensity: 0 });
function paint(color: string) {
  let p = paints.get(color);
  if (!p) {
    p = new T.MeshLambertMaterial({ color });
    paints.set(color, p);
  }
  return p;
}
function piece(g: T.Object3D, geometry: T.BufferGeometry, color: string,
               x: number, y: number, z: number, w: number, h: number, d: number) {
  const m = new T.Mesh(geometry, paint(color));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
export function ball(g: T.Object3D, c: string, x: number, y: number, z: number, w: number, h = w, d = w, fine = false) {
  return piece(g, fine ? smooth : sphere, c, x, y, z, w, h, d);
}
export function bud(g: T.Object3D, c: string, x: number, y: number, z: number, w: number, h = w, d = w) {
  return piece(g, small, c, x, y, z, w, h, d);
}
export function box(g: T.Object3D, c: string, x: number, y: number, z: number, w: number, h: number, d: number, round = false) {
  return piece(g, round ? cushion : cube, c, x, y, z, w, h, d);
}
export function hoop(g: T.Object3D, c: string, x: number, y: number, z: number, r: number) {
  return piece(g, ring, c, x, y, z, r, r, r);
}
export function badge(g: T.Object3D, c: string, x: number, y: number, z: number, r: number) {
  return piece(g, starGeo, c, x, y, z, r, r, r);
}
export function tube(g: T.Object3D, c: string, x: number, y: number, z: number, r: number, h: number, top = 1) {
  let geo = tubes.get(top);
  if (!geo) { geo = new T.CylinderGeometry(top, 1, 1, 20); tubes.set(top, geo); }
  return piece(g, geo, c, x, y, z, r, h, r);
}
const up = new T.Vector3(0, 1, 0);
export function rod(g: T.Object3D, c: string, x: number, y: number, z: number, a: number, b: number, d: number, r: number) {
  const v = new T.Vector3(a - x, b - y, d - z);
  const m = tube(g, c, (x + a) / 2, (y + b) / 2, (z + d) / 2, r, v.length());
  m.quaternion.setFromUnitVectors(up, v.normalize());
  return m;
}

/** Collapse rigid parts into one draw per primitive, preserving a movable
    pivot for each limb, section of wall, etc. Geometry is shared across maps. */
export function batch(root: T.Group, closeUp = false) {
  const sets = new Map<T.BufferGeometry, T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>[]>();
  const glass: T.Mesh[] = [];
  const collect = (parent: T.Object3D, transform: T.Matrix4) => {
    for (const p of parent.children) {
      p.updateMatrix();
      p.matrixWorld.multiplyMatrices(transform, p.matrix);
      if (p instanceof T.Mesh) {
        if (p.material === glazing) { glass.push(p); continue; }
        let shape = p.geometry;
        if (!closeUp) {
          const size = p.matrixWorld.getMaxScaleOnAxis();
          if (shape === smooth) shape = sphere;
          else if (shape === sphere && size < .45) shape = small;
          else if (shape === small && size < .24) shape = speck;
        }
        if (!sets.has(shape)) sets.set(shape, []);
        sets.get(shape)!.push(p);
      } else collect(p, p.matrixWorld);
    }
  };
  collect(root, new T.Matrix4());
  root.clear();
  for (const pane of glass) {
    pane.matrixWorld.decompose(pane.position, pane.quaternion, pane.scale);
    root.add(pane);
  }
  for (const [geo, meshes] of sets) {
    const m = new T.InstancedMesh(geo, white, meshes.length);
    meshes.forEach((part, i) => {
      m.setMatrixAt(i, part.matrixWorld);
      m.setColorAt(i, part.material.color);
    });
    m.castShadow = geo !== speck;
    m.receiveShadow = true;
    root.add(m);
  }
  return root;
}

export function dynamic(g: T.Group) {
  g.traverse(child => { child.castShadow = false; });
  return g;
}

export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
const plane = new T.PlaneGeometry();
let shade: T.MeshBasicMaterial;
/** Soft contact, in addition to the sun's directional shadow. */
export function shadow(g: T.Object3D, x: number, z: number, w: number, d: number, y = .012) {
  if (!shade) {
    const map = canvasTexture(64, 64, ctx => {
      const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
      grad.addColorStop(0, '#36193388'); grad.addColorStop(.55, '#46274245'); grad.addColorStop(1, '#46274200');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 64, 64);
    });
    shade = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  }
  const m = new T.Mesh(plane, shade);
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(w, d, 1);
  g.add(m);
  return m;
}
export function ground(g: T.Object3D, map: T.Texture, x: number, z: number, w: number, d: number, y = 0) {
  const m = new T.Mesh(plane, new T.MeshLambertMaterial({ map }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(w, d, 1);
  m.receiveShadow = true; g.add(m);
  return m;
}
/** Dispose only local buffers and painted surfaces, not shared primitives. */
export function discard(root: T.Object3D) {
  root.traverse(p => {
    if (p instanceof T.InstancedMesh) p.dispose();
    if (p instanceof T.Mesh && p.geometry === plane && p.material !== shade) {
      p.material.map.dispose(); p.material.dispose();
    }
  });
  root.removeFromParent();
}
