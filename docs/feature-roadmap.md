# Feature roadmap

On 2026-12-24 the owner asked for the systems below, in two lists. They said that names may change so that nothing is the
same as in Ragnarok Online. **The first column is only their list, for looking things up. Those names, and the
rules, maps, numbers and pictures of that game, are never used in ours.** Our names are proposals and can
still change.

Most of these systems need accounts, saving and a server that decides. So they come in phases, one milestone
at a time, and each one is only called done when it is coded and tested.

| Phase | What it brings                                                                    | State                          |
| ----- | --------------------------------------------------------------------------------- | ------------------------------ |
| 1     | One hero, two maps, fighting, EXP, loot, bag, quests, without a server            | Done, see the test plan        |
| 2     | Accounts, making a hero, saving, seeing other players, local chat                 | Live for friends to test       |
| 3     | Four Callings, attributes, skill trees, gear with strength, Echoes, bosses, party | Begun: thirteen Callings, gear |
| 4     | Guilds, trade, stalls, auction, friends, post                                     | Planned                        |
| 5     | More zones, Oaths, arena, companions, festivals, mini-games                       | Planned                        |
| 6     | Wellspring War, keeps, Skyfields. Needs many players and load tests               | Planned, new                   |
| 7     | Renewal, Last Oath, Wayfarers, Wellsprites, relics, bonds                         | Planned, new                   |

Phases 1 to 5 are those of [GAME_DESIGN.md](../GAME_DESIGN.md) section 20. Phases 6 and 7 are new.

## Where the list and the design disagree

GAME_DESIGN.md wins until the owner decides otherwise:

- Tempering never destroys gear, and its odds are shown (section 10).
- Defeat never takes a level away (section 1, no grinding wall).
- Fights between players only happen where both chose them (section 13). War and Skyfields use equal or
  bracketed gear.
- Races, bingo and login gifts never use betting or real money (sections 7 and 14).
- The first design has two advancements. The list has more, so the later ones wait for phase 7.

## 1. Character and progression

| Asked for                                  | Our name                                                | Phase | Today                            |
| ------------------------------------------ | ------------------------------------------------------- | ----- | -------------------------------- |
| Character Creation                         | Awakening                                               | 2     | Works                            |
| Character Customization (face, hair, skin) | The Mirror                                              | 2     | Works: face, hair, three colours |
| Base Level                                 | Level                                                   | 1     | Works to level 15                |
| Job Level                                  | Calling Level                                           | 3     | Planned                          |
| Job Class                                  | Callings: the first four, and nine more below           | 3     | Works: all thirteen              |
| Job Advancement                            | First Oath, level 20                                    | 5     | Planned                          |
| Transcendent Class                         | Lumen-touched Calling, after Renewal                    | 7     | Planned                          |
| Third Job Class                            | Second Oath, level 50                                   | 5     | Planned                          |
| Fourth Job Class                           | Last Oath, level 90                                     | 7     | Planned                          |
| Expanded Class                             | Wayfarer Callings, outside the four                     | 7     | Planned                          |
| Stat Allocation                            | Attributes                                              | 3     | Planned                          |
| Skill Tree                                 | Constellation                                           | 3     | Planned                          |
| Skill Point                                | Star Points                                             | 3     | Planned                          |
| Skill Reset                                | Star Rewrite                                            | 3     | Planned                          |
| Stat Reset                                 | Attribute Rewrite                                       | 3     | Planned                          |
| Experience                                 | Experience                                              | 1     | Works                            |
| Death EXP Penalty                          | Faded Light: slower EXP for a while, never a lost level | 3     | Planned                          |
| Rebirth                                    | Renewal                                                 | 7     | Planned                          |
| Quest                                      | Quests                                                  | 1     | Two quests: hunt, visit, collect |
| Achievement                                | Deeds                                                   | 5     | Planned                          |
| Title                                      | Epithets                                                | 5     | Planned                          |

### Nine more heroes

On 2026-12-25 the owner also asked for the nine below. Groups 1 and 2 work. Each of the others needs five skills, a basic
attack, a dash, a look, a weapon and effects too. GAME_DESIGN.md has only the four, so these are
additions. The names are proposals.

| Asked for               | Our name    | How it would play                                         | Group |
| ----------------------- | ----------- | --------------------------------------------------------- | ----- |
| Swordsman               | Swiftblade  | One long blade, quick steps, cuts that follow each other  | 1     |
| Knight with great sword | Banneret    | Slow, very wide swings with a sword as tall as the hero   | 1     |
| Dual blade              | Twinfang    | Two blades, many small hits, gets faster in a long fight  | 1     |
| Assassin                | Duskblade   | Hides, appears behind a monster, one very strong hit      | 1     |
| Monk                    | Stillfist   | Fists and kicks, breaks a guard, heals only itself        | 2     |
| Wizard                  | Starsage    | Slower and wider than the Apprentice: storms over a field | 2     |
| Priest                  | Dawnkeeper  | Shields and blessings for friends, more than the Acolyte  | 2     |
| Summoner                | Wellcaller  | Calls spirits that fight for a while                      | 3     |
| Tamer                   | Beastfriend | A fox that always fights along, and for a while a big one | 3     |

Group 3 needs a new part of the rules first: something that fights for a player by itself.

## 2. Combat and monsters

| Asked for           | Our name                                        | Phase | Today                      |
| ------------------- | ----------------------------------------------- | ----- | -------------------------- |
| Real-Time Combat    | Combat                                          | 1     | Works                      |
| Auto Attack         | Steady Hand                                     | 3     | Partly: hold the button    |
| Active Skill        | Skills, five and a dash for every Calling       | 1     | Works for all thirteen     |
| Passive Skill       | Instincts                                       | 3     | Planned                    |
| Buff and Debuff     | Boons and Hexes                                 | 3     | Three boons work, no hexes |
| Elemental Damage    | Six Tides: ember, tide, gale, root, dawn, gloom | 3     | Planned                    |
| Status Effect       | Afflictions                                     | 3     | Stun only                  |
| Critical Hit        | Bright Strike                                   | 1     | Works                      |
| Attack Speed (ASPD) | Tempo                                           | 3     | Planned                    |
| Cast Time           | Cast Time                                       | 3     | Fixed wind-up only         |
| Skill Cooldown      | Cooldown                                        | 1     | Works                      |
| Monster Spawn       | Spawns                                          | 1     | Works                      |
| Monster AI          | Monster AI                                      | 1     | Works                      |
| Monster Aggro       | Aggro                                           | 1     | Works, also for many       |
| MVP Boss            | Wellbound Lords                                 | 3     | Planned                    |
| Mini Boss           | Elites                                          | 3     | Planned                    |
| Monster Card Drop   | Echoes, dropped by monsters                     | 3     | Planned                    |
| Monster Loot        | Loot                                            | 1     | Works                      |
| Party EXP Sharing   | Shared Light                                    | 3     | Planned                    |

## 3. Equipment and items

| Asked for             | Our name                                                          | Phase | Today                       |
| --------------------- | ----------------------------------------------------------------- | ----- | --------------------------- |
| Equipment             | Gear                                                              | 3     | Works: looks and strength   |
| Weapon                | Weapons                                                           | 3     | Works                       |
| Armor                 | Armor                                                             | 3     | Works                       |
| Accessory             | Charms                                                            | 3     | Works                       |
| Equipment Refinement  | Tempering: known odds, gear never breaks                          | 3     | Planned                     |
| Equipment Enchantment | Runework                                                          | 5     | Planned                     |
| Card Socket           | Echo Slots                                                        | 3     | Planned                     |
| Card Compound         | Echo Binding                                                      | 3     | Planned                     |
| Equipment Upgrade     | Reforging                                                         | 5     | Planned                     |
| Item Rarity           | Rarity                                                            | 3     | Works: five grades of gear  |
| Inventory             | Bag                                                               | 1     | Works, 20 places, not saved |
| Storage               | Vault                                                             | 3     | Planned                     |
| Kafra Storage         | Tidekeeper Service: vault and travel, from an own order of people | 3     | Planned                     |
| Consumable Item       | Consumables                                                       | 1     | Clover Tea                  |
| Costume Equipment     | Costumes                                                          | 1     | Works                       |
| Headgear              | Headgear                                                          | 1     | Works                       |
| Item Crafting         | Crafting                                                          | 3     | Planned                     |
| Item Identification   | Appraisal                                                         | 5     | Planned                     |
| Item Drop             | Drops                                                             | 1     | Works                       |
| Equipment Repair      | Mending                                                           | 3     | Planned                     |

## 4. Social and economy

| Asked for       | Our name                                      | Phase | Today                              |
| --------------- | --------------------------------------------- | ----- | ---------------------------------- |
| Party           | Party                                         | 3     | Planned                            |
| Guild           | Guild                                         | 4     | Planned                            |
| Guild Level     | Guild Renown                                  | 4     | Planned                            |
| Guild Skill     | Guild Arts                                    | 4     | Planned                            |
| Guild Emblem    | Guild Banner                                  | 4     | Planned                            |
| Guild Storage   | Guild Vault                                   | 4     | Planned                            |
| Guild Alliance  | Pacts                                         | 4     | Planned                            |
| Guild Ranking   | Hall of Fame                                  | 5     | Planned                            |
| Friend          | Friends                                       | 4     | Planned                            |
| Marriage        | Promise of Two, looks and small comforts only | 7     | Planned                            |
| Adoption        | Mentor and Ward                               | 7     | Planned                            |
| Trade           | Trade                                         | 4     | Planned                            |
| Zeny Currency   | Crowns                                        | 2     | Coins are kept, nothing to buy yet |
| Player Vending  | Street Stalls                                 | 4     | Planned                            |
| Buying Store    | Wanted Boards                                 | 4     | Planned                            |
| Merchant Cart   | Pack Cart                                     | 5     | Planned                            |
| Auction         | Harbor Auction                                | 4     | Planned                            |
| Mail            | Gull Post                                     | 4     | Planned                            |
| Chat Room       | Gathering Circles                             | 4     | Planned                            |
| Private Message | Whispers                                      | 4     | Planned                            |

## 5. Guild and PvP events

| Asked for                        | Our name                                                | Phase | Today   |
| -------------------------------- | ------------------------------------------------------- | ----- | ------- |
| War of Emperium 1.0              | Wellspring War                                          | 6     | Planned |
| War of Emperium 2.0              | Wellspring War: Bastions, with walls to break and build | 6     | Planned |
| War of Emperium Training Edition | Wellspring Trials, equal gear                           | 6     | Planned |
| Castle Conquest                  | Keep Conquest                                           | 6     | Planned |
| Castle Defense                   | Keep Defense                                            | 6     | Planned |
| Castle Treasure Rewards          | Keep Coffers                                            | 6     | Planned |
| Guild Dungeon                    | Under-Keep                                              | 6     | Planned |
| Guild Dungeon Investment         | Under-Keep Works                                        | 6     | Planned |
| Battlegrounds                    | Skyfields                                               | 6     | Planned |
| Tierra Gorge                     | Skyfield: Splitwater Pass                               | 6     | Planned |
| Flavius                          | Skyfield: Twin Beacons                                  | 6     | Planned |
| Kreiger Von Midgard (KVM)        | Skyfield: Last Lantern                                  | 6     | Planned |
| PvP Arena                        | Arena, 1 against 1 and 3 against 3                      | 5     | Planned |
| Poring War                       | Puddle Puff Panic                                       | 5     | Planned |
| God Items Quest                  | Relics of the First Well                                | 7     | Planned |

## 6. Pets, companions and crafting

| Asked for                 | Our name                                 | Phase | Today   |
| ------------------------- | ---------------------------------------- | ----- | ------- |
| Cute Pet                  | Companions, small friends that follow    | 5     | Planned |
| Pet Taming                | Befriending                              | 5     | Planned |
| Pet Feeding               | Treats                                   | 5     | Planned |
| Pet Intimacy              | Trust                                    | 5     | Planned |
| Pet Evolution             | Blossoming                               | 5     | Planned |
| Homunculus                | Wellsprites, made by an Alchemist        | 7     | Planned |
| Homunculus Skills         | Wellsprite Gifts                         | 7     | Planned |
| Homunculus Evolution      | Wellsprite Blossoming                    | 7     | Planned |
| Homunculus S              | Radiant Wellsprites                      | 7     | Planned |
| Mercenary                 | Hired Blades                             | 7     | Planned |
| Mercenary Loyalty         | Blade's Honor                            | 7     | Planned |
| Blacksmith Forging        | Smithing                                 | 3     | Planned |
| Alchemist Potion Creation | Alchemy                                  | 3     | Planned |
| Cooking                   | Hearthcraft                              | 5     | Planned |
| Socket Enchant            | Slot Carving                             | 5     | Planned |
| Hidden Enchant            | Sleeping Runes                           | 5     | Planned |
| Equipment Crafting        | Crafting: Smithing, Tailoring, Relicwork | 3     | Planned |

## 7. Dungeons and PvE events

| Asked for               | Our name                                       | Phase | Today                                 |
| ----------------------- | ---------------------------------------------- | ----- | ------------------------------------- |
| Endless Tower           | Spire of Lanterns                              | 5     | Planned                               |
| Memorial Dungeon        | Echo Halls, a memory played again by one party | 5     | Planned                               |
| Instance Dungeon        | Party Dungeons                                 | 3     | Planned                               |
| MVP Hunting             | Wellbound Hunts                                | 3     | Planned                               |
| MVP Summoning           | Wellbound Calling                              | 5     | Planned                               |
| Monster Hunting Quest   | Hunt quests                                    | 1     | Works, two quests                     |
| Eden Group Quest        | Lantern League Quests                          | 3     | Planned                               |
| Bounty Board Quest      | Bounty Board                                   | 3     | Planned                               |
| Daily Instance Quest    | Daily Expeditions                              | 5     | Planned                               |
| Monster Race            | Meadow Dash, no betting                        | 5     | Planned                               |
| Izlude Arena            | Tidewater Trials                               | 5     | Planned                               |
| Al de Baran Turbo Track | Clockwork Course                               | 5     | Planned                               |
| Hugel Bingo             | Harbor Bingo                                   | 5     | Planned                               |
| Hugel Monster Race      | Meadow Dash                                    | 5     | Planned, one system with Monster Race |
| Poring War              | Puddle Puff Panic                              | 5     | Planned                               |

## 8. World, travel and utility

| Asked for              | Our name           | Phase | Today                      |
| ---------------------- | ------------------ | ----- | -------------------------- |
| World Map              | Atlas              | 3     | Planned                    |
| Mini Map               | Minimap            | 2     | Planned                    |
| Kafra Teleport         | Tidekeeper Passage | 3     | Planned                    |
| Save Point             | Home Lantern       | 2     | Fixed place on each map    |
| Warp Portal            | Light Gates        | 1     | Works between two maps     |
| Airship Transportation | Skyferry           | 5     | Planned                    |
| NPC Shop               | Shops              | 3     | Planned                    |
| NPC Dialogue           | Dialogue           | 1     | Works                      |
| Quest Journal          | Journal            | 2     | Tracker on the screen only |
| World Exploration      | Discoveries        | 3     | Planned                    |
| Field Map              | Fields             | 1     | Clovermeadow               |
| Dungeon Map            | Dungeons           | 3     | Planned                    |
| Town Map               | Towns              | 1     | Sunhaven Port              |
| Day and Night          | Sun and Moon Hours | 5     | Planned                    |
| Book Reading           | Old Pages          | 5     | Planned                    |

## 9. Seasonal and special events

| Asked for                | Our name                                         | Phase | Today   |
| ------------------------ | ------------------------------------------------ | ----- | ------- |
| Christmas Event          | Frostlight Eve                                   | 5     | Planned |
| Halloween Event          | Night of Masks                                   | 5     | Planned |
| Lunar New Year Event     | Red Lantern Days                                 | 5     | Planned |
| Anniversary Event        | Founding Day                                     | 5     | Planned |
| Summer Festival          | Lumen Festival                                   | 5     | Planned |
| Easter Event             | Hidden Eggs Week                                 | 5     | Planned |
| Valentine's Day Event    | Sweetheart Post                                  | 5     | Planned |
| Double EXP Event         | Bright Hours                                     | 5     | Planned |
| Drop Rate Boost Event    | Lucky Tide                                       | 5     | Planned |
| Login Reward Event       | Harbor Greetings, no punishment for a missed day | 5     | Planned |
| Community Hunting Event  | Great Hunt                                       | 5     | Planned |
| Special MVP Spawn Event  | Wellbound Surge                                  | 5     | Planned |
| Limited-Time Quest Event | Passing Tales                                    | 5     | Planned |
| Costume Reward Event     | Tailor's Fair                                    | 5     | Planned |

## 10. Mini-games and activities

| Asked for               | Our name                    | Phase | Today                          |
| ----------------------- | --------------------------- | ----- | ------------------------------ |
| Turbo Track Racing      | Clockwork Course            | 5     | Planned, the same as in part 7 |
| Monster Racing          | Meadow Dash                 | 5     | Planned, the same as in part 7 |
| Bingo Mini-Game         | Harbor Bingo                | 5     | Planned, the same as in part 7 |
| Arena Monster Challenge | Tidewater Trials            | 5     | Planned, the same as in part 7 |
| Poring War Mini-Game    | Puddle Puff Panic           | 5     | Planned, the same as in part 7 |
| Cooking Activities      | Hearthcraft Contests        | 5     | Planned                        |
| Item Collection Quests  | Collect quests              | 1     | Works, one quest               |
| Treasure Hunting Quests | Lumen Veins: scan and drill | 3     | Planned                        |
