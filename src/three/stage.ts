import * as T from 'three';
import { discard, glazing, group } from './shapes';
import { gardenScene, titleArt } from './title';

const HOME_ANGLE = .339;
const lightDay = new T.Color('#fff0d8'), lightDusk = new T.Color('#ffa15b'), lightNight = new T.Color('#9ebaff');
const skyDay = new T.Color('#fffcff'), skyNight = new T.Color('#8383dc');

/** WebGL underneath the original UI canvas. All projection and pointer
    math is in UI pixels, including when the viewport has extra room. */
export class Stage {
  private scene = new T.Scene();
  readonly set = group(this.scene);
  private sky = new T.HemisphereLight(skyDay, '#ebc2f8', 2.04);
  private sun = new T.DirectionalLight(lightDay, 2.14);
  private rim = new T.DirectionalLight('#fff4cc', 1.02);
  private titleCam = new T.PerspectiveCamera(29, 1, .1, 65);
  private cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 100);
  private garden: ((t: number) => void) | null;
  private w = 0;
  private h = 0;
  private showing = true;
  private fading = false;
  private width = 1248;
  private height = 768;
  private focus = new T.Vector3();
  private angle = HOME_ANGLE;
  private goal = HOME_ANGLE;
  private zoom = 1;
  private zoomGoal = 1;
  private ray = new T.Raycaster();
  private floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
  private point = new T.Vector3();
  private last = 0;

  constructor(private gl: T.WebGLRenderer, private ui: HTMLCanvasElement) {
    gl.domElement.id = 'world';
    ui.parentElement!.classList.add('diorama');
    ui.before(gl.domElement);
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = T.PCFShadowMap;
    this.scene.add(this.sky, this.sun, this.sun.target, this.rim);
    this.sun.castShadow = true;
    this.sun.shadow.autoUpdate = false;
    this.sun.shadow.mapSize.setScalar(1024);
    this.sun.shadow.bias = -.00029;
    this.sun.shadow.normalBias = .023;
    this.sun.shadow.radius = 3;
    this.rim.position.set(3, 4, -5);
    this.sunlight(0, 0, 6);
    this.titleCam.position.set(0, 1.406, 7.4);
    this.titleCam.lookAt(0, 1.176, 0);
    this.scene.fog = new T.Fog('#cbf2ff', 7.8, 31);
    this.garden = gardenScene(this.set);
    // Trigger font loading even when the title is the first text drawn.
    void document.fonts.load('48px Lilita');
    void document.fonts.load('600 21px Fredoka');
  }
  refreshShadows() { this.sun.shadow.needsUpdate = true; }
  private sunlight(x: number, z: number, range: number) {
    if (this.sun.target.position.x === x && this.sun.target.position.z === z && this.sun.shadow.camera.right === range) return;
    this.refreshShadows();
    this.sun.position.set(x - 7, 11, z + 9);
    this.sun.target.position.set(x, 0, z);
    const c = this.sun.shadow.camera;
    Object.assign(c, { left: -range, right: range, top: range, bottom: -range, near: .1, far: 42 });
    c.updateProjectionMatrix();
  }
  private size() {
    const { clientWidth: w, clientHeight: h } = this.gl.domElement;
    if (!w || !h || (this.w === w && this.h === h)) return;
    this.w = w; this.h = h;
    const scale = Math.min(w / 1248, h / 768);
    this.width = w / scale; this.height = h / scale;
    const ratio = Math.min(window.devicePixelRatio, 1.5, Math.sqrt(1920000 / (w * h)));
    this.gl.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    this.titleCam.aspect = w / h;
    this.titleCam.zoom = 768 / this.height;
    this.titleCam.updateProjectionMatrix();
  }
  fade(amount: number) {
    if (amount || this.fading) this.ui.parentElement!.style.setProperty('--fade', String(amount));
    this.fading = amount > 0;
  }
  showWorld(show: boolean) {
    if (this.showing === show) return;
    this.showing = show;
    this.gl.domElement.style.visibility = show ? '' : 'hidden';
    this.ui.style.background = show ? '' : '#2b2440';
  }
  title(g: CanvasRenderingContext2D, t: number, hasSave: boolean, sel: number) {
    this.size();
    this.garden!(t);
    this.gl.render(this.scene, this.titleCam);
    titleArt(g, t, hasSave, sel);
  }
  clear() {
    this.garden = null;
    this.scene.fog = null;
    this.refreshShadows();
    for (const child of [...this.set.children]) discard(child);
    this.last = 0;
  }
  get yaw() { return this.angle; }
  get slope() { return 1 / Math.tan(-this.cam.rotation.x); }
  turn(radians: number) { this.goal += radians; }
  zoomBy(factor: number) { this.zoomGoal = T.MathUtils.clamp(this.zoomGoal * factor, .7, 1.85); }
  reset() {
    this.goal = this.angle + Math.atan2(Math.sin(HOME_ANGLE - this.angle), Math.cos(HOME_ANGLE - this.angle));
    this.zoomGoal = 1;
  }
  direction(dx: number, dy: number) {
    const s = Math.sin(this.angle), c = Math.cos(this.angle);
    return { dx: c * dx + s * dy, dy: c * dy - s * dx };
  }
  follow(t: number, hour: number, x: number, z: number, room?: { w: number; h: number }) {
    this.size();
    const dt = Math.min(.1, t - this.last);
    this.angle = T.MathUtils.damp(this.angle, this.goal, 13, dt);
    this.zoom = T.MathUtils.damp(this.zoom, this.zoomGoal, 14, dt);
    const w = room ? Math.max(14.6, room.w + 1) : 14.25;
    const units = w / (1248 * this.zoom);
    const aim = new T.Vector3(x, room ? .68 : 1.13, z);
    if (room) {
      // Keep the dollhouse in view, following more closely as we zoom in.
      const middle = new T.Vector3(room.w / 2, .64, room.h / 2);
      const distance = Math.max(1, middle.distanceTo(aim));
      aim.lerp(middle, Math.min(.76, 283 * units / distance));
    }
    this.focus.lerp(aim, this.last ? 1 - Math.exp(-dt * 10) : 1);
    this.last = t;
    const pitch = (room ? .81 : .745) - (this.zoom - 1) * .18;
    const cam = this.cam;
    cam.right = this.width * units / 2; cam.left = -cam.right;
    cam.top = this.height * units / 2; cam.bottom = -cam.top;
    cam.rotation.order = 'YXZ';
    cam.position.setFromSphericalCoords(42, Math.PI / 2 - pitch, this.angle).add(this.focus);
    cam.lookAt(this.focus); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // Static scenery shares a cached shadow map. Actors have soft
    // contact shadows, so walking doesn't redraw the whole forest.
    this.sunlight(4 * Math.round(this.focus.x / 4), 4 * Math.round(this.focus.z / 4), this.zoom < .87 ? 17 : 12);
    const dusk = Math.max(0, 1 - Math.abs(hour - 18.5) / 1.75);
    const night = T.MathUtils.clamp((hour - 18.6) / 1.65, 0, 1) * (room ? .3 : 1);
    glazing.emissiveIntensity = T.MathUtils.clamp((hour - 17.7) / 1.6, 0, 1);
    this.sun.color.copy(lightDay).lerp(lightDusk, dusk).lerp(lightNight, night);
    this.sun.intensity = (room ? 1.32 : 2.08) - night;
    this.sky.color.copy(skyDay).lerp(skyNight, night);
    this.sky.intensity = (room ? 2.43 : 2.03) - night * .76;
    this.rim.intensity = .76 - night * .61;
  }
  render() { this.gl.render(this.scene, this.cam); }
  renderToy(scene: T.Scene, camera: T.PerspectiveCamera) {
    this.size();
    camera.aspect = this.width / this.height;
    camera.zoom = 768 / this.height;
    camera.updateProjectionMatrix();
    this.gl.render(scene, camera);
  }
  get unit() { return this.width / (this.cam.right - this.cam.left); }
  project(x: number, z: number, y = 0) {
    const p = this.point.set(x, y, z).project(this.cam);
    return { x: 624 + p.x * this.width / 2, y: 384 - p.y * this.height / 2 };
  }
  unproject(x: number, y: number) {
    const uv = new T.Vector2((x - 624) * 2 / this.width, (384 - y) * 2 / this.height);
    this.ray.setFromCamera(uv, this.cam);
    const hit = this.ray.ray.intersectPlane(this.floor, this.point)!;
    return { x: hit.x, y: hit.z };
  }
}
