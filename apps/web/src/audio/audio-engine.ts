import { sounds } from '@aetheria/content';
import type { SoundAsset } from '@aetheria/shared';
import type { VolumeName } from '../settings/settings';
import { soundUrls } from './sound-files';

/** The most effects at the same time. More are skipped. */
const MAX_VOICES = 14;
/** The same effect does not start twice within this time: three hits at once are one sound. */
const REPEAT_GAP_MS = 35;
const FADE_SECONDS = 0.7;
const DUCKED = 0.35;

export interface SoundOptions {
  /** -1 = left edge of the screen, 1 = right edge. */
  pan?: number;
  volume?: number;
}

type LoopKind = 'music' | 'ambience';

interface Loop {
  id: string;
  gain: GainNode;
  source: AudioBufferSourceNode | null;
}

/** Loudness as people hear it: 50% sounds about half as loud. */
export const volumeToGain = (percent: number) => (percent / 100) ** 2;

const manifest = new Map(sounds.sounds.map((sound) => [sound.id, sound]));

/**
 * Plays the sounds of the game. Browsers only allow sound after a touch, a click or a key, so
 * nothing plays before that, and the wanted music starts right after it.
 */
export class AudioEngine {
  private context: AudioContext | null = null;
  private readonly buses = new Map<VolumeName, GainNode>();
  private duck: GainNode | null = null;
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  private readonly ready = new Map<string, AudioBuffer>();
  private readonly wanted: Record<LoopKind, string | null> = { music: null, ambience: null };
  private readonly loops: Record<LoopKind, Loop | null> = { music: null, ambience: null };
  private readonly lastStart = new Map<string, number>();
  private voices = 0;
  private volumes: Record<VolumeName, number> = { master: 0, music: 0, ambience: 0, sfx: 0 };
  private hidden = false;
  private quiet = false;

  constructor() {
    for (const name of GESTURES) window.addEventListener(name, this.unlock, true);
  }

  /** "off" until the first gesture. For the debug panel and the tests. */
  get state(): string {
    return this.context?.state ?? 'off';
  }

  get playing(): readonly string[] {
    return Object.values(this.loops).flatMap((loop) => (loop?.source ? [loop.id] : []));
  }

  play(id: string, { pan = 0, volume = 1 }: SoundOptions = {}) {
    const context = this.context;
    const buffer = this.ready.get(id);
    const bus = this.buses.get('sfx');
    if (!context || context.state !== 'running' || !buffer || !bus || this.hidden) return;
    const now = performance.now();
    if (now - (this.lastStart.get(id) ?? -Infinity) < REPEAT_GAP_MS) return;
    if (this.voices >= MAX_VOICES) return;
    this.lastStart.set(id, now);
    const source = new AudioBufferSourceNode(context, {
      buffer,
      playbackRate: 0.96 + Math.random() * 0.08, // never exactly the same twice
    });
    const gain = new GainNode(context, { gain: assetOf(id).volume * volume });
    const side = new StereoPannerNode(context, { pan: Math.max(-1, Math.min(1, pan)) * 0.7 });
    source.connect(gain).connect(side).connect(bus);
    this.voices++;
    source.onended = () => {
      this.voices--;
      side.disconnect();
    };
    source.start();
  }

  /** null = silence. Changes with a soft fade. */
  setLoop(kind: LoopKind, id: string | null) {
    this.wanted[kind] = id;
    this.updateLoop(kind);
  }

  setVolumes(volumes: Record<VolumeName, number>) {
    this.volumes = volumes;
    for (const [name, bus] of this.buses) this.slide(bus.gain, volumeToGain(volumes[name]));
  }

  /** Music steps back while a menu is open. */
  setQuiet(quiet: boolean) {
    this.quiet = quiet;
    if (this.duck) this.slide(this.duck.gain, quiet ? DUCKED : 1);
  }

  /** Nothing may play when the game cannot be seen. */
  setHidden(hidden: boolean) {
    this.hidden = hidden;
    if (hidden) void this.context?.suspend().catch(ignore);
    else this.resume();
  }

  destroy() {
    for (const name of GESTURES) window.removeEventListener(name, this.unlock, true);
    void this.context?.close().catch(ignore);
    this.context = null;
  }

  /** Runs on every gesture: an iPhone can stop the sound again, for example for a phone call. */
  private readonly unlock = () => {
    if (!this.context) this.open();
    this.resume();
  };

  private resume() {
    const { context } = this;
    if (!context || this.hidden || context.state === 'running') return;
    void context.resume().catch(ignore);
  }

  private open() {
    let context: AudioContext;
    try {
      context = new AudioContext({ latencyHint: 'interactive' });
    } catch {
      return; // no sound on this device: the game works without it
    }
    this.context = context;
    const master = new GainNode(context, { gain: volumeToGain(this.volumes.master) });
    // Catches the peaks when many sounds come together
    const limiter = new DynamicsCompressorNode(context, {
      threshold: -8,
      ratio: 12,
      attack: 0.002,
      release: 0.12,
    });
    master.connect(limiter).connect(context.destination);
    this.buses.set('master', master);
    this.duck = new GainNode(context, { gain: this.quiet ? DUCKED : 1 });
    this.duck.connect(master);
    for (const name of ['music', 'ambience', 'sfx'] as const) {
      const bus = new GainNode(context, { gain: volumeToGain(this.volumes[name]) });
      bus.connect(name === 'sfx' ? master : this.duck);
      this.buses.set(name, bus);
    }
    this.updateLoop('music');
    this.updateLoop('ambience');
    void this.loadEffects();
  }

  /** One after the other: on a slow line the pictures of the hero must not wait for all of them. */
  private async loadEffects() {
    const effects = [...manifest.values()].filter(({ category }) => category === 'sfx');
    // What everybody hears is at the end of the list, the skills of each Calling before it
    for (const { id } of effects.reverse()) {
      if (!this.context) return;
      await this.load(id);
    }
  }

  private load(id: string): Promise<AudioBuffer | null> {
    const known = this.buffers.get(id);
    if (known) return known;
    const loading = this.download(id);
    this.buffers.set(id, loading);
    return loading;
  }

  private async download(id: string): Promise<AudioBuffer | null> {
    try {
      const url = soundUrls.get(id);
      if (!url || !this.context) return null;
      const response = await fetch(url, { priority: 'low' });
      if (!response.ok) return null;
      const buffer = await this.context.decodeAudioData(await response.arrayBuffer());
      this.ready.set(id, buffer);
      return buffer;
    } catch {
      this.buffers.delete(id); // the next request tries again
      return null;
    }
  }

  private updateLoop(kind: LoopKind) {
    const { context } = this;
    const bus = this.buses.get(kind);
    const id = this.wanted[kind];
    if (!context || !bus || this.loops[kind]?.id === id) return;
    const old = this.loops[kind];
    if (old) this.stopLoop(old);
    this.loops[kind] = null;
    if (id === null) return;
    const loop: Loop = { id, gain: new GainNode(context, { gain: 0 }), source: null };
    loop.gain.connect(bus);
    this.loops[kind] = loop;
    void this.load(id).then((buffer) => {
      const part = assetOf(id).loop;
      if (!buffer || !part || this.loops[kind] !== loop) return;
      loop.source = new AudioBufferSourceNode(context, {
        buffer,
        loop: true,
        loopStart: part.start,
        loopEnd: part.end,
      });
      loop.source.connect(loop.gain);
      loop.source.start(0, part.start);
      this.slide(loop.gain.gain, assetOf(id).volume, FADE_SECONDS);
    });
  }

  private stopLoop({ gain, source }: Loop) {
    if (!this.context) return;
    this.slide(gain.gain, 0, FADE_SECONDS);
    if (!source) return;
    source.onended = () => gain.disconnect();
    source.stop(this.context.currentTime + FADE_SECONDS + 0.1);
  }

  /** Never jumps to a new loudness: that would click. */
  private slide(param: AudioParam, value: number, seconds = 0.05) {
    if (!this.context) return;
    const now = this.context.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(value, now + seconds);
  }
}

/** A finger that lands does not count as a gesture on phones, a finger that lifts does. */
const GESTURES = ['pointerup', 'touchend', 'keydown', 'click'] as const;

function assetOf(id: string): SoundAsset {
  const sound = manifest.get(id);
  if (!sound) throw new Error(`Unknown sound "${id}"`);
  return sound;
}

function ignore() {
  // The browser said no. The next gesture tries again.
}
