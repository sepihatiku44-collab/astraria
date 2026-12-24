# Accounts and saving

How characters are kept, who may change them, and how to run the database. GAME_DESIGN.md sections 9, 10,
15 and 18 set the rules.

## Three ways to play

| Way         | Where the character is        | Who decides about XP, items and quests          |
| ----------- | ----------------------------- | ----------------------------------------------- |
| Account     | Supabase (PostgreSQL)         | The game service, an Edge Function              |
| This device | `localStorage` of the browser | The same code, but in the page: easy to change  |
| Practice    | Nowhere                       | Nothing to decide: all skills, no level, no bag |

A copy of the game without `VITE_SUPABASE_URL` has no accounts and shows only the last two. A character of
this device can never move into an account, because nobody can know if it is honest.

## The way of a change

```text
world (rules) ── event ─► Journey ── actions ─► game service ── one transaction ─► PostgreSQL
                             │                        │
                             └── applyActions ────────┴── the same function on both sides
```

1. The page sends **what happened**, never what it is worth: "a Mossling of this group was defeated", "talked
   to Mira", "drank this potion". See `progressActionSchema` in `packages/shared/src/character.ts`. A message
   with a level, an amount of XP or a number of items is refused whole.
2. `applyActions` (`packages/game-rules/src/progress`) turns that into XP, levels, items and quest steps.
3. The page shows its own result at once. The answer of the server replaces it, so a wrong guess corrects itself.
4. Actions are sent together every 4 seconds, at once when the player leaves, and when the page is hidden.
   They wait in `localStorage` until the server has answered, so a lost connection or a closed page loses
   nothing. Each batch has an ID, and the server counts the same ID only once.
5. Every save has a version. When two devices save at the same moment, the second one starts again from
   the new state.

**What is not proved yet.** Fights still run in the browser until Phase 4, so the server cannot see a defeat
or where the player stands. It limits the damage: each enemy group gives only as many defeats as it can come
back to life, quest steps only count in their order, and each crate counts once. A cheater can still finish the quest without fighting. For that reason nothing here may be worth money or be traded.

## Who may do what

| Who                           | May                                                                          |
| ----------------------------- | ---------------------------------------------------------------------------- |
| Not signed in                 | Nothing                                                                      |
| Signed in (`authenticated`)   | Read the own rows (row level security). Write nothing                        |
| Game service (`service_role`) | Call the `game_…` functions. Each one also checks the owner of the character |

The browser never writes a table. Keys that can write are only inside Supabase, which gives them to the
function by itself. `npm run build` stops when such a key is in a variable that begins with `VITE_`.

Also: at most 5 characters for an account, 90 requests in a minute, 40 actions and 16 KB in one request,
only listed websites (`ALLOWED_ORIGINS`), names once for everyone without looking at capital letters, and a
list of refused words. Strange requests go into `security_events` with the account ID, without names,
addresses or tokens.

## Run it on your computer

It needs [Docker](https://www.docker.com). No Supabase account is needed, and nothing leaves the computer.

```bash
npm run db:start        # database, sign in and the game service, on port 54321
npm run test:db         # rules of the database with real accounts
npm run test:accounts   # the page with sign in, in a real browser
npm run db:stop
```

To play with accounts: `npx supabase status` shows the API URL and the publishable key. Put them into `.env` as
`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, then `npm run dev`. After a change in
`apps/api`, `packages/game-rules` or `packages/content` run `npm run build:api` again.

## Change the database

- A change is a new file in `supabase/migrations`, never an edit of an old one that is already in use. Each needs
  a file with the same name in `supabase/rollbacks` that takes it back. `npm run test:db` goes back and forward.
- Items are in `packages/content/src/story/items.ts` **and** in the table `item_definitions`. A new item needs
  a migration. A test compares the two.
- Never remove an item, quest, class or colour ID that players may have. Add a new one, and move the old
  saves with a migration. A quest has a `version` of its own for such a change. The `version` of a character
  counts its saves.

## Backup

The Free plan of Supabase makes **no** backups that can be downloaded from its page, so make them yourself, at
least before every migration:

```bash
npx supabase db dump --remote --data-only --schema auth,public -f backup.sql
```

It asks for the database password of the linked project. Keep the file out of the repository: it has mail
addresses in it. `tests/db` restores a full dump into an empty database and compares it, so the
tables are known to survive that. A restore of a hosted project was not tried yet.

## Put it online

Nothing is online yet. It needs the approval of the owner. The steps:

1. Make a Supabase project. In Authentication keep "Confirm email" on, minimum password length 8, and set the
   address of the game as Site URL and redirect URL.
2. `npx supabase link`, then `npx supabase db push`.
3. `npm run build:api`, `npx supabase secrets set ALLOWED_ORIGINS=https://the-game.example`, then
   `npx supabase functions deploy game`. Without `ALLOWED_ORIGINS` the service answers no website.
4. Build the page with the two `VITE_` values of the project and put `apps/web/dist` on a static host.
5. Make an account with a real mailbox, play, and look at it from a second account.

Before anyone else is invited, the design document also wants a privacy notice and a way to delete an
account. The database is ready for that (deleting the user removes everything), but there is no page for it.
The mail server that comes with Supabase is only for trying things out: it sends very few mails in an hour.
