import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import type { GameHandle } from '../game/create-game';
import type { HudSkill, HudTarget } from '../game/hud-store';
import type { JourneyView } from '../journey/journey-view';
import type { Action } from '../settings/settings';
import { cooldownStyle, shareStyle } from './cooldown';
import { PixelPicture } from './PixelPicture';
import { SKILL_ACTIONS } from './skill-actions';
import { readStick } from './stick';

interface Props {
  game: GameHandle;
  classId: string;
  skills: readonly HudSkill[];
  mp: number;
  /** Empty in practice. */
  quickItems: JourneyView['quickItems'];
  potionShare: number;
  target: HudTarget | null;
  /** Size of the buttons in percent. */
  size: number;
}

const ITEM_ACTIONS = ['item-1', 'item-2'] as const;

export function TouchControls(props: Props) {
  const { game, classId, skills, mp, quickItems, potionShare, target, size } = props;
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
            weak={skill.locked || mp < skill.mpCost}
          >
            <span className="shade" style={cooldownStyle(skill)} />
            <PixelPicture id={`icon-${skill.id}`} scale={2} />
            {skill.locked && <PixelPicture id="icon-lock" scale={1} className="lock" />}
          </TouchButton>
        ))}
        <TouchButton game={game} action="jump" label="Jump">
          <PixelPicture id="icon-jump" scale={2} />
        </TouchButton>
        <TouchButton game={game} action="attack" label="Attack">
          <PixelPicture id={`icon-attack-${classId}`} scale={2.75} />
        </TouchButton>
        {quickItems.map(({ itemId, name, count }, index) => (
          <TouchButton
            key={itemId}
            game={game}
            action={ITEM_ACTIONS[index] ?? 'item-1'}
            label={`${name}, ${count} left`}
            weak={count === 0}
          >
            <span className="shade" style={shareStyle(potionShare)} />
            <PixelPicture id={`item-${itemId}`} scale={1} />
            <b className="amount">{count}</b>
          </TouchButton>
        ))}
        {target && (
          <TouchButton game={game} action="interact" label={target.text}>
            <PixelPicture id={`icon-${target.kind}`} scale={1} />
            <span>{target.text}</span>
          </TouchButton>
        )}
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
