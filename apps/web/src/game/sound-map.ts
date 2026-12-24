import { PLAYER_ID, type GameEvent, type PlayerKit } from '@astraria/game-rules';

/** Enemies that do not sound like the others. */
const ENEMY_SOUNDS: Record<string, { attack: string; defeated: string } | undefined> = {
  'thornling-captain': { attack: 'captain-attack', defeated: 'captain-defeated' },
};

/** Which sound belongs to something that happened. null = none. */
export function soundFor(event: GameEvent, kit: PlayerKit, enemyKind = ''): string | null {
  switch (event.type) {
    case 'attack-started': {
      if (event.actorId !== PLAYER_ID) return ENEMY_SOUNDS[enemyKind]?.attack ?? 'enemy-attack';
      const hit = kit.definition.combo.find(({ id }) => id === event.attackId);
      const skill = kit.skills.find(({ definition }) => definition.id === event.attackId);
      return hit?.sfxId ?? skill?.definition.sfxId ?? null;
    }
    case 'hit': {
      if (event.targetId === PLAYER_ID) return 'hurt';
      return isHeavyHit(event, kit) ? 'hit-heavy' : 'hit';
    }
    case 'healed':
      return 'heal';
    case 'jumped':
      return event.inAir ? 'air-jump' : 'jump';
    case 'landed':
      return 'land';
    case 'enemy-noticed':
      return 'notice';
    case 'enemy-defeated':
      return ENEMY_SOUNDS[enemyKind]?.defeated ?? 'enemy-defeated';
    case 'item-used':
      return 'drink';
    case 'item-refused':
      return 'refused';
    case 'player-defeated':
      return 'player-defeated';
    case 'player-respawned':
      return 'respawn';
    case 'skill-refused':
      return 'refused';
    default:
      return null;
  }
}

/** The last hit of the combo, and the last strike of a skill with several. */
export function isHeavyHit({ attackId, strike }: HitEvent, kit: PlayerKit): boolean {
  return attackId === kit.definition.combo.at(-1)?.id || isFinalStrike({ attackId, strike }, kit);
}

export function isFinalStrike({ attackId, strike }: HitEvent, kit: PlayerKit): boolean {
  const skill = kit.skills.find(({ definition }) => definition.id === attackId)?.definition;
  return skill !== undefined && strike === skill.followUps.length;
}

type HitEvent = Pick<Extract<GameEvent, { type: 'hit' }>, 'attackId' | 'strike'>;
