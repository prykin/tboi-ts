# The Binding of Isaac (Flash) in TypeScript

A port of the original 2011 game (ActionScript 2.0, SWF 8) that runs in the browser on WebGL2, in three versions: the first release,
*Wrath of the Lamb* 1.48 and the *Eternal Edition* 1.666. The code of each is converted from the bytecode of its own SWF, and `src/flash`
reproduces the parts of the Flash player they rely on: timelines, the display list, the action queue, AVM1 semantics, filters, `BitmapData`,
sound.

The game itself is not included. You need your own copy from [Steam](https://store.steampowered.com/app/113200/The_Binding_of_Isaac/).

## Running

Requirements: Node 22.18 or newer, Docker for the extraction.

1. Put the main SWF of the game to `original/tboi.swf`. Steam has the *Eternal Edition*. The older versions are optional:
   `original/versions/tboi-wotl.swf` and `original/versions/tboi-original.swf`.
2. `npm install`
3. `npm run extract` builds the FFDec image and writes the assets to `public/assets`.
4. `npm run dev` and open http://localhost:5173.

The first page has a logo for each version that was extracted. A click on it starts the game, the arrow keys with Enter and a gamepad work
too. The first two switches below repair mistakes of the original, see [ORIGINAL-BUGS.md](ORIGINAL-BUGS.md): *Fix bugs* those that are only
seen or heard, *Fix the questionable ones too* those that change how the game plays. *Quality of life* is for comforts the original never had:
the window about something new does not stop the game any more, it is small and stands in the lower left corner; a wall of a secret room that
was blown open stays open; Isaac wets himself only with the last half of a heart of any kind, not whenever the red ones are down to it; the
seed of the run stands above the frames per second; Isaac can walk while he holds up what he has found; each wave of a challenge room charges
the active item like a cleared room, not only the last one; the shop of the first floor is open without a key; the options say *Sound: on*
instead of *Mute: off*; the note beside the collection says *Locked* for what was not found yet, and the last item is gone from it when the
characters are shown; Ctrl or the right trigger, held for two and a half seconds, throws the trinkets and the card or pill on the floor around
Isaac, except the Tick; Shift and Ctrl place no bomb in the older versions, and the hint in the first room has only E; a new run there forgets
on which floor the last door to the devil room was, as in the Eternal Edition; Dead Bird, blue flies and other familiars, tears and bombs that
seek a monster, Monstro's Tooth and The High Priestess leave an Eternal Fly alone until its owner is dead, before that nothing can hurt it,
and then it is as red as an attack fly in the Eternal Edition too; Fistula and its pieces do not tremble in the first release, as in the later
ones; the music loses its high and its lowest frequencies as long as the menu of the pause is open; left of the game, if there is room beside
it, stand Isaac's speed, tears per second, damage, range and luck and how likely the door to the devil and to the angel is after the boss,
provided that he is not hurt in that fight, and what was added or taken stands beside a number in green or red while it runs to the new one;
right of the game lie the items that he has collected, with a white line around them and the name of the one under the mouse; in full screen
both have a dark ground; Dead Cat gives nine more lives, and the number beside the hearts says how often Isaac comes back, x9 with the cat and
x1 with 1up!; the last red heart may be empty as long as he has soul hearts or an eternal one, and at a blood donation machine, a devil beggar
and with the IV Bag, Blood Rights and the Razor Blade he pays with the red ones first; the map shows what was left behind in a room with up to
three symbols, and soul and eternal hearts, trinkets, red chests, beggars and each kind of machine have one of their own; the figure that
comes from three Cubes of Meat leaves a trail of blood behind; the bar of the active item has as many parts as it needs rooms, and each fight
fills one of them; and a run is saved in every door, in the pause, when the page is closed or put aside and whenever something changes, in the
middle of a fight too: hearts, coins, keys, bombs, items, charge, what lies on the floor and which poops are broken. The seed decides about
the floors, the rooms and their items, not about the fights, and `&seed=ABCD2345` in the address asks for one. As long as there is a saved
run, the main menu has *Continue* in the place of *Start*: it leads back to the last room. A fight that was not over begins again, but Isaac
has what he had, and what lay on the floor lies in the same place. A challenge goes on with the wave that was not beaten yet. The run is
forgotten when Isaac dies, with an ending, with *Delete Save* and when a challenge begins. Without the switches the game does what the SWF
does.

The page remembers the choice, and Exit Game leads back to it. An address can skip it: `?version=eternal`, `wotl` or `original`, with
`&fixBugs`, `&questionableFixes` and `&qualityOfLife` for the switches.

`npm run build` makes a static version in `dist`: 80 MB, less than 6 of them are loaded before a version starts. Drawings and sounds follow
while the game runs, another 43 to 66 MB; a server that knows ranges only has to send the rest after an interruption. It may compress the
code, the files of the game are zipped already and unzipped by the game itself. Any web server can deliver it, also from a subfolder, but
over HTTPS, because browsers may keep the gamepad from other pages. Everything in `dist/assets` may be cached for long, the names or
addresses of the files that can differ between two versions contain a hash. `index.html` should not be cached.

Controls are the original ones: WASD to move, arrows to shoot, E for a bomb, Space for an item, Q for a card or pill, P or Esc for pause. F
switches full screen in the menu and in a pause, the cursor disappears there after two seconds without a movement. The corner of the page
shows the pictures per second and the frames of the game logic.

A gamepad with the standard mapping works in the game, with the layout of *Repentance* as far as this version has the functions:

| Gamepad | Game |
| --- | --- |
| Left stick, D-pad | move, in eight directions like the keyboard; the further the stick, the faster, from half a pixel in a frame up to the full speed of the character |
| Right stick, A B X Y | shoot |
| LB / L1 | bomb |
| LT / L2 | item |
| RB / R1 | card or pill |
| RT / R2 | held: throw trinkets, card or pill away (*Quality of life*) |
| Start / Options | pause |

It follows the options of the game for swapped hands and the French keyboard.

In the menus, the pause and after death the left stick or the D-pad choose a button, which grows and turns red, A presses it and B goes back.
On the page with the characters left and right turn them, X is Random and Y the hard mode. Start begins a game there and ends the pause.
The choice disappears as soon as the mouse is used. Browsers want a click or a key for the first sound, and some of them for full screen too.

The keyboard can choose too: W, A, S and D go from button to button in every menu, in the pause and its pages the arrow keys as well, and Enter
or Space press the red one. In the main menu the arrow keys go from page to page as in the original, and as long as nothing is chosen Enter and
Space do what they did there. The arrows beside the characters and the found secrets turn red for a moment when they are used.

### Saves

The Steam version keeps its progress in a Flash shared object and in `serial.txt`. Here both are entries of the browser's `localStorage` (no
cookies): `tboi:so:/so` and `tboi:file:serial.txt`. Each version has its own, because they know other items and endings: the names of *Wrath
of the Lamb* begin with `tboi-wotl:`, those of the first release with `tboi-original:`. They belong to the browser and to the address of the
page, so another port or another browser starts from zero, and clearing the site data deletes them. As in the original, a game without a
shared object takes the progress from `serial.txt`.

## How it works

| Step | Command | Result |
| --- | --- | --- |
| Dump each SWF with [FFDec](https://github.com/jindrapetrik/jpexs-decompiler) in Docker | `npm run ffdec:versions` | `extracted/<version>/` |
| Build runtime assets | `npm run assets` | `public/assets/`: timelines, triangulated shapes, PNG, MP3. Restart the dev server afterwards |
| Convert the bytecode, needs the SWF of all versions | `npm run convert` | `src/game/<version>/*.ts` and what they share: `types.ts`, `values.ts`, `names.ts` |
| Check the converted code against the bytecode | `npm run verify` | a report for each version, must end with 0 mismatches |

- **Versions.** Each has its own generated code, so none has to ask which one it is, and `npm run verify` compares each with its own SWF. The
  names, types and repairs, the player and everything the port changes are the same for all of them (`src/versions.ts`). Shapes, pictures
  and sounds that several versions have are stored once.
- **Shapes** are triangulated once instead of being exported to SVG. The game has thousands of small vector frames, and drawing them as
  triangles with multisampling gives the same edges as Flash without rasterizing SVG at runtime. Bitmaps are PNG, sounds are the original
  MP3 data in files with the names that the game has for them. The versions have the same recordings in different quality, all of them use the
  best one: the music comes from the first release with 128 kbit/s if its SWF is there, the later ones have it with less.
- **Own drawings**, like the symbols on the map that the game does not have, are SVG files in `drawings/`, one unit is one pixel of the
  game. The dev server and the build make one small file of them, `assets/qol-assets.bin` (`tools/drawings.ts`), apart from everything that
  comes from the game.
- **Code** is generated from the bytecode and not from the `.as` files of FFDec, because the latter are wrong in several places.
  `npm run verify` runs the bytecode and the TypeScript symbolically along the same paths, which are steered towards every branch, and
  compares every side effect.
- **Names** come from a dictionary, `tools/names`, because the original calls its variables `trg2`, `xbew` or `f1`. It is applied while the
  code is generated, and `npm run verify` puts the old names back before it compares, so a new name can not change what the game does. See
  [Names](#names).
- **Types** come from the same dictionary. They are only annotations, the check removes them, and everything passes `strict`. See
  [Types](#types).
- **Mistakes of the original** stay in the code, with a note `BUG OF THE ORIGINAL` that tells the cause and the effect. All of them are
  listed in [ORIGINAL-BUGS.md](ORIGINAL-BUGS.md) with the versions that have them. Two settings in `src/settings.ts`, switches of the
  first page, repair them: `fixBugs` those that only change what is seen or heard, `questionableFixes` those that change how the game plays.
  The repaired and the original variant are side by side in the code, `npm run verify` compares the original one with the bytecode.
- **Frames.** The logic runs at the 30 frames per second of the original, the picture at the rate of the display. Between two frames of the
  logic the renderer moves everything from where the last picture had it to its new place; jumps, flashes and frame-by-frame drawings stay
  sharp. Only the picture knows about this, scripts see the same positions as in Flash. Safari draws every page at 60 pictures per second
  unless *Prefer Page Rendering Updates near 60fps* is switched off in its menu Develop > Feature Flags.
- **Drawing.** The renderer writes down what is to be drawn and compares that with the last picture. Only the areas with a difference are
  drawn again, and nothing at all if there is none, so walls, floor, menus and a pause cost nothing while they stand still. Drawings that
  are empty in such an area, like the frame around the screen, are left out. Blurred objects are kept as textures until they change. Smooth
  edges need four samples per pixel; all areas of a picture are drawn next to each other into one small target for that and copied from
  there to the canvas, which keeps the rest of the last picture. The canvas has the size of the game and not of the page. The
  `cacheAsBitmap` of Flash is ignored: only 0 to 4 % of the remaining draw calls belong to objects that ask for it.
- **Doors.** The game takes Isaac away at a door, puts him to the opposite one and lets him stand there while the rooms slide. In the picture
  he walks through the wall in that time, under the lintel of one door and out from under the other (`pass()` in `src/lead.ts`).
- **Memory.** The triangles stay packed (`src/flash/pack.ts`), but no longer zipped. Shapes are unpacked and go to the graphics card when
  they are seen for the first time, the bitmaps of a room are not larger than the screen needs and take no memory while they are empty, and
  only short or recently played effects are kept decoded, music and films in parts of 1.3 seconds.
- **Loading.** A version starts with the drawings of its films and of all letters. While these films run the rest arrives in the order of
  `src/loading.ts`: the drawings of the menu, the short music of the way into the game, the drawings of the rooms with everything that may
  be in them, the first seconds of the floor that a new run or *Continue* begins with, the drawings of the ways between the floors, the
  pictures in front of a boss and the endings, then the effects (5.1 MB) and the music. Each piece of music is a file of its own: first the
  menu, the floor, its boss and what the first floor may need already (the shop, a secret room, death), then the next floor, after that the
  devil, the arcade and the library, and the other floors last. Drawings are four groups of zipped files; those that came with the later
  versions are apart, as their effects are, the first release does not load them. Nothing is shown without its drawings: whoever is faster
  than the line sees the last picture until they are there, and waits in the dark for the first room, because it draws its floor only once.
  Nothing waits for sounds. What is playing goes first and stays 15 seconds ahead. Music and films are cut between the frames of the MP3 and
  put together to the sample, so they sound the same as the whole file. Music that is not there yet begins at its beginning when it comes,
  up to five seconds late. After that, and when a later part is missing, the clock goes on, because the game waits for the end of its music
  by the time. As long as the first room is not there, no music is chosen: the game would take the one of the menu again.
- When the game cuts to black, the last picture goes dark in a shader and the new one comes up on an eased curve in the same time.
- **Input.** Key events are queued when they happen, so the logic sees even a press that is shorter than its frame. A frame with new input
  is taken up to one frame ahead of its time and the next one stays where it was, so the average speed does not change. The *Eternal
  Edition* moves objects before it reads the keys, which costs another frame; `src/lead.ts` hides that by showing Isaac where the next frame
  will put him. `(await import("/tools/latency.ts")).measure()` in the console of the dev server measures the result.
- **Window.** The game runs with `allowscale=false` and picks its own scale for each window size and display mode. `src/flash/window.ts`
  keeps that size and shows it as large as the page allows.

## Names

| File | Content |
| --- | --- |
| `tools/names/properties.ts` | variables of the clips, by their owner: the main timeline, the room, sounds, everything else |
| `tools/names/functions.ts` | functions with their parameters and local variables, and what they do |
| `tools/names/values.ts` | numbers with a meaning (`Kind.Monstro`, `Item.D20`) and the variables that hold them |
| `tools/names/clips.ts` | what the clips in `src/game/clips.ts` are |
| `tools/names/types.ts` | types of the variables; those of the functions are in `functions.ts` |
| `tools/names/bugs.ts` | mistakes of the original: where, in which versions, why, what they lead to, and the repair or the reason why there is none |

To change a name, edit the dictionary, then `npm run convert` and `npm run verify`. Both complain about names that collide or are not used, and
the check also finds old names in the code around the generated one (`src/*.ts`, `src/flash`, the bot and the tests), which does not follow by
itself. The names are the same in all versions; a function that does something else in one of them can have another comment there (`in`).
`src/game/names.ts` tells the player how the clips are called that the movie places on its own.

A name has to be proved by the code, by a text or by a picture of the game. What has several meanings, none at all, or is a typing error of
the original keeps its old name. Many functions share the same scratch variables, whatever they need them for: `tmp1`, `aux1`, `vectorX`,
`current` (the thing whose turn it is) and `other`.

## Types

`src/game/types.ts` has one interface for each kind of clip: `Root` (the main timeline), `Room` (all of the gameplay), `Thing` (everything in a
room: Isaac, monsters, shots, pickups, doors, blocks), `Picture` (what shows a thing, and its parts), `Hud`, `Page` (menus), `SoundClip` and
`SaveData`. The types were proved twice, by following each value through the code and by looking at all clips while the bot played.

- `get x(): number; set x(value: number | boolean)` means that the game calculates with a number but puts true or false there in some places.
- Three names stand for `any`: `Scratch` is a variable with another meaning in each function, `Index` a number that `for..in` turns into text,
  and `Unset` a leftover that nothing sets.
- Any variable is undefined before it is set for the first time, as in Flash. The types tell only what it holds after that, therefore the
  generated code reads everything with `?.`.
- A `@ts-expect-error` is either a mistake of the original, then the note is above it, or it tells why the line is right (`Right: …`) or without
  an effect (`Superfluous: …`).

## Checking against the original

- http://localhost:5173/tools/progress/ adds two characters and five items to the progress of the browser and opens the game.
- http://localhost:5173/tools/oracle/ runs the original SWF in [Ruffle](https://ruffle.rs) for a side-by-side comparison,
  with `?version=wotl` or `original` an older one.
- `npm run dev` has a console for tests, opened with `~` (the key left of 1) as in Repentance; the build for players has none. The game stands
  still behind it. `help` lists the commands, Tab completes names, the arrows go through what was typed before. Names may be shortened as long as
  only one thing fits, numbers are those of the game, and each version offers only what it has:

  ```
  give brimstone            spawn gaper 3             boss duke of flies        floor necropolis 1
  take brimstone            spawn monster 10.2        room devil                curse labyrinth on
  coins 99, keys +5         spawn trinket fish head   stat damage 50            restart eve AVX2 SHG5
  hearts 3, soul 4          spawn devil beggar        stat reset                js $.enemyCount
  ```

  `god`, `doors` (nothing is locked, not even in a fight), `charge`, `kill` and `fly` are switched on and off. `killall`, `clear`, `map`, `info`,
  `speed 0.5`, `step 10`, `pause off` and `setting fixBugs on` do what they say.
- `npm run repairs` tries every repair that can be seen in the running game, without a setting, with the wrong and with the right one, in
  all versions at the same time. It needs the Docker image of `npm run browsers:build` and takes less than a minute. `ALL=1` prints the
  values of each check. In a browser it is `(await import("/tools/repairs.ts")).repairs()` in the console of
  http://test.localhost:5173/?version=eternal&nowait&paused, each `ok` has to be true. The checks themselves are in `tools/repairs`.
- `tools/bot.ts` is a smoke test for the browser console of the dev server, faster than real time and with repeatable random numbers. Open it with
  `?version=…&nowait&paused`:

  ```js
  const bot = await import("/tools/bot.ts");
  await bot.start(1);                       // from any screen to the first room
  await bot.play(5000, {god: true});        // clears rooms
  await bot.tour([1, 2, 9, 11]);            // every room of these chapters
  bot.errors;
  ```

  `await bot.parade()` shows every enemy and boss alive, hurt and dying, `await bot.things()` everything else (bombs, chests, fires, blocks,
  items), `bot.doors(8)` walks through doors and checks the pace, that Isaac stays under the lintels and that the old room is there. These
  three look at each picture of a made up display and report figures whose parts do not stay together or that are not on the way between the
  last frames of the logic. `await bot.comforts()` tries what *Quality of life* changes in the rooms, without and with it. `await
  bot.numbers()` compares the numbers beside the game with the tears that Isaac shoots and with the doors to the devil, `await bot.changes()`
  watches them change. `await bot.flies()` tells who goes after an Eternal Fly, without *Quality of life* and with it, `await bot.trembles()`
  how often the drawing of Fistula changes. `await bot.leave()` plays a bit, and `await bot.goOn()` goes on with that run after a reload and
  lets Isaac die. `await bot.leaveFight("fight")`, `"boss"` or `"challenge"` stops in the middle of a fight, `await bot.fightAgain()` goes on
  with it and wins. `await bot.waves(true)` counts the charges for each wave of a challenge. `await bot.payments(true)` pays with hearts until
  Isaac has none, `await bot.lives(true)` lets Dead Cat bring him back, `await bot.leftBehind()` looks at the map for each thing that can stay
  in a room, `await bot.charges(true)` at the bar of each active item, `await bot.trail(true)` at the blood of the meat and `await
  bot.besideTheGame()` at the panels in the window and in full screen. `await bot.typed()` types into the console and calls every boss.
  `await bot.redraw(300)` compares pictures of which only the changes were drawn with the same ones drawn from scratch.
  `bot.walk()` measures how evenly Isaac walks.
  `await bot.shake(1200, 120)` hammers the keys on a made up display of 120 Hz and checks that no object leaves its way in any picture.

  `bot.trace([[1, false], [2, true]])` plays the same game every time, here chapter 1 and the alternative chapter 2, and returns a checksum of
  everything on the screen for each room. Two versions of the code that are meant to do the same have to give the same list. It deletes the
  saves, so it runs only on http://test.localhost:5173/?version=eternal&nowait&paused (or another version) and has to be the first thing there.

  `LOOP_GUARD=1 npm run dev` turns endless loops in the game code into errors, otherwise they hang the page.
- `npm run browsers` plays the build in Chromium, Firefox and WebKit inside Docker: the first page, sound, saves, full screen, cursor, the
  bot in each version, Exit Game. Screenshots are written to `extracted/browsers`. `QUICK=1 npm run browsers` leaves out the long walks of
  the bot.

## Known differences

- Steam achievements have no effect.
- Exit Game leads back to the page with the choice of the version.
- Esc also ends the pause. In the original it asks there whether to leave the game.
- The game always starts in the window, even if the tab was closed in full screen.
- Random turns the characters around once before the fade. The original turns only as far as needed, not at all for the character in front.
  It starts a game with Isaac while nobody else is unlocked. In the original it does nothing then and blocks the arrow keys.
- The pages of the main menu glide at the rate of the display in the time the original needs. It starts with a leap and moves in 30 steps per
  second.
- The button under the mouse turns red in the menus, as the one chosen with the gamepad does.
- A gamepad can close the window about something new, unless it is in the corner: Start at once, A, B, X and Y after a moment, as they also
  shoot. The same buttons skip the intro, the screens in front of a boss and the endings.
- With two opposite keys for shooting the one pressed last counts. In the original Isaac stops shooting.
- Delete Save also clears the numbers on the pages Stats and Collection. The original shows the old ones until the menu is opened again.
- "View found secrets" shows Magdalene. The original has the last unlock in place of her until it is started again.
- "View found secrets" is grey as long as there are none. The paper of the options lets no clicks through to the main menu below it.
- The control options say that the gamepad is on instead of pointing to JoyToKey.
- Browsers leave full screen with Esc. Chrome and Edge let the game have Esc for its pause, there it has to be held to leave.
- The floor, walls and blood are bitmaps of four times the size of the room instead of the size of the window, so that they stay sharp in a
  large window. The game does the same when it runs outside of its Steam shell. On the graphics card they are as large as the screen needs.
- `_quality` is stored but does not change the rendering, it is always antialiased. Detail, Fullscreen Resolutions and
  Window Size in the options are grey for that reason and can not be changed: the page always draws in the resolution of the screen.
- Browsers do not play sound before the first click or key press. The choice of a version is one, otherwise the game waits for it.
