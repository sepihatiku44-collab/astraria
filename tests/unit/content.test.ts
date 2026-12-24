import { readdirSync, readFileSync } from 'node:fs';
import {
  assetManifestSchema,
  classDefinitionSchema,
  enemyDefinitionSchema,
  hitboxDefinitionSchema,
  mapDefinitionSchema,
  skillDefinitionSchema,
  vfxDefinitionSchema,
  type AssetManifest,
  type VfxCue,
} from '@astraria/shared';
import {
  actorAssets,
  classes,
  commonVfxAssets,
  heroAssets,
  hitboxes,
  iconAssets,
  enemies,
  skills,
  sounds,
  storyAssets,
  sunleafMeadow,
  sunleafMeadowAssets,
  vfx,
  vfxAssets,
} from '@astraria/content';
import { describe, expect, it } from 'vitest';

const ASSET_FOLDER = 'apps/web/src/assets';

// Add every new piece of content here
const maps = [sunleafMeadow];
/** Drawn as pixels by "npm run art". */
const drawn = [sunleafMeadowAssets, actorAssets];
/** Made by "npm run heroes", "npm run vfx", "npm run story" and "npm run icons". */
const generated = [
  ...Object.values(heroAssets),
  commonVfxAssets,
  ...Object.values(vfxAssets),
  iconAssets,
  storyAssets,
];
const manifests = [...drawn, ...generated];

const ids = (list: readonly { id: string }[]) => list.map(({ id }) => id);
const mapPictures = ids(sunleafMeadowAssets.sprites);
const spriteIds = (manifest?: AssetManifest) => ids(manifest?.sprites ?? []);

describe.each(maps)('map $mapId', (map) => {
  it('is valid', () => expect(mapDefinitionSchema.safeParse(map).error).toBeUndefined());

  it('only has terrain that fits the tile grid', () => {
    for (const box of [...map.solids, ...map.oneWayPlatforms]) {
      expect([box.x, box.y, box.width, box.height].map((n) => n % map.tileSize)).toEqual([
        0, 0, 0, 0,
      ]);
    }
  });

  it('only uses pictures and enemies that exist', () => {
    for (const { assetId } of [...map.backgroundLayers, ...map.decorations]) {
      expect(mapPictures).toContain(assetId);
    }
    for (const { enemyId } of map.enemySpawnGroups) expect(ids(enemies)).toContain(enemyId);
  });
});

describe('combat data', () => {
  it('is valid', () => {
    const errors = [
      ...hitboxes.map((item) => hitboxDefinitionSchema.safeParse(item).error),
      ...classes.map((item) => classDefinitionSchema.safeParse(item).error),
      ...skills.map((item) => skillDefinitionSchema.safeParse(item).error),
      ...enemies.map((item) => enemyDefinitionSchema.safeParse(item).error),
    ];
    expect(errors.filter(Boolean)).toEqual([]);
  });

  it('uses every ID only once', () => {
    for (const list of [hitboxes, classes, skills, enemies]) {
      expect(new Set(ids(list)).size).toBe(list.length);
    }
  });

  it('only points to hitboxes, skills and classes that exist', () => {
    for (const { skillIds } of classes) {
      for (const id of skillIds) expect(ids(skills)).toContain(id);
    }
    for (const { classId } of skills) expect(ids(classes)).toContain(classId);
    for (const { attack } of enemies) expect(ids(hitboxes)).toContain(attack.hitboxId);
    for (const attack of [...classes.flatMap(({ combo }) => combo), ...skills]) {
      const used = 'followUps' in attack ? [attack, ...attack.followUps] : [attack];
      for (const { hitboxId } of used) expect(ids(hitboxes)).toContain(hitboxId);
    }
  });
});

describe.each(classes.map((entry) => [entry.name, entry] as const))('%s', (_name, playerClass) => {
  const own = skills.filter(({ classId }) => classId === playerClass.id);
  const effects = vfx[playerClass.id] ?? [];
  const lights = [...spriteIds(commonVfxAssets), ...spriteIds(vfxAssets[playerClass.id])];
  const effectOf = (id: string) => {
    const effect = effects.find((entry) => entry.id === id);
    if (!effect) throw new Error(`"${playerClass.id}" has no effect "${id}"`);
    return effect;
  };

  it('has two skills, and the second one is the ultimate', () => {
    expect(playerClass.skillIds).toEqual(ids(own));
    expect(own.map(({ ultimate }) => ultimate)).toEqual([false, true]);
  });

  it('has an animation, an effect, a sound and an icon for every attack', () => {
    for (const attack of [...playerClass.combo, ...own]) {
      expect(spriteIds(heroAssets[playerClass.id])).toContain(attack.animationId);
      expect(ids(sounds.sounds)).toContain(attack.sfxId);
      expect(ids(effects)).toContain(attack.vfxId);
    }
    const icons = [`portrait-${playerClass.id}`, `cut-in-${playerClass.id}`];
    icons.push(`icon-attack-${playerClass.id}`, ...own.map(({ id }) => `icon-${id}`));
    for (const id of icons) expect(spriteIds(iconAssets)).toContain(id);
  });

  it('has a flying picture exactly for the attacks that send something flying', () => {
    for (const { hitboxId, vfxId } of [...playerClass.combo, ...own]) {
      const flies = hitboxes.find(({ id }) => id === hitboxId)?.flight != null;
      expect(effectOf(vfxId).projectile !== null, vfxId).toBe(flies);
    }
  });

  it('has valid effects that only use pictures and sounds that are loaded', () => {
    for (const effect of effects) {
      expect(vfxDefinitionSchema.safeParse(effect).error).toBeUndefined();
      const { projectile } = effect;
      const used = projectile ? [projectile.spriteId, projectile.trailId ?? 'mote-gold'] : [];
      for (const cue of effect.cues) {
        if ('spriteIds' in cue) used.push(...cue.spriteIds);
        if (cue.kind === 'sound') expect(ids(sounds.sounds)).toContain(cue.sfxId);
      }
      for (const id of used) expect(lights, effect.id).toContain(id);
    }
  });

  it('shows every part of a skill: cast, charge, strikes, impact, and what is left', () => {
    for (const skill of own) {
      const { cues } = effectOf(skill.vfxId);
      const has = (part: string, check: (cue: VfxCue) => boolean) =>
        expect(cues.some(check), `${skill.id}: ${part}`).toBe(true);
      has('cast', ({ kind, on }) => kind === 'sprite' && on === 'start');
      has('charge', (cue) => cue.kind === 'particles' && cue.pattern === 'gather');
      has('strikes', ({ kind, on }) => kind === 'sprite' && ['release', 'strike'].includes(on));
      has('last blow', ({ kind, on }) => kind === 'sprite' && ['last', 'release'].includes(on));
      has('impact', ({ kind, on }) => kind === 'sprite' && on === 'hit');
      has('shake', ({ kind }) => kind === 'shake');
      has('flash', ({ kind }) => kind === 'flash');
      has('what is left', ({ kind, on }) => kind === 'particles' && on !== 'start');
      if (skill.ultimate) has('darkness', ({ kind }) => kind === 'dim');
    }
  });

  it('is complete without the cues that are left out on slow phones', () => {
    for (const { id, cues } of effects) {
      const rest = cues.filter(({ extra }) => !extra);
      expect(
        rest.some(({ kind, on }) => kind === 'sprite' && on === 'hit'),
        id,
      ).toBe(true);
      expect(
        rest.some(({ kind, on }) => kind === 'sprite' && on !== 'hit'),
        id,
      ).toBe(true);
    }
  });
});

it('no picture in the game world has the same ID as another one', () => {
  const all = [actorAssets, ...generated].flatMap(({ sprites }) => ids(sprites));
  expect(all.filter((id, index) => all.indexOf(id) !== index)).toEqual([]);
});

/** Name and size of every picture in an atlas. */
function readAtlas(id: string): Record<string, string> {
  if (drawn.some((manifest) => manifest.id === id)) {
    const text = readFileSync(`${ASSET_FOLDER}/${id}.json`, 'utf8');
    const { frames } = JSON.parse(text) as {
      frames: Record<string, { frame: { w: number; h: number } }>;
    };
    return Object.fromEntries(
      Object.entries(frames).map(([name, { frame }]) => [name, `${frame.w}x${frame.h}`]),
    );
  }
  const text = readFileSync(`${ASSET_FOLDER}/atlases/${id}.json`, 'utf8');
  const { frames } = JSON.parse(text) as { frames: Record<string, number[]> };
  return Object.fromEntries(
    Object.entries(frames).map(([name, place]) => [name, `${place[6]}x${place[7]}`]),
  );
}

describe.each(manifests)('art $id', (manifest) => {
  it('is valid', () => expect(assetManifestSchema.safeParse(manifest).error).toBeUndefined());

  it('matches the atlas exactly', () => {
    const inManifest = Object.fromEntries(
      manifest.sprites.flatMap(({ frames, width, height }) =>
        frames.map((frame) => [frame, `${width}x${height}`]),
      ),
    );
    expect(inManifest).toEqual(readAtlas(manifest.id));
  });
});

it('every atlas has a manifest, so no picture has an unknown license', () => {
  const pictures = (folder: string) =>
    readdirSync(folder)
      .filter((name) => /\.(png|webp|jpe?g|gif)$/.test(name))
      .sort();
  const files = (list: AssetManifest[]) => list.map(({ id }) => `${id}.png`).sort();
  expect(pictures(ASSET_FOLDER)).toEqual(files(drawn));
  expect(pictures(`${ASSET_FOLDER}/atlases`)).toEqual(files(generated));
});
