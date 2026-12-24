# Supabase

Accounts and saved characters. Everything about it is in
[docs/accounts-and-saving.md](../docs/accounts-and-saving.md).

| Folder or file    | What it is                                                        |
| ----------------- | ----------------------------------------------------------------- |
| `config.jsonc`    | The stack on your own computer (`npm run db:start`)               |
| `migrations/`     | Changes of the database, in order                                 |
| `rollbacks/`      | Takes back the migration with the same name. This can delete data |
| `functions/game/` | The game service, written by `npm run build:api` from `apps/api`  |
