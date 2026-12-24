# AETHERIA ONLINE — GAME_DESIGN.md

> Original browser MMORPG inspired by the *gameplay genres and systems* of classic chibi exploration MMORPGs such as Trickster Online and Ragnarok Online. Do not copy copyrighted characters, maps, sprites, music, names, UI, dialogue, or other protected assets.

## 0. Instructions for Claude Code

You are the lead game designer, technical architect and implementation agent. Build an original, playable, maintainable browser MMORPG incrementally. Treat this document as the source of truth. **Do not claim a feature is implemented unless it is coded and tested.** Inspect the existing repository before making changes; preserve working code. Work in small milestones and report changed files, tests, remaining limitations and next steps. Do not build every system at once. Start with a playable vertical slice. Use placeholder art that can later be replaced with original assets. Avoid paid infrastructure by default. Never expose service-role keys in client code.

## 1. Vision and pillars

**Working title:** Aetheria Online. **Genre:** 2D sprite-based, 2.5D-presented fantasy MMORPG. **Platforms:** desktop and mobile web. **Perspective:** three-quarter top-down/isometric-feeling world, using a consistent 2D coordinate system. **Style:** original colorful anime-chibi fantasy with high-quality pixel/sprite art, readable silhouettes and impressive but performant combat VFX.

Core pillars:
1. Social exploration in connected towns, fields, caves and dungeons.
2. Deep class/job progression with distinctive skills and party synergies.
3. Treasure prospecting: survey, drill, unearth and craft, with resource depletion and fair rewards.
4. Monster hunting, loot, bosses, equipment, trading and a player economy.
5. Pets, mounts, guilds, seasonal events and long-term achievements.
6. Smooth browser/mobile controls and predictable server-authoritative multiplayer.

Design principles: approachable first 15 minutes; strategic midgame; no pay-to-win; meaningful exploration; low device requirements; accessibility and readable telegraphs; no mandatory grinding wall.

## 2. Technical architecture

### Frontend
- TypeScript, React, Vite for launcher, login, settings, inventory panels and account UI.
- Phaser 3 for the 2D world, camera, sprite animations, input, collisions, tilemaps, combat visuals and audio.
- Responsive desktop keyboard/mouse and mobile virtual joystick + touch buttons.
- Sprite layering and depth sorting by world Y coordinate; optional isometric projection for presentation only. **Do not introduce a 3D engine.**
- Texture atlases, asset streaming, pooled particles, adaptive resolution, performance presets.

### Backend
- Node.js + TypeScript authoritative zone servers; Colyseus is the preferred room/state-sync framework (validate version and compatibility during setup).
- Supabase Auth + PostgreSQL for accounts, persistent character data, inventories, quests and economy. Server verifies tokens and uses privileged credentials only on backend.
- Redis is optional for presence, cache, matchmaking and coordination when scaling; not required in local MVP.
- Server owns combat rolls, movement validation, loot, currency, trades, progression and cooldowns. Client sends **intents**, never trusted final results.
- Separate web deployment, game-server deployment and managed database. A static web host alone cannot host authoritative persistent websocket rooms.
- Target 20–40 visible players per zone for first milestone, stress-test and scale based on evidence; longer-term hundreds/thousands across multiple zones/instances, not a promise for one server.

### Repository structure
```text
src/
  app/                 # React launcher and UI
  game/
    scenes/            # Boot, Preload, Town, Field, Dungeon
    entities/          # Player, Monster, NPC, Pet
    systems/           # Movement, Combat, Skills, VFX, Drilling
    input/             # Keyboard, pointer, touch
    ui/                # HUD, hotbar, dialogs
    assets/            # Original/placeholder assets and manifests
  shared/              # Types, schemas, constants
server/
  rooms/               # Authoritative zone rooms
  systems/             # Combat, loot, inventory, trading
  services/            # Auth, persistence, anti-cheat
  tests/
database/
  migrations/
docs/
  architecture.md
  asset-pipeline.md
  test-plan.md
```

## 3. World, lore and geography

Aetheria is an archipelago powered by ancient **Lumen Wells**, magical mineral reservoirs beneath the land. Guild prospectors uncover forgotten relics while monsters emerge from fractured wells. The conflict is between preservation, reckless extraction and mysterious factions awakening the wells.

### Initial world zones
| Zone | Level band | Purpose | Features |
|---|---:|---|---|
| Sunhaven Port | 1–10 | Starter social hub | NPCs, bank, market, training, beginner quests |
| Clovermeadow Plains | 1–15 | First combat field | Slimes, boars, prospecting patches |
| Amberroot Forest | 12–28 | Exploration | Hidden groves, plant monsters, herb gathering |
| Crystalburrow Mines | 20–40 | Mining dungeon | Drill hazards, rare ore, first dungeon boss |
| Moonmist Marsh | 30–50 | Party zone | Poison pools, elite enemies, night events |
| Starfall Highlands | 45–70 | Advanced region | Vertical routes, high-level bosses |
| Emberglass Ruins | 65–90 | Endgame | Relics, guild objectives, raids |

Launch only Sunhaven + Clovermeadow for MVP; other regions are future content. Every zone has safe and hostile areas, spawn tables, navmesh/collision, portals, resource nodes, environmental storytelling and event hooks. Keep coordinate systems and portal transitions deterministic.

## 4. Character creation and progression

Create 4 original base archetypes with optional body/face/hair/skin/outfit cosmetic customization. Avoid gender-locked combat capabilities. Use 8-direction animations if assets exist; start with 4-direction placeholder sprites and a documented upgrade path.

### Classes and job advancement
| Base class | First advancement | Advanced specialization A | Advanced specialization B | Role |
|---|---|---|---|---|
| Squire | Guardian | Dawn Sentinel | Iron Vanguard | Tank / bruiser |
| Acolyte | Mystic | Celestial Oracle | Thorn Warden | Heal / support / nature DPS |
| Scout | Pathfinder | Windstrider | Shadow Trapper | Ranged DPS / utility |
| Apprentice | Arcanist | Astral Weaver | Stormcaller | Magic DPS / crowd control |

- Base class selection at creation; first job advancement at level 20; advanced job at level 50.
- Base level cap 90 in full vision; MVP cap 15.
- Separate Base EXP and Job EXP, configurable curves, no hardcoded XP calculations scattered across UI.
- Attributes: STR (physical power), AGI (speed/evasion), VIT (health/defense), INT (magic), DEX (accuracy/cast), LUK (crit/loot influence with caps).
- Derived stats: HP, MP, attack, magic attack, defense, magic defense, hit, evade, crit, movement speed, attack speed, cast speed.
- Respec through earned in-game currency with clear costs; no irreversible trap builds.
- Skill trees with prerequisites, levels, tooltips, cooldowns, resource costs and server validation.

## 5. Combat and skills

Real-time tab-target/hybrid action combat: click/tap a target or use directional abilities. Normal attacks have range and cadence; skills include single-target, cones, circles, projectiles, ground-targeted areas, buffs, heals and telegraphed channels.

### Sample starter skills
- Squire: Shield Bash (short stun), Crescent Strike (frontal arc), Bulwark (damage reduction).
- Acolyte: Lumen Bolt, Mending Bloom (heal), Sanctuary Pulse (area support).
- Scout: Piercing Shot, Quickstep, Snare Trap.
- Apprentice: Ember Orb, Arc Lightning, Frost Ring.

### Rules
- Server calculates damage, hit, crit, resistance, status effects, aggro, loot eligibility and XP.
- Global cooldown and per-skill cooldown; explicit cast times, animation lockouts, cancel rules and mana costs.
- Basic formula prototype: `damage = max(1, floor((power * coefficient - defense * mitigationFactor) * elementalModifier * variance))`; tune from data, do not treat as final balance.
- Status effects: poison, burn, slow, root, stun, silence, shield, regeneration; use immunity windows and diminishing returns in PvP.
- Friendly fire off in PvE; duel and arena-specific rules in PvP.
- Telegraph bosses before high-damage attacks, with visual shapes that remain visible under VFX.

## 6. Spectacular but readable VFX

Aim for strong visual impact comparable to premium 2D fantasy games **without copying their assets**. VFX stages: anticipation -> cast -> projectile/area -> impact -> afterglow. Support particles, sprite sheets, shaders where safe, trails, screen shake, hit-stop for local visual feedback, floating numbers, ground decals, distortion optional on high settings.

VFX budgets:
- Mobile low: cap simultaneous particles and disable expensive post-processing.
- Mobile medium: modest glow/trails; target 30–60 FPS depending on device.
- Desktop high: richer layered effects; target 60 FPS.
- Pool all frequently spawned effects. Reduce offscreen and distant-player VFX.
- Always preserve character silhouettes, enemy telegraphs and accessibility options: reduced flashes, reduced motion, adjustable effect opacity.
- VFX are cosmetic; server-authoritative hitboxes never depend on particle collisions.

## 7. Prospecting / drilling system

Signature original loop: find a **Lumen Vein** through clues, scan a small region, use a drill, manage tool heat/durability, then unearth materials, relic fragments or quest objects.

- Surface categories: soil, sand, rock, crystal; each has hardness and resource tables.
- Tools: hand auger -> copper drill -> resonant drill -> artisan drill; progression unlocks depth and precision.
- Scan mode reveals approximate hotspot bands, not guaranteed exact treasure positions.
- Drilling is a short, skill-based timing/heat minigame; accessibility option allows simplified interaction with balanced outcomes.
- Resource nodes are server-controlled with respawn timers, per-player or shared ownership rules, anti-bot throttles and depletion.
- Loot rarity: common, uncommon, rare, epic, legendary; publish odds for randomized systems where appropriate.
- Materials feed crafting, guild projects and quests; no real-money gambling or cash-out mechanics.
- MVP: one drill tool, one hotspot type, three possible resources, basic animation and server reward validation.

## 8. Monsters, bosses and AI

Monsters have data-driven species definitions: stats, faction, spawn area, patrol radius, aggro range, attack patterns, resistances, loot tables, XP and leash distance.

Starter examples: Puddle Puff (slime), Mossback Boar, Twiglet Sprite, Amber Beetle, Gloom Moth. Bosses: Burrowheart Colossus (mine guardian), Mireglass Serpent (marsh boss), Fallen Lumen Herald (raid boss).

AI state machine: Idle -> Patrol -> Alert -> Chase -> Attack -> Recover -> Return -> Dead. Bosses add phases, telegraphs, adds and enrage mechanics. Prevent monsters chasing across portals or getting stuck in obstacles. Server simulates AI; client interpolates states.

## 9. Pets, mounts and companions

Pets are earned via quests, crafting, drops and events. They have species, rarity, appearance, loyalty, level and one passive support specialization. MVP pets are cosmetic followers only; later pet skills are server-validated and carefully balanced. Mounts improve travel speed in designated zones and auto-dismount in combat. No paid exclusive combat advantages. Cosmetic pet skins may be monetized.

## 10. Items, equipment, crafting and loot

Equipment slots: weapon, offhand, head, body, gloves, boots, accessory 1/2, costume overlay. Rarity: common -> uncommon -> rare -> epic -> legendary. Item affixes, class restrictions, binding rules and level requirements are data-driven.

Crafting professions: Smithing, Alchemy, Tailoring, Relicwork. Recipes use gathered and drilled materials. Enhancement has transparent success chances, capped progression and item-protection options earned through play; avoid destructive monetization.

Loot policies: personal loot for routine mobs; configurable contribution/roll systems for party bosses. Item drops and inventory changes are atomic backend transactions.

## 11. Quests and narrative

Quest types: story, hunt, gather, drill, escort, discovery, crafting, dungeon, daily, weekly, guild and event. State transitions: available -> accepted -> objectives tracked -> ready to turn in -> completed. Ensure idempotent rewards and reconnect recovery.

MVP starter quest chain:
1. Welcome to Sunhaven: speak to the Harbor Guide.
2. A Field in Trouble: defeat 3 Puddle Puffs.
3. Echoes Underground: scan and drill 1 Lumen Vein.
4. Tools of the Trade: craft or claim a starter accessory.
5. The First Expedition: unlock Clovermeadow's eastern gate.

## 12. Multiplayer and social systems

- Account registration/login, character select, persistent profiles.
- World presence, interpolated player movement, nameplates and emotes.
- Local zone chat, party chat, guild chat, whispers; moderation, block/report, rate limits and profanity controls.
- Parties of up to 5 players initially, with XP-sharing rules and party loot.
- Guilds with ranks, permissions, contribution, bank logs, announcements and weekly objectives.
- Friends, presence, invites and mail (future phase).
- Trading via two-sided confirmation, final item/currency preview, atomic commit, audit trail and cancellation on disconnect.
- Marketplace/auction house with listing fees, taxes, expiry, anti-duplication and transactional settlement.

## 13. PvP, guild war and events

PvP is opt-in outside dedicated arena/guild-war maps. Modes: 1v1 duel, 3v3 arena, guild objective capture. Normalize or bracket gear for fair matches. No open-world involuntary griefing in starter zones.

Events: daily world-boss spawn, weekly treasure rush, seasonal Lumen Festival, guild excavation race, cooperative town defense and rotating dungeon modifiers. Calendar and rewards are server-configured. Hall of Fame tracks seasonal achievements, boss clears, crafting, exploration and fair-play rankings; prevent ranking manipulation.

## 14. Economy and monetization

Primary currency: **Crowns** (earned through gameplay). Optional premium currency for cosmetics only. Currency sinks: repairs, crafting, auction fees, travel, housing cosmetics and guild projects. Prevent runaway inflation with telemetry and periodic balancing. No tradable premium currency at MVP; no loot boxes, gambling or real-money player cash-out.

## 15. UI/UX and input

Desktop: WASD or click-to-move (selectable), left-click targeting, 1–8 hotbar, I inventory, K skills, J quests, M map, Enter chat, Esc menu. Mobile: left virtual joystick, right-side attack and 4–6 configurable skills, target button, context interact, collapsible chat, larger touch targets and safe-area support.

HUD: HP/MP/EXP bars, level, target panel, minimap, quest tracker, skill hotbar with cooldown overlays, network indicator and inventory access. UI screens: launcher/login, character creation, character selection, inventory, equipment, skills, quests, crafting, drill interface, party, guild, marketplace, settings.

Accessibility: remappable keyboard, adjustable UI scale, color-independent danger cues, reduced motion, effect opacity, subtitles and readable fonts.

## 16. Audio and visual asset pipeline

Use original/licensed art and audio only. Character sprites: 4 or 8 directions with idle, walk, attack, cast, hit, death and emotes. Enemies: idle, move, attack, hurt, death. World: tilemaps with collision layers, occlusion, foreground depth, water animation, ambient props and weather. Separate sprite source files from packed atlases; record license/creator/usage rights for every asset.

Temporary geometric shapes or generated placeholders are acceptable during implementation; never claim them to be final production art.

## 17. Database conceptual schema

Core tables: `profiles`, `characters`, `character_stats`, `character_skills`, `inventory_items`, `item_definitions`, `equipment_loadouts`, `quest_definitions`, `character_quests`, `pet_instances`, `guilds`, `guild_members`, `friendships`, `mail`, `market_listings`, `trade_logs`, `currency_ledger`, `crafting_recipes`, `event_participation`, `achievements`, `audit_events`.

Use UUID primary keys where appropriate, foreign keys, unique constraints, migrations, optimistic concurrency or row locking for critical inventory/currency transactions, server-side timestamps, backups and appropriate retention policies. RLS for player-owned reads/writes where applicable, with all authoritative game mutations performed by verified backend services. Never let the client set its own level, gold, loot or skill damage.

## 18. Security and operations

- Validate authentication and authorization on each privileged operation.
- Rate-limit chat, login, inventory, marketplace, drill and combat actions.
- Movement sanity checks, cooldown enforcement, server-side RNG, replay/duplicate request protection, audit logs and trade fraud detection.
- TLS/WSS in production, secure secret management, least-privilege credentials, safe database migrations and backups.
- Handle reconnects, room handoffs, disconnect during trade, duplicate packets and partial failures.
- Observe zone tick latency, memory, websocket connections, dropped packets, DB response times, errors and fraud alerts.

## 19. Performance targets and acceptance criteria

Targets (to be measured on real hardware): 60 FPS typical desktop, 30+ FPS representative mobile devices, low visible input latency, stable frame pacing, no runaway memory growth during a 30-minute session. Zone tick and network rates should be configured and load-tested rather than assumed.

Automated tests: TypeScript check, unit tests for stats/damage/loot, integration tests for persistence and atomic trades, browser tests for login -> character -> zone -> quest, and simulated multi-client websocket tests. Test reconnect, mobile portrait/landscape, Safari, Chromium and reduced effects.

## 20. Development roadmap

### Phase 0 — Repository audit and foundation
- Inspect existing repo and dependencies; write architecture plan.
- Configure TypeScript, lint, tests, local env examples, Phaser/React bootstrapping.
- Display a responsive game canvas and a working title screen.
- Acceptance: clean install, build and browser boot.

### Phase 1 — Offline playable vertical slice
- One small Sunhaven map and adjacent Clovermeadow field.
- One playable Squire, basic movement/collision/camera, one NPC and dialog.
- Two monsters, auto/normal attack, one skill with VFX, HP, XP and loot.
- One starter quest, basic inventory, hotbar and mobile controls.
- Acceptance: user can play 10 minutes end-to-end without backend; tests pass.

### Phase 2 — Authoritative multiplayer
- Supabase auth, character persistence, one Colyseus zone.
- Two browsers see each other moving; server-validated attacks and monster state.
- Reconnect and persistence, basic local chat.
- Acceptance: 5–10 simultaneous test clients function correctly without duplicated rewards.

### Phase 3 — Core RPG depth
- All four base classes, starter skill trees, equipment, crafting and drill minigame.
- More monsters, one dungeon and one boss; parties and personal loot.
- Acceptance: progression persists and all rewards are validated server-side.

### Phase 4 — Social and economy
- Guilds, trading, marketplace, friends and moderation.
- Acceptance: atomic trades, anti-duplication tests and audit logs pass.

### Phase 5 — Content and live operations
- New zones, advanced jobs, pets, raids, PvP arenas, events, rankings and performance tuning.
- Acceptance: load tests, monitoring, accessibility and mobile QA documented.

## 21. Claude Code execution protocol

**Begin with Phase 0, then Phase 1 only.** Do not scaffold the entire backend and dozens of empty systems prematurely. Before coding, summarize the repository state and propose the smallest coherent set of changes. Implement one testable milestone at a time. For each milestone:
1. List files to create/change.
2. Implement real functionality, not just mock screens.
3. Run typecheck, unit tests and production build.
4. If browser tooling exists, perform a smoke test and report actual observed behavior.
5. Report PASS/FAIL/UNVERIFIED honestly, with any blockers.
6. Suggest exactly one next milestone and wait for approval when scope would expand.

**First requested deliverable:** a running local browser prototype with a title screen, 2D chibi placeholder character, responsive 3/4-view map, WASD/touch movement, collision, camera follow, one NPC, one enemy and one flashy but performant attack effect. Include `README.md` with exact install/run commands and clearly distinguish implemented systems from future design.
