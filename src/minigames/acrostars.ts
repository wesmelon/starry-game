import { AudioSys } from '../audio';
import { BaseMinigame, DIRS, label, panel, resultScreen, sprite, type Ctx, type MinigameDone } from './shared';

/* ================= CITY : Acro Stars ================= */
const POSES: Record<string, { name: string; emoji: string }> = {
  up:   { name: 'Handstand!', emoji: '☆' },
  down: { name: 'Forward Roll!', emoji: '≋' },
  left: { name: 'Cartwheel!', emoji: '⇉' },
  right:{ name: 'Balance Pose!', emoji: '∴' },
};
const FIRST_STEP_DELAY = 1.2;
const SHOW_STEP_DELAY  = 1.0;
const FLASH_TIME       = 0.6;
const ROUND_PAUSE      = 1.8;
const POSE_COUNTS      = [3, 4, 5];  // sequence length per round

export class AcroStarsMinigame extends BaseMinigame {
  round:    number;
  passed:   number;
  mistakes: number;
  seq:      string[];
  showI:    number;
  showT:    number;
  inputI:   number;
  flash:    Record<string, { t: number; good: boolean }>;
  msg:      string;
  msgT:     number;
  waitT:    number;
  constructor(done: MinigameDone) {
    super(done);
    this.round = 0;
    this.passed = 0;
    this.mistakes = 0;
    this.seq = [];
    this.showI = 0;
    this.showT = 0;
    this.inputI = 0;
    this.flash = {};
    this.msg = '';
    this.msgT = 0;
    this.waitT = 0;
  }
  start() {
    this.startRound();
    AudioSys.sfx('confirm');
  }
  startRound() {
    const len = POSE_COUNTS[this.round];
    this.seq = [];
    for (let i = 0; i < len; i++) this.seq.push(DIRS[Math.floor(Math.random() * DIRS.length)]);
    this.phase = 'show';
    this.showI = 0;
    this.showT = FIRST_STEP_DELAY;
    this.inputI = 0;
    this.msg = 'Watch Coach...';
    this.msgT = 99;
  }
  flashDir(d: string, good: boolean) { this.flash[d] = { t: good ? FLASH_TIME : 0.45, good }; }
  nextRound() {
    this.round++;
    if (this.round >= POSE_COUNTS.length) {
      this.complete(Math.max(1, this.passed), this.mistakes === 0);
    } else {
      this.phase = 'wait';
      this.waitT = ROUND_PAUSE;
    }
  }
  handleInput(act: string) {
    if (this.phase !== 'input' || !DIRS.includes(act)) return;
    const want = this.seq[this.inputI];
    if (act === want) {
      AudioSys.sfx('pop');
      this.flashDir(act, true);
      this.inputI++;
      this.msg = POSES[act].name;
      this.msgT = 0.7;
      if (this.inputI >= this.seq.length) {
        this.passed++;
        this.msg = 'Amazing!';
        this.msgT = 1.3;
        AudioSys.sfx('yay');
        this.nextRound();
      }
    } else {
      AudioSys.sfx('deny');
      this.flashDir(act, false);
      this.mistakes++;
      this.msg = 'Almost! Every tumble teaches something.';
      this.msgT = 1.5;
      this.nextRound();
    }
  }
  updatePlay(dt: number) {
    this.msgT -= dt;
    for (const d of DIRS) {
      if (this.flash[d]) {
        this.flash[d].t -= dt;
        if (this.flash[d].t <= 0) delete this.flash[d];
      }
    }
    if (this.phase === 'wait') {
      this.waitT -= dt;
      if (this.waitT <= 0) this.startRound();
    }
    if (this.phase === 'show') {
      this.showT -= dt;
      if (this.showT <= 0) {
        if (this.showI < this.seq.length) {
          const d = this.seq[this.showI];
          AudioSys.sfx('pop');
          this.flashDir(d, true);
          this.showI++;
          this.showT = SHOW_STEP_DELAY;
        } else {
          this.phase = 'input';
          this.msg = 'Your turn, little acrobat!';
          this.msgT = 99;
        }
      }
    }
  }
  draw(g: Ctx) {
    const W = g.canvas.width, H = g.canvas.height;
    // gymnastics mat background
    g.fillStyle = '#fce4ec'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f3e5f5'; g.fillRect(40, 140, W - 80, H - 180);
    g.strokeStyle = '#ce93d8'; g.lineWidth = 5;
    g.strokeRect(40, 140, W - 80, H - 180);
    // mat border pattern
    for (let i = 0; i < (W - 80) / 40; i++) {
      g.fillStyle = 'rgba(206,147,216,.15)';
      g.fillRect(42 + i * 40, 142, 38, H - 184);
    }
    if (this.phase === 'intro') {
      panel(g, W / 2 - 310, 220, 620, 200, '#fff8ee');
      label(g, 'Acro Stars!', W / 2, 275, 36, '#b85c8a');
      label(g, 'Coach Finn shows a dance of moves.', W / 2, 325, 21, '#5a4a6a');
      label(g, 'Watch the arrows, then repeat the sequence.', W / 2, 355, 21, '#5a4a6a');
      label(g, 'Press E to start!', W / 2, 390, 21, '#b85c8a');
      sprite(g, 'coach', 'down', 0, W / 2 - 220, H - 55, 4);
      sprite(g, 'starry', 'down', 0, W / 2 + 220, H - 55, 4);
      return;
    }
    if (this.phase === 'result') {
      resultScreen(g, W, H, this.passed === 3 ? 'Total star power!' : 'Great tumbling!',
        this.passed + ' of 3 rounds — keep shining!', this.stars, this.rt);
      return;
    }
    // play header
    label(g, 'Round ' + Math.min(3, this.round + 1) + ' of 3', W / 2, 70, 22, '#b85c8a');
    if (this.msgT > 0) label(g, this.msg, W / 2, 115, 26, '#7a4a9a');
    // four pose pads arranged in a cross
    const cx = W / 2, cy = H / 2 + 30;
    const POS: Record<string, [number, number]> = {
      up:    [cx, cy - 120],
      down:  [cx, cy + 120],
      left:  [cx - 140, cy],
      right: [cx + 140, cy],
    };
    for (const d of DIRS) {
      const f = this.flash[d];
      const padW = 110, padH = 80;
      const px = POS[d][0] - padW / 2, py = POS[d][1] - padH / 2;
      g.save();
      if (f) {
        g.shadowColor = f.good ? 'rgba(255,217,95,.6)' : 'rgba(240,138,138,.5)';
        g.shadowBlur = 18;
      }
      const col = f
        ? (f.good ? '#ffd95f' : '#f08a8a')
        : (this.phase === 'input' ? '#ce93d8' : '#e1bee7');
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(px + 14, py);
      g.arcTo(px + padW, py, px + padW, py + padH, 14);
      g.arcTo(px + padW, py + padH, px, py + padH, 14);
      g.arcTo(px, py + padH, px, py, 14);
      g.arcTo(px, py, px + padW, py, 14);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(90,60,110,.25)'; g.lineWidth = 3; g.stroke();
      g.restore();
      // direction indicator (arrow or pose emoji)
      const r = ({ up: -Math.PI / 2, right: 0, down: Math.PI / 2, left: Math.PI } as Record<string, number>);
      const arrowSize = f ? 36 : 28;
      g.save(); g.translate(POS[d][0], POS[d][1]); g.rotate(r[d]);
      g.fillStyle = f ? (f.good ? '#fff8ee' : '#fff') : '#fff8ee';
      g.beginPath();
      g.moveTo(0, -arrowSize);
      g.lineTo(arrowSize * .8, arrowSize * .2);
      g.lineTo(arrowSize * .35, arrowSize * .2);
      g.lineTo(arrowSize * .35, arrowSize);
      g.lineTo(-arrowSize * .35, arrowSize);
      g.lineTo(-arrowSize * .35, arrowSize * .2);
      g.lineTo(-arrowSize * .8, arrowSize * .2);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(90,60,110,.3)'; g.lineWidth = 2; g.stroke();
      g.restore();
      // pose name below pad
      label(g, POSES[d].name.split('!')[0], POS[d][0], POS[d][1] + 52, 13, '#9a7ad0');
    }
    // sequence dots at bottom
    const dotY = H - 95;
    const dotCx = cx - (this.seq.length - 1) * 14;
    for (let i = 0; i < this.seq.length; i++) {
      const done_ = (this.phase === 'input' ? this.inputI : this.showI) > i;
      const d = this.seq[i];
      g.fillStyle = done_ ? (this.flash[d]?.good ? '#ffd95f' : '#f08a8a') : 'rgba(154,122,158,.3)';
      g.beginPath();
      g.arc(dotCx + i * 28, dotY, 7, 0, 7);
      g.fill();
    }
    if (this.phase === 'input') {
      // highlight next expected
      const nd = this.seq[this.inputI];
      if (nd && POS[nd]) {
        const npx = POS[nd][0], npy = POS[nd][1];
        g.strokeStyle = '#ffd95f'; g.lineWidth = 4;
        g.beginPath();
        g.arc(npx, npy, 52, 0, 7);
        g.stroke();
      }
    }
    // bouncy characters
    const bob = Math.sin(this.t * 4) * 4;
    sprite(g, 'coach', 'down', Math.floor(this.t * 3) % 2 ? 1 : 2, 140, H - 55 + bob / 2, 4);
    sprite(g, 'starry', 'down', Math.floor(this.t * 3) % 2 ? 2 : 1, W - 140, H - 55 + bob, 4);
  }
}
