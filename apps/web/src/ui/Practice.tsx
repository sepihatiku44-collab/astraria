import { useState } from 'react';
import type { GameHandle } from '../game/create-game';
import { CallingChoice, firstCalling } from './CallingChoice';
import { HeroStage } from './online/HeroStage';

interface Props {
  game: GameHandle;
  onPlay(classId: string): void;
  onBack(): void;
}

/** Before a game alone: who to be. */
export function Practice({ game, onPlay, onBack }: Props) {
  const [calling, setCalling] = useState(firstCalling);
  return (
    <HeroStage
      {...{ game, classId: calling.id, look: calling.look, worn: null, title: 'Choose a Calling' }}
      action={
        <button type="button" className="quiet" onClick={onBack}>
          Back
        </button>
      }
    >
      <div className="create">
        <button type="button" onClick={() => onPlay(calling.id)}>
          Start as {calling.name}
        </button>
        <CallingChoice chosen={calling} onChoose={setCalling} />
      </div>
    </HeroStage>
  );
}
