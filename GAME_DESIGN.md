# Astraria Realms Online: Game Design Document

> Version: 1.0 | Status: Pre-production | Genre: 2D Side-Scrolling Action MMORPG | Target: Desktop and mobile web

## 0. Instructions for Claude Code

This document is the single source of truth for the game vision and delivery roadmap. Build an **original** game inspired by the *genre-level* exploration/platforming of MapleStory and fast combo-oriented action of Elsword. **Do not copy** copyrighted characters, sprites, names, UI, music, maps, bosses, or distinctive skill effects.

**Working rules**
1. Inspect the repository before changing anything. Preserve working systems and dependencies where reasonable.
2. Work one milestone at a time. Before each milestone, summarize files to change, risks, acceptance criteria, and tests.
3. Prefer a runnable vertical slice over placeholders masquerading as finished features. Never claim a feature is implemented without code and validation.
4. Use TypeScript strict mode. Keep gameplay simulation separate from React UI and network transport.
5. Run available type checks, unit tests, builds, and browser tests after each milestone. Report failures and limitations clearly.
6. No 3D, Three.js, Blender-dependent pipeline, or pseudo-3D gameplay. Pixel art and side-scrolling gameplay must remain genuinely 2D.
7. All client input and network messages are untrusted. For online play, the server owns combat, movement validation, inventory, currencies, and rewards.
8. Document setup, environment variables, migrations, test commands, and deployment steps. Do not commit secrets.
9. If there is no existing repository, scaffold the minimum architecture defined below. Do not deploy or incur paid service costs without approval.
10. Pause at the end of each milestone and request approval before starting the next.

## 1. High-level vision

**Working title:** PIXEL REALMS ONLINE (renameable).

A persistent fantasy world of floating kingdoms, ancient ruins, enchanted forests, corrupted caverns, and lively trading cities. Players create a pixel hero, explore interconnected horizontal maps with multi-height platforms, master fluid action combos, hunt monsters, gather loot, join parties and guilds, clear instanced dungeons, and compete in seasonal events.

### Design pillars
- **Expressive 2D movement:** satisfying acceleration, jump arcs, ladders, ropes, drop-through platforms, and responsive camera.
- **Skillful action:** animation-readable hitboxes, combo chains, aerial combat, dodge, and telegraphed bosses.
- **Living MMORPG world:** other players visible in towns and fields, persistent characters, social systems, economy.
- **Long-term progression:** classes, job advancements, equipment, crafting, cosmetics, collections, achievements.
- **Accessible performance:** desktop 60 FPS target; mobile 30–60 FPS target on tested devices, with scalable VFX.

### Out of scope for first playable version
No full 200-level content, 100-player combat instance, complex auction house, ranked PvP, or payment system in the first milestone. These are long-term goals, not MVP commitments.

## 2. Platforms, presentation and technical stack

| Layer | Choice | Notes |
|---|---|---|
| Renderer / game loop | Phaser 3, TypeScript | Arcade Physics for initial client feel; server uses independent deterministic-ish movement/combat rules |
| Web app / menus | React + Vite | Login, character selection, settings, account UI |
| Realtime multiplayer | Colyseus + Node.js/TypeScript | Authoritative rooms, state sync, matchmaking/instances |
| Persistent database | Supabase PostgreSQL | Migrations, character records, inventories, economy ledger |
| Authentication | Supabase Auth | Server verifies JWT; never trust client-provided account ID |
| Content definitions | Versioned JSON / TS schemas | Items, skills, enemies, maps, loot tables |
| Art | Original pixel art sprite sheets and tilemaps | Aseprite/LibreSprite-compatible PNG and JSON |
| Maps | Tiled-compatible JSON | Tile layers, object layers, spawn points, colliders |
| Tests | Vitest + Playwright | Unit, integration, desktop/mobile browser smoke |
| Deployment | Static HTTPS frontend + persistent WebSocket backend | Backend cannot rely on static hosting alone |

**Important:** Supabase alone is not a substitute for an authoritative realtime combat server. The Vite frontend and Colyseus backend must be deployed separately. Supabase free tiers and hosted server plans may impose connection, storage, compute, and sleeping limits; benchmark before promising capacity.

### Proposed monorepo

```text
pixel-realms-online/
├── apps/
│   ├── web/                     # React, Vite, Phaser client
│   │   └── src/
│   │       ├── game/            # scenes, camera, local rendering, inputs
│   │       ├── ui/              # React HUD, menus, settings
│   │       ├── network/         # Colyseus client and prediction
│   │       └── assets/
│   └── server/                  # Node.js Colyseus authoritative server
│       └── src/
│           ├── rooms/
│           ├── simulation/
│           ├── services/
│           └── security/
├── packages/
│   ├── shared/                  # types, protocol, validation schemas
│   ├── content/                 # maps, skills, items, monsters, quests
│   └── game-rules/              # reusable pure math and balancing rules
├── supabase/
│   └── migrations/
├── assets-source/               # source pixel art; no secrets
├── docs/
│   ├── architecture.md
│   ├── network-protocol.md
│   ├── art-direction.md
│   ├── content-pipeline.md
│   └── roadmap.md
├── tests/
├── .env.example
├── README.md
└── GAME_DESIGN.md
```

## 3. Visual direction and pixel-art rules

- Original whimsical fantasy pixel art with strong silhouettes, expressive faces, vibrant biomes, darker dungeon atmosphere.
- **Logical gameplay resolution:** 480×270 (16:9), scaled by integer factors when feasible; adapt camera/UI for other aspect ratios.
- **Tiles:** 16×16 or 32×32 logical pixels; choose 16×16 for base tiles and use consistent pixel density.
- **Characters:** initial 48×64 logical pixel frames, subject to prototype readability; larger bosses can be 96×96 to 256×256.
- **Rendering:** nearest-neighbor, pixel rounding where practical, avoid unintended texture filtering and shimmer.
- **Animation:** idle 4–6 frames; run 6–10; jump start/air/land; attack chains 4–8 frames per attack; hurt, death, dodge, cast, interact, climb.
- **Layering:** far parallax, midground, gameplay collision plane, foreground decorative tiles, lighting/VFX overlays.
- **Performance:** atlas packing, sprite pooling, camera culling, VFX budgets, low-spec mode, no per-frame React rerenders.
- **Asset manifests:** stable IDs, dimensions, animation frame rate, pivot, hitbox metadata, licensing/source status.
- **Never use unlicensed third-party game sprites or ripped MapleStory/Elsword assets.**

## 4. Camera and side-scrolling world navigation

- Horizontal scrolling with vertical platforms and bounded camera; smooth follow and optional look-ahead.
- Ground, one-way platforms, ladders, ropes, moving platforms (later), jump pads (later).
- Walk, sprint (class-dependent), jump, double jump (unlocked), drop through, climb, dodge/dash.
- Spawn points, safe zones, portals between maps, checkpoint/home return, respawn.
- Camera dead zone, interpolation, screen shake accessibility toggle, reduced motion option.
- Collision masks separate terrain, one-way platforms, enemy bodies, hitboxes, hurtboxes, triggers.
- Prevent falling through geometry at high speed; test frame rate variation.

### World map structure

```text
Asterhaven (starter town)
  ├── Sunleaf Meadow (Lv 1–10)
  │     └── Whisperwood Canopy (Lv 10–25)
  │           └── Rootbound Grotto (Dungeon 1)
  ├── Ember Quarry (Lv 20–40)
  │     └── Molten Foundry (Dungeon 2)
  └── Skybridge Port (Lv 35–55)
        └── Cloudspire Highlands (Lv 50–75)
```

Future regions: Frostveil Summit, Tideglass Coast, Umbral Citadel, Celestial Ruins. Level brackets are design targets, not implemented content.

### Map content schema
Each map must define `mapId`, version, background layers, tileset references, collision shapes, one-way platforms, spawn points, portals, safe zones, enemy spawn groups, NPCs, interactables, music cue, and maximum players per room.

## 5. Character creation and classes

Players choose appearance (skin/hair/eyes/outfit colors), name, and one starting class. Cosmetic choices never alter combat stats. Validate names and moderate prohibited content.

| Class | Weapon | Play style | Example starter skills |
|---|---|---|---|
| Warrior | Greatsword | Close-range bruiser | Cleave, Rising Slash, Guard Break |
| Knight | Sword + shield | Defense / party protection | Shield Bash, Aegis Wall, Rally |
| Assassin | Dual daggers | Fast combos / evasion | Shadow Step, Twin Fang, Backstrike |
| Archer | Bow | Mobile ranged DPS | Piercing Arrow, Volley, Wind Leap |
| Mage | Staff | Area magic / control | Arc Bolt, Frost Ring, Flame Pillar |
| Priest | Wand / tome | Healing / support | Radiant Pulse, Mend, Sanctuary |

### Progression
- Start level 1; initial vertical slice supports levels 1–10; eventual cap 200 subject to balancing.
- Core stats: HP, MP, attack, magic attack, defense, magic defense, critical chance, movement speed.
- Primary attributes: STR, DEX, INT, VIT; use explicit derived-stat formulas in `game-rules`.
- Level-up awards stat growth and skill points; class trees unlock at defined levels.
- Job advancement proposals: level 30, 70, 120 (future content).
- Respec is available via earned in-game currency or quest; avoid irreversible beginner traps.
- Server validates level-ups, allocations, skill unlocks, and equipment requirements.

## 6. Combat design

**Mode:** real-time side-scrolling action, PvE-first.

### Core loop
Approach → read telegraph → position/jump/dodge → execute normal combo → spend MP on skills → manage cooldowns → collect rewards.

### Inputs
| Action | Desktop default | Mobile |
|---|---|---|
| Move | A/D or arrows | Left virtual joystick |
| Jump | Space | Jump button |
| Normal attack | J | Attack button |
| Skills | 1–6 | Six configurable skill slots |
| Dodge | Shift | Dodge button |
| Interact | E | Interact button |
| Inventory | I | HUD button |
| Quest journal | Q | HUD button |
| Map | M | HUD button |

Remappable desktop keys, mobile button resizing and safe-area support are required.

### Combat mechanics
- Ground light-attack chain (3 hits initially); each hit has startup, active, recovery, cancel windows.
- Air attack and launch/juggle mechanics unlocked during combat milestone.
- Dodge has stamina cost, cooldown, and narrowly bounded invulnerability frames; tune after playtesting.
- Damage calculation occurs server-side: attack coefficient, target defense, critical modifier, elemental resistance, and bounded variance.
- Hit detection uses active-frame hitboxes and hurtboxes, not purely visual overlap.
- No unlimited stun-lock: poise, stagger resistance, boss immunity windows, and diminishing crowd-control returns.
- Hit feedback: brief hit stop (client only), impact particles, damage numbers, audio cues, optional camera shake.
- Combat logs use structured event IDs for replay/debugging and anti-cheat review.

### Initial combat tuning (provisional)
- Client rendering 60 FPS target; server simulation 20–30 ticks/s, measured and adjusted.
- Normal combo: 3 hits; cooldowns 3–12 seconds for starter skills.
- Dodge: ~180 ms travel, ~600 ms cooldown, i-frames shorter than total dodge duration.
- No damage, currency, or item quantity is accepted from a client as authoritative.

## 7. Skills, VFX and balancing

Every skill has:

```ts
interface SkillDefinition {
  id: string;
  classId: string;
  unlockLevel: number;
  mpCost: number;
  cooldownMs: number;
  castTimeMs: number;
  recoveryMs: number;
  hitboxId: string;
  damageCoefficient: number;
  maxTargets: number;
  statusEffectIds: string[];
  animationId: string;
  vfxId: string;
  sfxId: string;
}
```

- VFX styles: pixel trails, impact flashes, elemental bursts, glowing outlines, readable AoE warnings.
- Telegraphs remain visible under visual clutter; limit opacity/particle count in parties.
- Color is not the only indicator of danger; use shape, timing, iconography.
- VFX quality presets: Low, Medium, High. Gameplay hitboxes never change with quality setting.
- Balance classes against PvE role and party utility; do not promise exact equality of raw DPS.

## 8. Enemies and bosses

### Initial enemy families
- Mossling (basic melee)
- Flutterbat (flying)
- Thornling Archer (ranged)
- Stoneback (armored)
- Spore Shaman (support / poison)
- Gloom Stalker (ambush)

### AI finite state machine
`Idle → Patrol → Detect → Chase → Windup → Attack → Recover → Return` with Hurt, Stunned, Dead as interrupts. Server owns target selection, cooldowns, movement constraints, and drops.

### Boss design template
Each boss has an arena, intro, at least 3 telegraphed attacks, 2 phases (when appropriate), safe windows, stagger rules, and a reward table. Initial boss: **Brambleheart Guardian**, the corrupted forest sentinel in Rootbound Grotto.

## 9. Quest and narrative system

- Main story quests, side quests, repeatable bounties, exploration quests, class quests, daily/weekly quests (later).
- Quest objectives: talk, kill, collect, reach location, interact, clear dungeon, escort (later).
- Objective progress is verified server-side; avoid client-declared kills and arbitrary quest completion.
- Dialogue with skip/replay; quest markers and tracker; narrative can be localized.

**Starter quest arc:** Arrival at Asterhaven → speak to Warden Mira → defeat 5 Mosslings → recover 3 lost supplies → activate meadow portal → defeat Thornling Captain → return for first skill unlock.

## 10. Inventory, items and equipment

- Item categories: weapons, armor, accessories, consumables, crafting materials, quest items, cosmetics.
- Equipment slots: weapon, head, chest, gloves, boots, ring 1/2, necklace, cape.
- Item properties: stable item ID, rarity, class/level requirement, stat modifiers, binding state, stack limit, sell value.
- Rarity: Common, Uncommon, Rare, Epic, Legendary; rates configurable and published where relevant.
- Inventory: 40 slots initially; stack rules, drag/drop, keyboard/controller-friendly alternatives.
- Equip/unequip and consumables require authenticated server transactions.
- Later: upgrade, enhancement, sockets, crafting, dismantling, set bonuses, cosmetic wardrobe.
- Avoid pay-to-win equipment and exploitative loot-box design.

## 11. Multiplayer and networking

### Authoritative architecture
1. Client authenticates through Supabase Auth and obtains a valid session token.
2. Client requests a short-lived game session from backend; backend verifies identity and character ownership.
3. Client joins a Colyseus map/instance room with controlled capacity.
4. Client sends **input intents** (movement/buttons), not trusted positions, damage, loot, or currency balances.
5. Server simulates movement/collisions/combat, validates rate limits and cooldowns, and emits snapshots/events.
6. Client predicts its own movement and reconciles to server state; interpolates remote entities.
7. Persistent changes use transactional DB writes, idempotency keys, and an audit trail.

### Room strategy
- Towns and fields: multiple channels with initial target **20–40 concurrent players per room**, subject to measured load.
- Dungeons: instanced parties of 1–4 players initially.
- Global concurrency: target 100 simultaneous users **only after** load tests and infrastructure sizing; no guaranteed capacity without measurements.
- Seamless-looking portals can hide a room handoff; do not attempt one giant simulation for the entire world.
- Reconnect flow: bounded grace period, session revalidation, safe resync; no duplicate reward claims.

### Network protocol messages (illustrative)
`input.move`, `input.jump`, `input.attack`, `input.skill`, `input.dodge`, `interaction.request`, `chat.send`; server events `entity.spawn`, `entity.despawn`, `combat.hit`, `combat.death`, `loot.granted`, `quest.updated`, `room.transfer`.

### Anti-cheat fundamentals
Server checks speed, acceleration, collision traversal, range, line of sight where applicable, cooldowns, MP/stamina, attack sequence, item ownership, and economic transaction consistency. Apply per-account/IP rate limiting and abuse logging without exposing sensitive user data.

## 12. Party, guild and social systems

- Party: invite, leave, leader transfer, party UI, shared dungeon entry, configurable loot rules.
- Guild (later): create/join, roles, guild chat, notices, guild quests, shared progression.
- Chat channels: local, party, guild, whisper, system; profanity controls, mute/block/report, spam throttling.
- Friends list, presence, trade requests and safe confirmations (later).
- Never expose private account data or authentication tokens in chat/presence payloads.

## 13. Economy and trading

- Main currency: **Lumen** earned through quests, monsters, and item sales.
- Currency sinks: repairs, travel, crafting, cosmetics, market fees (later).
- NPC vendors buy/sell based on server-maintained catalog and price tables.
- Player-to-player trade and auction house deferred until economy ledger and duplication defenses are proven.
- Each grant/spend/trade recorded in an append-only ledger with transaction ID, source, destination, amount, and reason.
- Use DB transactions and unique idempotency keys to prevent replay and double spend.
- No real-money payments in MVP. Any later monetization requires a separate compliance and security design.

## 14. Dungeons, PvP, events and endgame

### Dungeons
- Rootbound Grotto: introductory 1–4 player dungeon with Brambleheart Guardian.
- Molten Foundry: future dungeon with environmental hazards and phase mechanics.
- Checkpoints, revive limits (mode-dependent), score/time, party completion and server-verified loot.

### PvP (later)
- Optional instanced arenas, normalized stats, anti-cheat, clear consent; no forced open-world PvP in starter zones.

### Live events (later)
- Daily world boss, weekly dungeon modifiers, seasonal festival, community collection drive, guild race, cosmetic leaderboard.
- Event schedules use server UTC and localized UI; define timezone handling and anti-abuse rules.

### Hall of Fame (later)
- Seasonal rankings for dungeon time, PvP, guild achievements, exploration, and collection.
- Avoid rankings based solely on spending; include moderation and exploit rollback.

## 15. Database design (conceptual)

Core tables:

```text
profiles(id, display_name, created_at)
characters(id, owner_id, name, class_id, level, xp, map_id, spawn_id, created_at)
character_stats(character_id, base_stats_json, unspent_points, version)
character_skills(character_id, skill_id, rank)
item_definitions(id, version, category, data_json)
inventory_items(id, character_id, item_definition_id, quantity, slot, instance_data_json)
equipment(character_id, equipment_slot, inventory_item_id)
wallets(character_id, balance, version)
currency_ledger(id, character_id, delta, reason, idempotency_key, created_at)
quest_progress(character_id, quest_id, state_json, status, updated_at)
party_members(party_id, character_id, role)
guilds(id, name, owner_character_id, created_at)
guild_members(guild_id, character_id, role)
mail_messages(id, recipient_character_id, payload_json, claimed_at)
security_events(id, account_id, category, metadata_json, created_at)
```

- Use PostgreSQL constraints, unique indexes, foreign keys, transactional writes, and appropriate RLS.
- RLS protects client-accessible tables; privileged server writes use a securely held service credential, never bundled in the frontend.
- Character position persistence should be checkpoint-based rather than a DB write on every simulation tick.
- Implement migrations, rollback strategy, backup/restore tests, and content version compatibility.

## 16. UI / UX

### Desktop HUD
- Top left: portrait, HP/MP/stamina, level, XP.
- Top right: minimap, zone name, notifications, settings.
- Right: quest tracker and party frames.
- Bottom center: normal attack, six skill slots, cooldown indicators, consumables.
- Bottom left: chat (collapsible).
- Menus: inventory, equipment, character, skills, quests, social, guild, settings.

### Mobile HUD
- Left virtual joystick; right thumb zone for jump, attack, dodge, skills.
- Repositionable/resizeable controls, safe-area insets, landscape-first game layout.
- UI density reduction, large touch targets, scalable fonts, minimal occlusion of combat.
- Portrait orientation: show rotate-device guidance unless explicitly designed otherwise.

### Accessibility
Remappable controls, reduced flashes/shake, subtitles, adjustable sound categories, color-independent telegraphs, UI scale, chat mute/block, and configurable text contrast.

## 17. Audio

Original looping town, field, dungeon and boss tracks; SFX for attacks, impacts, UI, pickups, footsteps, portals, and ambient wildlife. Audio unlocks only after user gesture in browsers. Separate music, ambience, voice and SFX volume controls. No copyrighted reference-game music.

## 18. Performance, security and reliability

### Budgets and profiling
- Measure actual FPS, frame time, draw calls, GPU memory proxy, JS heap, network RTT, packet sizes, server tick duration.
- Set device-tier budgets after real profiling; do not assert guaranteed 60 FPS on all phones.
- Client optimization: culling, pooled projectiles/particles, packed atlases, map chunk streaming, throttled UI updates.
- Server optimization: spatial partitioning, interest management, bounded entity counts, room limits, rate limits.
- Graceful reconnect and maintenance messaging; no duplicate item grants on retries.

### Security checklist
- Authentication and character ownership on every sensitive action.
- Server-authoritative progression, item grants, combat, wallet, and trade.
- Input validation via shared schema; parameterized SQL; least-privilege secrets.
- Secure HTTPS/WSS, CORS allowlist, request throttling, chat abuse controls.
- Logging without passwords, tokens or unnecessary personal data.
- Data retention, deletion and privacy notice before public launch.

## 19. Milestone-based delivery roadmap

### Phase 0 — Repository foundation
**Deliver:** monorepo scaffold, Phaser scene, React shell, shared schemas, lint/typecheck/tests, `.env.example`, README, CI.
**Acceptance:** clean install; local dev works; build and tests pass; no secret keys committed.

### Phase 1 — Offline playable vertical slice (PRIORITY)
**Deliver:** one original meadow map; player movement/jump/one-way platforms; camera; one class (Warrior); 3-hit combo; one skill; one enemy (Mossling); HP/damage/death/respawn; simple HUD; keyboard and mobile controls; temporary original/procedural placeholder pixel art.
**Acceptance:** user can move, jump across platforms, defeat an enemy, take damage and respawn; browser smoke tests pass on desktop and emulated mobile; no backend dependency required.

### Phase 2 — Content pipeline and polish
**Deliver:** Tiled map import, sprite atlas/animation manifests, attack hitbox metadata, parallax, audio, settings, scalable VFX.
**Acceptance:** replace a sprite/map without modifying gameplay logic; no collision regressions; measured FPS report.

### Phase 3 — Auth, characters and persistence
**Deliver:** Supabase Auth, character creation/selection, migrations, secure save/load, starter inventory, level 1–10 XP, starter quest.
**Acceptance:** authenticated character persists across browser sessions; unauthorized account cannot access another character.

### Phase 4 — Authoritative multiplayer
**Deliver:** Colyseus backend, room joins, two-player movement sync, interpolation/reconciliation, server combat validation, reconnect, multi-room portal.
**Acceptance:** two separate browsers see each other and fight the same enemy; fabricated client damage/currency requests fail; reconnect does not duplicate rewards.

### Phase 5 — Party dungeon
**Deliver:** party of up to four, instanced Rootbound Grotto, first boss, rewards, quest completion.
**Acceptance:** synchronized boss fight, correct party state, one-time reward grant, safe disconnect handling.

### Phase 6 — Class expansion and economy
**Deliver:** remaining five classes, skill trees, equipment, vendor, crafting prototype, currency ledger.
**Acceptance:** class skills validate server-side; equipment updates derived stats; economic actions are transactional.

### Phase 7 — MMORPG social systems
**Deliver:** guilds, chat moderation, friends, trading after security review, events, leaderboard foundation.
**Acceptance:** permissions, privacy, spam limits and trade anti-duplication tests pass.

### Phase 8 — Scale and release readiness
**Deliver:** load tests at 20/40 players per room and 100 concurrent users across rooms; monitoring, backups, recovery tests, deployment docs, staged beta.
**Acceptance:** publish measured capacity, server tick latency, bandwidth/cost estimates, and known device limitations. Do not claim capacity without evidence.

## 20. Definition of done for every milestone

- Feature demonstrably playable, not just a UI mockup.
- TypeScript strict check and production build pass.
- Unit tests for pure rules; browser tests for critical user flow.
- No obvious exploit for server-sensitive operations.
- Keyboard and mobile regression performed where relevant.
- Performance impact measured on available test hardware.
- README and relevant docs updated; exact changed files and known issues reported.
- Ask for approval before proceeding to the next milestone.

## 21. Initial tasks for Claude Code

1. Read `GAME_DESIGN.md` fully and inspect current repository structure.
2. Summarize the planned Phase 0 and Phase 1 implementation, dependencies, and acceptance tests.
3. If this is a new repository, create the monorepo skeleton and minimal playable Phaser scene.
4. Implement **Phase 0 only**, run checks, report results, and wait for approval.
5. When approved, implement Phase 1 incrementally with testable commits and a visible playable result.

**Explicit instruction:** Do not start by building guilds, PvP, auction house, full open world, payments, or all six classes. First prove movement, collision, combat feel, browser compatibility, and maintainable architecture.
