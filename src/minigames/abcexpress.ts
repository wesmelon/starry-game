import type { Group } from 'three';
import { AudioSys } from '../audio';
import { alphabet, cargoModel, type CargoWord } from '../three/alphabet';
import { bush, tree } from '../three/garden';
import { badge, ball, batch, box, cream, discard, gold, group, mint, pink, sides, tube, wood } from '../three/shapes';
import { smile, ToyScene } from '../three/toys';
import { flatCargo } from './flatcargo';
import { BlockLesson, choices } from './learning';
import type { Ctx, MinigameDone } from './shared';
import { clamp, flatBackground, oval, paper, pill, plum, title } from './toy';

function chassis(g: Group, color: string) {
  box(g, '#95483e', 0, .57, 0, 3.19, .183, 1.26, true);
  box(g, color, 0, .87, 0, 2.94, .626, 1.36, true);
  for (const s of sides) {
    const x = s * .97;
    for (const [i, c] of [plum, '#fd7652', cream].entries()) {
      tube(g, c, x, .373, .601 + i * .112, [.378, .293, .121][i], .136).rotation.x = Math.PI / 2;
    }
  }
}
export function engine(parent: Group) {
  const train = group(parent);
  chassis(train, gold);
  box(train, '#2eb5bc', -.78, 1.94, 0, 1.344, 1.858, 1.228, true);
  box(train, cream, -.78, 2.19, .597, 1.077, .943, .19, true);
  box(train, '#6cccee', -.78, 2.19, .648, .922, .794, .174, true);
  box(train, '#ff5675', -.78, 2.935, 0, 1.686, .3, 1.472, true);
  tube(train, '#ee4f66', .701, 1.536, 0, .705, 1.63).rotation.z = Math.PI / 2;
  tube(train, gold, 1.451, 1.536, 0, .728, .162).rotation.z = Math.PI / 2;
  tube(train, '#62415f', 1.007, 2.382, 0, .263, .731, 1.145);
  tube(train, gold, 1.007, 2.741, 0, .371, .166);
  smile(train, .626, 1.608, .717, .665);
  badge(train, gold, -.78, 2.166, .771, .306);
  return batch(train, true);
}
export function flatEngine(g: Ctx, x: number, y: number) {
  g.fillStyle = mint; g.fillRect(x - 119, y - 198, 110, 151);
  g.fillStyle = cream; g.fillRect(x - 104, y - 181, 80, 75);
  g.fillStyle = plum; g.fillRect(x + 48, y - 176, 36, 72);
  g.fillStyle = pink; g.fillRect(x - 129, y - 220, 129, 29); g.fillRect(x - 12, y - 138, 131, 93);
  g.fillStyle = gold; g.fillRect(x - 126, y - 62, 253, 36);
  for (const s of sides) {
    oval(g, x + 78 * s, y - 24, 30, 30, plum); oval(g, x + 78 * s, y - 24, 16, 16, gold);
  }
}

// A new ride continues with the next letter, even after returning to
// the shelf mid-game. This is session-only, never written into a save.
let nextLetter = 0;
export class ABCExpressMinigame extends BlockLesson {
  static readonly label = 'ABC Express';
  readonly name = ABCExpressMinigame.label;
  readonly duration = 2.45;
  readonly celebration = 'Choo choo!';
  private readonly startAt = nextLetter;
  private readonly lessons = Array.from({ length: this.total }, (_, i) => {
    const index = this.startAt + i, word = alphabet[index % alphabet.length];
    // Two big, two little. After 26 stops the same letter gets the
    // opposite case, even when the ride starts partway through A–Z.
    const small = index % 4 >= 2;
    const answer = small ? word[0] : word[0].toUpperCase();
    const pool = alphabet.map(w => small ? w[0] : w[0].toUpperCase());
    return { word, small, answer, options: choices(answer, pool) };
  });
  private scene?: ToyScene;
  constructor(done: MinigameDone) { super(done); AudioSys.speak(this.instruction()); }
  get lesson() { return this.lessons[this.round]; }
  get answer() { return this.lesson.answer; }
  get options() { return this.lesson.options; }
  private get letter() { return this.answer.toUpperCase(); }
  private get pair() { return this.letter + this.letter.toLowerCase(); }
  private get sizeWord() { return this.lesson.small ? 'little' : 'big'; }
  protected instruction() { return 'Find the ' + this.sizeWord + ' letter ' + this.letter + '.'; }
  protected reward() { return this.letter + ' is for ' + this.lesson.word + '!'; }
  prompt() {
    if (this.busy) return this.reward();
    if (this.help) return 'Let’s find ' + this.answer + '!';
    return 'Find ' + this.sizeWord + ' ' + this.answer + '!';
  }
  play() {
    nextLetter = (this.startAt + this.round + 1) % (2 * alphabet.length);
    super.play();
  }
  protected advance(previous: number) {
    if (previous < 1.64 && this.motion >= 1.64) AudioSys.sfx('toot');
  }
  private get travel() {
    if (this.busy) return this.round === this.total - 1 ? 0 : 14 * clamp((this.motion - 1.64) / .81) ** 2;
    return this.round === 0 ? 0 : -14 * (1 - clamp(this.idle / .57)) ** 2;
  }
  createScene() {
    const set = this.scene = new ToyScene(.168, 1.4, 21), root = set.root, land = group(root);
    box(land, '#9ed951', 0, -1.12, 1, 50, .278, 35);
    for (let i = -12; i <= 12; i++) {
      tree(land, i * 3.723, -15, 1.33 + .56 * Math.sin(i * 2), i % 3 ? .53 : .985);
      bush(land, i * 1.8, -.14, -9, 1.74 + Math.sin(i) * .413);
    }
    box(land, '#b4d74a', 0, -.246, -4.5, 45, 1.555, 5, true);
    for (let i = -18; i <= 18; i++) box(land, wood, i * .834, .552, -2.93, .359, .134, 1.994, true);
    for (const s of sides) box(land, '#65516b', 0, .66, -2.93 + s * .616, 40, .148, .155);
    batch(land, true);
    const train = group(root, 0, .746, -2.93);
    engine(train).position.x = 3.25;
    const cars = group(train), cart = group(cars, -3.25);
    chassis(cars, mint); chassis(cart, pink);
    box(cars, gold, 0, 1.978, 0, 2.774, 1.919, 1.209, true);
    box(cars, cream, 0, 1.978, .585, 2.517, 1.678, .166, true);
    box(cart, cream, 0, .901, .683, 2.691, .483, .078, true);
    batch(cars, true);
    const smoke = [0, 1, 2].map(() => ball(train, '#fffcea', 0, 0, 0, .1));
    const blocks = this.blocks(set);
    let previous: CargoWord | undefined, cargo: Group;
    set.animate = t => {
      blocks();
      if (previous !== this.lesson.word) {
        if (cargo) discard(cargo);
        previous = this.lesson.word;
        cargo = cargoModel(previous); train.add(cargo);
      }
      train.position.x = this.travel;
      cargo.position.set(-3.25, 1.195 + .119 * Math.abs(Math.sin(t * 2.77)), 0);
      cargo.rotation.y = .261 * Math.sin(t * 2.29);
      smoke.forEach((puff, i) => {
        const p = (t * .788 + i / 3) % 1;
        puff.position.set(4.218 - p * p * 1.357, 2.833 + p * 1.193, 0);
        puff.scale.setScalar(.235 * Math.sin(Math.PI * p));
      });
    };
    return set;
  }
  drawFlat(g: Ctx) {
    flatBackground(g, '#9ae0ff', '#a7d76d');
    g.fillStyle = wood; g.fillRect(0, 388, 1248, 20);
    const x = 624 + this.travel * 88;
    flatEngine(g, x + 291, 388);
    for (const cx of [x - 291, x]) {
      for (const s of sides) oval(g, cx + s * 85, 363, 27, 27, plum);
      if (cx === x) pill(g, cx, 253, 272, 181, paper);
      else pill(g, cx, 312, 272, 65, paper);
    }
    flatCargo(g, this.lesson.word, x - 291, 196 + 5 * Math.sin(this.t * 3));
  }
  protected question(g: Ctx, in3D: boolean) {
    const x = 624 + this.travel * 88;
    const card = in3D ? this.scene!.project(this.travel, 2.704, -2.26) : { x, y: 253 };
    const label = in3D ? this.scene!.project(this.travel - 3.25, 1.647, -2.206) : { x: x - 291, y: 312 };
    title(g, this.pair, card.x, card.y, 119, plum);
    title(g, this.lesson.word, label.x, label.y, in3D ? 35 : 43, '#b53a62');
  }
}
