import { startContent } from '@aetheria/content';
import {
  fromState,
  heroOf,
  newPlayer,
  NO_INPUT,
  type GameEvent,
  type PlayerInput,
  type TickMessage,
  type ZoneMessage,
} from '@aetheria/game-rules';
import { parseClientMessage, type ChatLine } from '@aetheria/shared';
import { describe, expect, it, vi } from 'vitest';
import { Realm, type Member } from '../../apps/server/src/realm/realm';
import { OnlineGame } from '../../apps/web/src/network/online-game';

const STEP = 1 / 60;
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** Messages travel as text, so nothing can be shared by accident. */
const wire = <T>(message: T): T => JSON.parse(JSON.stringify(message));

/** A realm and browsers, with a way between them that takes some steps. */
function setup(count: number, { delay = 4, classId = 'squire' } = {}) {
  const hero = heroOf(startContent, classId);
  const hooks = { onProgress: vi.fn(), onReport: vi.fn(), onBlock: vi.fn() };
  const realm = new Realm(startContent, hooks, 5);
  let now = 0;
  const mail: { at: number; read: () => void }[] = [];
  const later = (read: () => void) => mail.push({ at: now + delay, read });
  const clients = Array.from({ length: count }, (_, i) => {
    const identity = { id: uuid(i + 1), name: `Hero${i}`, classId, look: hero.look };
    const heard: GameEvent[] = [];
    const chat: ChatLine[] = [];
    const notices: string[] = [];
    const game = new OnlineGame(identity, (type, message) => {
      const sent = parseClientMessage(type, wire(message));
      if (!sent) throw new Error(`Not a message: ${type}`);
      later(() => realm.receive(member, type, sent));
    });
    const read = {
      zone: (message: unknown) => game.enter(message as ZoneMessage),
      tick: (message: unknown) => game.tick(message as TickMessage),
      chat: (message: unknown) => void chat.push(message as ChatLine),
      notice: (message: unknown) => void notices.push(message as string),
    };
    const member: Member = realm.join({
      ...{ accountId: `account-${i}`, blocked: [], muted: false },
      ...{ player: newPlayer(startContent, identity), mapId: 'larkspur-crossing' },
      send: (type, message) => {
        const copy = wire(message);
        later(() => read[type](copy));
      },
    });
    let input: PlayerInput = NO_INPUT;
    return {
      ...{ game, heard, chat, notices, member },
      press: (more: Partial<PlayerInput>) => (input = { ...NO_INPUT, ...more }),
      step() {
        game.step(input);
        input = { ...input, attack: false, dash: false, skillSlot: null, useItem: null };
        heard.push(...game.world.events);
      },
    };
  });
  const run = (steps: number, each?: () => void) => {
    for (let i = 0; i < steps; i++) {
      now++;
      each?.();
      for (const letter of mail.splice(0)) {
        if (letter.at <= now) letter.read();
        else mail.push(letter);
      }
      for (const client of clients) client.step();
      realm.step();
    }
  };
  run(delay * 2);
  return { realm, hooks, clients, run };
}
const identityOf = ({ player: { id, name, look, hero } }: Member) => ({
  ...{ id, name, look, classId: hero.id },
});
const at = <T>(list: readonly T[], index: number): T => {
  const item = list[index];
  if (item === undefined) throw new Error(`Nothing at ${index}`);
  return item;
};
const far = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

describe('playing over a network', () => {
  it('the own hero moves at once, and ends where the server says', () => {
    const { clients, run } = setup(1);
    const me = at(clients, 0);
    const start = { ...me.game.world.player.position };
    me.press({ moveX: 0.71237, moveY: 0.3 });
    run(1);
    expect(far(me.game.world.player.position, start)).toBeGreaterThan(1);
    let most = 0;
    run(60, () => (most = Math.max(most, Math.hypot(me.game.nudge.x, me.game.nudge.y))));
    expect(most).toBeLessThan(0.01);
    me.press({});
    run(30);
    expect(far(me.game.world.player.position, me.member.player.position)).toBeLessThan(0.01);
    expect(far(me.game.world.player.position, start)).toBeGreaterThan(60);
  });

  it('two players see each other walk, without jumps', () => {
    const { clients, run } = setup(2);
    const [a, b] = [at(clients, 0), at(clients, 1)];
    expect(b.game.others.map(({ name }) => name)).toEqual(['Hero0']);
    a.press({ moveX: 1 });
    let before = { ...at(b.game.others, 0).position };
    let widest = 0;
    run(80, () => {
      const { position } = at(b.game.others, 0);
      widest = Math.max(widest, far(position, before));
      before = { ...position };
    });
    expect(widest).toBeLessThan(6);
    a.press({});
    run(60);
    expect(far(at(b.game.others, 0).position, a.member.player.position)).toBeLessThan(0.2);
    expect(at(b.game.others, 0).walking).toBe(false);
  });

  it('others see an attack, and everybody sees the same monsters', () => {
    const { clients, run, realm } = setup(2);
    const [a, b] = [at(clients, 0), at(clients, 1)];
    a.press({ attack: true });
    run(40);
    const swings = (heard: GameEvent[]) => heard.filter(({ type }) => type === 'attack-started');
    expect(swings(a.heard)).toHaveLength(1);
    expect(swings(b.heard)).toHaveLength(1);
    run(200);
    for (const monster of a.member.zone.monsters) {
      const seen = b.game.world.monsters.find(({ id }) => id === monster.id);
      expect(seen?.definition.id).toBe(monster.definition.id);
      expect(far(seen?.position ?? { x: 0, y: 0 }, monster.position)).toBeLessThan(40);
    }
    expect(realm.members.size).toBe(2);
  });

  it('walks through a portal, and the others stay behind', () => {
    const { clients, run, realm } = setup(2);
    const [a, b] = [at(clients, 0), at(clients, 1)];
    const other = at(startContent.maps, 1);
    a.member.player.travel = { mapId: other.id, to: other.spawn };
    run(12);
    expect(a.game.world.map.id).toBe(other.id);
    expect(a.game.others).toHaveLength(0);
    expect(b.game.others).toHaveLength(0);
    expect(a.heard.map(({ type }) => type)).toContain('map-entered');
    expect(realm.members.size).toBe(2);
    const start = { ...a.game.world.player.position };
    a.press({ moveX: 1 });
    run(20);
    expect(far(a.game.world.player.position, start)).toBeGreaterThan(20);
  });

  it('comes back after a lost connection to the same place', () => {
    const { clients, run, realm } = setup(1);
    const me = at(clients, 0);
    me.press({ moveX: 1 });
    run(30);
    realm.setConnected(me.member, false);
    run(120);
    me.press({});
    realm.setConnected(me.member, true);
    run(30);
    expect(far(me.game.world.player.position, me.member.player.position)).toBeLessThan(0.01);
    const start = { ...me.member.player.position };
    me.press({ moveX: -1 });
    run(40);
    expect(far(me.member.player.position, start)).toBeGreaterThan(40);
  });
});

describe('every Calling, seen by others', () => {
  it.each(startContent.heroes.map(({ id }) => id))('%s', (classId) => {
    const { clients, run } = setup(2, { classId });
    const [a, b] = [at(clients, 0), at(clients, 1)];
    const { hero } = a.member.player;
    expect(hero.id).toBe(classId);
    expect(at(b.game.others, 0).hero.id).toBe(classId);
    hero.skills.forEach((skill, i) => {
      for (const client of clients) client.heard.length = 0;
      a.press({ skillSlot: i + 1, aim: { x: 60, y: 10 } });
      let [flying, lying] = [0, 0];
      run(150, () => {
        flying = Math.max(flying, b.game.world.shots.length);
        lying = Math.max(
          lying,
          b.game.world.fields.filter((one) => one.skill.id === skill.id).length,
        );
      });
      for (const { heard } of [a, b]) {
        const struck = heard.filter(
          (event) => event.type === 'attack-struck' && event.skillId === skill.id,
        );
        expect(struck, skill.id).toHaveLength(skill.combo?.strikes ?? 1);
      }
      expect(flying, skill.id).toBe(skill.shot?.count ?? 0);
      expect(lying, skill.id).toBe(skill.field ? 1 : 0);
    });
    // What the own browser foresees is what the server does
    expect(far(a.game.world.player.position, a.member.player.position)).toBeLessThan(0.01);
  });

  it('a shot hurts once, on the server, and both see it', () => {
    const { clients, run } = setup(2, { classId: 'scout' });
    const [a, b] = [at(clients, 0), at(clients, 1)];
    const monster = at(a.member.zone.monsters, 0);
    a.member.zone.monsters = [monster];
    const { position } = a.member.player;
    Object.assign(position, { x: monster.position.x - 90, y: monster.position.y });
    monster.state = 'stunned';
    Object.assign(monster, { stateMs: 0, stunMs: 5000 });
    run(20);
    a.press({ attack: true, aim: { x: 90, y: 0 } });
    run(60);
    for (const { heard } of [a, b])
      expect(heard.filter(({ type }) => type === 'monster-hit')).toHaveLength(1);
    expect(monster.hp).toBeLessThan(monster.definition.stats.maxHp);
  });

  it('a helper fights on the server, everybody sees it, and it leaves with its player', () => {
    const { clients, realm, run } = setup(2, { classId: 'beastfriend' });
    const [a, b] = [at(clients, 0), at(clients, 1)];
    run(20);
    for (const { game } of [a, b])
      expect(game.world.helpers.map(({ definition }) => definition.id)).toEqual([
        'bramble-fox',
        'bramble-fox',
      ]);
    const monster = at(a.member.zone.monsters, 0);
    a.member.zone.monsters = [monster];
    const { position } = a.member.player;
    Object.assign(position, { x: monster.position.x - 60, y: monster.position.y });
    monster.state = 'stunned';
    Object.assign(monster, { stateMs: 0, stunMs: 9000 });
    // One acorn shows it whom to bite
    a.press({ attack: true, aim: { x: 60, y: 0 } });
    run(240);
    const bites = (events: GameEvent[]) =>
      events.filter((event) => event.type === 'helper-struck' && event.playerId === uuid(1));
    expect(bites(a.heard).length).toBeGreaterThan(0);
    expect(bites(b.heard)).toHaveLength(bites(a.heard).length);
    expect(monster.hp).toBeLessThan(monster.definition.stats.maxHp);
    realm.leave(a.member);
    run(30);
    expect(b.game.world.helpers.map(({ playerId }) => playerId)).toEqual([uuid(2)]);
  });
});

describe('the server decides', () => {
  it('nobody is faster than time, however much they send', () => {
    const { clients, realm, run } = setup(1);
    const { member } = at(clients, 0);
    run(30);
    const start = { ...member.player.position };
    let seq = 1000;
    for (let i = 0; i < 60; i++) {
      for (let copy = 0; copy < 5; copy++) {
        realm.receive(member, 'input', { seq, steps: Array(12).fill([-1, 0, 0, 0, 0, 0]) });
        seq += 12;
      }
      realm.step();
    }
    const { moveSpeed } = heroOf(startContent, 'squire');
    expect(far(member.player.position, start)).toBeLessThan(moveSpeed * (60 + 24) * STEP);
    expect(member.waiting.length).toBeLessThanOrEqual(24);
  });

  it('the same step never counts twice', () => {
    const { clients, realm } = setup(1);
    const { member } = at(clients, 0);
    const message = {
      seq: member.newest + 1,
      steps: [[1, 0, 0, 0, 0, 0] as [number, number, number, number, number, number]],
    };
    for (let i = 0; i < 5; i++) realm.receive(member, 'input', message);
    expect(member.waiting.length).toBe(1);
  });

  it('a quest from far away is refused', () => {
    const { clients, run } = setup(1);
    const me = at(clients, 0);
    const quest = at(startContent.quests, 0);
    me.game.acceptQuest(quest.id);
    run(12);
    expect(me.member.player.quests).toEqual({});
    const npc = me.member.zone.map.npcs.find(({ npcId }) => npcId === quest.npcId);
    if (!npc) throw new Error('Nobody has this quest');
    Object.assign(me.member.player.position, { x: npc.x, y: npc.y + 30 });
    me.game.acceptQuest(quest.id);
    run(12);
    expect(Object.keys(me.game.world.player.quests)).toEqual([quest.id]);
    me.game.completeQuest(quest.id);
    run(12);
    expect(me.member.player.coins).toBe(0);
  });

  it('nobody can wear what they have not earned', () => {
    const { clients, run } = setup(1);
    const me = at(clients, 0);
    const prize = startContent.gear.find(({ earned }) => earned);
    me.game.wear(prize?.id ?? '');
    run(12);
    expect(Object.values(me.member.player.worn)).not.toContain(prize?.id);
  });
});

describe('ten players fight at once', () => {
  it('nothing is given twice, and all of it can be kept', () => {
    const { clients, run, realm } = setup(10);
    const zone = at(clients, 0).member.zone;
    const target = at(zone.monsters, 0);
    const seen = clients.map(() => ({ experience: 0, defeats: 0, drops: new Set<number>() }));
    run(1500, () => {
      clients.forEach((client, i) => {
        const { player } = client.member;
        player.hp = 9999;
        const alive = zone.monsters.filter(({ state }) => state !== 'dead');
        const goal = alive[0]?.position ?? target.position;
        const { x, y } = client.game.world.player.position;
        const away = Math.hypot(goal.x - x, goal.y - y) || 1;
        client.press({
          ...{ moveX: (goal.x - x) / away, moveY: (goal.y - y) / away },
          attack: away < 60 && (realm.members.size + i) % 2 === 0,
        });
      });
    });
    run(30);
    let shared = 0;
    clients.forEach((client, i) => {
      const mine = at(seen, i);
      for (const event of client.heard) {
        if (event.type === 'experience') mine.experience += event.amount;
        if (event.type === 'monster-defeated') mine.defeats++;
      }
      shared += mine.experience;
    });
    const { defeats } = at(seen, 0);
    expect(defeats).toBeGreaterThan(2);
    for (const other of seen) expect(other.defeats).toBe(defeats);
    const most = Math.max(...zone.monsters.map(({ definition }) => definition.experience));
    // Everybody who helped gets a share, rounded up, but never the whole of it again
    expect(shared).toBeLessThanOrEqual(defeats * (most + 10));
    expect(shared).toBeGreaterThan(0);
    for (const { member, game } of clients) {
      expect(game.world.player.coins).toBe(member.player.coins);
      const { player } = fromState(startContent, identityOf(member), wire(member.state));
      expect(player.coins).toBe(member.player.coins);
      expect(player.bag).toEqual(member.player.bag);
    }
  });
});

describe('talking', () => {
  it('is heard on the same map, with rude words covered, and not too often', () => {
    const { clients, realm, run } = setup(3);
    const [a, b, c] = [at(clients, 0), at(clients, 1), at(clients, 2)];
    const other = at(startContent.maps, 1);
    c.member.player.travel = { mapId: other.id, to: other.spawn };
    run(10);
    realm.receive(a.member, 'chat', { text: 'Hello\u202e  you sh1t' });
    run(10);
    expect(b.chat).toEqual([{ playerId: uuid(1), name: 'Hero0', text: 'Hello you ****' }]);
    expect(a.chat).toHaveLength(1);
    expect(c.chat).toHaveLength(0);
    for (let i = 0; i < 6; i++) realm.receive(a.member, 'chat', { text: 'again' });
    run(10);
    expect(b.chat.length).toBeLessThanOrEqual(5);
    expect(a.notices).toContain('chat-too-fast');
  });

  it('a blocked player is not heard any more, and a report has the words', () => {
    const { clients, realm, run, hooks } = setup(2);
    const [a, b] = [at(clients, 0), at(clients, 1)];
    realm.receive(a.member, 'chat', { text: 'something mean' });
    realm.receive(b.member, 'report', { playerId: uuid(1), reason: 'rude' });
    realm.receive(b.member, 'block', { playerId: uuid(1), blocked: true });
    realm.receive(a.member, 'chat', { text: 'more' });
    run(10);
    expect(b.chat.map(({ text }) => text)).toEqual(['something mean']);
    expect(b.notices).toEqual(['reported', 'blocked']);
    expect(hooks.onReport).toHaveBeenCalledWith({
      ...{ byAccount: 'account-1', againstAccount: 'account-0', reason: 'rude' },
      lines: ['something mean'],
    });
    expect(hooks.onBlock).toHaveBeenCalledWith(b.member, 'account-0', true);
  });
});
