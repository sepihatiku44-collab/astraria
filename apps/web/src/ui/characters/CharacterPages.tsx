import { MAX_CHARACTERS } from '@astraria/api/service';
import { progressContent } from '@astraria/content';
import type { CharacterSave } from '@astraria/shared';
import { useCallback, useEffect, useState } from 'react';
import type { GameHandle } from '../../game/create-game';
import { Journey } from '../../journey/journey';
import type { Account } from '../../network/account';
import { ERROR_TEXTS, type GameService } from '../../network/game-service';
import {
  deviceKeeps,
  deviceService,
  hasAccounts,
  openAccount,
  storage,
} from '../../network/services';
import { CharacterList } from './CharacterList';
import { CreateCharacter } from './CreateCharacter';
import { SignIn } from './SignIn';

interface Props {
  game: GameHandle;
  /** The world of the chosen character is still on its way. */
  starting: boolean;
  /** Done when the last run is saved, so the list is up to date. */
  saved: Promise<void>;
  onPlay(journey: Journey): void;
  onBack(): void;
}

const LAST_KEY = 'astraria:last-character';
type Last = { place?: 'device' | 'account'; id?: string };
function readLast(): Last {
  try {
    return (JSON.parse(storage.getItem(LAST_KEY) ?? '{}') as Last | null) ?? {};
  } catch {
    return {};
  }
}

/** From "Play" to a character in the world: sign in, choose, create. */
export function CharacterPages({ game, starting, saved, onPlay, onBack }: Props) {
  const [last] = useState(readLast);
  // Without accounts, or when they were not wanted the last time, begin with this device
  const [onDevice, setOnDevice] = useState(!hasAccounts || last.place === 'device');
  const [account, setAccount] = useState<Account | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [characters, setCharacters] = useState<readonly CharacterSave[] | null>(null);
  const [selectedId, setSelectedId] = useState(last.id);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const service: GameService | null = onDevice
    ? deviceService
    : account && email
      ? account.service
      : null;
  const selected = characters?.find(({ id }) => id === selectedId) ?? characters?.[0];

  useEffect(() => {
    if (!hasAccounts) return;
    openAccount()
      .then(async (opened) => {
        setEmail(await opened.email());
        setAccount(opened);
      })
      .catch(() => setError(ERROR_TEXTS.unavailable));
  }, []);

  const signedOut = useCallback(() => {
    setEmail(null);
    setCharacters(null);
    setCreating(false);
  }, []);

  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!service) return;
    let current = true;
    saved
      .then(() => service.ask({ op: 'list' }))
      .then((reply) => {
        if (!current) return;
        if (reply.ok && 'characters' in reply) {
          setCharacters(reply.characters);
          setError(null);
        } else if (!reply.ok && reply.error === 'signed-out') signedOut();
        else setError(ERROR_TEXTS[reply.ok ? 'unavailable' : reply.error]);
      });
    return () => {
      current = false;
    };
  }, [service, saved, signedOut, tries]);

  const isCreating = creating || characters?.length === 0;
  useEffect(() => {
    if (selected && !isCreating) game.showHero(selected.classId, selected.appearance);
  }, [game, selected, isCreating]);

  const change = (device: boolean) => {
    setCharacters(null);
    setCreating(false);
    setError(null);
    setOnDevice(device);
  };
  const back = () => {
    game.chooseClass(game.classId());
    onBack();
  };
  const play = () => {
    if (!service || !selected) return;
    const id = selected.id;
    storage.setItem(LAST_KEY, JSON.stringify({ place: service.place, id } satisfies Last));
    onPlay(new Journey({ save: selected, service, content: progressContent, storage }));
  };
  const remove = async (characterId: string) => {
    if (!service) return;
    setBusy(true);
    const reply = await service.ask({ op: 'delete', characterId });
    setBusy(false);
    if (reply.ok && 'characters' in reply) setCharacters(reply.characters);
    else setError(ERROR_TEXTS[reply.ok ? 'unavailable' : reply.error]);
  };

  if (!service) {
    return (
      <main className="characters">
        <SignIn
          account={account}
          onSignedIn={() => void account?.email().then(setEmail)}
          onDevice={() => change(true)}
          onBack={back}
        />
      </main>
    );
  }
  if (!characters || !selected || isCreating) {
    return (
      <main className="characters">
        {characters ? (
          <CreateCharacter
            game={game}
            service={service}
            onCreated={(character) => {
              setCharacters([...characters, character]);
              setSelectedId(character.id);
              setCreating(false);
            }}
            onSignedOut={signedOut}
            onBack={() => (characters.length > 0 ? setCreating(false) : back())}
          />
        ) : (
          <div className="panel wait">
            <p role="status">{error ?? 'Looking for your characters…'}</p>
            <div className="row">
              {error && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setTries(tries + 1);
                  }}
                >
                  Try again
                </button>
              )}
              <button type="button" className="quiet" onClick={back}>
                Back
              </button>
            </div>
          </div>
        )}
      </main>
    );
  }

  const deviceText = deviceKeeps
    ? 'Saved only in this browser, on this device.'
    : 'This browser does not allow saving. Everything is gone when you close the page.';
  return (
    <main className="characters">
      <CharacterList
        characters={characters}
        selected={selected}
        most={MAX_CHARACTERS}
        busy={busy || starting}
        place={onDevice ? deviceText : `Saved in the account ${email}.`}
        placeAction={
          onDevice
            ? hasAccounts
              ? { text: 'Use an account', run: () => change(false) }
              : null
            : {
                text: 'Sign out',
                run: () => void account?.signOut().then(signedOut),
              }
        }
        error={error}
        onSelect={setSelectedId}
        onPlay={play}
        onCreate={() => setCreating(true)}
        onDelete={(id) => void remove(id)}
        onBack={back}
      />
    </main>
  );
}
