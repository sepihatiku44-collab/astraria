import type { NoticeCode } from '@aetheria/shared';
import type { Appearance, CharacterSummary } from '@aetheria/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameHandle } from '../../game/create-game';
import type { EndReason, Visit, VisitState } from '../../network/game-server';
import type { Online } from '../../network/online';
import { PlayPage, type PlayPageProps } from '../PlayPage';
import type { ChatEntry } from './Chat';
import { CreateHero } from './CreateHero';
import { HeroList } from './HeroList';
import { SignIn } from './SignIn';

interface Props extends Pick<PlayPageProps, 'settings' | 'settingsOpen' | 'onSettings'> {
  game: GameHandle;
  /** Loads the part of the page that talks to servers. */
  connect(): Promise<Online>;
  onBack(): void;
}

const ENTRIES_KEPT = 60;
const NO_ANSWER = 'The server does not answer. Try again in a moment.';
const NOTICES: Record<NoticeCode, string> = {
  'chat-too-fast': 'You are talking very fast. Wait a moment.',
  'chat-muted': 'You cannot talk at the moment.',
  reported: 'Thank you. Your report was sent.',
  blocked: 'You will not hear them any more.',
  unblocked: 'You hear them again.',
};
const ENDS: Record<EndReason, string | null> = {
  left: null,
  lost: 'The connection was lost. Your progress is safe.',
  replaced: 'Your account is playing in another window.',
};

/** From signing in to playing with others. */
export function OnlinePages({ game, connect, onBack, ...menus }: Props) {
  const [online, setOnline] = useState<Online | null>(null);
  const [who, setWho] = useState<string | null>(null);
  const [heroes, setHeroes] = useState<CharacterSummary[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [visit, setVisit] = useState<Visit | null>(null);
  const [state, setState] = useState<VisitState>('online');
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const lastEntry = useRef(0);
  const current = useRef<Visit | null>(null);

  const note = useCallback((from: ChatEntry['from'], text: string) => {
    const id = ++lastEntry.current;
    setEntries((before) => [...before, { id, from, text }].slice(-ENTRIES_KEPT));
  }, []);
  /** Shows what went wrong. Whoever is signed out goes back to the first page. */
  const attempt = useCallback(async (work: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await work();
    } catch (error) {
      const { ServerProblem, problemText } = await import('../../network/game-server');
      if (error instanceof ServerProblem && error.code === 'signed-out') setWho(null);
      setMessage(problemText(error));
    }
    setBusy(false);
  }, []);

  const loadHeroes = useCallback(
    ({ account, server }: Online) =>
      attempt(async () => {
        const name = await account.who();
        setWho(name);
        setHeroes(name ? await server.characters() : null);
      }),
    [attempt],
  );
  useEffect(() => {
    let left = false;
    connect().then(
      (loaded) => {
        if (left) return;
        setOnline(loaded);
        void loadHeroes(loaded);
      },
      () => {
        if (!left) setMessage(NO_ANSWER);
      },
    );
    return () => {
      left = true;
      void current.current?.leave();
    };
  }, [connect, loadHeroes]);

  const back = () => {
    game.showTitle();
    onBack();
  };
  const selected = heroes?.find(({ id }) => id === selectedId) ?? heroes?.[0];

  if (visit && selected && online) {
    const leave = async () => {
      setVisit(null);
      current.current = null;
      await visit.leave();
      await loadHeroes(online);
    };
    return (
      <PlayPage
        {...{ game, ...menus }}
        onLeave={() => void leave()}
        online={{
          ...{ heroId: selected.id, entries, state },
          onSay: (text) => visit.send('chat', { text }),
          onBlock: (playerId) => visit.send('block', { playerId, blocked: true }),
          onReport: (playerId) => visit.send('report', { playerId, reason: 'rude' }),
        }}
      />
    );
  }

  if (!online || (who && !heroes)) {
    return (
      <main className="center">
        <div className="panel">
          <p role="status">{message ?? 'Looking for the server…'}</p>
          <div className="row">
            {message && online && (
              <button type="button" onClick={() => void loadHeroes(online)}>
                Try again
              </button>
            )}
            <button type="button" className="quiet" onClick={back}>
              Back
            </button>
          </div>
        </div>
      </main>
    );
  }
  const { account, server } = online;
  if (!who)
    return <SignIn account={account} onSignedIn={() => void loadHeroes(online)} onBack={back} />;

  if (creating || !selected) {
    const create = async (name: string, classId: string, look: Appearance) => {
      try {
        const hero = await server.create(name, classId, look);
        setHeroes([...(heroes ?? []), hero]);
        setSelectedId(hero.id);
        setCreating(false);
        return null;
      } catch (error) {
        return (await import('../../network/game-server')).problemText(error);
      }
    };
    return (
      <CreateHero
        {...{ game, onCreate: create }}
        onBack={() => (selected ? setCreating(false) : back())}
      />
    );
  }

  const enter = () =>
    attempt(async () => {
      setEntries([]);
      setState('online');
      const next = await server.enter(selected, {
        chat: (line) => {
          note(line, line.text);
          game.say(line.playerId, line.text);
        },
        notice: (code) => note(null, NOTICES[code]),
        state: setState,
        end: (reason) => {
          current.current = null;
          setVisit(null);
          void loadHeroes(online).then(() => setMessage(ENDS[reason]));
        },
      });
      current.current = next;
      game.play(next.game);
      setVisit(next);
    });
  return (
    <HeroList
      {...{ game, selected, who, busy, message }}
      heroes={heroes ?? []}
      onSelect={setSelectedId}
      onEnter={() => void enter()}
      onCreate={() => setCreating(true)}
      onDelete={() =>
        void attempt(async () => {
          await server.remove(selected.id);
          setHeroes(await server.characters());
        })
      }
      onSignOut={() =>
        void attempt(async () => {
          await account.signOut();
          setWho(null);
          setHeroes(null);
        })
      }
      onBack={back}
    />
  );
}
