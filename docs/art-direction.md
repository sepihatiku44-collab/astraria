# Art direction

- **Original only.** No sprites, names, maps, music or signature effects from other games. Reference
  games guide the feeling of combat and the HUD layout, not the look of our art.
- **True pixel art.** One size of pixel for characters and scenery, whole-pixel positions, no smoothing,
  no rotation of finished sprites. Only light may be scaled.
- **Sizes.** View 480 × 270, tiles 16 × 16. Heroes are about 60 px tall with hair, the body
  that collides is 20 × 48.
- **Light** comes from the upper left. Shadows shift to blue and purple, lights to warm yellow.
- **Outlines.** Objects a player should notice (mushrooms, crystals, characters) have a dark
  outline. Backgrounds have none, so gameplay stays readable.
- **Depth.** Far layers are paler and bluer, with less contrast.
- **Animation.** Few, clear frames. Attacks need a visible wind-up, hit and recovery.
- **Text.** Pixel font for titles and buttons only. Numbers and sentences use the system font.

## Sunleaf Meadow

Golden hour in a sky realm: blue to peach sky, floating islands with small towers, round trees with
lanterns, coral mushrooms, teal crystals.

## Characters

The five heroes follow the owner's character sheets, in a **cute (kawaii) pixel** style that the owner
asked for, with a picture as guide for proportions and mood only: about two heads tall, a wide round face,
big shining eyes, rosy cheeks, an open smile, fluffy hair, short arms and legs, and a soft plum outline.
What makes them look real stays: round shapes with six steps of light, folds in the cloth, shine on
metal, and hair and capes that swing. They are painted at their small size, not shrunk from the sheets.
When they stand still, they sometimes close their eyes and laugh.

| Hero         | Class ID   | Weapon and way to fight               | Light               | Skill          | Ultimate             |
| ------------ | ---------- | ------------------------------------- | ------------------- | -------------- | -------------------- |
| Vanguard     | `warrior`  | Sword and shield, close, hard to stop | Blue storm and gold | Cleave         | Stormfall Verdict    |
| Arcanist     | `mage`     | Staff, bolts from afar                | Purple, ice, fire   | Frost Ring     | Starfall Cataclysm   |
| Blade Dancer | `assassin` | Double blade, dashes and many cuts    | Pink petals         | Twin Fang      | Thousand Petal Waltz |
| Ranger       | `archer`   | Bow, arrows straight and up           | Green wind          | Piercing Arrow | Spirit Falcon        |
| Bloom Priest | `priest`   | Lotus staff, light that also heals    | Rose and warm gold  | Radiant Pulse  | Lotus Sanctuary      |

- **Mossling.** A walking clump of moss with a cream face and a coral mushroom on its head. It crouches
  back before it attacks, and the mushroom jumps when it notices something.
- **Signs above enemies** differ in shape, not only in color: a small "!" for noticed, a red triangle
  for an attack that is about to come.

## Skill effects

- **Every skill tells a story:** gather strength, let go, strike, hit, and something that remains:
  smoke, petals, cracks in the ground.
- **Every class has its own shapes,** not only its own colour: jagged bolts, crystals and meteors, thin
  curved cuts, long straight wind, petals and rays.
- **An ultimate** darkens the map, shows the hero's name for it on a band, builds up with small strikes and
  ends with one big blow, a flash and a shake.
- **The hero and the enemies stay visible.** Big light goes behind them.
- **Fire, ice and light are drawn frame by frame.** No plain circles or boxes.
- With the settings for shake and flashes off, a skill still shows everything that matters.
- The shapes, names and order of the effects are our own. Reference games only guide how strong it feels.
