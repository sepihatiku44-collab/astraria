# Playing together

How the server, the accounts and the database work, and how to start them.

## The realm

One Colyseus room, `realm`, holds all maps. `Realm` (`apps/server/src/realm/realm.ts`) runs the shared rules 60
times a second for every map that has somebody on it. It knows nothing about sockets or databases, so the
tests run it directly. A portal moves a hero to another map without a new connection. Up to 50 players.

```text
browser: stick, buttons ── input: 3 steps, 20 × a second ──▶ Realm.step ── the shared rules
browser: OnlineGame     ◀─ tick: only what changed, 20 × a second ── News
```

**The own hero** moves at once: the browser runs the same rules. Every answer of the server is taken as the
truth, and the steps it has not seen yet are played again on top. A difference fades out in a moment.

**Everybody else** is shown about 0.12 seconds late, always on the way between two places that the server has
told. Monsters too, so what a player sees and what the server decides differ by that time and the way of the
message.

**Only the server decides** who is hit, damage, HP, EXP, coins, loot, quests and maps.

## Characters

| Request                  | What it does                                  |
| ------------------------ | --------------------------------------------- |
| `GET /characters`        | The heroes of the account, three at most      |
| `POST /characters`       | A new hero: name and look, nothing else       |
| `DELETE /characters/:id` | Deletes one, but not while it is in the realm |
| `GET /health`            | Players, and how long the steps take          |

A hero is saved every 30 seconds, after a level, a quest or a new map, and when they leave. Every save knows the version
that it was made from: an old copy is refused, never written over a newer one. An account has one hero in the
realm. A second window takes over, after the first one is saved. Whoever loses the connection stays in the
world for 20 seconds and comes back to the same hero.

## What the server checks

- The token of the player, before there is a connection. It never stands in an address
- Every message, with a strict schema. A message with a position, damage or coins in it is thrown away
- Time: nobody gets more steps than have passed, and no step counts twice
- That the hero stands beside the person whose quest they accept or hand in
- Origins, 4 KB for a message, 120 messages a second, requests for heroes, chat and reports
- Names and chat for rude words. Players can block and report. A report keeps the last ten lines

## Database

`database/migrations` is for Supabase, or any PostgreSQL with its `auth` schema. Row level security is on for every
table. Players can only read their own rows. Only the role `aetheria_server` writes, and it has no other rights.
The item and quest definitions are in `packages/content`, not in tables: they change together with the code.

The tests make a database of their own and delete it:

```sh
TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres npm test
```

Without `TEST_DATABASE_URL` those tests are skipped. CI always runs them.

## On the internet

`render.yaml` describes one free service at Render that sends the page and runs the game. The tables are in
the Supabase project "Aetheria Online". It is live since
2026-12-25, for testing with friends: <https://aetheria-online-yv4p.onrender.com>.

1. In Supabase, SQL Editor: `alter role aetheria_server with login password '...'`, with a new password
2. In Supabase, Authentication, Sign In / Providers, Email: turn "Confirm email" off, only while friends test.
   Supabase sends no mail to others without a mail service of our own
3. In Render: New, Blueprint, this repository. It asks for two things: `DATABASE_URL` is the address under
   Connect, Session pooler, in Supabase, as it is shown. `DATABASE_PASSWORD` is the password of step 1

The connection to Supabase is encrypted, and checked with its certificate (`supabase-ca.ts`). A free service sleeps
after 15 minutes without players, and needs about a minute to wake up. Before the game is open to everybody:
a mail service, "Confirm email" on again, and a captcha.

## Accounts in a project of your own

1. Make a Supabase project and run the files in `database/migrations`, in order. Never `local-auth.sql`
2. Give the role a password: `alter role aetheria_server with login password '...'`
3. The project must sign tokens with an asymmetric key (JWT signing keys: ES256 or RS256). The old shared secret is
   refused
4. Set `SUPABASE_URL` and `DATABASE_URL` for the server, and the three `VITE_` values for the page
5. Set `NODE_ENV=production` and the address of the page in `ALLOWED_ORIGINS`, and serve both with TLS

## Not there yet

- Emotes, and a page for moderators. Reports are only in the table, and `muted_until` is set by hand
- More than one server process. The realm is in the memory of one
- Lag compensation: with a slow connection a monster can be a little further than it looks
