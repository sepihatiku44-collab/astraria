import type { CharacterState, OwnedGear, WornGear } from '@aetheria/shared';
import { isBlocked } from '../world/collision';
import { heroStats, type Identity, type Player } from '../world/player';
import { newPlayer, type WorldContent, type Zone } from '../world/world';

const copyQuests = (quests: CharacterState['quests']) =>
  Object.fromEntries(
    Object.entries(quests).map(([id, { completed, counts }]) => [
      id,
      { completed, counts: [...counts] },
    ]),
  );

/** What is worth keeping. Attacks, buffs and cooldowns are not. */
export function toState(player: Player, mapId: string): CharacterState {
  const { level, experience, coins, worn, armed, owned, bag, quests, travel } = player;
  const position = travel?.to ?? player.position;
  return {
    ...{ level, experience, coins, mapId: travel?.mapId ?? mapId },
    // Nobody comes back defeated: they wait at the start of the map instead
    hp: Math.round(player.hp),
    x: Math.round(position.x),
    y: Math.round(position.y),
    worn: { ...worn },
    armed: { ...armed },
    owned: { ...owned },
    bag: bag.map((slot) => ({ ...slot })),
    quests: copyQuests(quests),
  };
}

/**
 * Brings somebody back. What the game does not have any more is left out: old content must not stop
 * anyone from playing.
 */
export function fromState(
  content: WorldContent,
  identity: Identity,
  state: CharacterState,
): { player: Player; mapId: string } {
  const player = newPlayer(content, identity);
  const known = (id: string) => content.gear.some((item) => item.id === id);
  const only = (worn: WornGear): WornGear =>
    Object.fromEntries(Object.entries(worn).filter(([, id]) => known(id)));
  const owned: OwnedGear = Object.fromEntries(
    Object.entries(state.owned).filter(([id]) => known(id)),
  );
  const armed = Object.fromEntries(
    Object.entries(only(state.armed)).filter(([, id]) => owned[id] !== undefined),
  );
  Object.assign(player, {
    level: Math.min(state.level, content.levels.toNext.length + 1),
    ...{ experience: state.experience, coins: state.coins, hp: state.hp },
    worn: only(state.worn),
    owned,
    armed,
    bag: state.bag.filter(({ itemId }) => content.items.some(({ id }) => id === itemId)),
    quests: copyQuests(state.quests),
  });
  const map = content.maps.find(({ id }) => id === state.mapId) ?? content.maps[0];
  player.position = { x: state.x, y: state.y };
  return { player, mapId: map?.id ?? state.mapId };
}

/** Puts somebody who came back on their map. */
export function wakeUp(zone: Zone, player: Player) {
  const { map, obstacles } = zone;
  const { maxHp } = heroStats(zone, player);
  player.hp = Math.min(maxHp, player.hp);
  const lost = isBlocked(obstacles, player.position, player.hero.radius);
  if (player.hp <= 0) player.hp = maxHp;
  else if (!lost) return;
  player.position = { ...map.spawn };
}
