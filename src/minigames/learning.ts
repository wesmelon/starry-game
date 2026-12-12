import { AudioSys } from '../audio';
import { Touch } from '../touch';
import { batch, box, cream, group, shadow } from '../three/shapes';
import { sparkles, type ToyScene } from '../three/toys';
import { pickN, rr, type Ctx } from './shared';
import { centers, clamp, oval, paper, pill, plum, title, ToyGame } from './toy';

export function countAloud(n: number) {
  AudioSys.sfx('note', ['C5', 'D5', 'E5', 'G5', 'A5'][n - 1]);
  AudioSys.speak(String(n));
}

/** Five short turns. A tap on the circular arrow (or ↑) repeats the
    instruction or demonstrates counting without submitting an answer. */
export abstract class LearningToy extends ToyGame {
  readonly total = 5;
  private pointUntil = -1;
  protected abstract instruction(): string;
  protected get hinting() { return super.hinting || this.t < this.pointUntil; }
  protected replay() {
    // Replay must also give a visual clue on silent devices.
    this.pointUntil = this.t + 1.5;
    AudioSys.speak(this.instruction());
  }
  handleInput(act: string) {
    if (act === 'up' && !this.busy) { this.replay(); AudioSys.sfx('blip'); return; }
    super.handleInput(act);
  }
  touch(x: number, y: number) {
    if (this.phase === 'result') { super.touch(x, y); return; }
    if (y > 620 || y < this.minY) { this.key('up'); return; }
    super.touch(x, y);
  }
  draw(g: Ctx, in3D = false) {
    super.draw(g, in3D);
    if (this.busy) return;
    const y = Touch.on() ? 698 : 662;
    g.save();
    pill(g, 939, y, 75, 71);
    g.beginPath(); g.arc(939, y, 16, -.56, 4.57); g.lineWidth = 6; g.strokeStyle = plum; g.stroke();
    g.beginPath(); g.moveTo(935, y - 24); g.lineTo(947, y - 16); g.lineTo(935, y - 7); g.fillStyle = plum; g.fill();
    if (!Touch.on()) title(g, '↑', 986, y, 29);
    g.restore();
  }
}

export function choices(answer: string, pool: string[]) {
  const others = pickN(pool.filter(v => v !== answer), 2);
  return pickN([answer, ...others], 3);
}

const colors = ['#ef5983', '#22b59d', '#5688e7'];
const dark = ['#b13663', '#118579', '#434cac'];

/** The number and alphabet toys share chunky blocks. The lettering lives
    on the UI canvas so even small phones get crisp, upright glyphs. */
export abstract class BlockLesson extends LearningToy {
  abstract get answer(): string;
  abstract get options(): string[];
  protected abstract question(g: Ctx, in3D: boolean): void;
  protected abstract reward(): string;
  protected round = 0;
  // Keep the pointing hand beside, rather than on top of, the dots.
  protected target(i: number) { return { x: centers[i] + 86, y: 529 }; }
  protected minY = 401;
  protected hintAfter = 5;
  private miss = -1;
  private missedAt = -1;
  protected get help() { return this.miss >= 0 || this.hinting; }
  protected guide() { return this.options.indexOf(this.answer); }
  protected accepts(i: number) {
    if (i === this.guide()) return true;
    this.miss = i; this.missedAt = this.t;
    this.perfectRun = false;
    AudioSys.sfx('deny'); this.replay();
    return false;
  }
  play() {
    AudioSys.sfx('star');
    AudioSys.speak(this.reward());
  }
  protected next() {
    this.round = this.count;
    this.miss = -1;
    this.selected = 1;
    AudioSys.speak(this.instruction());
  }
  private block(i: number) {
    const right = i === this.guide();
    const shake = this.miss === i ? clamp(1 - (this.t - this.missedAt) * 2) : 0;
    const hop = right && this.busy ? Math.sin(Math.PI * clamp(this.motion * 1.85)) : 0;
    const bob = !this.busy && right && this.help ? Math.sin(this.t * 6) * 7 : 0;
    return { x: centers[i] + shake * 17 * Math.sin(this.t * 31), y: 521 - hop * 48 + bob, lit: right && (this.busy || this.help) };
  }
  protected blocks(set: ToyScene) {
    const toys = centers.map((_, i) => {
      const body = group(set.root);
      box(body, dark[i], 0, -.068, -.11, 2.48, 1.72, .563, true);
      box(body, colors[i], 0, .012, 0, 2.46, 1.72, .51, true);
      box(body, cream, 0, .018, .245, 2.13, 1.41, .082, true);
      const shade = shadow(set.root, 0, 0, 3.65, 2.49, -.98);
      return { body: batch(body, true), shade };
    });
    const burst = sparkles(set.root);
    // Both sets use a frontal camera focused 1.4 units above the blocks.
    return () => {
      toys.forEach(({ body, shade }, i) => {
        body.visible = shade.visible = this.phase !== 'result';
        const { x, y } = this.block(i);
        body.position.set((x - 624) / 100, (521 - y) / 100, 0);
        shade.position.x = body.position.x;
      });
      burst((centers[this.selected] - 624) / 100, .22, .41, this.motion / .79);
    };
  }
  protected drawExtras(g: Ctx, in3D: boolean) {
    this.question(g, in3D);
    if (this.phase === 'result') {
      pill(g, 624, 506, 606, 104);
      title(g, this.prompt(), 624, 506, 56);
      return;
    }
    this.options.forEach((value, i) => {
      const { x, y, lit } = this.block(i);
      if (!in3D) {
        rr(g, x - 121, y - 83, 242, 173, 28); g.fillStyle = colors[i]; g.fill();
        rr(g, x - 105, y - 70, 210, 140, 22); g.fillStyle = paper; g.fill();
      }
      if (lit) {
        rr(g, x - 127, y - 92, 254, 186, 25); g.strokeStyle = '#ffcd35'; g.lineWidth = 10; g.stroke();
      }
      const n = Number(value);
      if (n) {
        g.font = '600 99px Fredoka, sans-serif';
        g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = dark[i];
        g.fillText(value, x, y - 21);
      } else title(g, value, x, y, 118, dark[i]);
      if (n) for (let k = 0; k < n; k++) oval(g, x + (k - (n - 1) / 2) * 31, y + 45, 10, 10, dark[i]);
    });
  }
}
