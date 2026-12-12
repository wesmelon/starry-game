import { AudioSys } from '../audio';
import { SpriteLib } from '../sprites';
import { drawSwimmer } from '../swimming';
import { splashDash } from '../three/pool';
import { Touch } from '../touch';
import { BaseMinigame, resultScreen, rr, sprite, type Ctx } from './shared';
import { berry, flatBackground, pill, plum, title } from './toy';

/* ================= SWIM : Splash Dash ================= */
export class SwimMinigame extends BaseMinigame {
  readonly goal = 100;
  readonly duckTime = 14;
  dist = 0;
  vel = 0;
  last: string | null = null;
  time = 0;
  beatDuck = false;
  private nudge = 0;
  createScene() { return splashDash(this); }
  start() {
    this.phase = 'play';
    AudioSys.sfx('splash');
  }
  handleInput(act: string) {
    if (this.phase !== 'play' || (act !== 'left' && act !== 'right')) return;
    if (act === this.last) {
      this.nudge = 1.2;
      AudioSys.sfx('deny');
      return;
    }
    this.last = act;
    this.nudge = 0;
    this.vel = Math.min(this.vel + 16, 34);
    AudioSys.sfx('pop');
  }
  touch(x: number, y: number) {
    if (this.phase !== 'play') { super.touch(x, y); return; }
    this.key(x < 624 ? 'left' : 'right');
  }
  updatePlay(dt: number) {
    if (this.phase !== 'play') return;
    this.time += dt;
    this.nudge -= dt;
    // After the two-star window a gentle current helps everyone finish.
    this.vel = Math.max(this.time >= 22 ? 7 : 0, this.vel - 14 * dt);
    this.dist += this.vel * dt;
    if (this.dist >= this.goal) {
      this.beatDuck = this.time < this.duckTime;
      this.complete(this.beatDuck ? 3 : this.time < 22 ? 2 : 1, this.beatDuck);
    }
  }
  draw(g: Ctx, in3D = false) {
    if (!in3D) {
      flatBackground(g, '#d4f0f8', '#6fc7e8');
      g.fillStyle = '#6fc7e8'; g.fillRect(0, 230, 1248, 190);
      g.fillStyle = '#d8fcff';
      for (let x = 0; x < 1248; x += 40) g.fillRect(x, 375 + Math.sin(this.t * 2.5 + x * .05) * 5, 26, 4);
      sprite(g, 'coach', 'down', 0, 141, 228, 5);
      const duckX = 90 + 1068 * Math.min(1, this.time / this.duckTime);
      g.drawImage(SpriteLib.duck('right'), duckX - 32, 274 + Math.sin(this.t * 3) * 4, 64, 45);
      drawSwimmer(g, 'right', 90 + 1068 * Math.min(1, this.dist / this.goal), 480, 6, this.t, this.phase === 'play' && this.vel > 0);
    }
    if (this.phase === 'result') {
      resultScreen(g, 1248, 768, this.beatDuck ? 'You beat Ducky!' : 'You made it!',
        'Across the pool in ' + this.time.toFixed(1) + 's', this.stars, this.rt);
      return;
    }
    g.save();
    title(g, 'Splash Dash!', 624, 71, 60, '#239bbb', true);
    if (this.phase === 'intro') {
      pill(g, 624, 163, 568, 70);
      title(g, Touch.on() ? 'Tap left, then right to paddle!' : 'Paddle left, then right!', 624, 163, 32);
      title(g, Touch.on() ? 'Tap to start!' : 'Press E to start!', 624, 542, 39, berry, true);
    } else {
      const cue = this.nudge > 0 ? 'Try this side!' : this.time >= 22 ? 'A wave helps!' : 'Paddle!';
      pill(g, 624, 157, 362, 61);
      title(g, cue, 624, 158, 32);
      title(g, this.time.toFixed(1) + 's', 1120, 65, 36, plum, true);
      const next = this.last === 'left' ? 'right' : 'left';
      if (Touch.on()) {
        const pad = Touch.buttons().find(b => b.act === next);
        if (pad) {
          const pulse = 10 + 3 * Math.sin(this.t * 7);
          rr(g, pad.x - pulse, pad.y - pulse, pad.w + 2 * pulse, pad.h + 2 * pulse, 34);
          g.fillStyle = '#ffc029'; g.fill();
        }
      } else for (const s of [-1, 1]) {
        const active = next === (s < 0 ? 'left' : 'right');
        const x = 624 + 174 * s, y = 605 + (active ? 7 * Math.sin(this.t * 7) : 0);
        pill(g, x, y, 103, 83, active ? '#ffde4a' : '#fff5da');
        g.save(); g.translate(x, y); g.scale(s, 1);
        g.strokeStyle = active ? plum : '#dbbbb1'; g.lineWidth = 10; g.lineCap = g.lineJoin = 'round';
        g.beginPath(); g.moveTo(-20, 0); g.lineTo(19, 0); g.moveTo(4, -15); g.lineTo(19, 0); g.lineTo(4, 15); g.stroke();
        g.restore();
      }
    }
    g.restore();
  }
}
