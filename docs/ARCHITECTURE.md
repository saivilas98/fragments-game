# FRAGMENTS — Architecture

A chapter-based psychological mystery built in vanilla HTML/CSS/JS.
No frameworks, no build step, no external assets: open `index.html`.

## Folder structure

```
index.html              All markup: menu screens, Memory 01 scenes, overlays
css/
  global.css            Visual identity + Memory 01 room art (walls, furniture)
  memory.css            Gameplay & narrative layers (inventory, keypads, weather,
                        flashbacks, distortion effects)
  ui.css                Platform UI (menus, memory select, archive, settings,
                        credits, dev panel)
js/
  core/                 Shared engine — reused by every memory
    engine.js           Event bus, audio synth (Sound), state/save/slots,
                        achievements, notebook, toasts/notes, progress,
                        wall navigation, zoom views, inventory
    puzzles.js          Puzzle framework (createKeypad, …)
    atmosphere.js       Audio prefs, ambience engine (rain/wind/thunder),
                        phase system, random environmental events
    narrative.js        Flashback player, memory echoes, distortion helpers
    adaptive.js         Behavior tracking, quiet narrator, personality
                        profiles, apartment journal, NG+, archive rendering
    platform.js         Fragments platform: memory registry, progression,
                        story flags, main-menu routing
  memories/
    apartment.js        MEMORY 01 — all content: collectibles, secret puzzle,
                        the 12-step chain, hints, endings, save-restore
  main.js               Bootstrap: Managers facade, loadMemory(), settings,
                        credits, save-slot UI, dev mode
docs/ARCHITECTURE.md    This file
```

Scripts are classic (non-module) and share one global scope; **load order
matters** and is declared at the bottom of `index.html`:
engine → puzzles → memory content → atmosphere → narrative → adaptive →
platform → main. Later files may wrap earlier functions (e.g. `openZoom`,
`endGame` are extended by later layers).

## Core systems (and where they live)

| System              | Location        | Entry points |
|---------------------|-----------------|--------------|
| Event bus           | engine.js       | `Events.on/emit` |
| Save / slots        | engine.js       | `save() / loadSave() / clearSave() / setSlot(n)` |
| Inventory           | engine.js       | `addItem / removeItem / useSelected` |
| Audio (synth + ambience) | engine.js / atmosphere.js | `Sound.*`, `Ambience.*`, `Prefs` |
| Notebook            | engine.js       | `note(html)`, `toggleNotebook()` |
| Achievements        | engine.js       | `award(id)`, `ACHIEVEMENTS` |
| Atmosphere phases   | atmosphere.js   | `Atmosphere.update()`, `Atmosphere.EVENTS` |
| Narrative           | engine/narrative | `memory(text)`, `flashback(scene, text)`, `readDoc(id, html)` |
| Behavior/profiles   | adaptive.js     | `behavior()`, `determineProfile()` |
| Timeline/archive    | adaptive.js     | `TIMELINE`, `renderArchive(mode)` |
| Platform            | platform.js     | `Fragments.*`, `loadMemory(name)` |

`main.js` exposes all of these under the `Managers` facade
(`Managers.Save`, `Managers.Audio`, …) — prefer that in new code.

## Story events

The engine emits these; any memory can subscribe:

```js
Events.on("puzzleSolved",      ({ solved, total }) => …);
Events.on("memoryFound",       ({ id }) => …);        // a document was read
Events.on("notebookUpdated",   ({ html }) => …);
Events.on("collectibleFound",  ({ id }) => …);
Events.on("endingReached",     ({ memory }) => …);
Events.on("environmentChange", ({ phase }) => …);     // 0 calm, 1 rain, 2 storm
Events.on("playerIdle",        ({ idleMs }) => …);
Events.on("hintUsed",          ({ total }) => …);
```

## Cross-memory story flags

Persisted in `fragments_progress_v1`:

```js
Fragments.flag("faced_the_minute");        // set by Memory 01's ending
Fragments.hasFlag("knows_it_was_chosen");  // read by any later memory
```

Memory 01 sets: `faced_the_minute`, `knows_it_was_chosen` (secret ending),
`found_all_coins`.

## How to add a new memory

1. **Register it** in `js/core/platform.js` — flip an existing placeholder
   (`m02`…) to `available: true` and give it a `launch()`.
2. **Create `js/memories/<name>.js`** modeled on `apartment.js`:
   scene markup ids, puzzle chain flags, a `freshState`-style generator for
   its randomized values, reveal functions + an `applyStateToDOM`-style
   restorer, hints, and an ending that calls `Fragments.complete("mXX")`.
3. **Add its scenes to `index.html`** (a `<section class="wall">` per view,
   `.zoom-view` per close-up) and its art to a new CSS file.
4. **Reuse the engine**: `addItem`, `note`, `readDoc`, `memory`,
   `flashback`, `createKeypad`, `Atmosphere`, `award` — no core changes
   needed. Gate content on earlier chapters with `Fragments.hasFlag()`.
5. Add the `<script>`/`<link>` tags (memory content loads after
   `puzzles.js`, before `atmosphere.js`).

## How to add a new puzzle

Use the framework in `js/core/puzzles.js`. Example keypad:

```js
createKeypad({
  keysSelector: "#my-pad button", dataAttr: "k", displayId: "my-display",
  padId: "mypad",            // expert-mode lockout bucket (or null)
  idle: "----",
  getBuf: () => state.myBuf, setBuf: (v) => { state.myBuf = v; },
  isSolved: () => state.mySolved,
  code: () => state.gen.myCode,
  format: (b) => b.padEnd(4, "-"),
  onSolve() { state.mySolved = true; /* reveal, note(), updateProgress() */ },
});
```

New puzzle *types* (sequence, placement, hidden object…) follow the same
shape: a constructor that takes data + callbacks and owns the interaction
loop. Add them to `puzzles.js`. The bookshelf sequence puzzle in
`apartment.js` is the pattern for sequence puzzles.

## How to add collectibles / documents / endings

- **Collectible**: add a DOM element + entry in the memory's `COLLECTIBLES`
  map, call `collect(id)` on click. The counter, toasts, and events are
  automatic.
- **Document**: call `readDoc(id, html)`; add the id to the memory's
  `DOC_IDS` if it should count toward the read-everything ending, and to
  `docNames` in `renderArchive` to appear in the archive.
- **Ending**: extend the memory's `determineEnding()`; it returns
  `{ id, title, extra }`. Endings are ranked by the order of checks.
- **Timeline beat**: append `[when, what, unlockingDocId]` to `TIMELINE`.

## Persistence keys

| Key                       | Contents |
|---------------------------|----------|
| `apartment_save_v2[_sN]`  | Memory 01 run state (slots 2/3 suffixed) |
| `fragments_slot`          | Active save slot |
| `fragments_progress_v1`   | Unlocked/completed memories + story flags |
| `apartment_history_v1`    | Cross-run history (plays, docs, profile, NG+) |
| `apartment_achievements_v2` | Unlocked achievements |
| `apartment_best_v2`       | Best times per difficulty |
| `apartment_audio_v1`      | Settings (audio, text size, animations, …) |

## Dev mode

`Ctrl+Shift+D` — only on localhost or with `?dev=1`. Unlock memories,
spawn items, jump to the endgame, test endings, inspect flags/state,
reset achievements, wipe data.
