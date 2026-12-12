import { Maps } from './maps';

type Point = { x: number; y: number };

/** A tap can see over a table, through a doorway or across a fence.
    Find a short route on the existing collision grid, then skip any
    intermediate tile centres we can walk past in a straight line. */
export function route(map: string, from: Point, to: Point, blocked: (x: number, y: number) => boolean): Point[] {
  const { w, h } = Maps.size(map);
  const index = (x: number, y: number) => Math.floor(y) * w + Math.floor(x);
  const point = (i: number) => ({ x: i % w + .5, y: Math.floor(i / w) + .61 });
  const goal = index(to.x, to.y), start = index(from.x, from.y - .1);
  if (goal === start || to.x < 0 || to.y < 0 || to.x >= w || to.y >= h) return [];
  function clear(a: Point, b: Point) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const n = Math.ceil(Math.hypot(dx, dy) * 10);
    for (let j = 1; j <= n; j++) {
      const x = a.x + dx * j / n, y = a.y + dy * j / n;
      if (blocked(x, y) || (index(x, y - .1) !== goal && Maps.warpAt(map, Math.floor(x), Math.floor(y - .1)))) return false;
    }
    return true;
  }
  if (clear(from, to)) return [];
  const prev = new Int32Array(w * h).fill(-1);
  const queue = [start]; prev[start] = start;
  for (let i = 0; i < queue.length && prev[goal] < 0; i++) {
    const here = queue[i];
    for (const next of [here - w, here + w, here - 1, here + 1]) {
      if (prev[next] !== -1 || Math.abs(here % w - next % w) > 1) continue;
      const p = point(next);
      // A solid final tile is a thing to stand *beside* and poke.
      if (next !== goal && (blocked(p.x, p.y) || Maps.warpAt(map, Math.floor(p.x), Math.floor(p.y)))) continue;
      prev[next] = here; queue.push(next);
    }
  }
  if (prev[goal] < 0) return [];
  const path: Point[] = [];
  for (let i = prev[goal]; i !== start; i = prev[i]) path.push(point(i));
  const turns: Point[] = [];
  let anchor = from;
  for (let i = path.length - 1; i >= 0; i--) {
    if (i > 0 && clear(anchor, path[i - 1])) continue;
    turns.push(path[i]); anchor = path[i];
  }
  return turns;
}
