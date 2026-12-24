# Content pipeline

Content is data in `packages/content`, checked by schemas in `packages/shared`. Game code never holds
map sizes or picture sizes of its own.

## Pictures

1. Draw in `assets-source/` (see its [README](../assets-source/README.md)).
2. `npm run art -- <folder of claude-pxl>` writes the atlas to `apps/web/src/assets/`.
3. List each picture in `packages/content/src/assets/`: size, frames, speed, pivot, author, license.
4. `npm test` compares the manifest with the atlas, both ways.

Files drawn in Aseprite or LibreSprite also work if exported as PNG plus a "hash" JSON.

## Maps

1. Add a file in `packages/content/src/maps/` with the type `MapDefinition`.
2. Add it to the list in `tests/unit/content.test.ts`.

`solids` and `oneWayPlatforms` are the collision shapes. Ground pictures are chosen from them, so
looks and collision cannot drift apart. Importing maps from Tiled is Phase 2.

The decoration of the Phase 0 test scene is still listed in `foundation-scene.ts`. It moves into map
data with the first real map.
