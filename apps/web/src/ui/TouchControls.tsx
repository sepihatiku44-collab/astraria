import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import type { Action } from '../game/controls';
import type { GameHandle } from '../game/create-game';
import { cooldownStyle } from './cooldown';
import { PixelPicture } from './PixelPicture';
import { readStick } from './stick';

interface Props {
  game: GameHandle;
  skill: { name: string; mpCost: number; cooldownMs: number; remainingMs: number };
  mp: number;
}

export function TouchControls({ game, skill, mp }: Props) {
  return (
    <div className="touch">
      <Joystick game={game} />
      <div className="buttons">
        <TouchButton game={game} action="skill-1" label={skill.name} weak={mp < skill.mpCost}>
          <span className="shade" style={cooldownStyle(skill)} />
          <PixelPicture frame="icon_cleave" scale={1.5} />
        </TouchButton>
        <TouchButton game={game} action="jump" label="Jump">
          <PixelPicture frame="icon_jump" scale={1.5} />
        </TouchButton>
        <TouchButton game={game} action="attack" label="Attack">
          <PixelPicture frame="icon_attack" scale={2} />
        </TouchButton>
      </div>
    </div>
  );
}

const DIRECTIONS = ['left', 'right', 'down'] as const;

/** Appears where the thumb lands. Writes to the page directly, so React never redraws for it. */
function Joystick({ game }: { game: GameHandle }) {
  const ring = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);

  const update = (dx: number, dy: number) => {
    const { x, y, actions } = readStick(dx, dy);
    if (knob.current) knob.current.style.transform = `translate(${x}px, ${y}px)`;
    for (const direction of DIRECTIONS) {
      if (actions.some((action) => action === direction)) game.press(direction, 'stick');
      else game.release(direction, 'stick');
    }
  };
  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (finger.current || !ring.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    const area = event.currentTarget.getBoundingClientRect();
    ring.current.style.left = `${event.clientX - area.left}px`;
    ring.current.style.top = `${event.clientY - area.top}px`;
    ring.current.dataset.active = 'true';
    update(0, 0);
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = finger.current;
    if (start?.id === event.pointerId) update(event.clientX - start.x, event.clientY - start.y);
  };
  const onUp = (event: PointerEvent<HTMLDivElement>) => {
    if (finger.current?.id !== event.pointerId) return;
    finger.current = null;
    update(0, 0);
    if (!ring.current) return;
    ring.current.removeAttribute('style');
    delete ring.current.dataset.active;
  };
  useEffect(
    () => () => {
      for (const direction of DIRECTIONS) game.release(direction, 'stick');
    },
    [game],
  );

  return (
    <div
      className="stick-area"
      role="application"
      aria-label="Move"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div ref={ring} className="stick">
        <div ref={knob} className="knob" />
      </div>
    </div>
  );
}

interface TouchButtonProps {
  game: GameHandle;
  action: Action;
  label: string;
  weak?: boolean;
  children: ReactNode;
}

/** Acts on touch, not on release like a normal button. */
function TouchButton({ game, action, label, weak = false, children }: TouchButtonProps) {
  useEffect(() => () => game.release(action, 'button'), [game, action]);
  const release = (event: PointerEvent<HTMLButtonElement>) => {
    delete event.currentTarget.dataset.pressed;
    game.release(action, 'button');
  };
  return (
    <button
      type="button"
      className={`act ${action}`}
      aria-label={label}
      data-weak={weak}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.dataset.pressed = 'true'; // iPhones do not show :active reliably
        game.press(action, 'button');
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(event) => event.preventDefault()}
    >
      {children}
    </button>
  );
}
