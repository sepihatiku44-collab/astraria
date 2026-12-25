import { startContent } from '@aetheria/content';
import {
  applyMonsterFrame,
  applyPlayerFrame,
  applySelfFrame,
  attacksOf,
  createPlayer,
  createWorld,
  createZone,
  dropOfFrame,
  helperOfFrame,
  heroOf,
  launch,
  stepAttacks,
  stepPlayer,
  STEPS_PER_SECOND,
  type GameEvent,
  type HelperFrame,
  type Identity,
  type MonsterFrame,
  type Player,
  type PlayerCard,
  type PlayerFrame,
  type PlayerInput,
  type TickMessage,
  type World,
  type ZoneMessage,
} from '@aetheria/game-rules';
import {
  BUTTONS,
  STEPS_PER_TICK,
  type ClientMessage,
  type ClientMessageType,
  type GearSlot,
  type InputStep,
} from '@aetheria/shared';
import type { GameSource } from '../game/game-source';

export type Send = <T extends ClientMessageType>(type: T, message: ClientMessage<T>) => void;

const STEP_MS = 1000 / STEPS_PER_SECOND;
/** Others are shown this many steps late, so there is always a next place to walk to. */
const DELAY = 7;
/** With a gap this big the clock jumps instead of running a little faster. */
const JUMP = 40;
/** After so many steps without an answer the browser stops guessing. */
const MOST_PENDING = 90;
/** A correction of more than this is a new place, not a small mistake. */
const FAR = 90;
/** Ten seconds of messages. */
const MOST_NEWS = 200;
const NUDGE_LEFT = 0.86;
const AT_ONCE = -Infinity;

/** The own hero does these at once. The server says them again, which is then no news. */
const OWN_NOW = new Set<GameEvent['type']>(['attack-started', 'attack-struck', 'dashed']);

type AnyFrame = MonsterFrame | PlayerFrame | HelperFrame;
/** What helpers do is shown when they are seen doing it, also those of the own hero. */
const BY_HELPERS = new Set(
  startContent.heroes.flatMap((hero) => {
    const own = new Set([hero.basicAttack, ...hero.skills].map(({ id }) => id));
    return attacksOf(hero).flatMap(({ id }) => (own.has(id) ? [] : [id]));
  }),
);
const isByHelper = (event: GameEvent) =>
  event.type.startsWith('helper-') || ('skillId' in event && BY_HELPERS.has(event.skillId));

interface Sample<F> {
  step: number;
  frame: F;
}

/** What was heard about somebody, from old to new. */
class Track<F extends AnyFrame> {
  private samples: Sample<F>[] = [];

  add(step: number, frame: F) {
    const last = this.samples.at(-1);
    // Silence means that nothing changed. The way to the new place begins only now
    if (last && step - last.step > STEPS_PER_TICK)
      this.samples.push({ step: step - STEPS_PER_TICK, frame: last.frame });
    this.samples.push({ step, frame });
    if (this.samples.length > MOST_NEWS) this.samples.shift();
  }

  /** The newest frame at this time, how old it is, and where they are on the way to the next. */
  at(step: number) {
    while (this.samples[1] && this.samples[1].step <= step) this.samples.shift();
    const [now, next] = this.samples;
    if (!now) return null;
    const ageMs = Math.max(0, step - now.step) * STEP_MS;
    const share = next ? Math.max(0, (step - now.step) / (next.step - now.step)) : 0;
    const [x0 = 0, y0 = 0] = placeOf(now.frame);
    const [x1 = x0, y1 = y0] = next ? placeOf(next.frame) : [];
    const jumps = Math.hypot(x1 - x0, y1 - y0) > FAR;
    const place = jumps
      ? { x: x0, y: y0 }
      : { x: x0 + (x1 - x0) * share, y: y0 + (y1 - y0) * share };
    return { frame: now.frame, ageMs, place };
  }
}
const placeOf = (frame: AnyFrame) => [Number(frame[1]), Number(frame[2])];

/** Three digits are enough for a stick. Both sides must use the same number. */
const short = (value: number) =>
  Number.isFinite(value) ? Math.round(Math.max(-1, Math.min(1, value)) * 1000) / 1000 : 0;

/**
 * The world of a server, as this browser sees it. The own hero moves at once with the same rules, and
 * every answer of the server is taken as the truth: what was not answered yet is played again on top.
 * Everybody else is shown a moment late, on the way between two places that the server has told.
 */
export class OnlineGame implements GameSource {
  readonly online = true;
  readonly nudge = { x: 0, y: 0 };
  readonly world: World;
  private seq = 0;
  private pending: { seq: number; input: PlayerInput }[] = [];
  private outgoing: InputStep[] = [];
  private use: string | null = null;
  private respawn = false;
  /** The time of the server at which others are shown, in steps. */
  private clock = 0;
  private monsters = new Map<number, Track<MonsterFrame>>();
  private players = new Map<string, Track<PlayerFrame>>();
  private helpers = new Map<number, Track<HelperFrame>>();
  private events: { step: number; event: GameEvent }[] = [];
  private helpersLeave: { step: number; id: number }[] = [];
  private inbox: (() => void)[] = [];
  private started = false;
  private offline = false;

  constructor(
    identity: Identity,
    private readonly send: Send,
  ) {
    this.world = createWorld(startContent, 1, identity);
  }

  /** false until the server has told where the hero is. */
  get ready() {
    return this.started;
  }

  /** The connection is gone. The hero waits until the server says where they are. */
  lost() {
    this.offline = true;
    this.pending = [];
    this.outgoing = [];
  }

  /** The first news about a map, or all of it again after a lost connection. */
  enter(message: ZoneMessage) {
    if (this.started) this.keep(() => this.arrive(message));
    else this.arrive(message);
  }

  /** What has changed since the last message. */
  tick(message: TickMessage) {
    if (this.started) this.keep(() => this.apply(message));
  }

  /**
   * The world only changes in step(): never while a picture of it is drawn. A page in the background
   * makes no steps, and nobody sees it.
   */
  private keep(news: () => void) {
    this.inbox.push(news);
    if (this.inbox.length > MOST_NEWS) this.open();
  }
  private open() {
    for (const news of this.inbox.splice(0)) news();
  }

  private arrive(message: ZoneMessage) {
    const { world } = this;
    const { player, content } = world;
    const newMap = this.started && world.map.id !== message.mapId;
    const zone = createZone(content, message.mapId, 1);
    // The old monsters go with the old map: views and world must change together
    Object.assign(world, zone, { players: [player] });
    this.monsters = new Map();
    this.players = new Map();
    this.helpers = new Map();
    this.helpersLeave = [];
    this.events = [];
    this.clock = message.step - DELAY;
    this.started = true;
    this.offline = false;
    Object.assign(this.nudge, { x: 0, y: 0 });
    Object.assign(player, message.book);
    this.meet(message.cards);
    this.hear(message.step, message);
    this.world.drops = message.drops.map((frame) => dropOfFrame(frame, player.id));
    this.answer(message.ack, message.you, false);
    if (newMap)
      this.events.push({
        step: AT_ONCE,
        event: { type: 'map-entered', playerId: player.id, mapId: message.mapId },
      });
  }

  private apply(message: TickMessage) {
    const { world } = this;
    const { player } = world;
    if (message.book) Object.assign(player, message.book);
    if (message.cards) this.meet(message.cards);
    if (message.gone) {
      const gone = new Set(message.gone);
      world.players = world.players.filter(({ id }) => !gone.has(id));
      for (const id of gone) this.players.delete(id);
    }
    this.hear(message.step, message);
    // They are seen until the clock is there
    for (const id of message.helpersGone ?? []) this.helpersLeave.push({ step: message.step, id });
    if (message.drops) world.drops = message.drops.map((frame) => dropOfFrame(frame, player.id));
    this.answer(message.ack, message.you, true);
    for (const event of message.events ?? []) {
      const own = 'playerId' in event && event.playerId === player.id;
      if (own && OWN_NOW.has(event.type)) continue;
      if (own && event.type === 'refused' && event.reason === 'cooldown') continue;
      // What the own hero did is shown at once, and what others did when it can be seen
      this.events.push({ step: own && !isByHelper(event) ? AT_ONCE : message.step, event });
    }
    const ahead = message.step - DELAY - this.clock;
    if (Math.abs(ahead) <= JUMP) {
      this.clock += ahead * 0.1;
      return;
    }
    // Nobody saw what happened meanwhile. Only a new map must not be missed
    this.clock += ahead;
    this.events = this.events.filter(({ event }) => event.type === 'map-entered');
  }

  private meet(cards: readonly PlayerCard[]) {
    const { world } = this;
    for (const { level, worn, ...identity } of cards) {
      let other = world.players.find(({ id }) => id === identity.id);
      if (!other) {
        other = createPlayer(
          identity,
          heroOf(world.content, identity.classId),
          world.map.spawn,
          worn,
        );
        world.players.push(other);
      }
      Object.assign(other, { level, worn });
    }
  }

  private hear(step: number, { players = [], monsters = [], helpers = [] }: Partial<TickMessage>) {
    for (const frame of players) trackOf(this.players, frame[0]).add(step, frame);
    for (const frame of helpers) trackOf(this.helpers, frame[0]).add(step, frame);
    for (const frame of monsters) trackOf(this.monsters, frame[0] ?? 0).add(step, frame);
  }

  /** Takes the place that the server says, and plays again what it has not seen yet. */
  private answer(ack: number, you: TickMessage['you'], smooth: boolean) {
    const { world } = this;
    const { player } = world;
    const { x, y } = player.position;
    applySelfFrame(world.content, player, you);
    this.pending = this.pending.filter(({ seq }) => seq > ack);
    // Those have happened already
    const { events } = world;
    world.events = [];
    for (const { input } of this.pending) this.guess(input);
    world.events = events;
    if (!smooth) return;
    const [dx, dy] = [x - player.position.x, y - player.position.y];
    const near = Math.hypot(this.nudge.x + dx, this.nudge.y + dy) < FAR;
    this.nudge.x = near ? this.nudge.x + dx : 0;
    this.nudge.y = near ? this.nudge.y + dy : 0;
  }

  /** Only the own movement and attacks. Whom they hit is up to the server. */
  private guess(input: PlayerInput) {
    return stepPlayer(this.world, this.world.player, input, STEP_MS);
  }

  step(input: PlayerInput) {
    const { world, nudge } = this;
    world.events = [];
    if (!this.started) return;
    this.open();
    if (!this.offline) this.play(input);
    nudge.x *= NUDGE_LEFT;
    nudge.y *= NUDGE_LEFT;
    this.clock++;
    this.showOthers();
    stepAttacks(world, STEP_MS, false);
    for (const drop of world.drops) drop.ageMs += STEP_MS;
    this.events = this.events.filter(({ step, event }) => {
      if (step > this.clock) return true;
      world.events.push(event);
      this.launchOfOther(event);
      return false;
    });
  }

  private play(input: PlayerInput) {
    const { world } = this;
    if (input.useItem) this.use = input.useItem;
    if (input.respawn) this.respawn = true;
    // The server decides about these, so nothing is used up twice
    const own: PlayerInput = {
      ...input,
      ...{ moveX: short(input.moveX), moveY: short(input.moveY) },
      ...{ useItem: null, respawn: false },
    };
    const { x, y } = own.aim ?? { x: 0, y: 0 };
    const buttons = (own.attack ? BUTTONS.attack : 0) | (own.dash ? BUTTONS.dash : 0);
    this.outgoing.push([own.moveX, own.moveY, buttons, own.skillSlot ?? 0, x, y]);
    this.seq++;
    if (this.outgoing.length >= STEPS_PER_TICK) this.flush();
    if (this.pending.length >= MOST_PENDING) return;
    this.pending.push({ seq: this.seq, input: own });
    const done = this.guess(own);
    // Only a picture of it: the server has its own, and says whom it hits
    if (done) launch(world, world.player.id, done);
    world.events = world.events.filter(({ type }) => OWN_NOW.has(type) || type === 'refused');
  }

  private flush() {
    const { use, respawn, outgoing, seq } = this;
    this.send('input', {
      ...{ seq: seq - outgoing.length + 1, steps: outgoing },
      ...(use === null ? {} : { use }),
      ...(respawn ? { respawn } : {}),
    });
    this.outgoing = [];
    this.use = null;
    this.respawn = false;
  }

  /** What others shoot flies here by itself. */
  private launchOfOther(event: GameEvent) {
    if (event.type !== 'attack-struck' && event.type !== 'helper-struck') return;
    const hero = this.world.players.find(({ id }) => id === event.playerId)?.hero;
    const skill = hero && attacksOf(hero).find(({ id }) => id === event.skillId);
    if (skill) launch(this.world, event.playerId, { ...event, skill });
  }

  private showOthers() {
    const { monsters, players, content } = this.world;
    for (const monster of monsters) {
      const now = this.monsters.get(monster.id)?.at(this.clock);
      if (!now) continue;
      applyMonsterFrame(monster, now.frame, now.ageMs);
      monster.position = now.place;
    }
    for (const other of players) {
      const now = this.players.get(other.id)?.at(this.clock);
      if (!now) continue;
      applyPlayerFrame(content, other, now.frame, now.ageMs);
      other.position = now.place;
    }
    this.helpersLeave = this.helpersLeave.filter(({ step, id }) => {
      if (step > this.clock) return true;
      this.helpers.delete(id);
      return false;
    });
    this.world.helpers = [...this.helpers.values()].flatMap((track) => {
      const now = track.at(this.clock);
      const helper = now && helperOfFrame(content, now.frame, now.ageMs);
      return helper ? [{ ...helper, position: now.place }] : [];
    });
  }

  acceptQuest(questId: string) {
    this.send('quest', { action: 'accept', questId });
  }
  completeQuest(questId: string) {
    this.send('quest', { action: 'complete', questId });
  }
  wear(gearId: string) {
    this.send('wear', { gearId });
    return this.canChange();
  }
  takeOff(slot: GearSlot) {
    this.send('take-off', { slot });
    return this.canChange();
  }
  arm(gearId: string, show: boolean) {
    this.send('arm', { gearId, show });
    return this.canChange();
  }
  disarm(slot: GearSlot) {
    this.send('disarm', { slot });
    return this.canChange();
  }
  private canChange() {
    return this.world.player.defeatedMs === null;
  }

  /** Everybody else on this map. */
  get others(): Player[] {
    return this.world.players.filter((player) => player !== this.world.player);
  }
}

function trackOf<K, F extends AnyFrame>(tracks: Map<K, Track<F>>, id: K) {
  let track = tracks.get(id);
  if (!track) tracks.set(id, (track = new Track<F>()));
  return track;
}
