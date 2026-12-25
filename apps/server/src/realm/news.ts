import {
  bookOf,
  cardOf,
  concerns,
  frameOfDrop,
  frameOfHelper,
  frameOfMonster,
  frameOfPlayer,
  frameOfSelf,
  newsOf,
  type GameEvent,
  type HelperFrame,
  type MonsterFrame,
  type Player,
  type PlayerFrame,
  type TickMessage,
  type Zone,
} from '@aetheria/game-rules';

/** What one browser has been told, so that it only hears about changes. Nothing gets lost on the way. */
export class News {
  private readonly cards = new Map<string, string>();
  private readonly players = new Map<string, Told>();
  private readonly monsters = new Map<number, Told>();
  private readonly helpers = new Map<number, Told>();
  private drops = '';
  private book = '';

  /** After a zone message: they know everything that is there now. */
  constructor(zone: Zone, player: Player) {
    this.collect(zone, player, []);
  }

  collect(
    zone: Zone,
    player: Player,
    events: readonly GameEvent[],
  ): Omit<TickMessage, 'step' | 'ack'> {
    const message: Omit<TickMessage, 'step' | 'ack'> = { you: frameOfSelf(player) };
    const others = zone.players.filter(({ id }) => id !== player.id);

    const cards = others.map(cardOf).filter((card) => {
      const text = JSON.stringify(card);
      const same = this.cards.get(card.id) === text;
      this.cards.set(card.id, text);
      return !same;
    });
    if (cards.length > 0) message.cards = cards;

    const players = others
      .map((other) => frameOfPlayer(other))
      .filter((frame) => isNewFrame(this.players, frame[0], frame));
    if (players.length > 0) message.players = players;

    const here = new Set(others.map(({ id }) => id));
    const gone = [...this.players.keys()].filter((id) => !here.has(id));
    for (const id of gone) {
      this.players.delete(id);
      this.cards.delete(id);
    }
    if (gone.length > 0) message.gone = gone;

    const monsters = zone.monsters
      .map(frameOfMonster)
      .filter((frame) => isNewFrame(this.monsters, frame[0] ?? 0, frame));
    if (monsters.length > 0) message.monsters = monsters;

    const helpers = zone.helpers
      .map(frameOfHelper)
      .filter((frame) => isNewFrame(this.helpers, frame[0], frame));
    if (helpers.length > 0) message.helpers = helpers;
    const helping = new Set(zone.helpers.map(({ id }) => id));
    const helpersGone = [...this.helpers.keys()].filter((id) => !helping.has(id));
    for (const id of helpersGone) this.helpers.delete(id);
    if (helpersGone.length > 0) message.helpersGone = helpersGone;

    const drops = zone.drops.filter(({ ownerId }) => ownerId === player.id).map(frameOfDrop);
    const dropsNow = drops.map(newsOf).join();
    if (dropsNow !== this.drops) message.drops = drops;
    this.drops = dropsNow;

    const book = bookOf(player);
    const bookNow = JSON.stringify(book);
    if (bookNow !== this.book) message.book = book;
    this.book = bookNow;

    const heard = events.filter((event) => concerns(event, player.id));
    if (heard.length > 0) message.events = heard;
    return message;
  }
}

interface Told {
  text: string;
  ageMs: number;
}
/** Also news: the same thing has begun again, like a second swing at the same place. */
function isNewFrame<K>(
  told: Map<K, Told>,
  id: K,
  frame: MonsterFrame | PlayerFrame | HelperFrame,
): boolean {
  const now = { text: newsOf(frame), ageMs: Number(frame.at(-1)) };
  const before = told.get(id);
  told.set(id, now);
  return before?.text !== now.text || now.ageMs < before.ageMs;
}
