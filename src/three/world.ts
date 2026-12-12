import * as T from 'three';
import { Entities } from '../entities';
import { Maps } from '../maps';
import { SpriteLib } from '../sprites';
import type { Dir, GView } from '../types';
import type { Anim, AnimState, NpcState, Part } from '../main';
import { bicycle, Doll, pet } from './characters';
import { Controls, label } from './hud';
import { Land } from './land';
import { batch, discard, dynamic, group, hoop, shadow, TAU } from './shapes';
import { Stage } from './stage';
import { Swimmer } from './swimming';
import { titlePick } from './title';

type Position = { x: number; y: number };
type Place = Position & { map: string };
type Ctx = CanvasRenderingContext2D;
interface Frame {
  day: GView; time: number; outfit: string; toys: string[]; fed: Record<string, number>;
  player: Place & { dir: Dir; heading?: number; riding: boolean; swimming: boolean; moving: boolean; animT: number };
  bike: Place; animals: AnimState[]; npcs: Record<string, NpcState>;
  butterflies: (Position & { c: string })[]; parts: Part[];
  walk: Position | null; anim: Anim | null; hint: boolean; free: boolean;
}
const yaw: Record<Dir, number> = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };

/** Render only: the old game loop still owns the clock, schedules,
    collision, cutscene timing, minigames and save state. */
export class WorldView {
  readonly controls = new Controls();
  readonly stage: Stage;
  private map = '';
  private land!: Land;
  private outfit = '';
  private starry!: Doll;
  private lead!: T.Group;
  private shade!: T.Mesh;
  private swimmer!: Swimmer;
  private people = new Map<string, Doll>();
  private pets = new Map<string, T.Group>();
  private bike!: T.Group;
  private marker!: T.Group;
  private hits: { x: number; top: number; bottom: number; radius: number; spot: Position }[] = [];
  private previous = 0;

  static open(canvas: HTMLCanvasElement) {
    if (!window.WebGL2RenderingContext || new URLSearchParams(location.search).has('classic')) return null;
    const output = document.createElement('canvas');
    const context = output.getContext('webgl2', { alpha: true, antialias: true });
    if (!context) return null;
    const gl = new T.WebGLRenderer({ canvas: output, context, alpha: true, antialias: true });
    return new WorldView(gl, canvas);
  }
  private constructor(gl: T.WebGLRenderer, canvas: HTMLCanvasElement) { this.stage = new Stage(gl, canvas); }
  title(g: Ctx, t: number, saved: boolean, sel: number) {
    this.stage.title(g, t, saved, sel);
    this.controls.title(g);
  }
  titleHit = titlePick;
  private enter(f: Frame) {
    this.stage.clear(); this.people.clear(); this.pets.clear();
    this.map = f.player.map;
    const set = this.stage.set;
    this.land = new Land(set, this.map, f.toys, f.butterflies);
    this.outfit = '';
    this.lead = group(set); this.shade = shadow(this.lead, 0, 0, 1.13, 1.036);
    this.bike = group(set); bicycle(this.bike); dynamic(batch(this.bike));
    this.marker = group(set); hoop(this.marker, '#ff71ae', 0, .05, 0, .274).rotation.x = Math.PI / 2;
    dynamic(this.marker);
  }
  private hit(spot: Position, height: number, width: number) {
    const foot = this.stage.project(spot.x, spot.y);
    const p = this.stage.project(spot.x, spot.y, height);
    this.hits.push({ x: foot.x, top: p.y, bottom: foot.y + 6, radius: width, spot });
    return p;
  }
  pick(x: number, y: number): Position {
    // Nameplates and nearer bodies win over a floor tile behind a head.
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (Math.abs(h.x - x) < h.radius && y >= h.top && y <= h.bottom) return { x: h.spot.x, y: h.spot.y };
    }
    return this.stage.unproject(x, y);
  }
  draw(g: Ctx, f: Frame) {
    const { player: p, day, time, anim } = f;
    if (p.map !== this.map) this.enter(f);
    const dt = Math.min(.1, time - this.previous); this.previous = time;
    const set = this.stage.set;
    if (this.outfit !== f.outfit) {
      if (this.outfit) discard(this.starry.root);
      this.outfit = f.outfit; this.starry = new Doll('starry'); this.lead.add(dynamic(this.starry.root));
      this.swimmer = new Swimmer(this.starry);
    }
    let seat: T.Vector3 | undefined;
    for (const ridePose of this.land.rides) seat = ridePose(anim) ?? seat;
    this.stage.follow(time, day.hour, seat && anim ? anim.tx + .5 : p.x, seat && anim ? anim.ty + .5 : p.y, this.land.room);
    this.land.update(this.stage, p.x, p.y, time);
    const unit = this.stage.unit;
    this.hits = [];
    if (!this.land.room && day.hour > 18) {
      // Tiny fireflies hover in fixed patches rather than drifting with
      // the camera. Their glows fade up with the evening ambience.
      g.save();
      for (let i = 0; i < 160; i++) {
        const x = (i * 113.4) % 64 + Math.sin(time + i), z = (i * 47.3) % 46;
        if (Math.hypot(x - p.x, z - p.y) > 12) continue;
        const pt = this.stage.project(x, z, 1 + .4 * Math.sin(i + time * .8));
        g.globalAlpha = Math.min(1, (day.hour - 18) / 1.5) * (.5 + .5 * Math.sin(time * 2 + i));
        g.shadowBlur = 15; g.shadowColor = '#ffdf47'; g.fillStyle = '#fffb94';
        g.beginPath(); g.arc(pt.x, pt.y, 3, 0, TAU); g.fill();
      }
      g.restore();
    }
    for (const spot of this.land.targets) {
      if (Math.hypot(spot.x - p.x, spot.y - p.y) > 16) continue;
      const pt = this.hit(spot, spot.height, unit * .41);
      if (!spot.label || !f.free) continue;
      if (spot.label === 'Exit') {
        // Keep a way out on screen even when zoomed right into a room.
        pt.x = T.MathUtils.clamp(pt.x, 55, 1136); pt.y = T.MathUtils.clamp(pt.y, 143, 629);
        if (pt.y > 487) pt.x = T.MathUtils.clamp(pt.x, 328, 944);
        const feet = this.stage.project(p.x, p.y);
        if (Math.abs(pt.x - feet.x) < unit * .5 + 40 && pt.y > feet.y - unit && pt.y < feet.y + 45)
          pt.x = feet.x + (feet.x < 624 ? 1 : -1) * (unit * .5 + 40);
      }
      if (pt.y > 122 && pt.y < 661 && pt.x > 54 && pt.x < 1190) {
        g.font = '600 17px Fredoka, sans-serif';
        const inset = 17 + g.measureText(spot.label).width / 2;
        pt.x = T.MathUtils.clamp(pt.x, inset, 1248 - inset);
        const w = label(g, spot.label, pt.x, pt.y);
        this.hits.push({ x: pt.x, top: pt.y - 41, bottom: pt.y, radius: w / 2, spot });
      }
    }
    const ride = p.riding;
    const bob = Math.sin(time * 3.9);
    const swimming = p.swimming && !anim && !ride;
    let lift = ride ? .284 : 0;
    if (anim) {
      const q = anim.t / anim.dur;
      if (anim.type === 'slide') lift = 1.181 * Math.max(0, Math.min(q / .35, 1 - Math.max(0, q / .35 - 1) ** 2));
      if (seat) lift = seat.y;
      if (anim.type === 'pony') lift = .56 + .085 * bob;
      if (anim.type === 'hop' || anim.type === 'bounce') lift = .37 * Math.abs(Math.sin(anim.t * 6));
      if (anim.type === 'bath') lift = -.115;
    }
    this.lead.position.set(seat?.x ?? p.x, 0, seat?.z ?? (anim?.type === 'bath' ? anim.ty + .51 : p.y));
    const hero = this.starry.root;
    hero.position.y = lift;
    const angle = (p.moving || swimming) && p.heading != null ? p.heading : yaw[p.dir] - .08;
    hero.rotation.y += Math.atan2(Math.sin(angle - hero.rotation.y), Math.cos(angle - hero.rotation.y)) * (1 - Math.exp(-dt * 16));
    this.shade.visible = !swimming;
    if (swimming) this.swimmer.paddle(time, p.moving ? 1 : 0);
    else {
      this.swimmer.rest();
      this.starry.pose(time, p.moving ? Math.sin(p.animT * (ride ? 13 : 10)) : 0, false, ride || !!seat);
    }
    this.marker.visible = !!f.walk;
    this.marker.position.set(f.walk?.x ?? p.x, 0, f.walk?.y ?? p.y);
    this.marker.scale.setScalar(1 + .142 * Math.sin(time * 6));
    this.bike.visible = ride || f.bike.map === this.map;
    this.bike.position.set(ride ? p.x : f.bike.x, 0, ride ? p.y : f.bike.y);
    this.bike.rotation.y = ride ? hero.rotation.y : -Math.PI / 2;
    if (!ride && this.bike.visible) this.hit(f.bike, .825, .639 * unit);
    for (const n of Entities.NPCS) {
      const ns = f.npcs[n.id];
      let person = this.people.get(n.id);
      if (!ns || ns.map !== this.map) { if (person) person.root.visible = false; continue; }
      if (!person) {
        person = new Doll(n.sprite); this.people.set(n.id, person); set.add(dynamic(person.root)); shadow(person.root, 0, 0, 1.062, .922);
      }
      person.root.visible = true;
      person.root.position.set(ns.x, 0, ns.y);
      person.root.rotation.y = yaw[ns.dir];
      person.pose(time, ns.moving ? Math.sin(8 * ns.animT) : 0);
      if (anim?.type === 'dinner' && ['mom', 'dad', 'isaac'].includes(n.id)) {
        const offset = n.id === 'mom' ? -1.6 : n.id === 'dad' ? 1.6 : 0;
        person.root.position.set(anim.tx + 1 + offset, 0, anim.ty + (offset ? .486 : -.397));
        person.root.rotation.y = offset ? -Math.sign(offset) * Math.PI / 2 : 0;
      }
      const head = this.hit(ns, person.height, unit * .427);
      const distance = Math.hypot(ns.x - p.x, ns.y - p.y);
      if (f.free && distance < 5.5 && distance > 1.6) {
        const w = label(g, n.name, head.x, head.y - 5, '#a14b68');
        this.hits.push({ x: head.x, top: head.y - 46, bottom: head.y, radius: w / 2, spot: ns });
      }
    }
    const critter = (id: string, kind: string, s: Position & { dir: Dir; t: number }) => {
      let root = this.pets.get(id);
      if (!root) {
        root = group(set); pet(root, kind); dynamic(batch(root)); shadow(root, 0, 0, .81, .81); this.pets.set(id, root);
      }
      root.position.set(s.x, (kind === 'duck' ? -.113 : .015) + .015 * Math.sin(s.t * 3), s.y);
      root.rotation.y = yaw[s.dir] * .76;
    };
    for (const s of f.animals) if (s.a.map === p.map) {
      critter(s.a.id, s.a.kind, s);
      const top = this.hit(s, .819, .382 * unit);
      if (f.free && f.fed[s.a.id] !== day.day) {
        const y = top.y - 14 + 3 * Math.sin(time * 3);
        g.fillStyle = '#fffaf1'; g.beginPath(); g.arc(top.x, y, 15, 0, TAU); g.fill();
        g.drawImage(SpriteLib.icon('cookie'), top.x - 10, y - 10, 20, 20);
        this.hits[this.hits.length - 1].top = y - 16;
      }
    }
    if (this.map === 'town') Entities.DUCKS.forEach((d, i) => critter('duck' + i, 'duck', d));
    this.stage.render();
    this.controls.world(g, day, this.stage.yaw, Maps.get(p.map).label, f.free);
    if (f.hint) {
      const head = this.stage.project(p.x, p.y, swimming ? .98 : this.starry.height + lift);
      label(g, 'E', head.x, head.y - 7, '#d94676');
      this.controls.action(head.x, head.y - 28);
    }
    for (const part of f.parts) {
      const { x, y } = this.stage.project(part.x, part.y, .6 + part.t);
      g.save(); g.globalAlpha = Math.max(0, 1 - part.t / part.dur);
      if (part.kind === 'spark') { g.fillStyle = '#ffed67'; g.fillRect(x - 6, y - 2, 12, 4); g.fillRect(x - 2, y - 6, 4, 12); }
      else { g.strokeStyle = '#cffaff'; g.beginPath(); g.arc(x, y, part.r || 6, 0, TAU); g.stroke(); }
      g.restore();
    }
  }
}
