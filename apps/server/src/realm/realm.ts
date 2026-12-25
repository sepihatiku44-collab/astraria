import { blockedWords } from '@aetheria/content';
import {
  arm,
  disarm,
  acceptQuest,
  arrive,
  completeQuest,
  createZone,
  NO_INPUT,
  npcInReach,
  stepHero,
  STEPS_PER_SECOND,
  stepZone,
  takeOff,
  toState,
  wakeUp,
  wear,
  zoneMessage,
  type GameEvent,
  type Player,
  type PlayerInput,
  type WorldContent,
  type Zone,
} from '@aetheria/game-rules';
import {
  BUTTONS,
  coverWords,
  STEPS_PER_TICK,
  type ChatLine,
  type CharacterState,
  type ClientMessage,
  type ClientMessageType,
  type NoticeCode,
} from '@aetheria/shared';
import { Bucket } from './bucket';
import { News } from './news';

const STEP = 1 / STEPS_PER_SECOND;
/**
 * A browser is always a little late. So many steps can be made up for later. Whoever is later than
 * this stands still meanwhile: time goes on for everybody.
 */
const MAX_CREDIT = 20;
const MOST_AT_ONCE = 4;
/** Whoever sends more than time allows loses the oldest steps. */
const MAX_WAITING = 24;
const CHAT = { burst: 4, refillMs: 2500 };
const REPORTS = { burst: 3, refillMs: 60_000 };
const LINES_KEPT = 60;

/** Everything that leaves the realm for one browser. */
export interface Outbox {
  (type: 'zone' | 'tick' | 'chat' | 'notice', message: unknown): void;
}

export interface Report {
  byAccount: string;
  againstAccount: string;
  reason: string;
  /** What the other one said last. */
  lines: string[];
}

export interface Visitor {
  accountId: string;
  player: Player;
  mapId: string;
  /** Accounts that they do not want to hear. */
  blocked: Iterable<string>;
  muted: boolean;
  send: Outbox;
}

/** Someone who is in the realm. */
export class Member {
  readonly accountId: string;
  readonly player: Player;
  readonly blocked: Set<string>;
  readonly muted: boolean;
  readonly send: Outbox;
  connected = true;
  zone: Zone;
  news: News;
  /** The newest step that was made, and the newest that has come in. */
  ack = 0;
  newest = 0;
  waiting: { seq: number; input: PlayerInput }[] = [];
  /** How many steps they may make now. */
  credit = 0;
  readonly chat = new Bucket(CHAT.burst, CHAT.refillMs);
  readonly reports = new Bucket(REPORTS.burst, REPORTS.refillMs);

  constructor(visitor: Visitor, zone: Zone) {
    this.accountId = visitor.accountId;
    this.player = visitor.player;
    this.blocked = new Set(visitor.blocked);
    this.muted = visitor.muted;
    this.send = visitor.send;
    this.zone = zone;
    this.news = new News(zone, visitor.player);
  }

  get state(): CharacterState {
    return toState(this.player, this.zone.map.id);
  }
}

export interface RealmHooks {
  /** Something happened that nobody wants to lose. */
  onProgress(member: Member, event: GameEvent): void;
  onReport(report: Report): void;
  onBlock(member: Member, accountId: string, blocked: boolean): void;
}

const PROGRESS = new Set<GameEvent['type']>([
  ...(['level-up', 'quest-accepted', 'quest-completed', 'map-entered'] as const),
]);

/**
 * All maps with everybody on them. It decides everything, and knows nothing about sockets, accounts
 * or databases.
 */
export class Realm {
  readonly members = new Map<string, Member>();
  private readonly zones: Map<string, Zone>;
  /** What happened on each map since the last tick. */
  private readonly happened = new Map<string, GameEvent[]>();
  private steps = 0;
  private lines: (ChatLine & { accountId: string })[] = [];

  constructor(
    content: WorldContent,
    private readonly hooks: RealmHooks,
    seed = 1,
  ) {
    this.zones = new Map(content.maps.map(({ id }, i) => [id, createZone(content, id, seed + i)]));
  }

  private zoneOf(mapId: string): Zone {
    const zone = this.zones.get(mapId) ?? this.zones.values().next().value;
    if (!zone) throw new Error('There is no map');
    return zone;
  }

  join(visitor: Visitor): Member {
    const { player } = visitor;
    if (this.members.has(player.id)) throw new Error('This hero is already here');
    const zone = this.zoneOf(visitor.mapId);
    zone.players.push(player);
    wakeUp(zone, player);
    const member = new Member(visitor, zone);
    this.members.set(player.id, member);
    this.tellAll(member);
    return member;
  }

  /** Everything about the map: at the beginning, after a portal, and after a lost connection. */
  tellAll(member: Member) {
    const { zone, player, ack } = member;
    member.send('zone', zoneMessage(zone, player, { step: this.steps, ack }));
    member.news = new News(zone, player);
  }

  leave({ player, zone }: Member) {
    this.members.delete(player.id);
    zone.players = zone.players.filter((other) => other !== player);
  }

  /** The browser is gone or back. Its steps begin to count anew. */
  setConnected(member: Member, connected: boolean) {
    member.connected = connected;
    member.waiting = [];
    member.ack = member.newest;
    if (connected) this.tellAll(member);
  }

  receive<T extends ClientMessageType>(member: Member, type: T, message: ClientMessage<T>) {
    HANDLERS[type](this, member, message);
  }

  /** Runs something that a player asked for between two steps. */
  act(member: Member, action: (zone: Zone, player: Player) => void) {
    const { zone, player } = member;
    const before = zone.events;
    zone.events = [];
    action(zone, player);
    this.note(zone);
    zone.events = before;
  }

  private note({ map, events }: Zone) {
    if (events.length === 0) return;
    const list = this.happened.get(map.id) ?? [];
    list.push(...events);
    this.happened.set(map.id, list);
    for (const event of events) {
      if (!PROGRESS.has(event.type) || !('playerId' in event)) continue;
      const member = this.members.get(event.playerId);
      if (member) this.hooks.onProgress(member, event);
    }
  }

  /** One step of 1/60 second for everybody. */
  step() {
    this.steps++;
    for (const zone of this.zones.values()) zone.events = [];
    for (const member of this.members.values()) this.stepMember(member);
    for (const zone of this.zones.values()) {
      // Nobody is there to see it
      if (zone.players.length > 0) stepZone(zone, STEP);
    }
    for (const member of this.members.values()) {
      const { travel } = member.player;
      if (travel) this.move(member, travel);
    }
    for (const zone of this.zones.values()) this.note(zone);
    if (this.steps % STEPS_PER_TICK === 0) this.tick();
  }

  private stepMember(member: Member) {
    const { zone, player } = member;
    member.credit = Math.min(MAX_CREDIT, member.credit + 1);
    let made = 0;
    while (made < MOST_AT_ONCE && member.credit >= 1) {
      const next = member.waiting.shift();
      if (!next) break;
      stepHero(zone, player, next.input, STEP);
      member.ack = next.seq;
      member.credit--;
      made++;
    }
    if (made > 0 || (member.connected && member.credit < MAX_CREDIT)) return;
    stepHero(zone, player, NO_INPUT, STEP);
    member.credit--;
  }

  private move(member: Member, { mapId, to }: NonNullable<Player['travel']>) {
    const { player } = member;
    const next = this.zoneOf(mapId);
    member.zone.players = member.zone.players.filter((other) => other !== player);
    next.players.push(player);
    member.zone = next;
    arrive(next, player, to);
    this.tellAll(member);
  }

  private tick() {
    for (const member of this.members.values()) {
      const { zone, player, ack, news } = member;
      const events = this.happened.get(zone.map.id) ?? [];
      const message = news.collect(zone, player, events);
      if (member.connected) member.send('tick', { step: this.steps, ack, ...message });
    }
    this.happened.clear();
  }

  private get nowMs() {
    return this.steps * STEP * 1000;
  }

  say(member: Member, text: string) {
    const notice = (code: NoticeCode) => member.send('notice', code);
    if (member.muted) return notice('chat-muted');
    if (!member.chat.take(this.nowMs)) return notice('chat-too-fast');
    const { id: playerId, name } = member.player;
    // No line breaks, and no letters that turn the text around
    const plain = text.replace(/[\p{C}\p{Z}]+/gu, ' ').trim();
    if (!plain) return;
    const line: ChatLine = { playerId, name, text: coverWords(plain, blockedWords) };
    this.lines = [...this.lines, { ...line, text, accountId: member.accountId }].slice(-LINES_KEPT);
    for (const other of this.members.values()) {
      if (other.zone !== member.zone || other.blocked.has(member.accountId)) continue;
      other.send('chat', line);
    }
  }

  block(member: Member, playerId: string, blocked: boolean) {
    const accountId = this.members.get(playerId)?.accountId;
    if (!accountId || accountId === member.accountId) return;
    if (blocked) member.blocked.add(accountId);
    else member.blocked.delete(accountId);
    this.hooks.onBlock(member, accountId, blocked);
    member.send('notice', (blocked ? 'blocked' : 'unblocked') satisfies NoticeCode);
  }

  report(member: Member, playerId: string, reason: string) {
    const againstAccount =
      this.members.get(playerId)?.accountId ??
      this.lines.find((line) => line.playerId === playerId)?.accountId;
    if (!againstAccount || againstAccount === member.accountId) return;
    if (!member.reports.take(this.nowMs)) return;
    const said = this.lines.filter(({ accountId }) => accountId === againstAccount);
    this.hooks.onReport({
      ...{ byAccount: member.accountId, againstAccount, reason },
      lines: said.slice(-10).map(({ text }) => text),
    });
    member.send('notice', 'reported' satisfies NoticeCode);
  }
}

type Handlers = {
  [T in ClientMessageType]: (realm: Realm, member: Member, message: ClientMessage<T>) => void;
};

const HANDLERS: Handlers = {
  input(_realm, member, { seq, steps, use, respawn }) {
    steps.forEach(([moveX, moveY, buttons, skill, x, y], index) => {
      const at = seq + index;
      if (at <= member.newest) return; // the same step never counts twice
      member.newest = at;
      member.waiting.push({
        seq: at,
        input: {
          ...{ moveX, moveY },
          attack: (buttons & BUTTONS.attack) !== 0,
          dash: (buttons & BUTTONS.dash) !== 0,
          skillSlot: skill === 0 ? null : skill,
          aim: x === 0 && y === 0 ? null : { x, y },
          useItem: index === 0 ? (use ?? null) : null,
          respawn: index === 0 && respawn === true,
        },
      });
    });
    while (member.waiting.length > MAX_WAITING) member.ack = member.waiting.shift()?.seq ?? 0;
  },
  quest(realm, member, { action, questId }) {
    realm.act(member, (zone, player) => {
      const quest = zone.content.quests.find(({ id }) => id === questId);
      const near = npcInReach(zone.map, player.position)?.npcId;
      // Nobody can hand something in from far away
      if (!quest || quest.npcId !== near || player.defeatedMs !== null) return;
      if (action === 'accept') acceptQuest(zone, player, questId);
      else completeQuest(zone, player, questId);
    });
  },
  wear: (realm, member, { gearId }) =>
    realm.act(member, (zone, player) => void wear(zone, player, gearId)),
  arm: (realm, member, { gearId, show }) =>
    realm.act(member, (zone, player) => {
      if (arm(zone.content, player, gearId) && show) wear(zone, player, gearId);
    }),
  disarm: (realm, member, { slot }) =>
    realm.act(member, (_zone, player) => void disarm(player, slot)),
  'take-off': (realm, member, { slot }) =>
    realm.act(member, (_zone, player) => void takeOff(player, slot)),
  chat: (realm, member, { text }) => realm.say(member, text),
  block: (realm, member, { playerId, blocked }) => realm.block(member, playerId, blocked),
  report: (realm, member, { playerId, reason }) => realm.report(member, playerId, reason),
};
