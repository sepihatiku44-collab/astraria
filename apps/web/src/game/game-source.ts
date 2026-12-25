import { startContent } from '@aetheria/content';
import {
  acceptQuest,
  arm,
  completeQuest,
  createWorld,
  disarm,
  stepWorld,
  takeOff,
  wear,
  type Identity,
  type PlayerInput,
  type Point,
  type World,
} from '@aetheria/game-rules';
import type { GearSlot } from '@aetheria/shared';

/**
 * Where the world of the scene comes from: this device, or a server. The scene shows whatever is in
 * world, and only asks for things. After step() the events of that step are in world.events.
 */
export interface GameSource {
  readonly world: World;
  /** A server goes on while someone looks at a menu. */
  readonly online: boolean;
  /** The hero is drawn this far beside their place, while a small correction fades out. */
  readonly nudge: Point;
  step(input: PlayerInput, seconds: number): void;
  acceptQuest(questId: string): void;
  completeQuest(questId: string): void;
  /** Returns false when it is already clear that this cannot be. */
  wear(gearId: string): boolean;
  takeOff(slot: GearSlot): boolean;
  /** Uses its strength. show = its look goes on as well. */
  arm(gearId: string, show: boolean): boolean;
  disarm(slot: GearSlot): boolean;
}

/** The game of one player on this device. Nothing of it is kept. */
export class LocalGame implements GameSource {
  readonly online = false;
  readonly nudge = { x: 0, y: 0 };
  readonly world: World;

  constructor(seed: number, identity?: Identity) {
    this.world = createWorld(startContent, seed, identity);
  }

  step(input: PlayerInput, seconds: number) {
    stepWorld(this.world, input, seconds);
  }
  acceptQuest(questId: string) {
    acceptQuest(this.world, this.world.player, questId);
  }
  completeQuest(questId: string) {
    completeQuest(this.world, this.world.player, questId);
  }
  wear(gearId: string) {
    return wear(this.world, this.world.player, gearId);
  }
  takeOff(slot: GearSlot) {
    return takeOff(this.world.player, slot);
  }
  arm(gearId: string, show: boolean) {
    const { world } = this;
    const done = arm(world.content, world.player, gearId);
    if (done && show) wear(world, world.player, gearId);
    return done;
  }
  disarm(slot: GearSlot) {
    return disarm(this.world.player, slot);
  }
}
