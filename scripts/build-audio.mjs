// Builds the sound files: npm run audio. Needs ffmpeg with MP3 support. See assets-source/README.md
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { effects } from '../assets-source/audio/effects.mjs';
import { extend, fieldTheme, meadowAmbience, titleTheme } from '../assets-source/audio/music.mjs';
import { level, RATE } from '../assets-source/audio/synth.mjs';

const folder = 'apps/web/src/assets/sounds';
mkdirSync(folder, { recursive: true });

function save(id, channels, kilobits) {
  const samples = new Float32Array(channels[0].length * channels.length);
  channels.forEach((channel, c) =>
    channel.forEach((value, i) => (samples[i * channels.length + c] = value)),
  );
  const file = `${folder}/${id}.mp3`;
  execFileSync(
    'ffmpeg',
    [
      ...['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', RATE, '-ac', channels.length],
      ...['-i', '-', '-b:a', `${kilobits}k`, '-map_metadata', '-1', '-fflags', '+bitexact', file],
    ],
    { input: Buffer.from(samples.buffer) },
  );
  console.log(`${id}: ${(channels[0].length / RATE).toFixed(2)} s, ${statSync(file).size} bytes`);
}

const only = process.argv.slice(2); // names of effects, to build just these
for (const [id, build] of Object.entries(effects)) {
  if (only.length === 0 || only.includes(id)) save(id, level([build()], 0.9), 96);
}
if (only.length > 0) process.exit();
save('title-theme', extend(titleTheme()), 96);
save('sunleaf-meadow-theme', extend(fieldTheme()), 96);
save('meadow-ambience', extend(meadowAmbience()), 64);
