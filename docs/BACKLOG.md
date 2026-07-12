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
- **The "memory feels incomplete" onboarding toast fires on a flat
  13.5-second timer**, with no check against actual progress — can
  contradict the "step forward" completion cue if the player moves fast.
- **The title-screen "FRAGMENTS" wordmark clips at some viewport widths**
  (its 0.55em letter-spacing can overflow before the browser reflows the
  full word) — noticed incidentally during the keyboard-nav sprint's
  screenshots, unrelated to that sprint's own changes. Not reproduced at
  every width; needs a proper viewport sweep before scheduling a fix.
- **HUD button is labeled "Audio" but opens the full Settings panel**
  (text size, colorblind, autosave, fullscreen — not just audio).
  Mislabeled, not broken.
- **Restart confirmation dialog still says "Restart the escape room"** — a
  pre-Fragments-rename leftover, breaks the "memory/recover/fragment"
  vocabulary used everywhere else.
- **A full-screen note-reading modal doesn't suppress the ambient toast
  layer underneath it** — a toast can float visibly above a "focused
  reading" moment.

### Technical debt
- **`M2.render` is reassigned 9 times across 9 files** (and several other
  Memory 02 functions similarly), via a hand-rolled decorator pattern with
  no central hook registry. Works today; will not scale cleanly past another
  memory or two. Proposed fix: a shared `onEnter/onRender/onExit` hook-array
  contract every memory (and the Void) pushes into. Tangled up with the
  architecture-reconciliation decision above — should be solved together,
  not separately.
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

### Keyboard access not yet extended (deliberately deferred this sprint)
- **Memory 01's optional/flavor objects** (apartment-lore.js's ~35 micro-
  objects, collectibles, echo-objects) are not keyboard-activatable yet —
  only the 12 wall hotspots and the critical-path objects needed to finish
  the puzzle chain were covered. A mouse is still required to find every
  optional discovery.
- **All of Memory 02 (The Platform)** is not keyboard-navigable — its
  content is rendered dynamically per-view (`M2.render`) rather than
  living in the static DOM the way Memory 01's does, so it needs its own
  render-hook integration (same pattern used here for `renderInventory()`
  and `Void.renderPeds()`), not a static sweep. Natural follow-up once
  Memory 02 is reachable by new players (see the New Game/routing decision
  above) and/or alongside the `M2.render` monkey-patch cleanup.

### Housekeeping
- **Title-screen ambience sprint** (dust motes, light shaft, quiet wind bed,
  reused from the Void's own systems) is implemented and verified, but
  **still uncommitted** — holding per explicit instruction ("commit and
  deploy things later, not now"). Not a bug; just not yet closed out.
- **Keyboard navigation + Controls panel sprint** (this sprint) is
  implemented and verified, also **still uncommitted** for the same reason.

---

## Resolved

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
  *(Sprint: keyboard navigation + Controls panel. Not yet committed.)*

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
  *(Sprint: toast cancellation contract. Not yet committed.)*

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
  *(Sprint: Settings panel fix. Not yet committed — see Housekeeping above.)*
