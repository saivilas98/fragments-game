# Backlog

Everything noticed but deliberately not fixed in the sprint it was found, with
a one-line reason each. Reviewed at the start of every new sprint's audit.
Move an item to "Resolved" (with the sprint that fixed it) rather than
deleting it, so the history stays visible.

---

## Open

### Needs a product decision, not just a fix
- **New Game / Continue both redirect into the Void instead of behaving
  distinctly.** Fixing the routing is trivial; the actual question — should
  the Void be the *sole* entry point (and New Game/Continue folded into or
  removed), or should they resume being distinct flows — is a scope/IA call,
  not a bug fix. Needs a decision before implementation.
- **Which content architecture becomes canonical for Memory 03 onward:**
  Memory 01's static-DOM pattern, or Memory 02's data-driven render pattern.
  Flagged as a **foundational decision** — affects how every future chapter
  gets built. Should not be resolved as a side effect of an unrelated sprint.

### Bugs, not yet scheduled
*(none open right now — the five that were here are resolved, see below)*

### Technical debt
- **`M2.render` is reassigned 9 times across 9 files** (and several other
  Memory 02 functions similarly), via a hand-rolled decorator pattern with
  no central hook registry. Works today; will not scale cleanly past another
  memory or two. Proposed fix: a shared `onEnter/onRender/onExit` hook-array
  contract every memory (and the Void) pushes into. Tangled up with the
  architecture-reconciliation decision above — should be solved together,
  not separately.
- **`M2_MISSIONS` is defined once and then rewritten twice** —
  `platform7-missions.js` defines the base 3-mission list, then
  `platform7-generators.js` `.splice()`s missions 2–3 into 4 differently-
  scoped missions (adding the whole generator-restoration wing), then
  `platform7-operations.js` mutates mission 3's fields again in place.
  Found directly while playtesting: reading only `platform7-operations.js`
  gives a materially wrong picture of what the player actually needs to do.
  Same root cause as the `M2.render` entry above — would be solved by the
  same hook-registry fix.

### Content / pacing (found during a full playtest, 2026-07-12)
- **The generator-restoration wing (Memory 02, mission 2) is a large
  complexity step up with no in-fiction warning.** Getting from "emergency
  lighting on" to "main power restored" requires: finding a blueprint,
  gloves and a cable cutter to splice a damaged run, a hand-crank for a
  second generator, a fuse from a secure cage, and resetting breakers in a
  blueprint-specified order — on top of the *separate* signal/ticket/PA
  chain that follows it. The in-game Hint button makes each individual step
  solvable (verified: hint text matched actual object placement every
  time), but there's no moment that tells the player "this chapter asks
  more of you than the last one did," so the jump in scope can land as
  sudden rather than intentional. Not a bug — a pacing/onboarding question.
- **Memory 02's opening cinematic replayed on every fresh page load**
  (closing/reopening the tab, not just leaving via the Void mid-session) —
  found and fixed this sprint, see Resolved.
- **No z-index scale.** 38+ distinct values across five stylesheets, ad hoc.
  Directly caused one of the two bugs in this sprint (the Settings panel's
  z-index was never audited against the title screen's, because it never
  needed to be until the panel became reachable from there). Worth a
  documented scale before it causes a third incident.
- **`apartment_*` vs `fragments_*` localStorage key naming** — two eras
  visible in the keys themselves, pre- and post-rename. Needs a migration
  path for existing saves if unified.
- **No automated test coverage.** Would have caught the New Game routing
  bug and the Settings nesting bug automatically; this sprint's own
  verification had to be hand-written per fix.
- **Dev mode (`?dev=1`) works on the live deployed build**, not just
  localhost. Not a security issue (nothing destructive to other players),
  but worth a conscious decision before a public release push.

### Content / pacing
- **Memory 01 carries more optional density on its left wall (desk/
  bookshelf) than its back/right walls** — incremental content passes each
  reached for whatever surface had room.
- **Memory 01 is doing tutorial + emotional hook + lore-density-showcase
  all at once**, and runs long for a first chapter as a result. Worth
  revisiting once Memory 02 (paced more deliberately) ships in full.
- **Achievements, Station Tokens, and the Archive are all still
  Memory-01-scoped** — no Memory-02-specific achievements exist yet.
- **The "two seats" / "phone call" story threads** seeded in Memory 02
  (Conductor's Journal, passenger-services audio log) are the design
  bible's setup for the eventual twist, and aren't paid off yet — Memory 03
  ("Room 304") doesn't exist yet to receive them.

### Housekeeping
- Everything through "Memory 02 keyboard navigation" (in Resolved below)
  has been committed and deployed to production. **Memory 02 inventory
  icons + mobile overflow fix** (top of Resolved, most recent) is the
  only item still holding uncommitted, per standing instruction. Note:
  the "generator wing has no in-fiction warning" content item and the
  rest of Memory 02's open backlog remain deliberately untouched — recent
  M2 sprints were scoped narrowly per instruction (keyboard access, then
  inventory icons) rather than a general pass.

---

## Resolved

- **Memory 02's carried items all looked identical in the inventory bar.**
  Reported directly by the player. Root cause: the generator-wing tools
  (cable cutter, generator crank, main fuse) all reused the maintenance
  key's icon class (`st-mkey`), and the blueprint and gloves both reused
  the folded-map icon (`st-fmap`) — 6 conceptually different items
  rendering as only 2 distinct shapes. Also found the same problem on the
  two flashlights (`flashlight`/`iflash` both used `st-flash`) while
  fixing the rest. Gave each of the 6 duplicated items its own
  purpose-built CSS icon (`css/memory02.css`): a red-handled cutter, a
  cast-iron crank with a hub, a capped cylindrical fuse, a blue-lined
  rolled blueprint, a pair of rubber gloves, and a larger industrial
  flashlight distinct from the standard one. Drawn in the same technique
  already used for every other M2 icon (gradients/clip-path/pseudo-
  elements, no images). Verified visually with all 9 kit items held at
  once — each is now identifiable at a glance.

  While verifying, found and fixed a second, related bug the player also
  flagged: on narrow/mobile viewports the inventory row (9 items ≈ 680px)
  overflowed its container with no way to reach the items past the edge —
  confirmed via a real mobile-width screenshot showing items silently cut
  off. Changed `#m2-inv-slots` to scroll horizontally instead of clipping
  (`overflow-x: auto`, hidden scrollbar, `flex-shrink: 0` per slot so
  items don't get squashed), and trimmed the bar's padding and hid the
  "CARRIED" label under 480px to reclaim space in an already tight row.
  Verified: scrolling the row to its end reveals the previously-unreachable
  last item; all 9 slots remain in the DOM the whole time, nothing is
  silently dropped. Zero console errors.
  *(Sprint: Memory 02 inventory icons + mobile overflow fix. Not yet committed.)*

- **No keyboard access to Memory 02.** Deferred from the original
  keyboard-nav sprint since M2's content is rendered dynamically per-view
  (`M2.render`, reassigned 9 times across 9 files) rather than living in
  a static DOM the way Memory 01's does — a one-time sweep at boot would
  have seen nothing. Added `js/memories/platform7-keyboard.js`, using the
  same wrap-the-render-function pattern M2's own codebase already uses
  nine times over (no new integration approach introduced): wraps
  `M2.render` to sweep every in-scene object (`#m2-stage [title]` —
  confirmed via full playtest that essentially every interactive M2
  object, pickups and pure-flavor lore alike, carries a title attribute
  for its hover tooltip, making it a reliable single selector), wraps
  `M2S.panel()` to catch the lever/breaker toggles that aren't native
  `<button>`s (`.ops-lever`, `.ops-breaker` — most panel controls already
  are real buttons and needed nothing), wraps `M2F.showCarriage()` for the
  train-interior finale (`#m2-train [title]`, which renders outside the
  normal `M2.render()` path), and closes a gap in last sprint's own
  inventory-bar work — its slots were missed at the time. Verified via
  Playwright with a real keyboard-only interaction chain, not just
  attribute checks: Tab to the maintenance key, Enter to pick it up, Tab
  to the emergency cabinet, Enter to open its panel, Tab to the lever
  inside that panel, Enter to activate it — `emLight` correctly flips to
  `true`, the same effect a full mouse playthrough produces. Also
  confirmed the train-interior carriage props pick up `tabindex`
  correctly and respond to a keyboard Enter. Zero console errors. Scoped
  to keyboard access only, per instruction — the rest of Memory 02's open
  backlog (the generator-wing pacing note, the architecture/mission-splice
  debt, etc.) is untouched this sprint.
  *(Sprint: Memory 02 keyboard navigation. Committed.)*

- **Memory 01 UX/polish batch** — five small, independent fixes done
  together at the player's request for "a good smooth user experience":
  1. **HUD button labeled "Audio" opened the full Settings panel**
     (text size, colorblind, autosave, fullscreen — not just audio).
     Relabeled to "Settings" — the panel itself didn't need to change,
     just what the button honestly says it does.
  2. **Restart confirmation dialog still said "Restart the escape room"**,
     a pre-Fragments-rename leftover. Changed to "Begin this memory again
     from the start? Your progress will be lost." — matches the
     recall/memory/fragment vocabulary used everywhere else.
  3. **A full-screen note-reading modal didn't suppress the ambient toast
     layer underneath it** — toast sits at z-index 260, the note overlay
     at 80, so an ambient message could float visibly on top of a
     "focused reading" moment. Fixed at the source (`toast()` in
     `engine.js`): it now no-ops entirely while the note overlay is open,
     and opening a note clears anything already showing. One change,
     covers every call site — no per-caller changes needed.
  4. **The "memory feels incomplete" onboarding toast fired on a flat
     13.5-second timer** regardless of actual progress, which could
     contradict a real "you found something" beat for a fast player.
     Gated it on `PROGRESS_FLAGS` — it only fires now if the player
     genuinely hasn't made any progress yet. Verified: marking progress
     before the 13.5s mark now correctly suppresses the message.
  5. **The title-screen "FRAGMENTS" wordmark clipped on narrow viewports**
     — confirmed and reproduced (not just "noticed incidentally" as
     originally logged): at 414px width it overflowed the viewport by
     about 20px on each side and was cut off by both edges. Root cause:
     `clamp()`'s 2.6rem floor plus 0.55em letter-spacing on a 9-letter
     word doesn't shrink enough on mobile — letter-spacing scales with
     font-size, not viewport width. Added a `@media (max-width: 480px)`
     step-down for both. Verified clean (no overflow) at 480, 414, 375,
     and 320px — 320px is the practical floor for any real device.
  Plus one deferred item finished properly: **Memory 01's ~35 optional/
  flavor objects (`.decor-lore`) and collectibles (`.collectible`) are now
  keyboard-activatable**, along with the memory-echo photo frame and the
  two conditional sticky notes — extending the keyboard-nav sprint's
  static sweep, since all of these already exist in the DOM at boot (just
  `.hidden` until earned, which already excludes them from the tab order).
  The one genuinely dynamic exception — the "false memory" ghost coin,
  created at runtime by `narrative.js` — got a one-line `makeActivatable()`
  call at its creation site, since a static sweep can't see it. Verified:
  37 `.decor-lore` + 6 `.collectible` elements now carry `tabindex="0"`,
  and a real Tab+Enter on a lore object correctly triggers its actual toast
  text — confirms the keyboard path reaches the same handler a click does,
  not just that an attribute got added. Zero console errors across the
  whole batch.
  *(Sprint: Memory 01 UX/polish pass. Committed.)*

- **Memory 02 had no persistent inventory bar — carried items were only
  visible inside the Field Kit panel, with no way to select and apply them
  the way Memory 01's bottom bar works.** Reported directly by the player
  after finishing a full Memory 02 playthrough. Root cause wasn't a bug:
  Memory 02's puzzles already auto-detect possession (`M2M.has(id)`) the
  instant you click the correct target object — no "select item, then
  click target" step was ever required, so there was nothing to select in
  the first place. Rather than rewire the puzzle chain to require
  selection (invasive, and every one of those call sites sits inside the
  already-fragile `M2.render`/mission-splice chain — see Technical debt),
  added a new `js/memories/platform7-inventory.js` that layers a bottom
  inventory bar on top, reusing Memory 01's own `.inv-slot`/`.inv-tooltip`
  CSS for exact visual parity. Selecting an item gives the same "Selected:
  X. Click where you want to use it." feedback Memory 01 gives (via
  `M2.caption()`, matching M2's own narrative-text convention rather than
  importing M1's `toast()`), and any further click clears the selection —
  since the real effect already happens automatically via the existing
  possession check, selection is a familiar affordance layered on top, not
  a new requirement. Caught and fixed my own layout bug before shipping:
  the bar's full-width footprint would have covered `#m2-viewdots`
  (the view-navigation dots) once populated — added a `.has-inv` class
  toggle that lifts the dots clear only when there's something to carry.
  Verified via Playwright: bar stays hidden until the first pickup, appears
  and updates correctly, selection toggles and clears as designed, the
  Field Kit panel and existing puzzle-solving path both still work
  unchanged (confirmed the emergency-cabinet puzzle still resolves
  correctly with nothing pre-selected), and the view-dots no longer
  overlap. Zero console errors.
  *(Sprint: Memory 02 inventory bar. Committed.)*

- **Memory 02's opening cinematic replayed on every fresh page load**, not
  just mid-session Void round-trips — found while playtesting the full
  chapter for a separate request. Root cause: it was gated by
  `M2._introDone`, an in-memory-only flag that resets on every page load,
  instead of the save. Changed to `M2.s.introSeen`, which persists.
  Verified: first-ever launch still shows the cinematic and saves the
  flag; a fresh page load afterward (same save) no longer shows it.
  *(Sprint: Memory 02 inventory bar. Committed.)*

- **Memory 01 had no way back to the Void mid-session.** Memory 02 already
  had this — a "Leave Memory" HUD button (`#m2-exit-btn`) wired to
  `M2.leave()`, which `void.js` patches to route into the Void — but
  Memory 01 never got the equivalent; the only exits were `btn-restart`
  (destructive, clears the save) or a full browser reload. Reported
  directly by the player. Added a matching `#btn-leave` "Leave Memory"
  button to Memory 01's HUD, wired in `js/core/void.js` next to the
  existing M01/Void integration code (same file already owns this kind of
  cross-memory routing, so no new pattern introduced): saves state, silences
  any active weather ambience, resets `Atmosphere.phase` so weather
  re-applies cleanly on resume, hides `#game`, enters the Void.
  Non-destructive — Memory 01 already autosaves after nearly every action,
  same reasoning `M2.leave()` uses. Verified: entering M1, making progress,
  leaving, and confirming the Void's pedestal correctly shows "Unfinished";
  re-entering from the Void correctly hits the existing resume/continue
  flow. Zero console errors.
  *(Sprint: Leave Memory for M01. Committed.)*

- **No keyboard access to in-scene interactive objects, and no visible
  focus state anywhere.** Native `<button>` elements (menus, difficulty
  cards, keypads) were already Tab/Enter-operable via HTML semantics but
  invisible when focused (zero `:focus-visible` CSS existed in the whole
  project); everything else (`.hotspot` wall objects, zoom-view sub-objects,
  Void pedestals, inventory slots) was a plain `<div>` with a click-only
  handler. Added one global `:focus-visible` rule (brass accent ring, off
  `:focus` to avoid mouse-click outlines) and a small reusable
  `makeActivatable(el)` utility (`tabindex="0"` + Enter/Space replays the
  element's own `.click()` — idempotent, so it's safe to call on every
  re-render) in the new `js/core/keyboard-nav.js`. Applied via a one-time
  sweep to Memory 01's 12 wall hotspots and its critical-path zoom-view
  objects (everything needed to finish the puzzle chain, not the optional/
  flavor objects — see Open below), and via render-hooks (same wrap-the-
  function pattern used throughout the codebase) to `renderInventory()`
  and `Void.renderPeds()`, since both re-render their DOM on every change
  and a one-time sweep would miss anything created afterward. Also added a
  Controls reference panel (top-right, same dual-entry-point body-level
  pattern as the Settings panel: a corner button on the title screen, a
  HUD button in-game) listing every shortcut, and folded in the
  already-backlogged **Esc doesn't close the Settings panel** fix as a
  30-minute, same-theme addition (a supplementary document-level Escape
  listener that also closes Settings/Controls, layered on top of — not
  replacing — engine.js's existing overlay-specific Escape handler).
  Verified via Playwright: title-screen Tab reaches the Controls button
  and Settings, Enter opens both, Escape now closes both from any screen;
  a full keyboard-only path through Memory 01 confirmed working (arrow
  keys switch walls, Tab reaches the desk hotspot, Enter opens its
  zoom-view, Tab reaches the package inside it, Enter opens the package —
  same effect as a click, one level deep); Void pedestals confirmed
  Tab-reachable and Enter-activatable. Zero console errors across the run.
  *(Sprint: keyboard navigation + Controls panel. Committed.)*

- **Delayed `toast()` calls had no cancellation-on-navigate** — the exact
  mechanism behind the Void-message-bleeding-into-Memory-01 bug from the
  design review, and 11 other sites with the same latent flaw. Added
  `toastLater(msg, ms, delay, memoryStyle, isStillValid)` next to `toast()`
  in `engine.js`; migrated all 12 call sites, each supplying the validity
  check native to its own context (`Void.active`, `$("game")` visibility,
  `state.escaped`, or — for the one cross-cutting "new memory surfacing"
  toast that isn't tied to a specific screen — a light-touch
  `!document.hidden` tab-visibility check). No new state; every check reuses
  a flag that already existed for other reasons. Verified two ways: the
  exact original repro (enter Void, leave immediately, confirm no bleed) and
  the positive case (stay in the Void, confirm the message still appears
  normally) — confirms the fix scoped the toast correctly rather than just
  silencing it.
  *(Sprint: toast cancellation contract. Committed.)*

- **Settings panel unreachable from the main menu.** Two bugs: (1) the panel
  was nested inside `#game`, hidden until a memory session starts — moved to
  a body-level sibling, matching the Archive overlay's existing pattern; (2)
  its z-index (96) sat below the title screen's (100), so even once
  reachable it rendered behind an opaque full-screen background — raised to
  111; (3) a document-level "close panel on outside click" handler didn't
  recognize the title-screen Settings button as a legitimate opener, so the
  same click that opened the panel immediately closed it again — added
  `#menu-settings` to its exclusion list alongside the existing `#btn-mute`.
  All three fixed, verified via automated browser check from both entry
  points, zero regressions on the pre-existing in-game HUD path.
  *(Sprint: Settings panel fix. Committed.)*
