/* ═══════════════════════════════════════════════
   FRAGMENTS ENGINE — core services
   Shared by every memory. See docs/ARCHITECTURE.md.
   ═══════════════════════════════════════════════ */

/* ── Story event system: memories subscribe, core emits ──
   Events: puzzleSolved, memoryFound, notebookUpdated,
   collectibleFound, endingReached, environmentChange,
   playerIdle, hintUsed. */
const Events = {
  handlers: {},
  on(ev, fn) { (this.handlers[ev] = this.handlers[ev] || []).push(fn); return fn; },
  off(ev, fn) { this.handlers[ev] = (this.handlers[ev] || []).filter((f) => f !== fn); },
  emit(ev, data) {
    (this.handlers[ev] || []).forEach((f) => { try { f(data); } catch (e) { console.error(ev, e); } });
  },
};

/* ═══════════════════════════════════════════════
   THE APARTMENT — game logic (V2)
   Vanilla JS. State machine + inventory + puzzles
   + difficulty, randomization, achievements,
   notebook, save/continue, endings, stats.
   ═══════════════════════════════════════════════ */

"use strict";

/* ───────── Helpers ───────── */
const $ = (id) => document.getElementById(id);
const show = (el) => el.classList.remove("hidden");
const hide = (el) => el.classList.add("hidden");

/* One-time localStorage key migration: pre-Fragments-rename keys were
   named "apartment_*"; everything since has used "fragments_*". Copies
   each old key's value to its new name (only if the new name isn't
   already occupied, so it never overwrites a newer save) and leaves the
   old key in place rather than deleting it — a returning player's data
   is never at risk even if this runs twice or something reads an old
   key elsewhere unexpectedly. Must run before anything below reads its
   own key for the first time — this file loads first, and every other
   file's own *_KEY constant is one of the "new" names on the right.
   Save-slot variants (only SAVE_KEY has these) are migrated too. */
(function migrateApartmentKeys() {
  const pairs = [
    ["apartment_audio_v1", "fragments_audio_v1"],
    ["apartment_history_v1", "fragments_history_v1"],
    ["apartment_achievements_v2", "fragments_achievements_v2"],
    ["apartment_best_v2", "fragments_best_v2"],
    ["apartment_save_v2", "fragments_m01_v2"],
    ["apartment_save_v2_s2", "fragments_m01_v2_s2"],
    ["apartment_save_v2_s3", "fragments_m01_v2_s3"],
  ];
  pairs.forEach(([oldKey, newKey]) => {
    const oldVal = localStorage.getItem(oldKey);
    if (oldVal !== null && localStorage.getItem(newKey) === null) {
      localStorage.setItem(newKey, oldVal);
    }
  });
})();

const SAVE_KEY = "fragments_m01_v2";
// Save slots: slot 1 uses the base key so pre-slot saves keep working.
let activeSlot = parseInt(localStorage.getItem("fragments_slot") || "1", 10) || 1;
const saveKey = () => (activeSlot === 1 ? SAVE_KEY : SAVE_KEY + "_s" + activeSlot);
function setSlot(n) {
  activeSlot = n;
  localStorage.setItem("fragments_slot", String(n));
}
const ACH_KEY = "fragments_achievements_v2";
const BEST_KEY = "fragments_best_v2";

/* ───────── Sound (WebAudio, no files) ───────── */
const Sound = {
  ctx: null,
  muted: false,
  ensure() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === "suspended") this.ctx.resume();
  },
  tone(f0, f1, dur, type = "sine", vol = 0.15, delay = 0) {
    if (Prefs.sfxMute) return;
    vol *= Prefs.sfx;
    if (vol <= 0) return;
    this.ensure();
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  },
  click()   { this.tone(1200, 900, 0.06, "square", 0.05); },
  pickup()  { this.tone(520, 880, 0.18, "sine", 0.14); this.tone(880, 1320, 0.2, "sine", 0.1, 0.1); },
  drawer()  { this.tone(180, 90, 0.3, "triangle", 0.12); },
  keypad()  { this.tone(700, 700, 0.07, "square", 0.06); },
  error()   { this.tone(240, 140, 0.25, "sawtooth", 0.08); },
  unlock()  { this.tone(660, 990, 0.15, "sine", 0.14); this.tone(990, 1480, 0.25, "sine", 0.12, 0.12); },
  safe()    { this.tone(140, 70, 0.4, "triangle", 0.16); this.tone(500, 1000, 0.35, "sine", 0.1, 0.3); },
  door()    { this.tone(100, 55, 0.8, "triangle", 0.18); this.tone(440, 880, 0.6, "sine", 0.1, 0.5); },
  page()    { this.tone(2000, 800, 0.12, "triangle", 0.04); },
  tick()    { this.tone(1500, 1400, 0.03, "square", 0.05); },
  fanfare() { this.tone(660, 660, 0.12, "sine", 0.12); this.tone(880, 880, 0.12, "sine", 0.12, 0.13);
              this.tone(1100, 1320, 0.3, "sine", 0.12, 0.26); },
};

/* ═══════════ PUZZLE GENERATION ═══════════
   Every value derives from one generation pass so
   clues can never disagree with their answers.  */
const PASSWORDS = ["VELVET", "MARBLE", "EMBER", "COBALT", "ORCHID", "SAFFRON", "INDIGO", "AMBER", "ONYX", "JUNIPER"];
const rnd = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const randDigits = (n) => Array.from({ length: n }, () => rnd(10)).join("");

function generatePuzzles() {
  const hour = 10 + rnd(3);          // 10–12 so the clock code is always 4 digits
  const minute = 10 + rnd(50);       // 10–59
  return {
    bookOrder: shuffle(["green", "blue", "red", "gold"]),
    password: PASSWORDS[rnd(PASSWORDS.length)],
    safeCode: randDigits(4),
    clockHour: hour,
    clockMinute: minute,
    tableCode: String(hour) + String(minute).padStart(2, "0"),
    secretCode: randDigits(4),       // spread across the four hidden coins
  };
}

// Human-readable book clue built from the generated order.
const COLOR_WORD = { green: "Green", blue: "Blue", red: "Crimson", gold: "Gold" };
function bookClueHTML(order) {
  const [a, b, c, d] = order.map((k) => COLOR_WORD[k]);
  return `&ldquo;Four birthdays. Four books. Put them back the way the years fell:<br><br>
    <b>${a} began the story.</b><br>
    <b>${b} followed close behind.</b><br>
    <b>${c} stood third in line.</b><br>
    <b>${d} was the last one given.</b>&rdquo;<br><br>
    <i>Beneath, smaller: &ldquo;You never opened the last one.&rdquo;</i>`;
}
const fmtCode = (code, sep = " · ") => code.split("").join(sep);
const fmtClock = (g) => g.clockHour + ":" + String(g.clockMinute).padStart(2, "0");

/* ═══════════ STATE ═══════════ */
const PROGRESS_FLAGS = [
  "packageOpened", "noteFound", "booksArranged", "drawerUnlocked",
  "paintingMoved", "usbInserted", "laptopUnlocked", "safeOpened",
  "panelOpened", "batteryInserted", "tableUnlocked", "escaped",
];
const ZOOM_IDS = ["zoom-door", "zoom-painting", "zoom-desk", "zoom-laptop", "zoom-bookshelf",
  "zoom-sofa", "zoom-table", "zoom-window", "zoom-clock", "zoom-safe", "zoom-plant",
  "zoom-package", "zoom-floorboard"];
const DOC_IDS = ["envelope", "card", "notepage", "sticky", "email", "journal", "clipping", "photo_echo", "photo_sill"];
const COLLECTIBLES = {
  coin1:      { el: null,           name: "Old coin (I)" },
  coin2:      { el: "col-coin2",    name: "Old coin (II)" },
  coin3:      { el: "col-coin3",    name: "Old coin (III)" },
  coin4:      { el: "col-coin4",    name: "Old coin (IV)" },
  photo_echo: { el: null,           name: "Faded photograph" },
  photo_sill: { el: "col-photo2",   name: "Window photograph" },
  clipping:   { el: "col-clipping", name: "Newspaper clipping" },
  journal:    { el: "col-journal",  name: "Journal page" },
};

let state;
function freshState(difficulty) {
  return {
    version: 2,
    difficulty,                    // "easy" | "normal" | "expert"
    gen: generatePuzzles(),
    wall: 0,
    // core puzzle flags (12 progress steps)
    packageOpened: false, noteFound: false, booksArranged: false, drawerUnlocked: false,
    paintingMoved: false, usbInserted: false, laptopUnlocked: false, safeOpened: false,
    panelOpened: false, batteryInserted: false, tableUnlocked: false, escaped: false,
    screwdriverFound: false,
    // secret puzzle
    boardPried: false, secretSolved: false, letterRead: false,
    inventory: [],
    // meta / stats
    inspected: [],                 // zoom ids visited
    docsRead: [],                  // documents read
    collected: [],                 // collectible ids
    notebook: [],                  // { t: "mm:ss", html }
    hintsUsed: 0,
    wrongAttempts: 0,
    attempts: { safe: 5, table: 5, board: 5, laptop: 5 },   // expert only
    locks: {},                     // keypad id -> unlock timestamp
    sessionAch: [],                // achievements earned this run
    hintStage: -1, hintLevel: 0,
    bookSeq: [], keypadBuf: "", safeBuf: "", boardBuf: "",
    elapsed: 0,                    // saved play time in ms
  };
}
let startTime = null, timerId = null;
const elapsedNow = () => state.elapsed + (startTime ? Date.now() - startTime : 0);
const isEasy = () => state.difficulty === "easy";
const isExpert = () => state.difficulty === "expert";

/* ═══════════ SAVE / LOAD ═══════════ */
function save() {
  if (!state || state.escaped) return;
  if (typeof Prefs !== "undefined" && Prefs.autosave === false) return;
  state.elapsed = elapsedNow();
  if (startTime) startTime = Date.now();
  try { localStorage.setItem(saveKey(), JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
}
function loadSave() {
  try {
    const raw = localStorage.getItem(saveKey());
    if (!raw) return null;
    const s = JSON.parse(raw);
    return s && s.version === 2 && !s.escaped ? s : null;
  } catch (e) { return null; }
}
const clearSave = () => localStorage.removeItem(saveKey());
const loadJSON = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
};

/* ═══════════ ACHIEVEMENTS ═══════════ */
const ACHIEVEMENTS = {
  escape_artist: { name: "Escape Artist", desc: "Escape in under 8 minutes" },
  detective:     { name: "Detective", desc: "Inspect every interactive object" },
  master_solver: { name: "Master Solver", desc: "Escape without using hints" },
  perfectionist: { name: "Perfectionist", desc: "Never enter an incorrect code" },
  curious_mind:  { name: "Curious Mind", desc: "Read every document and note" },
};
function award(id) {
  if (state.sessionAch.includes(id)) return;
  state.sessionAch.push(id);
  const all = loadJSON(ACH_KEY, []);
  if (!all.includes(id)) {
    all.push(id);
    localStorage.setItem(ACH_KEY, JSON.stringify(all));
  }
  $("achievement-name").textContent = ACHIEVEMENTS[id].name;
  show($("achievement-toast"));
  Sound.fanfare();
  setTimeout(() => hide($("achievement-toast")), 3200);
  // Secret discovery: inspecting everything surfaces a hidden memory
  if (id === "detective" && !state.escaped) {
    setTimeout(() => {
      flashback("fb-white",
        "A white room. A chair. A patient voice: “Describe the apartment again. Every object. Take your time.”");
      note("<b>A hidden memory</b> — someone asked me to describe this apartment, object by object. That is how they built it.");
    }, 3600);
  }
  save();
}
function checkLiveAchievements() {
  if (state.inspected.length === ZOOM_IDS.length) award("detective");
  if (DOC_IDS.every((d) => state.docsRead.includes(d))) award("curious_mind");
}

/* ═══════════ NOTEBOOK ═══════════ */
function note(html) {
  state.notebook.push({ t: formatTime(elapsedNow()), html });
  renderNotebook();
  Events.emit("notebookUpdated", { html });
  save();
}
function renderNotebook() {
  const box = $("notebook-entries");
  if (!state.notebook.length) {
    box.innerHTML = '<p class="nb-empty">Nothing recorded yet. Clues you discover will appear here automatically.</p>';
    return;
  }
  box.innerHTML = state.notebook
    .map((e) => `<div class="nb-entry"><span class="nb-time">${e.t}</span>${e.html}</div>`)
    .join("");
}
function toggleNotebook(force) {
  const ov = $("notebook-overlay");
  const open = force !== undefined ? force : ov.classList.contains("hidden");
  if (open) {
    renderNotebook();
    renderApartmentJournal();
    show(ov);
    Sound.page();
    if (state) {
      behavior().nbOpens++;
      // a returning visitor's notebook falls open at the last page
      if (History.plays > 0) $("notebook-scroll").scrollTop = $("notebook-scroll").scrollHeight;
    }
  } else hide(ov);
}
$("btn-notebook").addEventListener("click", () => toggleNotebook());
$("notebook-close").addEventListener("click", () => toggleNotebook(false));
$("notebook-overlay").addEventListener("click", (e) => { if (e.target === $("notebook-overlay")) toggleNotebook(false); });

/* ───────── Toast + notes ───────── */
let toastTimer = null;
function toast(msg, ms = 2600, memoryStyle) {
  // don't float an ambient message over a focused reading moment — the
  // note overlay is meant to be undivided attention, and toast (z-index
  // 260) sits visually above it (z-index 80) so it would otherwise show
  const noteOpen = $("note-overlay") && !$("note-overlay").classList.contains("hidden");
  if (noteOpen) return;
  const t = $("toast");
  t.textContent = msg;
  t.classList.toggle("memory", !!memoryStyle);
  if (memoryStyle && state) behavior().lore++;
  show(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => hide(t), ms);
}
// A toast scheduled to fire later, only if it's still relevant when it does.
// isStillValid is a zero-arg function reading whatever state already marks
// "the screen that asked for this is still showing" (e.g. Void.active,
// M2.active, $("game") not hidden) — no new state, just an explicit check
// against state that already exists for other reasons. Without one, fires
// unconditionally (same as a bare setTimeout(() => toast(...), delay)).
function toastLater(msg, ms, delay, memoryStyle, isStillValid) {
  setTimeout(() => {
    if (isStillValid && !isStillValid()) return;
    toast(msg, ms, memoryStyle);
  }, delay);
}
// A memory fragment: the story reward for solving a puzzle.
// Shown as a quiet line, then kept in the notebook under MEMORY.
function memory(text) {
  setTimeout(() => {
    toast(text, 5200, true);
    Sound.page();
  }, 900);
  state.notebook.push({ t: formatTime(elapsedNow()), html: `<b>MEMORY</b> — <i>${text}</i>` });
  renderNotebook();
  save();
}
function showNote(html) {
  $("note-paper").innerHTML = html;
  show($("note-overlay"));
  hide($("toast"));   // clear anything already floating before it can linger on top
  Sound.page();
}
$("note-overlay").addEventListener("click", () => hide($("note-overlay")));
function readDoc(id, html) {
  if (!state.docsRead.includes(id)) { state.docsRead.push(id); Events.emit("memoryFound", { id }); }
  showNote(html);
  checkLiveAchievements();
  save();
}

/* ───────── Wrong-code handling (shake + expert lockouts) ───────── */
function registerWrong(pad) {
  state.wrongAttempts++;
  Sound.error();
  $("game").classList.add("shake");
  setTimeout(() => $("game").classList.remove("shake"), 450);
  if (isExpert() && pad) {
    state.attempts[pad] = Math.max(0, state.attempts[pad] - 1);
    if (state.attempts[pad] === 0) {
      state.locks[pad] = Date.now() + 30000;
      state.attempts[pad] = 5;
      toast("Too many failed attempts. This lock is jammed for 30 seconds.");
    } else {
      toast(`Incorrect. ${state.attempts[pad]} attempt${state.attempts[pad] === 1 ? "" : "s"} remaining.`);
    }
  }
  save();
}
function padLocked(pad) {
  if (!isExpert()) return false;
  if ((state.locks[pad] || 0) > Date.now()) {
    const s = Math.ceil((state.locks[pad] - Date.now()) / 1000);
    toast(`The lock is jammed. Try again in ${s}s.`);
    Sound.error();
    return true;
  }
  return false;
}

/* ───────── Progress + timer + guide pulse ───────── */
function updateProgress() {
  const done = PROGRESS_FLAGS.filter((f) => state[f]).length;
  $("progress-fill").style.width = (done / PROGRESS_FLAGS.length) * 100 + "%";
  Events.emit("puzzleSolved", { solved: done, total: PROGRESS_FLAGS.length });
  $("progress-label").textContent = `${done} / ${PROGRESS_FLAGS.length}`;
  updateGuide();
  updateCollectibleCount();
  Atmosphere.update();
  save();
}
function updateCollectibleCount() {
  $("collectible-count").innerHTML = `<b>${state.collected.length}</b> / 8 FOUND`;
}
function startTimer() {
  startTime = Date.now();
  if (isEasy()) { hide($("timer")); return; }
  show($("timer"));
  $("timer").textContent = formatTime(elapsedNow());
  timerId = setInterval(() => { $("timer").textContent = formatTime(elapsedNow()); }, 1000);
}
function formatTime(ms) {
  const s = Math.floor(ms / 1000);
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

// Easy mode: gently pulse the wall object tied to the current puzzle.
const GUIDE_TARGETS = {
  packageOpened: "obj-desk", noteFound: "obj-bookshelf", booksArranged: "obj-bookshelf",
  drawerUnlocked: "obj-desk", usbInserted: "obj-desk", paintingMoved: "obj-painting",
  laptopUnlocked: "obj-desk", safeOpened: "obj-safe", panelOpened: "obj-sofa",
  batteryInserted: "obj-clock", tableUnlocked: "obj-table", escaped: "obj-door",
};
function updateGuide() {
  document.querySelectorAll(".pulse-guide").forEach((el) => el.classList.remove("pulse-guide"));
  if (!isEasy()) return;
  const flag = PROGRESS_FLAGS.find((f) => !state[f]);
  // For "open the clock panel" the player first needs the screwdriver from the sofa.
  const target = flag === "panelOpened" && state.inventory.includes("screwdriver")
    ? "obj-clock" : GUIDE_TARGETS[flag];
  if (target) $(target).classList.add("pulse-guide");
}

/* ───────── Walls / navigation ───────── */
const WALLS = ["front", "left", "right", "back"];
const WALL_NAMES = ["FRONT WALL", "LEFT WALL", "RIGHT WALL", "BACK WALL"];
function showWall(idx, dir) {
  const current = document.querySelector(".wall:not(.hidden)");
  const next = $("wall-" + WALLS[idx]);
  if (current === next) { $("wall-name").textContent = WALL_NAMES[idx]; return; }
  if (current) {
    current.classList.add(dir === 1 ? "leaving-left" : "leaving-right");
    setTimeout(() => {
      current.classList.add("hidden");
      current.classList.remove("leaving-left", "leaving-right");
    }, 280);
  }
  setTimeout(() => {
    next.classList.remove("hidden");
    $("wall-name").textContent = WALL_NAMES[idx];
  }, current ? 220 : 0);
  state.wall = idx;
  Sound.click();
}
$("nav-left").addEventListener("click", () => showWall((state.wall + 3) % 4, -1));
$("nav-right").addEventListener("click", () => showWall((state.wall + 1) % 4, 1));

/* ───────── HUD overflow ("More" dropdown) ─────────
   Narrow-viewport fix: Memory 01's and Memory 02's HUDs both overflow a
   phone-width bar (confirmed on real mobile testing), so their less-
   critical buttons live in a .hud-secondary wrapper that CSS collapses
   into a dropdown under a "More" button below 480px. One delegated
   listener handles both — Memory 02's HUD doesn't exist until M2.build()
   runs, so anything queried up front would miss it; delegation doesn't
   care when the button was created. */
document.addEventListener("click", (e) => {
  const moreBtn = e.target.closest(".hud-more-btn");
  if (moreBtn) {
    e.stopPropagation();
    const hr = moreBtn.closest(".hud-right");
    if (hr) hr.classList.toggle("more-open");
    return;
  }
  document.querySelectorAll(".hud-right.more-open").forEach((hr) => {
    if (!hr.contains(e.target)) hr.classList.remove("more-open");
  });
});

/* ───────── Keyboard shortcuts ───────── */
document.addEventListener("keydown", (e) => {
  if ($("game").classList.contains("hidden")) return;
  if (e.target.tagName === "INPUT") return;
  const key = e.key.toLowerCase();
  if (e.key === "Escape") {
    if (!$("notebook-overlay").classList.contains("hidden")) return toggleNotebook(false);
    if (!$("note-overlay").classList.contains("hidden")) return hide($("note-overlay"));
    if (!$("zoom-layer").classList.contains("hidden")) return closeZoom();
    return;
  }
  if (key === "n") return toggleNotebook();
  if (key === "i") { $("inventory").classList.toggle("hidden"); return; }
  if ($("zoom-layer").classList.contains("hidden")) {
    if (e.key === "ArrowLeft") showWall((state.wall + 3) % 4, -1);
    if (e.key === "ArrowRight") showWall((state.wall + 1) % 4, 1);
  }
});

/* ───────── Zoom views ───────── */
let currentZoom = null;
function openZoom(id) {
  document.querySelectorAll(".zoom-view").forEach(hide);
  show($("zoom-layer"));
  show($(id));
  currentZoom = id;
  if (id === "zoom-laptop") laptopWake();
  if (!state.inspected.includes(id)) {
    state.inspected.push(id);
    checkLiveAchievements();
    save();
  }
  Sound.click();
}
function closeZoom() {
  const layer = $("zoom-layer");
  if (layer.classList.contains("closing")) return;
  layer.classList.add("closing");
  setTimeout(() => {
    layer.classList.remove("closing");
    hide(layer);
  }, 210);
  currentZoom = null;
}
$("zoom-back").addEventListener("click", closeZoom);
document.querySelectorAll(".hotspot[data-zoom]").forEach((h) => {
  h.addEventListener("click", () => openZoom(h.dataset.zoom));
});

/* ───────── Inventory ───────── */
const ITEMS = {
  brasskey:    { name: "Small brass key", cls: "item-brasskey" },
  screwdriver: { name: "Screwdriver",     cls: "item-screwdriver" },
  usb:         { name: "USB drive",       cls: "item-usb" },
  battery:     { name: "Battery",         cls: "item-battery" },
  sticky:      { name: "Sticky note",     cls: "item-sticky" },
  notepage:    { name: "Notebook page",   cls: "item-note" },
  masterkey:   { name: "Master key",      cls: "item-masterkey" },
};
let selectedItem = null;
function addItem(id) {
  if (state.inventory.includes(id)) return;
  state.inventory.push(id);
  renderInventory();
  Sound.pickup();
  toast(ITEMS[id].name + " added to inventory");
  updateGuide();
  save();
}
function removeItem(id) {
  state.inventory = state.inventory.filter((i) => i !== id);
  if (selectedItem === id) selectedItem = null;
  renderInventory();
  save();
}
function renderInventory() {
  const slots = $("inv-slots");
  slots.innerHTML = "";
  state.inventory.forEach((id) => {
    const slot = document.createElement("div");
    slot.className = "inv-slot" + (selectedItem === id ? " selected" : "");
    slot.innerHTML = `<div class="${ITEMS[id].cls}"></div><span class="inv-tooltip">${ITEMS[id].name}</span>`;
    slot.addEventListener("click", () => onInventoryClick(id));
    slots.appendChild(slot);
  });
}
function onInventoryClick(id) {
  if (id === "notepage") return readDoc("notepage", bookClueHTML(state.gen.bookOrder));
  if (id === "sticky") {
    return readDoc("sticky", `Hasty handwriting on a yellow sticky note:<br><br>
      &ldquo;The password is the word you never said out loud.<br>
      I hid it where you hid everything.<br><b>Behind the art.</b>&rdquo;`);
  }
  selectedItem = selectedItem === id ? null : id;
  renderInventory();
  if (selectedItem) toast("Selected: " + ITEMS[id].name + ". Click where you want to use it.");
  Sound.click();
}
function useSelected(id) {
  if (selectedItem !== id) return false;
  selectedItem = null;
  renderInventory();
  if (state) behavior().uses++;
  return true;
}

