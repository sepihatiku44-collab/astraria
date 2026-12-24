// Small instruments for the sounds of the game. Everything is calculated, no recordings are used.
export const RATE = 44100;
export const seconds = (time) => Math.round(time * RATE);
export const silence = (time) => new Float32Array(seconds(time));
export const pitch = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** Random numbers that are the same in every build. */
export function noiseSource(seed = 1) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) / 2 ** 32) * 2 - 1;
  };
}

/** Fills a new sound. sample(t, progress) returns -1..1. */
export function make(time, sample) {
  const out = silence(time);
  for (let i = 0; i < out.length; i++) out[i] = sample(i / RATE, i / out.length);
  return out;
}

/** Rises in "attack" seconds, then fades by half every "half" seconds. Always ends at zero. */
export const fade = (t, time, attack, half) =>
  Math.min(1, t / attack) * 2 ** (-Math.max(0, t - attack) / half) * Math.min(1, (time - t) / 0.01);

/** A tone whose pitch can change. frequency(t) in Hz, partials = [multiple, loudness][]. */
export function tone(time, frequency, partials, envelope) {
  let phase = 0;
  return make(time, (t) => {
    phase += frequency(t) / RATE;
    let sum = 0;
    for (const [multiple, loudness] of partials) {
      sum += Math.sin(2 * Math.PI * phase * multiple) * loudness;
    }
    return sum * envelope(t);
  });
}

/** Band filter whose middle can move. width 0.1 = narrow and singing, 1 = wide. */
export function band(input, middle, width) {
  const out = new Float32Array(input.length);
  let low = 0;
  let mid = 0;
  for (let i = 0; i < input.length; i++) {
    const f = 2 * Math.sin((Math.PI * Math.min(middle(i / RATE), RATE / 7)) / RATE);
    low += f * mid;
    mid += f * (input[i] - low - width * mid);
    out[i] = mid * width;
  }
  return out;
}

export function lowPass(input, cutoff) {
  const out = new Float32Array(input.length);
  const k = 1 - Math.exp((-2 * Math.PI * cutoff) / RATE);
  let value = 0;
  for (let i = 0; i < input.length; i++) out[i] = value += k * (input[i] - value);
  return out;
}

/** A blade or wind: noise through a moving band. */
export function whoosh(time, { from, to, width = 0.5, peak = 0.35, seed = 1 }) {
  const noise = noiseSource(seed);
  const raw = make(time, () => noise());
  const moved = band(raw, (t) => from * (to / from) ** (t / time), width);
  return moved.map((v, i) => {
    const p = i / moved.length;
    return v * (p < peak ? (p / peak) ** 2 : ((1 - p) / (1 - peak)) ** 2) * 2.6;
  });
}

/** A plucked string (Karplus-Strong). */
export function pluck(midi, time, { bright = 0.5, seed = 7 } = {}) {
  const noise = noiseSource(seed + midi * 31);
  const length = RATE / pitch(midi);
  const size = Math.floor(length);
  const string = Float32Array.from({ length: size }, () => noise());
  for (let n = 0; n < 2; n++) {
    for (let i = 0; i < size; i++) {
      string[i] = string[i] * bright + string[(i + 1) % size] * (1 - bright);
    }
  }
  const out = silence(time);
  let at = 0;
  for (let i = 0; i < out.length; i++) {
    const next = (at + 1) % size;
    out[i] = string[at] * Math.min(1, (out.length - i) / 400);
    string[at] = (string[at] + string[next]) * 0.498;
    at = next;
  }
  // The string is a whole number of samples long, and averaging takes half a sample off. Reading it at another speed puts it in tune
  const speed = (size - 0.5) / length;
  return out.map((_, i) => {
    const place = i * speed;
    const whole = Math.floor(place);
    return (out[whole] ?? 0) * (1 - place + whole) + (out[whole + 1] ?? 0) * (place - whole);
  });
}

/** Adds a sound into another one. wrap = go on from the start, for music that repeats. */
export function mix(into, sound, atSeconds, gain = 1, wrap = false) {
  const start = seconds(atSeconds);
  for (let i = 0; i < sound.length; i++) {
    const place = start + i;
    if (wrap) into[place % into.length] += sound[i] * gain;
    else if (place < into.length) into[place] += sound[i] * gain;
  }
  return into;
}

/** A soft room. Runs over the loop twice, so the end of the music rings into its start. */
export function room(input, { size = 1, damping = 3500, amount = 0.25, loop = false }) {
  const wet = new Float32Array(input.length);
  const combs = [0.0297, 0.0371, 0.0411, 0.0437].map((time) => ({
    line: new Float32Array(seconds(time * size)),
    at: 0,
    low: 0,
  }));
  const k = 1 - Math.exp((-2 * Math.PI * damping) / RATE);
  const passes = [0.005, 0.0017].map((time) => ({ line: new Float32Array(seconds(time)), at: 0 }));
  for (let round = loop ? 0 : 1; round < 2; round++) {
    for (let i = 0; i < input.length; i++) {
      let sum = 0;
      for (const comb of combs) {
        const value = comb.line[comb.at];
        comb.low += k * (value - comb.low);
        comb.line[comb.at] = input[i] + comb.low * 0.8;
        comb.at = (comb.at + 1) % comb.line.length;
        sum += value;
      }
      sum /= 4;
      for (const pass of passes) {
        const value = pass.line[pass.at];
        pass.line[pass.at] = sum + value * 0.6;
        pass.at = (pass.at + 1) % pass.line.length;
        sum = value - sum * 0.6;
      }
      wet[i] = sum;
    }
  }
  return input.map((value, i) => value + wet[i] * amount);
}

/** Makes the loudest point equal to "peak", with soft edges instead of hard clipping. */
export function level(channels, peak = 0.9) {
  let top = 0;
  for (const channel of channels) for (const value of channel) top = Math.max(top, Math.abs(value));
  return channels.map((channel) =>
    channel.map((value) => Math.tanh((value / top) * 1.4) * (peak / Math.tanh(1.4))),
  );
}
