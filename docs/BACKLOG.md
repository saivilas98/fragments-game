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
*(none open right now)*

### Technical debt
- **`M2.render` is reassigned 9 times across 9 files** (and several other
  Memory 02 functions similarly), via a hand-rolled decorator pattern with
  no central hook registry. Works today; will not scale cleanly past another
  memory or two. Proposed fix: a shared `onEnter/onRender/onExit` hook-array
  contract every memory (and the Void) pushes into. Tangled up with the
  architecture-reconciliation decision above — should be solved together,
  not separately.
- **`M2.render`-style reassignment is still a hand-rolled decorator with
  no central registry** — the Memory 02 redesign (2026-07-13, see Resolved)
  removed the worst instance of this pattern's fallout (`M2_MISSIONS` no
  longer gets rewritten twice by two other files — it's now defined once,
  in `platform7-missions.js`, and owns the whole task list), but the
  underlying `const _prev = M2.render.bind(M2); M2.render = function...`
  wrapping chain is still how every file hooks in. Still tangled up with
  the architecture-reconciliation decision above.

### Content / pacing (found during a full playtest, 2026-07-12)
- **Memory 02's opening cinematic replayed on every fresh page load**
  (closing/reopening the tab, not just leaving via the Void mid-session) —
  found and fixed this sprint, see Resolved.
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
- Everything through "mobile overlap fix" (toast, hint panel,
  controls-strip, captions) has been committed and deployed to
  production. **The Memory 02 redesign and the breakpoint range
  correction** (top of Resolved, most recent) are still holding
  uncommitted, per standing instruction.

---

## Resolved

- **Memory 02 visual & object design overhaul, 2026-07-20 (same day,
  follows the 3-mission pass).** Playtesting brief: no story or puzzle
  changes — make every important object communicate what it is, that
  it's interactive, and why it matters, with believable materials.
  Implemented as one clearly-marked override layer at the end of
  `css/memory02.css` (same "sprint layer" pattern the file already
  uses) so no base rules were rewritten in place:
  - **Mission objects**: the master clock console gained a large analog
    dial with stopped hands that visibly start once wound; the platform
    gate mechanism gained a hazard-striped cap, a GATE label plate
    (turns green when released) and a physical lever slot; the
    emergency cabinet gained brushed-steel grain, hazard chevrons and a
    backplated red handle; the maintenance key now glints periodically
    so the eye finds it by the bin.
  - **Furniture/props**: benches read as worn wood slats; the vending
    machine gained a lit glass front with shelf rows; ticket machines
    gained keypads and card slots (screens glow once powered); lockers
    gained louvre vents and number plates; the round station clocks
    gained minute-tick faces (hands stay at 22:17 — story); departure
    boards gained an amber DEPARTURES header and row rules; the waiting
    train gained door seams, a roofline highlight and under-carriage
    wheels; luggage gained straps and wheels; the emergency phone reads
    as a red SOS cabinet with a receiver; route-map posters gained
    schematic lines with interchange dots.
  - **Subtle motion**: CCTV record-LED breathes once powered, console
    LEDs blink, a drip falls into the drip pool on a loop, the key
    glints — all on shared keyframes, nothing exaggerated.
  - **Affordance**: interactive (`.m2-lore`) objects now lift 2px on
    hover on top of the existing amber drop-shadow.
  - One real placement bug surfaced by the screenshot pass: the vending
    machine and the emergency cabinet occupied the same spot in the
    Waiting Hall (cabinet drawn on top since the redesign moved it
    there); vending relocated left so both read clearly.
  Verified: full-area screenshot sweep dark + fully-lit, the complete
  3-mission Playwright regression re-run end-to-end (door/gate gating,
  clock cascade, boarding, Room 304, completion), mobile spot pass —
  zero console errors.

- **Memory 02 second simplification pass: 5 tasks → 3 missions + lighting
  lift, 2026-07-20.** New playtesting brief: cut complexity another 50%,
  brighten the too-dark station, make every mission understandable in
  seconds. Changes:
  - **3 missions now: Restore Power → Restore Time → Reach Platform 7.**
    The separate "restart announcements" and "activate platform lighting"
    switch-hunts are gone as tasks; winding the one master clock (Mission
    2) now restores everything time-flavored at once — departure boards,
    digital clocks, the announcement system, platform lighting — one
    interaction, one big station-wide payoff, with the Last Announcement
    beat riding in ~11s behind it and the queued-22:17 story beat ~23s
    after that. Mission 3 is journal + gate, then the yellow line.
  - The PA console prop reverts to pure lore; the gate now wants exactly
    "power and a working clock"; the Conductor's Office door unlocks on
    the same pair. `M2M.missionSeen` is re-baselined at load so saves
    from the 5-task shape keep their completion fanfares aligned.
  - **Lighting lift**: the global dark overlay dropped (0.18→0.10 base,
    proportionally at other phases and decay tiers), yellow platform
    safety line brighter + glowing, amber signs glow once powered, and
    the emergency cabinet is now explicitly labeled ("⚡ EMERGENCY") with
    a bright red handle so it reads as *the thing to open* at a glance.
  - Status panel simplified to match: POWER / MASTER CLOCK / BOARDS ·
    ANNOUNCEMENTS · LIGHTS / PLATFORM GATE / TRAIN SERVICE.
  Verified: full Playwright playthrough of the 3-mission path (door and
  gate correctly refuse before the clock; all flags cascade from the
  clock; journal → gate → yellow line → boarding → Room 304 → completion
  screen showing "Missions completed 3/3"), map panel checked in fresh
  and all-done states, mobile spot pass — zero console errors.

- **Memory 02 follow-up: last-task confusion + visual overlap bugs,
  2026-07-13 (same day as the redesign above).** Direct player feedback
  after the redesign shipped: couldn't find "the last quest, train
  service," and the platform/train/gate/door looked visually broken —
  overlapping unevenly, a bench visible through what should've been solid.
  Root causes, found by loading the game and actually looking rather than
  reading code:
  - The map's STATION STATUS list included "TRAIN SERVICE" as a 6th row
    alongside the 5 real tasks, with no task behind it — once all 5 were
    done it just sat there red/"Suspended" forever, reading as a stuck
    objective. Fixed: the RECOVERY panel, the Hint button, and the
    fanfare caption after the 5th task now all explicitly say to walk to
    the yellow line; the status row goes amber ("Awaiting departure — go
    to the yellow line") instead of staying red.
  - The platform gate mechanism (task 5) reused the `.st-gate` CSS class
    — a big barred silhouette that actually belongs to the tunnel's own
    visual — instead of a small dedicated prop, so it rendered giant
    semi-transparent vertical bars across half of Platform 7, with the
    bench and other props visibly showing through the gaps. New
    `.st-gatebox` class added; gate mechanism now a small control box.
  - `.st-traindoor`'s CSS box (`bottom:0; height:62%`) didn't match
    `.st-train`'s own box (`bottom:18%; height:42%`), so the door's
    hitbox — and its seam line — hung down through the platform floor
    instead of sitting on the train body. Realigned to match.
  - The platform-lighting switch (task 4) sat directly on top of the
    train silhouette's own footprint. Moved to a clear wall position.
  - A "STATION OPERATIONS →" sign referencing the deleted generator wing
    was still dressed onto Platform 7 — a dead-looking exit to nowhere.
    Removed, and the case-note text that name-dropped it rewritten.
  - Platform 7 had two literal duplicate departure boards (the intended
    "far" one, plus a second "main" one revealed at higher decay stages)
    showing identical text in different spots. Removed the redundant one.
  - Pre-existing (not part of the redesign, but caught by the same
    sweep): Platform 1 had two overlapping departure boards (one in its
    own base definition, one redundant `FAR_BOARD`); Platform 2's board
    sat directly on top of its own "PLATFORM 2" sign; the Waiting Hall's
    board collided with a full-width decorative frieze band, hiding half
    its text. All repositioned/removed.
  - Mobile-only: Platform 7's three bottom exit buttons (Platform 2 /
    Conductor's Office / Station Office) overlapped illegibly at phone
    width, and the fixed-pixel platform roundel graphic swallowed the
    "PLATFORM 7" sign next to it — both scale fine on desktop but a
    390px-wide screen doesn't leave room. Added scoped `max-width:480px`
    rules (matching this file's existing pattern for exactly this kind
    of fix) shrinking both.
  Verified via a full Playwright playthrough of the critical path plus a
  targeted screenshot sweep of every M2 area, at both desktop and phone
  width, zero console errors throughout.

- **Memory 02 ("Platform 7") was too complex too early — full redesign,
  2026-07-13.** Playtesting feedback: players got lost in interlocking
  puzzle logic (a 5-area generator-restoration wing gated behind a
  blueprint → cable-splice → hand-crank → fuse-cage → ordered-lever chain,
  plus a separate ticket/signal mission chain) and some dropped off before
  finishing. Redesigned around 5 clear, independently-rewarding tasks
  (restore power, restart announcements, repair the clock, light the
  platform, unlock the gate), each with its own 3-tier plain-language hint
  ladder, a clear opening objective ("The station is fading. Bring it back
  to life before it disappears."), and an atmosphere-only decay timer
  (flicker/static/cracks — never blocks or fails). Deleted the entire
  generator wing (`platform7-generators.js`) and the maintenance tunnel;
  cut 17 areas down to 11. Story, atmosphere, and the strong ending beats
  (train-heard cinematic, 4-carriage boarding sequence, Room 304 reveal)
  preserved verbatim — only the *visual* train-arrival beat (headlights,
  doors opening) was cut, replaced with a fade-to-black that flows straight
  into boarding. Full Playwright playthrough of the new critical path
  (desktop + mobile) confirmed zero console errors end-to-end. One real
  bug surfaced only by that playthrough, not by code review: `js/core/
  onboarding.js`'s map-log builder (`obLog02`) still referenced the old
  `s.ops.pa` / `s.mainPower` fields the redesign removed, throwing on every
  map open — outside the `platform7*.js` glob the rest of the sweep
  covered, so it was missed by grep-based verification alone and only
  caught by actually opening the map in a browser.

- **The previous mobile overlap fix didn't actually cover most of the
  affected width range.** Reported directly by the player ("things are
  still overlapping in portrait mode") after that sprint deployed. First
  checked whether the fix was even live on production (it was — this
  wasn't a caching issue), then ran a width sweep against the live site
  from 320px to 1440px rather than guessing at another fix. Root cause:
  the previous fix scoped every media query to `max-width: 480px`, on
  the assumption that "phone" was the whole problem. It wasn't. `#toast`
  scales its width with the viewport (`80vw`), so it stays wide enough
  to reach `#hint-panel`'s corner position far past phone sizes — the
  sweep found that specific collision persists all the way to *1200px*
  (every tablet, every small-to-mid laptop window) and only resolves on
  its own at 1280px, a common real laptop resolution. `#controls-strip`
  shares that band with `#toast`, so it had the identical gap.
  `#m2-caption`'s collision with exit signs turned out to have a
  *different* range (persists to 768px, clears by 1024px, since exit-
  sign position is percentage-based and translates to more absolute
  pixels as the viewport grows) — checked separately rather than
  assumed to match, and sized to what was actually found. Re-verified
  the entire 320px–1440px range afterward (not just the specific widths
  that were broken) and confirmed zero overlaps anywhere, plus confirmed
  desktop's computed values are byte-identical above the new breakpoints
  (`hint-panel` still exactly `76px` / `300px` at 1440px). Also checked
  the other fixes from the two earlier mobile sprints (Void pedestal
  scroll, both HUDs' "More" dropdown, both inventory bars' overflow
  scroll) against this same wide range — none of them had the same gap,
  so none needed changing.
  *(Sprint: mobile overlap fix, breakpoint range correction. Not yet
  committed.)*

- **Elements overlapping and spoiling the experience on a phone** —
  reported directly by the player after the earlier mobile-playability
  fix. That sprint fixed the *structural* blockers (the Void, both HUDs);
  this one is about content-level overlap, found via a proper phone
  review (375×667, both memories, several walls/zoom views/panels) done
  *before* any changes, with a checklist shown to the player first as
  requested. Root cause was consistent across every instance: message
  and panel elements (`#toast`, `#hint-panel`, the one-time
  `#controls-strip` tip, Memory 02's `#m2-caption`) all use a fixed
  pixel offset from an edge, sized for a spacious desktop screen — on a
  short phone screen those offsets land mid-screen instead of in a clear
  margin, directly on top of whatever else is there. Five confirmed,
  fixed:
  1. `#toast` and `#hint-panel` shared the same `top: 76px` band and
     were both nearly full-width on mobile — a toast could cover the
     hint text it interrupted. Toast also overlapped `.btn-back` inside
     zoom views for the same reason.
  2. `#controls-strip` (the one-time "← → Look Around / Click Inspect"
     tip) at `bottom: 96px` overlapped a zoom view's caption text, the
     bottom inventory row, and the notebook panel — three different
     things depending on what happened to be open while it was still
     fading. Moved under the HUD instead.
  3. Memory 01's own inventory bar had no overflow handling — with 3+
     items held, the Notebook button (pinned right via `margin-left:
     auto`) got clipped off-screen entirely. Same `overflow-x: auto` +
     `min-width: 0` fix already proven on Memory 02's inventory bar,
     applied here too — a gap from that earlier sprint, closed now.
  4. Memory 02's `#m2-caption` overlapped its own area's exit-sign
     buttons. Moving it to the top (mirroring the controls-strip fix)
     first seemed right but surfaced a *different* collision — a few
     areas (Ticket Hall's "Way Out"/"Platforms" reveal signs) place
     exit signs near the top instead. Sampled every exit-sign position
     across the whole codebase before settling on a fix: ~80% cluster
     at a consistent `bottom: 8-9%`, so staying bottom-anchored with
     real clearance above that band was the better trade — right for
     the large majority of areas, and `pointer-events: none` means even
     a rare remaining edge case is never a functional blocker, only an
     occasional visual one.
  5. Found while verifying fix #2: repositioning the controls-strip put
     it in the *same* band as the newly-repositioned toast, so an early
     item pickup (very plausible in the strip's first ~8 seconds) would
     collide the two fixes with each other. Caught by re-testing the
     exact scenario that produced it, not assumed fixed — separated
     toast, controls-strip, and hint-panel into three distinct bands
     with real gaps between them, in that priority order (toast is most
     common and time-sensitive, hint-panel least likely to coexist with
     the other two).
  Verified via real Playwright screenshots and computed bounding-box
  overlap checks (not just "no longer visually touching" by eye) for
  every fix, including the two cases that needed a second pass after
  the first attempt didn't fully hold up. Desktop confirmed pixel-
  identical throughout — hint-panel and controls-strip render at their
  original coordinates when actually triggered at 1440px. Zero console
  errors across the whole verification pass.
  *(Sprint: mobile overlap fix. Not yet committed.)*

- **Three standing technical-debt items closed in one pass** (the
  player asked to clear the backlog; these three were the ones safely
  actionable without a product/architecture decision):
  1. **Memory 02's HUD area label wrapped to two lines on narrow
     viewports** ("STATION ENTRANCE" → two lines). Same fix as the title
     wordmark and the Void pedestal row before it: letter-spacing doesn't
     shrink with viewport width the way font-size does, so it needs its
     own narrow-viewport step-down. Added one for `#m2-area` below 480px.
  2. **No documented z-index scale** — 38+ ad hoc values across five
     stylesheets, which directly caused a real bug earlier (the Settings
     panel's z-index was never checked against the title screen's,
     because nothing had ever needed it to be). Added a documented scale
     as a comment block in `css/global.css`, describing the tiers that
     already exist in practice (in-scene chrome, screen/hub roots +
     corner panels, full overlays, cross-cutting overlays, dev tooling).
     Deliberately did **not** renumber any of the 38+ existing values to
     match — that would touch every stylesheet for no player-visible
     benefit and risk new regressions for its own sake. This is a
     reference for where *new* UI should slot in.
  3. **`apartment_*` vs `fragments_*` localStorage key naming** — two
     eras of the same 5 keys, needing "a migration path for existing
     saves if unified" per the original backlog note. All 5 usages
     already went through named constants (`SAVE_KEY`, `PREFS_KEY`,
     `HISTORY_KEY`, `ACH_KEY`, `BEST_KEY`), never inline string literals,
     which made this safe: renamed each constant's string value to the
     `fragments_*` convention (`fragments_m01_v2` mirrors the existing
     `fragments_m02_v1` naming), and added a one-time boot migration
     (`js/core/engine.js`, runs before anything reads its own key for the
     first time) that copies each old key's value to its new name —
     including the two save-slot variants — without deleting the
     originals, so a returning player's data is never at risk even if
     the migration runs twice. Verified by seeding realistic old-style
     data (audio prefs, history, achievements, best times, an in-progress
     save with `version: 2`) before load and confirming: all 5 migrate
     correctly, the *running app* actually reads the migrated values
     (not just that the keys exist — checked `Prefs`, `History`, and
     `loadSave()` directly), old keys are left untouched, a second reload
     doesn't reclobber anything, and a completely fresh player never gets
     any `apartment_*` keys written at all. Zero console errors across a
     full Memory 01 boot-and-reload smoke test afterward.
  *(Sprint: backlog cleanup — HUD wrap, z-index scale, key migration.
  Not yet committed.)*

- **The game was very likely unplayable on a phone from a blank save.**
  Found via a real mobile-viewport audit (390×844, touch input), not
  speculation. Two compounding, confirmed problems: (1) the Void's 4
  pedestals sit in a fixed 584px-wide centered row — on any viewport
  narrower than that, pedestal 1 (**The Apartment**, the only memory a
  new player can reach) rendered entirely off-screen, with no scroll or
  swipe able to reach it (`body` has `overflow: hidden`); (2) since
  New Game, Continue, and Memory Select *all* route through the Void
  (`void.js`), there was no alternate path around it. Separately, both
  memories' HUDs overflowed a phone-width bar — Memory 01's 5 buttons
  (762px) left only "Hint" reachable, Memory 02's 4 (499px) left only
  "Field Kit" and "Hint" reachable — meaning even after starting a
  memory, Settings/Restart/Controls/Leave Memory (M01) and Map/Leave
  Memory (M02) were all unreachable by tap.

  Fixed both. The Void's pedestal row becomes an edge-to-edge horizontal
  scroller with scroll-snap below 620px (`css/void.css`) — same row, same
  pedestals, just swipeable, and its default scroll position already
  shows pedestal 1 first, so a new player sees Memory 01 without needing
  to know to scroll. Both HUDs' non-critical buttons now live in a
  `.hud-secondary` wrapper that collapses into a "More" dropdown below
  480px (`css/global.css` + one delegated click listener in `engine.js`,
  shared across both memories rather than duplicated) — `display:
  contents` makes the wrapper invisible to desktop layout, so nothing
  changes there. Verified: pedestal 1 is tappable and actually launches
  Memory 01; every previously-unreachable HUD button is now reachable
  through its dropdown and functions correctly (confirmed Leave Memory
  specifically, since it's the way back out of a memory); desktop at
  1440px is pixel-identical to before (More button hidden, all buttons
  inline, Void row still centered/fixed). Zero console errors.
  *(Sprint: mobile playability fix. Not yet committed.)*

- **The generator-restoration wing (Memory 02, mission 2) was a large
  complexity step up with no in-fiction warning.** Getting from "emergency
  lighting on" to "main power restored" needs a blueprint, gloves and a
  cable cutter to splice a damaged cable run, a hand-crank for a second
  generator, a fuse from a secure cage, and resetting breakers in a
  blueprint-specified order — before the *separate* signal/ticket/PA
  chain that follows it. Added one caption, timed to land right after the
  existing mission-transition beats (`M2M.check()` in
  `platform7-missions.js`, fires once, gated on `done.id === "m1"` so it
  never repeats or fires for other transitions): framed as one more found
  note in the maintenance worker's voice the Hint system already
  established ("— M., maintenance"), not a UI tutorial popup — keeps the
  game's own onboarding philosophy (teach through in-fiction observation,
  never quest markers) intact while still giving the player a heads-up
  that this one runs deeper. Verified the exact fire timing and text via
  an instrumented caption log, since the lever's own 4-second pre-delay
  before `M2M.check()` runs meant my first pass at testing this looked
  like a failure before I accounted for it. Zero console errors.
  *(Sprint: Memory 02 generator-wing pacing note. Not yet committed.)*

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
