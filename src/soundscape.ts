/* The quieter layer under the score. Long, slowly breathing beds are
   permanent; crossings, footsteps and birds are short one-shot voices. */
export class Soundscape {
  private noise: AudioBuffer;
  private breeze: GainNode;
  private waves: GainNode;
  private shore: StereoPannerNode;
  private nextCall = 0;
  private last = '';
  private foot = 1;

  constructor(private ctx: AudioContext, private output: AudioNode) {
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    this.breeze = this.bed(480, .096, output);
    this.shore = ctx.createStereoPanner(); this.shore.connect(output);
    this.waves = this.bed(1340, .157, this.shore);
  }
  private bed(freq: number, swell: number, destination: AudioNode) {
    const a = this.ctx;
    const src = a.createBufferSource(), filter = a.createBiquadFilter(), gain = a.createGain();
    src.buffer = this.noise; src.loop = true;
    filter.type = 'lowpass'; filter.frequency.value = freq;
    const lfo = a.createOscillator(), depth = a.createGain();
    lfo.frequency.value = swell; depth.gain.value = freq * .57;
    lfo.connect(depth).connect(filter.frequency);
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(destination);
    src.start(0, Math.random() * 2); lfo.start();
    return gain;
  }
  private voice(src: AudioScheduledSourceNode, input: AudioNode, t: number, volume: number, duration: number, pan: number) {
    const g = this.ctx.createGain(), stereo = this.ctx.createStereoPanner();
    stereo.pan.value = pan;
    g.gain.setValueAtTime(.00001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + Math.min(.021, duration * .19));
    g.gain.exponentialRampToValueAtTime(.00001, t + duration);
    input.connect(g).connect(stereo).connect(this.output);
    src.start(t); src.stop(t + duration + .01);
  }
  private chirp(t: number, pitch: number, end: number, duration: number, volume: number, pan: number) {
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(pitch, t);
    o.frequency.exponentialRampToValueAtTime(end, t + duration * .66);
    this.voice(o, o, t, volume, duration, pan);
  }
  /** Gain targets follow Starry, not the map loading boundary. */
  listen(map: string, night: boolean, water: number, pan: number) {
    const t = this.ctx.currentTime;
    const place = map + (night ? '-night' : '');
    if (place !== this.last) {
      this.breeze.gain.setTargetAtTime(map ? .092 : 0, t, .411);
      this.nextCall = t + .6; this.last = place;
    }
    this.waves.gain.setTargetAtTime(water * .169, t, .382);
    this.shore.pan.setTargetAtTime(pan * .76, t, .319);
    if (!map || t < this.nextCall) return;
    this.nextCall = t + 3.4 + Math.random() * 6;
    const side = Math.random() * 1.6 - .8;
    if (night) {
      for (let i = 0; i < 5; i++) this.chirp(t + i * .089, 3290, 3540, .112, .012, side);
    } else if (map === 'beach') {
      this.chirp(t, 896, 1498, .381, .038, side);
      this.chirp(t + .261, 1435, 735, .658, .029, side);
    } else if (map === 'city') {
      for (let i = 0; i < 2; i++) this.chirp(t + i * .242, 1318, 1316, .736, .023, side);
    } else {
      const f = 1280 + Math.random() * 582;
      this.chirp(t, f, f * 1.64, .21, .032, side);
      this.chirp(t + .186, f * 1.43, f * .884, .192, .026, side);
      if (Math.random() < .6) this.chirp(t + .41, f, f * 1.216, .19, .021, side);
    }
  }
  step(surface: string) {
    const t = this.ctx.currentTime;
    const water = surface === 'water', sand = surface === 's', grass = ".*,'".includes(surface);
    const pitch = (surface === '_' ? 235 : sand ? 99 : grass ? 139 : 176) * (.89 + Math.random() * .213);
    const pan = (this.foot *= -1) * .175;
    if (water) {
      this.chirp(t, 341, 612, .201, .07, pan);
      this.chirp(t + .083, 456, 923, .146, .049, -pan);
    } else {
      this.chirp(t, pitch, pitch * .52, .17, .116, pan);
      if (surface === '_') this.chirp(t, pitch * 2, pitch * 1.85, .151, .025, pan);
    }
    const src = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter();
    src.buffer = this.noise; src.playbackRate.value = .78 + Math.random() * .39;
    filter.type = 'bandpass'; filter.frequency.value = water ? 1340 : grass ? 2720 : sand ? 1800 : 950;
    filter.Q.value = .76; src.connect(filter);
    this.voice(src, filter, t + .01, water ? .152 : .082, water ? .441 : grass || sand ? .247 : .093, pan);
  }
}
