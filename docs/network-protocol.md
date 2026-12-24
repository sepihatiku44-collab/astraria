# Network protocol

**Status:** the message schemas exist and are tested. Nothing sends them yet. Rooms, movement sync
and combat checks are Phase 4.

Source of truth: `packages/shared/src/protocol.ts`. `PROTOCOL_VERSION` is 1 and `/health` reports it.

## Client to server

A client says what the player wants, never what happened.

| Message               | Fields                       |
| --------------------- | ---------------------------- |
| `input.move`          | `seq`, `x` and `y`: -1, 0, 1 |
| `input.jump`          | `seq`, `pressed`             |
| `input.attack`        | `seq`                        |
| `input.skill`         | `seq`, `slot`: 1 to 6        |
| `input.dodge`         | `seq`, `direction`: -1 or 1  |
| `interaction.request` | `seq`, `targetId`            |

- Every schema is strict. A message with an extra field such as `damage` or `gold` is refused whole.
- `parseClientMessage` returns `null` for bad data and never throws.
- A valid message is still only a request. The server must also check cooldown, range, state and rate.

## Server to client

Designed in Phase 4 together with the rooms.

## Changing messages

Raise `PROTOCOL_VERSION` when an older client could not understand the change.
