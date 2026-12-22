# The Binding of Isaac (Flash) in TypeScript

A port of the original 2011 game (ActionScript 2.0, SWF 8, with *Wrath of the Lamb*) that runs in the browser on WebGL2.
The game code is converted from the bytecode of the SWF, and `src/flash` reproduces the parts of the Flash player it relies on:
timelines, the display list, the action queue, AVM1 semantics, filters, `BitmapData`, sound.

The game itself is not included. You need your own copy from [Steam](https://store.steampowered.com/app/113200/The_Binding_of_Isaac/).

## Running

Requirements: Node 22.18 or newer, Docker (Colima is fine) for the extraction.

1. Put the main SWF of the game to `original/tboi.swf`.
2. `npm install`
3. `npm run extract` builds the FFDec image and writes the assets to `public/assets`.
4. `npm run dev` and open http://localhost:5173.

`npm run build` makes a static version in `dist`.

Controls are the original ones: WASD to move, arrows to shoot, E for a bomb, Space for an item, Q for a card or pill, P or Esc for pause.
Progress is kept in `localStorage`.

## How it works

| Step | Command | Result |
| --- | --- | --- |
| Dump the SWF with [FFDec](https://github.com/jindrapetrik/jpexs-decompiler) in Docker | `npm run ffdec:xml`, `npm run ffdec:media` | `extracted/` |
| Build runtime assets | `npm run assets` | `public/assets/`: timelines, triangulated shapes, PNG, MP3 |
| Convert the bytecode | `npm run convert` | `src/game/*.ts` |
| Check the converted code against the bytecode | `npm run verify` | a report, must end with 0 mismatches |

- **Shapes** are triangulated once instead of being exported to SVG. The game has thousands of small vector frames, and drawing them as
  triangles with multisampling gives the same edges as Flash without rasterizing SVG at runtime. Bitmaps are PNG, sounds are the original MP3 data.
- **Code** is generated from the bytecode and not from the `.as` files of FFDec, because the latter are wrong in several places.
  `npm run verify` runs the bytecode and the TypeScript symbolically along the same paths and compares every side effect.

## Checking against the original

- http://localhost:5173/tools/oracle/ runs the original SWF in [Ruffle](https://ruffle.rs) for a side-by-side comparison.
- `tools/bot.ts` is a smoke test for the browser console of the dev server, faster than real time and with repeatable random numbers:

  ```js
  const bot = await import("/tools/bot.ts");
  await bot.start(1);                       // from any screen to the first room
  await bot.play(5000, {god: true});        // clears rooms
  await bot.tour([1, 2, 9, 11]);            // every room of these chapters
  bot.errors;
  ```

  `LOOP_GUARD=1 npm run dev` turns endless loops in the game code into errors, otherwise they hang the page.

## Known differences

- Steam achievements and the `mdm` (Zinc) window functions have no effect, full screen uses the browser API.
- `_quality` is stored but does not change the rendering, it is always antialiased.
- Browsers do not play sound before the first click or key press, so the game waits for it.
