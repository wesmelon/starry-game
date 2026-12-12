// Exercise the actual Three scene graphs and camera without needing a GPU
// in CI. Only rasterization and the DOM are stubs here.
import assert from 'node:assert/strict';
import { Maps } from '../src/maps';
import { Entities } from '../src/entities';
import { route } from '../src/route';
import { Minigames } from '../src/minigames';
import { toyShelf, toys } from '../src/toybox';
import { Swimmer } from '../src/three/swimming';
import { alphabet, cargoModel } from '../src/three/alphabet';
import { Stage } from '../src/three/stage';
import { Land } from '../src/three/land';
import { Doll, pet } from '../src/three/characters';
import { batch, group } from '../src/three/shapes';

const noop = () => {};
const ctx = new Proxy({ createRadialGradient: () => ({ addColorStop: noop }) }, {
  get: (obj, key) => obj[key] ?? noop,
});
globalThis.document = { createElement: () => ({ getContext: () => ctx }), fonts: { load: noop } };
globalThis.window = { devicePixelRatio: 1 };
const gl = { shadowMap: {}, domElement: {}, setSize: noop };
const stage = new Stage(gl, { parentElement: { classList: { add: noop } }, before: noop });
Maps.init();

function checkScene(name, root = stage.set) {
  root.updateMatrixWorld(true);
  let meshes = 0;
  root.traverse(obj => {
    if (!obj.isMesh) return;
    meshes++;
    assert.ok(obj.matrixWorld.elements.every(Number.isFinite), name + ': transform');
    if (obj.isInstancedMesh) {
      assert.ok(obj.instanceMatrix.array.every(Number.isFinite), name + ': instances');
      assert.ok(obj.instanceColor.array.every(Number.isFinite), name + ': colours');
    }
  });
  assert.ok(meshes > 0, name + ': empty scene');
  if (root === stage.set) stage.clear();
}
checkScene('garden');
let t = 0;
for (const [width, height] of [[1248, 768], [1024, 768], [1920, 900]]) {
  Object.assign(gl.domElement, { clientWidth: width, clientHeight: height });
  for (let i = 0; i < 9; i++) {
    stage.turn(Math.PI / 4);
    stage.zoomBy(i % 2 ? .55 : 1.6);
    stage.follow(t += .1, 8, 17, 13);
    const a = stage.project(15.3, 11.8), b = stage.unproject(a.x, a.y);
    assert.ok(Math.hypot(b.x - 15.3, b.y - 11.8) < 1e-6, 'tap should land on the projected tile');
    const { dx, dy } = stage.direction(1, 0), right = stage.project(15.3 + dx, 11.8 + dy);
    assert.ok(right.x > a.x && Math.abs(right.y - a.y) < 1e-6, 'right must stay screen-right');
  }
}
for (const id of Object.keys(Maps.DATA)) {
  const { x, y } = Maps.entryPoint(id);
  const land = new Land(stage.set, id, ['teddy', 'bball', 'storybook', 'froggy'], []);
  stage.follow(t += .1, 20, x, y, land.room);
  land.update(stage, x, y, t);
  assert.ok(land.targets.some(p => p.label), id + ': missing tap exit');
  if (id === 'rollerpark') {
    assert.ok(Minigames.meta('rollerlab'));
    assert.ok(land.targets.some(p => Maps.tileAt(id, Math.floor(p.x), Math.floor(p.y)) === '/'), 'Roller Lab table is tappable');
  }
  if (id === 'town') {
    const seats = land.rides.map(fn => fn({ tx: 34, ty: 23, t: .5 })).filter(Boolean);
    assert.equal(seats.length, 1, 'only the selected swing moves');
    assert.ok(seats[0].y > .1 && seats[0].z !== 23.5);
  }
  checkScene(id);
}
for (const id of ['starry', ...Entities.NPCS.map(n => n.sprite)]) {
  const doll = new Doll(id); doll.pose(2, .5); stage.set.add(doll.root);
}
for (const a of Entities.ANIMALS) {
  const animal = group(stage.set); pet(animal, a.kind); batch(animal);
}
checkScene('characters');

// Swimming is a separate articulated pose. Moving changes the stroke,
// and walking on land must restore every joint (including arm scale).
const starry = new Doll('starry'), swimmer = new Swimmer(starry);
const pose = () => {
  starry.root.updateMatrixWorld(true);
  const matrices = [];
  starry.root.traverseVisible(p => { if (p.isMesh) matrices.push(...p.matrixWorld.elements); });
  assert.ok(matrices.every(Number.isFinite));
  return matrices;
};
starry.pose(1, .5);
const walking = pose();
swimmer.paddle(1.1, 1);
const stroke = pose();
swimmer.paddle(1.3, 1);
assert.notDeepEqual(pose(), stroke, 'animated swim stroke');
swimmer.rest(); starry.pose(1, .5);
assert.deepEqual(pose(), walking, 'walk again after leaving the water');

assert.equal(toys.length % 3, 0);
for (let i = 0; i < toys.length; i += 3) {
  const shelf = toyShelf(() => i);
  shelf.animate(1);
  checkScene('toy shelf ' + i, shelf.root);
  shelf.dispose();
  assert.equal(shelf.root.parent, null);
}
assert.equal(alphabet.map(word => word[0]).join(''), 'abcdefghijklmnopqrstuvwxyz');
for (const word of alphabet) {
  stage.set.add(cargoModel(word));
  checkScene(word);
}
const tick = (game, seconds) => {
  for (let i = 0; i < Math.round(seconds * 20); i++) game.update(.05);
};
for (const id of [...toys, 'swim']) {
  const results = [];
  const game = Minigames.create(id, (...reward) => results.push(reward));
  const set = game.createScene();
  set.animate(0);
  checkScene(id, set.root);
  if (id === 'swim') {
    game.touch(555, 355); // start
    game.key('left'); game.key('left');
    assert.equal(game.vel, 16, 'same side twice does not propel Starry');
    game.touch(995, 640);
    assert.equal(game.vel, 32);
  } else {
    assert.ok(Minigames.meta(id).direct);
    if (id === 'peekaboo') {
      game.touch([254, 624, 994][(game.hiding + 1) % 3], 310);
      assert.equal(game.count, 0, 'a miss gives a hint, not a lost turn');
    }
    for (let i = 0; i < game.total; i++) {
      let at = id === 'peekaboo' ? game.hiding : id === 'sundae' ? i % 3 : 0;
      if (id === 'duckcount') {
        assert.equal(game.flock, i + 1);
        game.key('up');
        assert.ok(game.hinting, 'a silent replay still points the way');
        assert.equal(game.order.length, 0);
        if (i === 0) {
          game.touch(25, 330);
          assert.equal(game.count, 0, 'empty water is not a duck');
        }
        const spacing = Math.min(351, 1060 / (i + 1));
        for (let j = 0; j < i; j++) {
          const x = 624 + (j - i / 2) * spacing;
          game.touch(x, 375);
          game.touch(x, 375);
          assert.equal(game.order.length, j + 1, 'double tap must not count a duck twice');
          assert.equal(game.count, i);
        }
        game.touch(624 + i / 2 * spacing, 375);
      } else if (id === 'picnicplus' || id === 'abcexpress') {
        assert.equal(new Set(game.options).size, 3);
        if (id === 'picnicplus') {
          const { left, right, answer } = game.sum;
          assert.ok(left >= 1 && right >= 1 && left + right <= 5);
          assert.equal(answer, String(left + right));
        } else assert.equal(game.answer.toLowerCase(), game.lesson.word[0]);
        at = game.options.indexOf(game.answer);
        assert.notEqual(at, -1);
        game.key('up');
        if (id === 'picnicplus') {
          tick(game, 3.2);
          assert.equal(game.counted, +game.answer, 'replay counts both groups without submitting');
        } else assert.ok(game.hinting, 'point out the letter even without speech');
        game.touch([254, 624, 994][(at + 1) % 3], 511);
        assert.equal(game.count, i, 'retry the same question on a miss');
        assert.equal(game.options[at], game.answer);
      }
      if (id !== 'duckcount') game.touch([254, 624, 994][at], 512);
      game.touch(250, 510); // extra tap during the animation
      assert.equal(game.count, i + 1);
      tick(game, .75); set.animate(game.t);
      checkScene(id + ' in motion', set.root);
      tick(game, game.duration - .75 + .08);
    }
    assert.equal(game.phase, 'result');
    if (id === 'sundae') assert.deepEqual(game.scoops, [0, 1, 2, 0, 4]);
  }
  tick(game, 6); set.animate(game.t);
  checkScene(id + ' end', set.root);
  if (id === 'swim') tick(game, 40);
  game.touch(600, 683);
  const missed = ['peekaboo', 'picnicplus', 'abcexpress'].includes(id);
  assert.deepEqual(results, [id === 'swim' ? [1, false] : [3, !missed]]);
  set.dispose();
  assert.equal(set.root.parent, null);

  const idle = Minigames.create(id, noop);
  if (idle.phase === 'intro') idle.key('action');
  tick(idle, 60);
  assert.equal(idle.phase, 'result', id + ' must finish even without input');
  assert.equal(idle.stars, 1);
  assert.equal(idle.perfect, false);
}

// Replaying the train must reach all 26 letters in both cases, without
// depending on random question selection or a pre-existing save.
const letters = new Set();
for (let ride = 0; ride < 11; ride++) {
  const game = Minigames.create('abcexpress', noop);
  for (let round = 0; round < game.total; round++) {
    letters.add(game.answer);
    assert.ok(game.options.includes(game.answer));
    for (let press = 0; press < 3 && game.options[game.selected] !== game.answer; press++) game.key('right');
    assert.equal(game.options[game.selected], game.answer);
    game.key('action'); tick(game, 2.6);
  }
  assert.equal(game.phase, 'result');
  assert.equal(game.perfect, true);
}
assert.equal(letters.size, 52, 'upper- and lowercase A through Z');

// The table blocks a straight line from the bed to the exit mat.
const blocked = (x, y) => Maps.isSolid('home', Math.floor(x), Math.floor(y));
const start = { x: 2.5, y: 2.7 }, end = { x: 7.5, y: 8.5 };
const turns = route('home', start, end, blocked);
assert.ok(turns.length > 0, 'walk round the table');
let a = start;
for (const b of [...turns, end]) {
  for (let i = 0; i <= 100; i++) assert.ok(!blocked(a.x + (b.x - a.x) * i / 100, a.y + (b.y - a.y) * i / 100));
  a = b;
}
console.log('3D maps, models, orbit, picking, routing, swimming and Toy Box passed ✓');
