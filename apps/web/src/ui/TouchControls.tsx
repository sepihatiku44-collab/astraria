import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import type { GameHandle } from '../game/create-game';
import type { HudState } from '../game/hud-store';
import { SKILL_ACTIONS, type Action } from '../settings/settings';
import { cooldownStyle } from './cooldown';
import { PixelPicture } from './PixelPicture';
import { readStick } from './stick';

interface Props {
  game: GameHandle;
  hud: HudState;
  /** Size of the buttons in percent. */
  size: number;
}

export function TouchControls({
  game,
  hud: { attack, dash, skills, talkTo, quickItem },
  size,
}: Props) {
  return (
    <div className="touch">
      <Joystick game={game} />
      <div className="buttons" style={{ scale: `${size}%` }}>
        {skills.map((skill, index) => (
          <TouchButton
            key={skill.id}
            game={game}
            action={SKILL_ACTIONS[index] ?? 'skill-1'}
            label={skill.name}
          >
            <span className="shade" style={cooldownStyle(skill)} />
            <PixelPicture id={`icon-${skill.id}`} scale={index < 2 ? 2.1 : 1.9} />
          </TouchButton>
        ))}
        <TouchButton game={game} action="dash" label={dash.name}>
          <span className="shade" style={cooldownStyle(dash)} />
          <PixelPicture id={`icon-${dash.id}`} scale={2.1} />
        </TouchButton>
        {quickItem && quickItem.count > 0 && (
          <TouchButton game={game} action="item" label={`${quickItem.name}, ${quickItem.count}`}>
            <span className="shade" style={cooldownStyle(quickItem)} />
            <PixelPicture id={`icon-${quickItem.id}`} scale={1.6} />
            <b>{quickItem.count}</b>
          </TouchButton>
        )}
        <TouchButton game={game} action="attack" label={attack.name}>
          <PixelPicture id={`icon-${attack.id}`} scale={3.1} />
        </TouchButton>
        {talkTo && (
          <TouchButton game={game} action="interact" label={`Talk to ${talkTo}`}>
            <PixelPicture id="icon-talk" scale={2} />
            <span>{talkTo}</span>
          </TouchButton>
        )}
      </div>
    </div>
  );
}

/** Appears where the thumb lands. Writes to the page directly, so React never redraws for it. */
function Joystick({ game }: { game: GameHandle }) {
  const ring = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);

  const update = (dx: number, dy: number) => {
    const { x, y, moveX, moveY } = readStick(dx, dy);
    if (knob.current) knob.current.style.transform = `translate(${x}px, ${y}px)`;
    game.move(moveX, moveY);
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
  useEffect(() => () => game.move(0, 0), [game]);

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
  children: ReactNode;
}

/** Acts on touch, not on release like a normal button. */
function TouchButton({ game, action, label, children }: TouchButtonProps) {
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
