import {
  isObjectDone,
  openObjectIds,
  openStep,
  type ProgressContent,
  type Target,
} from '@astraria/game-rules';
import type { CharacterSave } from '@astraria/shared';
import type Phaser from 'phaser';
import type { Pose, Poses } from './actor-poses';
import { DEPTH } from './depth';
import { frameOf, gamePicture } from './pictures';

/** Where the next goal is. Quest markers point there. */
export interface GoalPlace {
  x: number;
  y: number;
}

/** All places where the open step can be done. */
export function goalPlaces(save: CharacterSave, content: ProgressContent): GoalPlace[] {
  const objective = openStep(save, content)?.step.objective;
  const { npcs, enemySpawnGroups, interactables } = content.map;
  const middle = ({ x, y, width, height }: GoalPlace & { width: number; height: number }) => ({
    x: x + width / 2,
    y: y + height,
  });
  switch (objective?.kind) {
    case 'talk':
      return npcs.filter(({ npcId }) => npcId === objective.npcId);
    case 'defeat':
      return enemySpawnGroups.filter(({ enemyId }) => enemyId === objective.enemyId).map(middle);
    case 'interact': {
      const open = openObjectIds(save, content);
      return interactables.filter(({ id }) => open.includes(id)).map(middle);
    }
    default:
      return [];
  }
}

/** The people and things of the story: who stands there, what is gone, and what waits for you. */
export class StoryView {
  private readonly people: { id: string; sprite: Phaser.GameObjects.Sprite }[];
  private readonly things: {
    id: string;
    kind: string;
    sprite: Phaser.GameObjects.Sprite;
    mark: Phaser.GameObjects.Image;
  }[];
  private readonly mark: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    private readonly content: ProgressContent,
    private readonly poses: Poses,
  ) {
    const { npcs, interactables } = content.map;
    const sprite = (x: number, y: number, spriteId: string) => {
      const { texture, pivot } = gamePicture(spriteId);
      return scene.add.sprite(x, y, texture).setOrigin(pivot.x, pivot.y).setDepth(DEPTH.aura);
    };
    const mark = () => {
      const { texture, pivot } = gamePicture('quest-new');
      return scene.add
        .image(0, 0, texture)
        .setOrigin(pivot.x, pivot.y)
        .setDepth(DEPTH.marker)
        .setVisible(false);
    };
    this.people = npcs.map(({ npcId, x, y }) => ({
      id: npcId,
      sprite: sprite(x, y, `${npcId}-idle`),
    }));
    this.things = interactables.map(({ id, kind, x, y, width, height }) => ({
      ...{ id, kind, mark: mark() },
      sprite: sprite(x + width / 2, y + height, kind === 'waystone' ? 'waystone-asleep' : kind),
    }));
    this.mark = mark();
  }

  /** save = null: practice without a story. */
  update(save: CharacterSave | null, visible: boolean, clockMs: number) {
    const { content, poses } = this;
    const open = save ? openStep(save, content) : null;
    const objective = open?.step.objective;
    const objects = save ? openObjectIds(save, content) : [];
    const bob = Math.round(Math.sin(clockMs / 260) * 2);

    this.mark.setVisible(false);
    for (const { id, sprite } of this.people) {
      sprite.setVisible(visible);
      show(sprite, poses.loop(`${id}-idle`, clockMs));
      if (!visible || objective?.kind !== 'talk' || objective.npcId !== id) continue;
      const first = open?.progress.step === 0;
      this.mark
        .setVisible(true)
        .setFrame(frameOf(gamePicture(first ? 'quest-new' : 'quest-answer')))
        .setPosition(sprite.x, sprite.y - 84 + bob);
    }
    for (const { id, kind, sprite, mark } of this.things) {
      const isOpen = objects.includes(id);
      const isStone = kind === 'waystone';
      sprite.setVisible(visible && (isStone || isOpen));
      mark
        .setVisible(visible && isOpen)
        .setPosition(sprite.x, sprite.y - (isStone ? 92 : 38) + bob);
      if (!isStone) show(sprite, poses.loop(kind, clockMs));
      else {
        const awake = save !== null && isObjectDone(save, content, id);
        show(sprite, poses.loop(awake ? 'waystone-awake' : 'waystone-asleep', clockMs));
      }
    }
  }

  /** The middle of something, for effects. */
  placeOf({ id }: Target): GoalPlace | null {
    const sprite = [...this.people, ...this.things].find((entry) => entry.id === id)?.sprite;
    return sprite ? { x: sprite.x, y: sprite.y - 20 } : null;
  }
}

function show(sprite: Phaser.GameObjects.Sprite, { spriteId, frame }: Pose) {
  sprite.setFrame(frameOf(gamePicture(spriteId), frame));
}
