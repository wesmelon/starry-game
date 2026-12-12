import { SpriteLib } from './sprites';
import type { Dir } from './types';

/** Classic mode: an upright face, paddling hands and a trailing wake.
    Coordinates are relative to the waterline, not the walking feet. */
export function drawSwimmer(g: CanvasRenderingContext2D, dir: Dir, x: number, y: number, scale: number, t: number, moving: boolean) {
  const c = SpriteLib.chr('starry', dir, 0), side = dir === 'left' || dir === 'right';
  const dx = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
  const dy = dir === 'down' ? 1 : dir === 'up' ? -1 : 0;
  const stroke = t * (moving ? 7 : 3), bob = Math.sin(t * 3) * .6;
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(scale, scale);
  g.strokeStyle = '#d7fcff'; g.lineWidth = .6;
  g.beginPath(); g.ellipse(0, 0, 7 + bob, 2.1, 0, 0, 7); g.stroke();
  if (moving) {
    for (let i = 0; i < 9; i++) {
      const age = (t * 1.83 + i * .11) % 1, r = 1.5 * (1 - age);
      const a = (i % 2 ? 1 : -1) * (3 + age * 3), b = 4 + age * 11;
      g.fillStyle = '#edffff';
      g.fillRect(-b * dx + dy * a, -b * dy * .59 + dx * a * .32, r, r);
    }
  }
  const hand = (s: number) => {
    const reach = Math.sin(stroke) * (moving ? 4.5 : 2) * s;
    const hx = side ? dx * (reach - 1) : s * (6 + Math.cos(stroke));
    const hy = side ? s * 1.5 : dy * reach * .58;
    g.fillStyle = '#ffbf95'; g.fillRect(hx - 1.5, hy - 1, 3, 2);
    g.fillStyle = '#f5ffff'; g.fillRect(hx - 2, hy + .88, 4, .65);
  };
  hand(-1);
  g.drawImage(c, 0, 0, c.width, 8, -c.width / 2, -8.5 + bob, c.width, 8);
  hand(1);
  g.restore();
}
