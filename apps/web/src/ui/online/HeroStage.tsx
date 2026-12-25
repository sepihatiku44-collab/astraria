import { useEffect, type ReactNode } from 'react';
import type { Appearance, WornGear } from '@aetheria/shared';
import type { GameHandle } from '../../game/create-game';
import { TurnButtons } from '../TurnButtons';

interface Props {
  game: GameHandle;
  classId: string;
  look: Appearance;
  /** null = what every new hero wears. */
  worn: WornGear | null;
  title: string;
  /** Beside the title. */
  action: ReactNode;
  children: ReactNode;
}

/** A hero in the game itself, and a panel beside it. */
export function HeroStage({ game, classId, look, worn, title, action, children }: Props) {
  useEffect(() => game.showHero(classId, look, worn), [game, classId, look, worn]);
  return (
    <main className="wardrobe">
      <div className="mirror">
        <TurnButtons game={game} />
      </div>
      <div className="closet">
        <header>
          <h2>{title}</h2>
          {action}
        </header>
        <div className="shelves">{children}</div>
      </div>
    </main>
  );
}
