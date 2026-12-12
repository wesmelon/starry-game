import { AudioSys } from '../audio';
import { Touch } from '../touch';
import { UI } from '../ui';
import type { GView } from '../types';

type Ctx = CanvasRenderingContext2D;
const ink = '#643951', paper = '#fff9e7', berry = '#eb4776';
function rect(g: Ctx, x: number, y: number, w: number, h: number, color: string) {
  g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
}
function panel(g: Ctx, x: number, y: number, w: number, h: number) {
  rect(g, x, y + 5, w, h, '#532c5540'); rect(g, x, y + 3, w, h, '#e8bd96'); rect(g, x, y, w, h, paper);
}
function text(g: Ctx, value: string, x: number, y: number, size: number, color = ink) {
  g.fillStyle = color; g.font = `600 ${size}px Fredoka, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(value, x, y);
}
function star(g: Ctx, x: number, y: number, r: number) {
  g.fillStyle = '#ffd63e'; g.strokeStyle = '#ed9630'; g.lineWidth = r * .17; g.lineJoin = 'round'; g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, b = r * (i % 2 ? .58 : 1);
    g.lineTo(x + b * Math.sin(a), y - b * Math.cos(a));
  }
  g.closePath(); g.stroke(); g.fill();
}
function heart(g: Ctx, x: number, y: number) {
  g.beginPath(); g.moveTo(x, y + 14);
  for (const s of [-1, 1]) {
    g.bezierCurveTo(x + s * 28, y - 5, x + s * 10, y - 23, x, y - 9);
    if (s === -1) g.moveTo(x, y + 14);
  }
  g.fillStyle = '#ff5c83'; g.fill();
}
function icon(g: Ctx, name: string) {
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = ink; g.lineWidth = 4;
  if (name === 'sound') {
    g.beginPath(); g.moveTo(-13, -5); g.lineTo(-8, -5); g.lineTo(0, -11); g.lineTo(0, 11); g.lineTo(-8, 5); g.lineTo(-13, 5); g.closePath(); g.fill(); g.stroke();
    if (!AudioSys.muted) {
      for (const r of [7, 14]) { g.beginPath(); g.arc(0, 0, r, -.68, .68); g.stroke(); }
    } else { g.beginPath(); g.moveTo(7, -4); g.lineTo(15, 4); g.moveTo(7, 4); g.lineTo(15, -4); g.stroke(); }
  } else if (name === 'full') {
    for (let i = 0; i < 4; i++) {
      const a = document.fullscreenElement ? 5 : 12, b = 17 - a;
      g.beginPath(); g.moveTo(a, b); g.lineTo(a, a); g.lineTo(b, a); g.stroke(); g.rotate(Math.PI / 2);
    }
  } else if (name === 'book') {
    rect(g, -13, -14, 26, 29, '#41b3be'); rect(g, -10, 9, 23, 4, 'white'); star(g, 0, -3, 8);
  } else if (name === 'journal') heart(g, 0, 0);
  else if (name === 'map') {
    for (let i = -1; i <= 1; i++) {
      g.fillStyle = i ? '#61c586' : '#f3ba55'; g.beginPath();
      const x = 10 * i - 5, dy = i ? 2 : -2;
      g.moveTo(x, -12 + dy); g.lineTo(x + 10, -12 - dy); g.lineTo(x + 10, 12 - dy); g.lineTo(x, 12 + dy); g.fill();
    }
    rect(g, 3, -11, 9, 9, berry);
  } else if (name === 'music') text(g, AudioSys.musicOn ? '♫' : '×', 0, 0, 29);
}

/** Rebuilt alongside each picture, so the same bounds answer clicks,
    fingers, and key-equivalent actions. */
export class Controls {
  private buttons: { name: string; x: number; y: number; r: number }[] = [];
  action(x: number, y: number) { this.buttons.push({ x, y, r: 24, name: 'action' }); }
  hit(x: number, y: number) {
    return this.buttons.find(b => Math.hypot(x - b.x, y - b.y) < b.r)?.name;
  }
  private button(g: Ctx, name: string, x: number, y: number, r: number) {
    panel(g, x - r, y - r, r * 2, r * 2);
    g.save(); g.translate(x, y); icon(g, name); g.restore();
    this.buttons.push({ name, x, y, r: r + 3 });
  }
  title(g: Ctx) {
    this.buttons = [];
    if (document.fullscreenEnabled) this.button(g, 'full', 1192, 56, 29);
    this.button(g, 'sound', document.fullscreenEnabled ? 1118 : 1192, 56, 29);
  }
  world(g: Ctx, day: GView, angle: number, location: string, free: boolean) {
    this.buttons = [];
    const hour = Math.floor(day.tmin / 60);
    const clock = `${hour % 12 || 12}:${String(Math.floor(day.tmin % 60)).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
    panel(g, 22, 20, 307, 76);
    if (hour >= 19) {
      rect(g, 36, 39, 36, 36, '#ad8bea'); rect(g, 48, 34, 30, 30, paper);
    } else {
      g.save(); g.translate(59, 57);
      for (let i = 0; i < 8; i++) { rect(g, 15, -2, 7, 4, '#ffac26'); g.rotate(Math.PI / 4); }
      rect(g, -12, -12, 24, 24, '#ffc430'); g.restore();
    }
    const name = UI.DAY_NAMES[day.dow];
    const weekday = name.length > 7 || day.day > 9 ? name.slice(0, 3) : name;
    text(g, `${weekday} · Day ${day.day}`, 156, 43, 19);
    text(g, clock, 273, 43, 19, berry);
    text(g, UI.planFor(day.dow), 194, 71, 17, '#986078');
    panel(g, 849, 28, 188, 54); heart(g, 878, 55);
    rect(g, 903, 47, 115, 16, '#ead6ca');
    if (day.energy > 0) rect(g, 903, 47, Math.max(8, 115 * day.energy / 100), 16, day.energy < 25 ? '#ee6f49' : '#ff7097');
    const treats = [day.treats ? `${day.treats} treats` : '', day.duckFood ? `${day.duckFood} ducky` : ''].filter(Boolean);
    if (day.energy < 20 || treats.length) {
      rect(g, 858, 91, 172, 31, '#532a4ac9'); text(g, day.energy < 20 ? 'So sleepy…' : treats.join(' · '), 944, 107, 15, paper);
    }
    panel(g, 1051, 28, 100, 54); star(g, 1079, 55, 18); text(g, String(day.stars), 1120, 55, 24);
    if (free) this.button(g, 'sound', 1195, 55, 27);
    if (!free) return;
    if (!Touch.on()) {
      ['book', 'journal', 'map', 'music'].forEach((name, i) => {
        const x = 49 + i * 65;
        this.button(g, name, x, 706, 27);
        rect(g, x + 9, 716, 21, 21, ink); text(g, 'BJMN'[i], x + 19.5, 727, 14, paper);
      });
      rect(g, 816, 686, 408, 48, '#452346ba');
      text(g, 'WASD   Move     E   Interact     Q / R   Rotate', 1020, 710, 18, paper);
    }
    rect(g, 491, 640, 266, 37, '#452346ad'); text(g, location, 624, 659, 19, paper);
    panel(g, 531, 684, 186, 59);
    for (const s of [-1, 1]) {
      const x = 624 + 61 * s;
      g.beginPath(); g.moveTo(x - 4 * s, 704); g.lineTo(x + 6 * s, 714); g.lineTo(x - 4 * s, 724);
      g.strokeStyle = ink; g.lineWidth = 5; g.lineJoin = g.lineCap = 'round'; g.stroke();
      this.buttons.push({ x, y: 714, name: s < 0 ? 'turnLeft' : 'turnRight', r: 31 });
    }
    g.save(); g.translate(624, 714); g.rotate(angle);
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(-9, 0); g.lineTo(0, 21 * s); g.lineTo(9, 0); g.fillStyle = s < 0 ? berry : '#ae93bc'; g.fill();
    }
    g.restore();
    this.buttons.push({ name: 'resetView', x: 624, y: 714, r: 30 });
  }
}
export function label(g: Ctx, value: string, x: number, y: number, color = ink) {
  g.font = '600 17px Fredoka, sans-serif';
  const w = g.measureText(value).width + 24;
  panel(g, x - w / 2, y - 36, w, 30);
  g.fillStyle = paper; g.beginPath(); g.moveTo(x - 7, y - 8); g.lineTo(x, y + 3); g.lineTo(x + 7, y - 8); g.fill();
  text(g, value, x, y - 21, 17, color);
  return w;
}
