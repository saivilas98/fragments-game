/* ═══════════════════════════════════════════════
   V6 — ADAPTIVE NARRATIVE & PLAYER MEMORY
   The apartment observes gently. All tracking is
   local; puzzles/saves/endings are unchanged.
   ═══════════════════════════════════════════════ */

/* ── Behavior tracker (lives inside the save) ── */
function behavior() {
  if (!state.behavior) {
    state.behavior = { first: null, counts: {}, lore: 0, nbOpens: 0, uses: 0, idleMs: 0, calSeen: false };
  }
  return state.behavior;
}

/* ── Cross-playthrough history ── */
const HISTORY_KEY = "fragments_history_v1";
const History = Object.assign(
  { plays: 0, docs: [], lastClockCode: null, lastProfile: null, secretSeen: false, loopFound: false, bestDocs: 0 },
  loadJSON(HISTORY_KEY, {})
);
function saveHistory() { localStorage.setItem(HISTORY_KEY, JSON.stringify(History)); }
function updateHistory(ms, ending, profile) {
  History.plays++;
  History.lastClockCode = state.gen.tableCode;
  History.lastProfile = profile.name;
  if (state.letterRead) History.secretSeen = true;
  state.docsRead.forEach((d) => { if (!History.docs.includes(d)) History.docs.push(d); });
  History.bestDocs = Math.max(History.bestDocs, state.docsRead.length);
  saveHistory();
}

/* ── Idle tracking ── */
let lastActivity = Date.now();
["pointerdown", "mousemove", "keydown"].forEach((ev) =>
  document.addEventListener(ev, () => { lastActivity = Date.now(); }, { passive: true }));
setInterval(() => {
  if (!state || state.escaped || document.hidden) return;
  if ($("game").classList.contains("hidden")) return;
  if (Date.now() - lastActivity > 30000) { behavior().idleMs += 5000; Events.emit("playerIdle", { idleMs: behavior().idleMs }); }
}, 5000);

/* ── The quiet narrator: personal lines, never explained ── */
const NARRATOR_LINES = [
  { id: "noticer", text: "You always notice the little things.",
    when: (b) => state.inspected.length >= 9 && b.lore >= 5 },
  { id: "eager", text: "You seem eager to leave.",
    when: () => PROGRESS_FLAGS.filter((f) => state[f]).length >= 5 && state.inspected.length <= 6 },
  { id: "returner", text: "You keep coming back here.",
    when: (b) => Object.values(b.counts).some((n) => n >= 4) },
  { id: "untouched", text: "Some memories remain untouched.",
    when: () => PROGRESS_FLAGS.filter((f) => state[f]).length >= 7 && state.docsRead.length < 4 },
  { id: "patient", text: "The apartment is patient. It has nowhere else to be.",
    when: (b) => b.idleMs > 180000 },
  { id: "careful", text: "You read everything twice. Someone here used to do that too.",
    when: (b) => b.nbOpens >= 6 },
];
let narratorSaid = {};
let narratorLastAt = 0;
function narratorCheck() {
  if (!state || state.escaped) return;
  const now = Date.now();
  if (now - narratorLastAt < 120000) return;
  const b = behavior();
  const line = NARRATOR_LINES.find((l) => !narratorSaid[l.id] && l.when(b));
  if (!line) return;
  narratorSaid[line.id] = true;
  narratorLastAt = now;
  toastLater(line.text, 4600, 1200, true,
    () => state && !state.escaped && !$("game").classList.contains("hidden"));
}

/* ── Behavior hooks on inspection ── */
const _openZoom6 = openZoom;
openZoom = function (id) {
  const revisit = state && state.inspected.includes(id);
  _openZoom6(id);
  if (!state) return;
  const b = behavior();
  if (!b.first) b.first = id;
  b.counts[id] = (b.counts[id] || 0) + 1;
  // dynamic dialogue: the bookshelf grows personal after its puzzle is done
  if (id === "zoom-bookshelf" && state.booksArranged) {
    const p = Atmosphere.currentPhase();
    $("shelf-caption").textContent = p === 2
      ? "You finally remember why the fourth book stayed wrapped. Remembering is not the same as forgiving yourself."
      : revisit ? "One of these books mattered once. It still does." : $("shelf-caption").textContent;
  }
  narratorCheck();
};
// calendar attention, for the apartment's journal
$("desk-calendar").addEventListener("click", () => { if (state) behavior().calSeen = true; });

/* ── Adaptive environment ── */
function adaptiveEnvironment() {
  if (!state) return;
  // a pristine run keeps the room kinder
  document.body.classList.toggle("pristine", state.hintsUsed === 0 && state.wrongAttempts === 0);
  // frequent hint users get one extra nudge in the world
  if (state.hintsUsed >= 3 && !state.helperStickyDone) {
    state.helperStickyDone = true;
    show($("helper-sticky"));
  }
}
$("helper-sticky").addEventListener("click", (e) => {
  e.stopPropagation();
  const flag = PROGRESS_FLAGS.find((f) => !state[f]) || "escaped";
  const hints = {
    packageOpened: "the box on the desk first", noteFound: "the book that doesn't belong",
    booksArranged: "the order the years fell", drawerUnlocked: "small key, small lock",
    usbInserted: "the laptop is hungry", paintingMoved: "behind the art",
    laptopUnlocked: "the word behind the art", safeOpened: "the laptop knows the safe",
    panelOpened: "a tool sleeps under cushions", batteryInserted: "feed the clock",
    tableUnlocked: "the time is the code", escaped: "the ornate key. the door. go.",
  };
  showNote(`A sticky note in your own patient handwriting:<br><br>
    &ldquo;when you get stuck, it's always &mdash; <b>${hints[flag]}</b>.&rdquo;`);
});

/* Weather pace: fast players pull the storm in sooner; slow players keep the calm. */
const _currentPhase = Atmosphere.currentPhase.bind(Atmosphere);
Atmosphere.currentPhase = function () {
  const done = PROGRESS_FLAGS.filter((f) => state && state[f]).length;
  if (!state || !done) return 0;
  const mins = Math.max(elapsedNow() / 60000, 0.5);
  const pace = done / mins;
  if (pace > 1.1) return done >= 6 ? 2 : done >= 3 ? 1 : 0;   // rushing: weather chases you
  if (pace < 0.35) return done >= 10 ? 2 : done >= 5 ? 1 : 0; // unhurried: the room stays calm longer
  return _currentPhase();
};

/* ── The apartment's journal (its side of the story) ── */
function renderApartmentJournal() {
  const wrap = $("apartment-journal");
  if (!state || Atmosphere.currentPhase() < 1) { hide(wrap); return; }
  const b = behavior();
  const done = PROGRESS_FLAGS.filter((f) => state[f]).length;
  const entries = [];
  if (b.first) entries.push(`The first thing they reached for was the ${b.first.replace("zoom-", "")}. That is worth knowing about a person.`);
  if (state.echoes && state.echoes.frame >= 1) entries.push("They noticed the photograph.");
  if (done >= 8 && !b.calSeen) entries.push("They ignored the calendar. Perhaps that is kinder.");
  if (done >= 8 && !state.inspected.includes("zoom-window")) entries.push("They never looked out the window. There was nothing there — but they didn't know that.");
  if (b.lore >= 6) entries.push("They touch everything gently, as if it might break. It already broke. That is why it is here.");
  if (state.hintsUsed >= 3) entries.push("They asked for help. The room approves of honesty.");
  if (state.wrongAttempts >= 5) entries.push("They keep guessing. The room does not mind. Guessing is just remembering, badly.");
  if (state.collected.length >= 6) entries.push("They are gathering the coins. Good. Those were left for exactly this kind of person.");
  if (History.plays > 0) entries.push("They have been here before. The room remembers, even when they pretend not to.");
  if (!entries.length) { hide(wrap); return; }
  show(wrap);
  $("aj-entries").innerHTML = entries.map((e) => `<p class="aj-entry">${e}</p>`).join("");
}

/* ── Personality profiles + reflective ending analysis ── */
function determineProfile(ms) {
  const b = behavior();
  const docs = state.docsRead.length;
  const fast = ms < 9 * 60000;
  const lines = [];
  let name;
  if (state.hintsUsed === 0 && state.wrongAttempts === 0) {
    name = "THE PERFECTIONIST";
    lines.push("You made no mistakes. Not one.");
    lines.push(docs >= 6 ? "And still you took the time to read what was left for you."
                         : "You solved every puzzle but overlooked several memories.");
  } else if (state.letterRead || (state.collected.length === 8 && docs >= DOC_IDS.length - 1)) {
    name = "THE CURIOUS ONE";
    lines.push("You searched for answers even when they weren't necessary.");
    lines.push("The coins, the letters, the space under the floor — none of it was required. All of it was found.");
  } else if (state.inspected.length >= ZOOM_IDS.length - 1 && b.lore >= 6) {
    name = "THE OBSERVER";
    lines.push("You looked at everything twice before touching anything once.");
    lines.push("The apartment felt seen. That does not happen often.");
  } else if (fast && docs < 4) {
    name = "THE ESCAPIST";
    lines.push("You escaped quickly.");
    lines.push("But not completely. Most of the room left with you unread.");
  } else if (state.hintsUsed >= 3 || state.wrongAttempts >= 6) {
    name = "THE IMPATIENT ONE";
    lines.push("You pushed at every lock until something gave.");
    lines.push("The room does not hold it against you. Some nights are like that.");
  } else if (state.collected.length >= 5) {
    name = "THE EXPLORER";
    lines.push("You went looking under things. Behind things. That is where this room keeps its truth.");
  } else {
    name = "THE SOLVER";
    lines.push("You treated every object as a question with exactly one answer.");
    lines.push(docs >= 5 ? "And you still stopped to read what mattered." : "The questions you didn't ask are still waiting here.");
  }
  if (b.idleMs > 240000) lines.push("Sometimes you simply stood still in the middle of it. The room liked those moments best.");
  if (History.plays > 0) lines.push("This was not your first visit. It shows — you walked like someone retracing steps.");
  return { name, lines };
}

/* ── NG+ (replay) setup ── */
function checkLoopCode(buf) {
  // NG+ hidden puzzle: last run's clock code, entered on this run's keypad
  if (History.plays < 1 || !History.lastClockCode || History.loopFound) return false;
  if (buf !== History.lastClockCode || buf === state.gen.tableCode) return false;
  History.loopFound = true;
  saveHistory();
  Sound.safe();
  showNote(`The drawer doesn't open. Instead, somewhere deep in the wall, something clicks.<br><br>
    &ldquo;You entered a time from a night that is no longer rebuilt here.<br>
    You are not remembering the room anymore.<br>
    <b>The room is remembering you.</b>&rdquo;<br><br>
    <i>A new document has been added to the Archive.</i>`);
  state.notebook.push({ t: formatTime(elapsedNow()), html: "<b>The loop</b> — I gave this room a minute from a different night. It knew it." });
  renderNotebook();
  save();
  return true;
}
function setupReplay() {
  if (History.plays < 1) return;
  document.body.classList.add("replay");
  $("title-tagline").innerHTML = "The apartment again. The envelope again.<br>Something in you already knows the way this goes.";
  show($("ngplus-sticky"));
}
$("ngplus-sticky").addEventListener("click", (e) => {
  e.stopPropagation();
  showNote(`A lavender sticky note that was not part of the reconstruction:<br><br>
    <b>&ldquo;You've been here before.&rdquo;</b><br><br>
    <i>Under it, smaller: &ldquo;The old codes still mean something. Try the last minute you remember, where minutes matter.&rdquo;</i>`);
  state.notebook.push({ t: formatTime(elapsedNow()), html: "<b>A note that shouldn't exist</b> — “The old codes still mean something.”" });
  renderNotebook();
  save();
});

/* ── Archive (persistent unlockables) ── */
const TIMELINE = [
  ["October 12th", "A preparation interview at the Mnemosyne Institute. Every object described from memory.", "frame_note"],
  ["October 14th", "The night itself. A train leaves a platform at a minute the clock still keeps.", "email"],
  ["Sessions 1–6", "Six reconstructions. Six failures at the clock.", "journal"],
  ["Session 7", "This one. Four coins hidden by the subject, for the subject.", "letter"],
  ["After", "A white room. A chair. A voice.", null],
];
function renderArchive(mode = "all") {
  // mode: "all" | "ach" (achievements only) | "mem" (story material only)
  const wantAch = mode === "all" || mode === "ach";
  const wantMem = mode === "all" || mode === "mem";
  const ach = loadJSON(ACH_KEY, []);
  const docNames = {
    envelope: "The envelope", card: "The package card", notepage: "The notebook page",
    sticky: "The sticky note", email: "draft_unsent.txt", journal: "Journal — Session 6",
    clipping: "Mnemosyne clipping", photo_echo: "Platform photograph", photo_sill: "Photograph from outside",
    letter: "The consent form", frame_note: "The appointment card",
  };
  const collected = History.docs.filter((d) => docNames[d]);
  let html = "";
  html += `<div class="arc-section"><h4>Visits</h4>
    <p>${History.plays} completed session${History.plays === 1 ? "" : "s"}.
    ${History.lastProfile ? `Last time, the room knew you as <b>${History.lastProfile}</b>.` : ""}</p></div>`;
  html += `<p class="arc-memory-head">MEMORY 01 — THE APARTMENT</p>`;
  if (wantMem) {
    html += `<div class="arc-section"><h4>Story timeline</h4><ul class="arc-timeline">` +
      TIMELINE.map(([when, what, doc]) => {
        const known = !doc || History.docs.includes(doc);
        return `<li class="${known ? "known" : ""}">${known ? `<b>${when}</b> — ${what}` : `<span class="arc-locked">${when} — undiscovered</span>`}</li>`;
      }).join("") + `</ul></div>`;
    html += `<div class="arc-section"><h4>Collected memories</h4>` +
      (collected.length
        ? `<p>${collected.map((d) => docNames[d]).join(" &middot; ")}</p>`
        : `<p class="arc-locked">No documents recovered yet.</p>`) + `</div>`;
    html += `<div class="arc-section"><h4>Hidden documents</h4>` +
      (History.secretSeen
        ? `<p class="arc-dim">Consent form, Session 7 of 7 — &ldquo;Subject understands that nothing in the room can be changed — only faced.&rdquo;</p>`
        : `<p class="arc-locked">Something waits beneath the floor. Find all eight.</p>`) +
      (History.loopFound
        ? `<p class="arc-dim">The loop — &ldquo;You entered a time from a night that is no longer rebuilt here. The room is remembering you.&rdquo;</p>`
        : History.plays > 0
          ? `<p class="arc-locked">A second document exists. The old codes still mean something.</p>` : "") + `</div>`;
  }
  if (wantAch) {
    html += `<div class="arc-section"><h4>Achievements</h4><div class="arc-chips">` +
      Object.entries(ACHIEVEMENTS).map(([id, a]) =>
        `<span class="ach-chip${ach.includes(id) ? "" : " locked"}" title="${a.desc}">${a.name}</span>`).join("") + `</div></div>`;
  }
  if (wantMem) {
    html += `<div class="arc-section"><h4>Concept sketches</h4><div class="arc-sketches">
        <div class="arc-sketch"><div class="sk-clock"></div><span>THE CLOCK</span></div>
        <div class="arc-sketch"><div class="sk-door"></div><span>THE DOOR</span></div>
        <div class="arc-sketch"><div class="sk-env"></div><span>THE ENVELOPE</span></div>
        <div class="arc-sketch"><div class="sk-chair"></div><span>THE CHAIR</span></div>
      </div></div>`;
    html += `<div class="arc-section"><h4>Developer commentary</h4>
      <p class="arc-dim">The apartment was built four walls at a time, in CSS gradients and shadows — no images, no engine.
      Every code you typed was generated the moment you chose a difficulty, and every clue was written to agree with it.
      The rain is white noise through a bandpass filter; the thunder is the same noise, slower and lower.
      The white chair was drawn last. It was always going to be a chair.</p></div>`;
  }
  $("archive-body").innerHTML = html;
}
function openArchive(mode) { renderArchive(mode); show($("archive-overlay")); Sound.page(); }
$("archive-close").addEventListener("click", () => hide($("archive-overlay")));
$("archive-overlay").addEventListener("click", (e) => { if (e.target === $("archive-overlay")) hide($("archive-overlay")); });

/* ── Wire V6 into the update loop ── */
const _atmosUpdate6 = Atmosphere.update.bind(Atmosphere);
Atmosphere.update = function () {
  _atmosUpdate6();
  adaptiveEnvironment();
  narratorCheck();
};

/* ── Boot-time V6 ── */
setupReplay();
// restore per-save adaptive bits on continue
const _applyState6 = applyStateToDOM;
applyStateToDOM = function () {
  _applyState6();
  if (state.helperStickyDone) show($("helper-sticky"));
};

