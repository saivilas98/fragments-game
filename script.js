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
const SAVE_KEY = "apartment_save_v2";
const ACH_KEY = "apartment_achievements_v2";
const BEST_KEY = "apartment_best_v2";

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
  state.elapsed = elapsedNow();
  if (startTime) startTime = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return s && s.version === 2 && !s.escaped ? s : null;
  } catch (e) { return null; }
}
const clearSave = () => localStorage.removeItem(SAVE_KEY);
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
  const t = $("toast");
  t.textContent = msg;
  t.classList.toggle("memory", !!memoryStyle);
  if (memoryStyle && state) behavior().lore++;
  show(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => hide(t), ms);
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
  Sound.page();
}
$("note-overlay").addEventListener("click", () => hide($("note-overlay")));
function readDoc(id, html) {
  if (!state.docsRead.includes(id)) state.docsRead.push(id);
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

/* ═══════════ COLLECTIBLES ═══════════ */
// Coins carry the digits of the floorboard code, in numbered order.
const COIN_INDEX = { coin1: 0, coin2: 1, coin3: 2, coin4: 3 };
const ROMAN = ["I", "II", "III", "IV"];
function collect(id, silent) {
  if (state.collected.includes(id)) return;
  state.collected.push(id);
  const conf = COLLECTIBLES[id];
  if (conf.el) hide($(conf.el));
  if (silent) return;
  Sound.pickup();
  toast(`Collectible found: ${conf.name} (${state.collected.length}/8)`);
  if (id in COIN_INDEX) {
    const i = COIN_INDEX[id];
    const digit = state.gen.secretCode[i];
    readDoc("coin_" + id, `A heavy old coin. One face is stamped <b>${ROMAN[i]}</b>,
      the other a single digit: <b>${digit}</b>.`);
    note(`<b>Coin ${ROMAN[i]}</b> — stamped with the digit <b>${digit}</b>.`);
  }
  if (state.collected.length === 8) {
    note("<b>All eight collectibles found.</b> The four coins spell a four-digit sequence — I've seen a tiny dial under the rug on the right wall…");
    toast("All 8 collectibles found. The coins must mean something…", 4000);
  }
  updateCollectibleCount();
  save();
}

// Collectible pickups
$("col-photo2").addEventListener("click", () => {
  collect("photo_sill");
  readDoc("photo_sill", `A photograph of this exact room &mdash; but taken from outside the window.<br><br>
    There is no outside. There is only fog.<br><br>
    <i>On the back, printed small: RECONSTRUCTION 7 OF 7 — APPROVED.</i>`);
});
$("col-clipping").addEventListener("click", () => {
  collect("clipping");
  readDoc("clipping", `A newspaper clipping, carefully trimmed:<br><br>
    &ldquo;MNEMOSYNE INSTITUTE OPENS RECALL WING &mdash; 'We rebuild the rooms
    where lives turned,' says its director. 'The subject walks back in.
    What they do next is up to them.'&rdquo;`);
});
$("col-journal").addEventListener("click", () => {
  collect("journal");
  readDoc("journal", `A journal page in handwriting you know too well:<br><br>
    &ldquo;Session 6 failed. I keep flinching before the clock. The staff say most people stop at six.<br>
    I've asked for a seventh. I've hidden four coins in the reconstruction &mdash;
    if the version of me who wakes up there finds all of them,
    then that version is paying attention. That version deserves the truth under the floor.&rdquo;`);
});
$("col-coin2").addEventListener("click", () => collect("coin2"));
$("col-coin3").addEventListener("click", () => collect("coin3"));
$("col-coin4").addEventListener("click", () => collect("coin4"));

// Front rug hides coin I
$("obj-rug-front").addEventListener("click", () => {
  if (state.collected.includes("coin1")) {
    toast("Nothing else under the rug but clean floorboards.");
    Sound.click();
    return;
  }
  collect("coin1");
});

// ECHO book hides a photograph
$("echo-book").addEventListener("click", () => {
  if (state.collected.includes("photo_echo")) {
    toast("ECHO. Its pages are all blank now.");
    Sound.page();
    return;
  }
  collect("photo_echo");
  readDoc("photo_echo", `Tucked in &ldquo;ECHO&rdquo;: a faded photograph of two people
    on a train platform, laughing at something outside the frame.<br><br>
    One face has been scratched out.<br>
    You recognize the hand that did the scratching. It was yours.`);
});

// Plant pot: first click inspects, digging reveals coin II
$("plant-pot").addEventListener("click", () => {
  if (state.collected.includes("coin2")) {
    toast("Just soil and roots now.");
    Sound.click();
    return;
  }
  show($("col-coin2"));
  $("plant-caption").textContent = "You brush the soil aside. Something round and metallic glints beneath.";
  Sound.drawer();
});

/* ═══════════ SECRET PUZZLE: floorboard ═══════════ */
document.querySelector("#floorboard .board-lines").addEventListener("click", () => {
  state.boardPried = true;
  $("floorboard").classList.add("pried");
  show($("board-dial"));
  $("floorboard-caption").textContent =
    "The board lifts away. Beneath: a four-digit dial, older than everything else in this room.";
  Sound.drawer();
  save();
});
document.querySelectorAll("#board-dial .keypad-grid button").forEach((b) => {
  b.addEventListener("click", () => {
    if (state.secretSolved || padLocked("board")) return;
    Sound.keypad();
    const k = b.dataset.b;
    if (k === "C") state.boardBuf = "";
    else if (k === "E") {
      if (state.boardBuf === state.gen.secretCode) {
        state.secretSolved = true;
        Sound.safe();
        $("board-display").textContent = "OPEN";
        hide($("board-dial"));
        show($("board-letter"));
        $("floorboard-caption").textContent = "The dial clicks four times. A sealed letter rises from the cavity.";
        save();
        return;
      }
      registerWrong("board");
      state.boardBuf = "";
      $("board-display").textContent = "ERR";
      setTimeout(() => { if (!state.secretSolved) $("board-display").textContent = "----"; }, 800);
      return;
    } else if (state.boardBuf.length < 4) state.boardBuf += k;
    $("board-display").textContent = state.boardBuf.padEnd(4, "-");
  });
});
$("board-letter").addEventListener("click", () => {
  state.letterRead = true;
  readDoc("letter", `A consent form, signed in your handwriting:<br><br>
    <b>MNEMOSYNE INSTITUTE — VOLUNTARY RECALL, SESSION 7 OF 7</b><br><br>
    &ldquo;Subject requests full reconstruction of the apartment as it stood
    the night of the departure. Subject understands that nothing in the room
    can be changed &mdash; only faced.<br><br>
    Reason given, in the subject's own words:
    <i>I wanted one final chance.</i>&rdquo;<br><br>
    You signed this. You chose to wake up here.`);
  note("<b>The consent form</b> — Session 7 of 7. I signed it. I chose this room.");
  memory("No one locked you in. You asked for the door to be locked.");
  save();
});

/* ═══════════ CORE PUZZLES ═══════════
   Each step has a reveal function usable both by
   its click handler and by save-restore.        */

/* ── 1. Package: intro card ── */
function revealPackage() {
  $("package-box").classList.add("opened");
  show($("package-card"));
  if (!state.collected.includes("journal")) show($("col-journal"));
  $("package-caption").textContent = "A single card rests inside. Something else is tucked beneath it.";
}
$("package-box").addEventListener("click", (e) => {
  if (e.target.closest("#col-journal")) return;
  if (!state.packageOpened) {
    state.packageOpened = true;
    revealPackage();
    Sound.drawer();
    if (!state.docsRead.includes("card")) {
      readDoc("card", `The card inside the package:<br><br>
        &ldquo;Everything in this room, you put here. Everything you need, you already know.<br><br>
        Start with the story that doesn't belong. You shelved it yourself, once.&rdquo;`);
    }
    note("<b>The package</b> — “Start with the story that doesn't belong. You shelved it yourself, once.”");
    memory("Someone used to tease you about that shelf. About the one book you never read.");
    updateProgress();
  } else if (!state.docsRead.includes("card")) {
    readDoc("card", `&ldquo;Everything in this room, you put here. Everything you need, you already know.<br><br>
      Start with the story that doesn't belong. You shelved it yourself, once.&rdquo;`);
  }
});
$("desk-package").addEventListener("click", (e) => { e.stopPropagation(); openZoom("zoom-package"); });
$("desk-laptop-link").addEventListener("click", (e) => { e.stopPropagation(); openZoom("zoom-laptop"); });

/* ── 2. Loose book: the order note ── */
function revealNoteFound() {
  const book = $("loose-book");
  book.classList.add("read");
  book.removeAttribute("title");
  $("shelf-caption").textContent = "The colored books on the top shelf look like they want an order.";
}
$("loose-book").addEventListener("click", () => {
  if (!state.noteFound) {
    state.noteFound = true;
    revealNoteFound();
    addItem("notepage");
    readDoc("notepage", `A torn notebook page slips out of &ldquo;NOTES&rdquo;:<br><br>` + bookClueHTML(state.gen.bookOrder));
    note(`<b>Book order</b> — ` + state.gen.bookOrder.map((k) => COLOR_WORD[k]).join(" &rarr; "));
    updateProgress();
  } else {
    readDoc("notepage", bookClueHTML(state.gen.bookOrder));
  }
});

/* ── 3. Bookshelf order ── */
function revealBooksArranged(withKey) {
  document.querySelectorAll("#puzzle-books .big-book").forEach((x) => x.classList.add("pressed"));
  if (withKey) show($("shelf-key"));
  $("shelf-caption").textContent = "A click behind the shelf — a small brass key drops onto the lower shelf.";
}
document.querySelectorAll("#puzzle-books .big-book").forEach((b) => {
  b.addEventListener("click", () => {
    if (state.booksArranged) return;
    if (!state.noteFound) {
      toast("These books feel loose, but you don't know the right order yet.");
      Sound.click();
      return;
    }
    Sound.tick();
    b.classList.add("pressed");
    state.bookSeq.push(b.dataset.color);
    for (let i = 0; i < state.bookSeq.length; i++) {
      if (state.bookSeq[i] !== state.gen.bookOrder[i]) {
        registerWrong(null);
        toast("The books settle back. That order felt wrong.");
        state.bookSeq = [];
        setTimeout(() => document.querySelectorAll("#puzzle-books .big-book")
          .forEach((x) => x.classList.remove("pressed")), 400);
        return;
      }
    }
    if (state.bookSeq.length === 4) {
      state.booksArranged = true;
      Sound.unlock();
      revealBooksArranged(true);
      note("<b>Bookshelf solved</b> — a small brass key was hidden behind the books.");
      memory("Four birthdays in a row, the same wrapping paper. The fourth book still smells new.");
      updateProgress();
    }
  });
});
$("shelf-key").addEventListener("click", () => { hide($("shelf-key")); addItem("brasskey"); });

/* ── 4. Desk drawer ── */
function revealDrawerOpen() {
  const drawer = $("desk-drawer");
  drawer.classList.add("open");
  drawer.removeAttribute("title");
  show(drawer.querySelector(".zv-drawer-contents"));
  if (state.usbInserted || state.inventory.includes("usb")) hide($("drawer-usb"));
  if (state.inventory.includes("sticky")) hide($("drawer-sticky"));
  $("desk-caption").textContent = "The drawer slides open. A USB drive and a sticky note sit inside.";
}
$("desk-drawer").addEventListener("click", () => {
  if (state.drawerUnlocked) return;
  if (useSelected("brasskey")) {
    state.drawerUnlocked = true;
    removeItem("brasskey");
    revealDrawerOpen();
    Sound.drawer();
    note("<b>Desk drawer opened</b> — it held a USB drive and a sticky note.");
    memory("You kept this drawer locked for years. Not to protect what was inside. To avoid it.");
    updateProgress();
  } else {
    Sound.error();
    toast(pickLine("drawerLocked"));
  }
});
$("drawer-usb").addEventListener("click", (e) => { e.stopPropagation(); hide(e.target); addItem("usb"); });
$("drawer-sticky").addEventListener("click", (e) => {
  e.stopPropagation(); hide(e.target); addItem("sticky");
  note("<b>Sticky note</b> — “The word you never said out loud. Behind the art.”");
});

/* ── 5. Painting → password ── */
function revealPaintingMoved() {
  $("painting-swing").classList.add("swung");
  $("painting-secret").textContent = state.gen.password;
  show($("painting-secret"));
  if (!state.collected.includes("coin3")) show($("col-coin3"));
  $("painting-caption").innerHTML =
    `Painted on the wall behind the frame, in careful brushwork: <b>${state.gen.password}</b>. ` +
    `The word you never said out loud.` +
    (state.collected.includes("coin3") ? "" : " Something small rests on the frame's ledge.");
}
$("painting-swing").addEventListener("click", () => {
  const p = $("painting-swing");
  if (!p.classList.contains("swung")) {
    Sound.drawer();
    if (!state.paintingMoved) {
      state.paintingMoved = true;
      revealPaintingMoved();
      note(`<b>Password found</b> — behind the painting: <b>${state.gen.password}</b>.`);
      memory("She painted this the last winter. You stopped asking what it meant. She stopped telling you.");
      updateProgress();
    } else {
      revealPaintingMoved();
    }
  } else {
    p.classList.remove("swung");
  }
});

/* ── 6–7. Laptop ── */
function refreshLaptop() {
  hide($("laptop-msg")); hide($("laptop-login")); hide($("laptop-files"));
  if (state.laptopUnlocked) {
    $("laptop-combo").textContent = "SAFE: " + fmtCode(state.gen.safeCode);
    show($("laptop-files"));
    $("laptop-caption").textContent = "The safe combination glows on screen: " + fmtCode(state.gen.safeCode, " ") + ".";
  } else if (state.usbInserted) {
    $("usb-port").classList.add("filled");
    show($("laptop-login"));
    $("laptop-caption").textContent = "The drive boots — but it wants a password.";
  } else {
    show($("laptop-msg"));
    $("laptop-caption").textContent = "The laptop is on, but has nothing to boot from.";
  }
}
$("usb-port").addEventListener("click", () => {
  if (state.usbInserted) return;
  if (useSelected("usb")) {
    state.usbInserted = true;
    removeItem("usb");
    Sound.unlock();
    refreshLaptop();
    note("<b>USB inserted</b> — the laptop boots to a password prompt.");
    updateProgress();
    setTimeout(() => $("pw-input").focus(), 300);
  } else {
    Sound.error();
    toast("An empty USB port. You'd need a drive to boot from.");
  }
});
$("laptop-screen").addEventListener("click", () => {
  if (!state.usbInserted) toast("A blinking message: NO BOOT DEVICE FOUND. There's a USB port on the side.");
});
function tryPassword() {
  if (padLocked("laptop")) return;
  const val = $("pw-input").value.trim().toUpperCase();
  if (val === state.gen.password) {
    state.laptopUnlocked = true;
    Sound.unlock();
    refreshLaptop();
    note(`<b>Safe combination</b> — the laptop file says: <b>${fmtCode(state.gen.safeCode, " ")}</b>.`);
    updateProgress();
  } else {
    registerWrong("laptop");
    show($("pw-error"));
    setTimeout(() => hide($("pw-error")), 1200);
  }
}
$("pw-submit").addEventListener("click", tryPassword);
$("pw-input").addEventListener("keydown", (e) => { if (e.key === "Enter") tryPassword(); });
$("laptop-draft").addEventListener("click", () => {
  const first = !state.docsRead.includes("email");
  readDoc("email", `<b>draft_unsent.txt</b> — never sent:<br><br>
    &ldquo;I know it's late. I know the train leaves tonight.<br>
    If I'm not on the platform, it isn't because I didn't&mdash;&rdquo;<br><br>
    <i>The draft ends mid-sentence. It was never finished, never sent.</i>`);
  if (first) note("<b>The unsent draft</b> — “the train leaves tonight.” It ends mid-sentence.");
});

/* ── 8. Safe ── */
function revealSafeOpen() {
  $("safe-display").textContent = "OPEN";
  $("safe-door").classList.add("open");
  show($("safe-inside"));
  if (state.batteryInserted || state.inventory.includes("battery")) hide($("safe-battery"));
  if (state.collected.includes("coin4")) hide($("col-coin4"));
  $("safe-caption").textContent = "The door swings wide. A battery — and an old coin — sit inside.";
}
document.querySelectorAll(".safe-keys button").forEach((b) => {
  b.addEventListener("click", () => {
    if (state.safeOpened || padLocked("safe")) return;
    Sound.keypad();
    const k = b.dataset.s;
    if (k === "C") state.safeBuf = "";
    else if (k === "E") {
      if (state.safeBuf === state.gen.safeCode) {
        state.safeOpened = true;
        Sound.safe();
        revealSafeOpen();
        note("<b>Safe opened</b> — inside: a battery and an old coin.");
        memory("You didn't lock things away to keep them safe. You locked them away to stop looking at them.");
        updateProgress();
        return;
      }
      registerWrong("safe");
      state.safeBuf = "";
      $("safe-display").textContent = "ERR";
      setTimeout(() => { if (!state.safeOpened) $("safe-display").textContent = "- - - -"; }, 800);
      return;
    } else if (state.safeBuf.length < 4) state.safeBuf += k;
    $("safe-display").textContent = state.safeBuf.padEnd(4, "-").split("").join(" ");
  });
});
$("safe-battery").addEventListener("click", () => { hide($("safe-battery")); addItem("battery"); });

/* ── Sofa cushions: screwdriver + clipping ── */
document.querySelectorAll(".zv-cushion").forEach((c, i) => {
  c.addEventListener("click", () => {
    c.classList.toggle("lifted");
    Sound.drawer();
    if (i === 1 && !state.screwdriverFound) {
      state.screwdriverFound = true;
      show($("sofa-screwdriver"));
      $("sofa-caption").textContent = "Something was wedged under the middle cushion — a screwdriver.";
      save();
    }
    if (i === 2 && !state.collected.includes("clipping")) show($("col-clipping"));
  });
});
$("sofa-screwdriver").addEventListener("click", () => { hide($("sofa-screwdriver")); addItem("screwdriver"); });

/* ── 9–10. Clock ── */
function revealPanelOpen() {
  const panel = $("clock-panel");
  panel.classList.add("open");
  panel.title = "Battery slot";
  show($("battery-slot"));
  $("clock-caption").textContent = "The panel comes off. Inside: an empty battery slot.";
}
function clockAngles() {
  const g = state.gen;
  return {
    hour: (g.clockHour % 12) * 30 + g.clockMinute * 0.5,
    minute: g.clockMinute * 6,
  };
}
function revealClockPowered(animate) {
  const panel = $("clock-panel");
  panel.classList.add("open");
  panel.removeAttribute("title");
  show($("battery-slot"));
  $("battery-slot").innerHTML = '<div class="item-battery"></div>';
  $("zv-clock-face").classList.add("powered");
  const a = clockAngles();
  const setHands = () => {
    $("clock-hour").style.transform = `rotate(${a.hour}deg)`;
    $("clock-minute").style.transform = `rotate(${a.minute}deg)`;
    document.querySelector("#wall-back .clock-hand.hour").style.transform = `rotate(${a.hour}deg)`;
    document.querySelector("#wall-back .clock-hand.minute").style.transform = `rotate(${a.minute}deg)`;
  };
  if (animate) requestAnimationFrame(setHands); else setHands();
  $("clock-caption").innerHTML =
    `The clock whirs to life… and stops dead at <b>${fmtClock(state.gen)}</b>. It isn't telling the time. It's telling you a number.`;
}
$("clock-panel").addEventListener("click", () => {
  if (!state.panelOpened) {
    if (useSelected("screwdriver")) {
      state.panelOpened = true;
      revealPanelOpen();
      Sound.drawer();
      note("<b>Clock panel opened</b> — an empty battery slot inside.");
      updateProgress();
    } else {
      Sound.error();
      toast(pickLine("panelStuck"));
    }
    return;
  }
  if (!state.batteryInserted) {
    if (useSelected("battery")) {
      state.batteryInserted = true;
      removeItem("battery");
      Sound.unlock();
      revealClockPowered(true);
      setTimeout(() => Sound.tick(), 1700);
      note(`<b>The clock stopped at ${fmtClock(state.gen)}</b> — four digits: <b>${state.gen.tableCode}</b>?`);
      memory(`${fmtClock(state.gen)}. The train left the platform at ${fmtClock(state.gen)}. You were here, watching this clock.`);
      updateProgress();
    } else {
      Sound.error();
      toast("An empty battery slot. It takes one large cell.");
    }
  }
});

/* ── 11. Coffee-table keypad ── */
function revealTableOpen() {
  $("keypad-display").textContent = "OPEN";
  hide($("keypad"));
  show($("table-drawer-contents"));
  if (state.escaped || state.inventory.includes("masterkey")) hide($("table-masterkey"));
  $("table-caption").textContent = "The drawer releases with a soft click. Inside lies an ornate key.";
}
document.querySelectorAll("#keypad .keypad-grid button").forEach((b) => {
  b.addEventListener("click", () => {
    if (state.tableUnlocked || padLocked("table")) return;
    Sound.keypad();
    const k = b.dataset.k;
    if (k === "C") state.keypadBuf = "";
    else if (k === "E") {
      if (checkLoopCode(state.keypadBuf)) { state.keypadBuf = ""; $("keypad-display").textContent = "----"; return; }
      if (state.keypadBuf === state.gen.tableCode) {
        state.tableUnlocked = true;
        Sound.safe();
        revealTableOpen();
        note("<b>Coffee-table drawer opened</b> — the master key is yours.");
        memory("The minute the train left became a combination. You made it one. So you would have to type it, once, deliberately.");
        updateProgress();
        return;
      }
      registerWrong("table");
      state.keypadBuf = "";
      $("keypad-display").textContent = "ERR";
      setTimeout(() => { if (!state.tableUnlocked) $("keypad-display").textContent = "----"; }, 800);
      return;
    } else if (state.keypadBuf.length < 4) state.keypadBuf += k;
    $("keypad-display").textContent = state.keypadBuf.padEnd(4, "-");
  });
});
$("table-masterkey").addEventListener("click", () => { hide($("table-masterkey")); addItem("masterkey"); });

/* ── The envelope: where the story begins ── */
$("envelope").addEventListener("click", () => {
  const first = !state.docsRead.includes("envelope");
  $("envelope").classList.add("read");
  readDoc("envelope", `A single line, in handwriting that looks uncomfortably like yours:<br><br>
    <b>&ldquo;You wanted one final chance.&rdquo;</b>`);
  if (first) {
    note("<b>The envelope</b> — “You wanted one final chance.” Wanted? Past tense. My handwriting.");
    memory("You have stood in this apartment before. You are almost sure of it.");
  }
});

/* ── 12. Door → escape ── */
$("door-lock").addEventListener("click", () => {
  if (state.escaped) return;
  if (useSelected("masterkey")) {
    state.escaped = true;
    removeItem("masterkey");
    Sound.door();
    $("door-caption").textContent = "The deadbolt turns. The door drifts open onto pure white light.";
    document.querySelector(".zv-door-panel").classList.add("opening");
    updateProgress();
    finalMs = elapsedNow();
    clearInterval(timerId);
    setTimeout(() => {
      hide($("game"));
      show($("white-room"));
      // the voice: two soft, clinical tones
      Sound.tone(520, 520, 0.5, "sine", 0.08, 2.2);
      Sound.tone(392, 392, 0.9, "sine", 0.08, 2.8);
    }, 2200);
  } else {
    Sound.error();
    toast(pickLine("doorLocked"));
  }
});

/* ═══════════ HINTS ═══════════ */
const HINT_STAGES = [
  { flag: "packageOpened", hints: [
    "That package on the desk didn't leave itself there.",
    "Go to the left wall, zoom into the desk, and open the black box.",
    "Click the desk → click the black package → click it to open it and read the card."] },
  { flag: "noteFound", hints: [
    "The card said to start with a story that doesn't belong.",
    "One book on the shelf sticks out from the others.",
    "On the bookshelf's lower row, click the tilted grey book called NOTES."] },
  { flag: "booksArranged", hints: [
    "The notebook page describes an order for the colored books.",
    "First, second, third, last — the page names each position.",
    () => "Click the top-shelf books in this order: " +
      state.gen.bookOrder.map((k) => COLOR_WORD[k].toUpperCase()).join(", ") + "."] },
  { flag: "drawerUnlocked", hints: [
    "That little brass key must fit a little brass lock.",
    "The desk has a locked drawer.",
    "Select the brass key in your inventory, then click the desk drawer."] },
  { flag: "usbInserted", hints: [
    "The drawer gave you something a computer might want.",
    "The laptop has no boot device… and a port on its side.",
    "Select the USB drive, then click the port on the laptop's base."] },
  { flag: "paintingMoved", hints: [
    "The sticky note mentions a hiding place.",
    "\"Behind the art\" — what art is in this room?",
    "Zoom into the painting on the front wall and click it to swing it aside."] },
  { flag: "laptopUnlocked", hints: [
    "The laptop wants a password someone wrote down.",
    "Check what was hidden behind the painting.",
    () => `Type ${state.gen.password} into the laptop and press Enter.`] },
  { flag: "safeOpened", hints: [
    "The laptop's file names a combination.",
    "The safe is on the back wall.",
    () => `Enter ${fmtCode(state.gen.safeCode, " ")} on the safe keypad and press ✓.`] },
  { flag: "panelOpened", hints: [
    "The safe held a battery. Something in this room is dead.",
    "The wall clock has a side panel — but it's screwed shut. Check under the sofa cushions for a tool.",
    "Lift the sofa's middle cushion for a screwdriver, select it, then click the clock's side panel."] },
  { flag: "batteryInserted", hints: [
    "The panel is open. The slot is empty.",
    "You're carrying exactly what fits in there.",
    "Select the battery, then click the clock's open panel."] },
  { flag: "tableUnlocked", hints: [
    "The clock stopped at a very deliberate time.",
    () => `${fmtClock(state.gen)} isn't a time. It's four digits.`,
    () => `Enter ${fmtCode(state.gen.tableCode, " ")} on the coffee-table keypad and press ✓.`] },
  { flag: "escaped", hints: [
    "You hold an ornate key. There's only one lock left.",
    "The front door's deadbolt is waiting.",
    "Select the master key, then click the lock plate on the door (zoom into the door first)."] },
];
const HINT_LIMIT = { easy: Infinity, normal: 3, expert: 0 };

$("btn-hint").addEventListener("click", () => {
  if (isExpert()) return;
  if (state.hintsUsed >= HINT_LIMIT[state.difficulty]) {
    toast("No hints remaining. You're on your own now.");
    Sound.error();
    return;
  }
  const stageIdx = HINT_STAGES.findIndex((s) => !state[s.flag]);
  if (stageIdx === -1) return;
  if (stageIdx !== state.hintStage) { state.hintStage = stageIdx; state.hintLevel = 0; }
  const stage = HINT_STAGES[stageIdx];
  const level = Math.min(state.hintLevel, 2);
  let text = stage.hints[level];
  if (typeof text === "function") text = text();
  state.hintsUsed++;
  state.hintLevel = Math.min(state.hintLevel + 1, 3);
  const remaining = HINT_LIMIT[state.difficulty] - state.hintsUsed;
  $("hint-text").innerHTML =
    `<span class="hint-level">HINT ${level + 1} OF 3` +
    (isFinite(remaining) ? ` &middot; ${remaining} LEFT` : "") + `</span>` + text;
  show($("hint-panel"));
  Sound.page();
  save();
});
$("hint-close").addEventListener("click", () => hide($("hint-panel")));

/* ═══════════ ENDINGS & STATS ═══════════ */
function determineEnding(ms) {
  if (state.letterRead) {
    return { id: "secret", title: "SESSION 7 OF 7 — TERMINATED BY SUBJECT",
      extra: "You walked in knowing. You signed the form, chose the room, hid the coins for yourself. " +
        "The voice says “Session Complete,” but you correct it quietly: not complete. Chosen. " +
        "Whatever the departure cost you, you finally stood in the minute it happened — on purpose." };
  }
  if (state.hintsUsed === 0 && state.wrongAttempts === 0 && ms < 10 * 60000) {
    return { id: "perfect", title: "SESSION COMPLETE — NO DEVIATIONS",
      extra: "You moved through the memory without hesitating once. The technicians will call it a perfect recall. You're not sure that's a compliment." };
  }
  const allDocs = DOC_IDS.every((d) => state.docsRead.includes(d));
  if (allDocs && state.collected.length === 8) {
    return { id: "curious", title: "SESSION COMPLETE — FULL RECALL",
      extra: "You read every page, turned over every cushion, faced every photograph. Whoever built this room hid nothing from you that you didn't find." };
  }
  return { id: "standard", title: "SESSION COMPLETE", extra: null };
}
function expertRank(ms) {
  if (state.wrongAttempts === 0 && ms < 8 * 60000) return "S";
  if (ms < 12 * 60000 && state.wrongAttempts <= 3) return "A";
  if (ms < 20 * 60000) return "B";
  return "C";
}
function completionPct() {
  const total = PROGRESS_FLAGS.length + 8 + DOC_IDS.length + 1; // steps + collectibles + docs + secret
  const done = PROGRESS_FLAGS.filter((f) => state[f]).length +
    state.collected.length +
    DOC_IDS.filter((d) => state.docsRead.includes(d)).length +
    (state.letterRead ? 1 : 0);
  return Math.round((done / total) * 100);
}

let finalMs = 0;
$("btn-white-continue").addEventListener("click", () => {
  hide($("white-room"));
  endGame();
});
function endGame() {
  const ms = finalMs;
  clearSave();

  // achievements settled at the end
  if (ms < 8 * 60000) award("escape_artist");
  if (state.hintsUsed === 0) award("master_solver");
  if (state.wrongAttempts === 0) award("perfectionist");
  checkLiveAchievements();

  // best time per difficulty
  const best = loadJSON(BEST_KEY, {});
  const prev = best[state.difficulty];
  const isRecord = !prev || ms < prev;
  if (isRecord) { best[state.difficulty] = ms; localStorage.setItem(BEST_KEY, JSON.stringify(best)); }

  const ending = determineEnding(ms);
  $("end-ending-title").textContent = ending.title;
  if (ending.extra) {
    $("end-secret-text").textContent = ending.extra;
    show($("end-secret-text"));
  }

  // who was this player? (V6: reflective profile + analysis)
  const profile = determineProfile(ms);
  $("end-profile").textContent = profile.name;
  $("end-analysis").innerHTML = profile.lines.map((l) => `<p>${l}</p>`).join("");
  updateHistory(ms, ending, profile);

  // stats dashboard
  const cells = [
    ["Time", formatTime(ms) + (isRecord ? " ★" : "")],
    ["Best (" + state.difficulty + ")", formatTime(best[state.difficulty])],
    ["Difficulty", state.difficulty.toUpperCase()],
    ["Completion", completionPct() + "%"],
    ["Objects inspected", state.inspected.length + " / " + ZOOM_IDS.length],
    ["Documents read", DOC_IDS.filter((d) => state.docsRead.includes(d)).length + " / " + DOC_IDS.length],
    ["Collectibles", state.collected.length + " / 8"],
    ["Hints used", state.hintsUsed],
    ["Wrong attempts", state.wrongAttempts],
  ];
  if (isExpert()) cells.push(["Rank", expertRank(ms)]);
  $("end-stats").innerHTML = cells.map(([k, v]) =>
    `<div class="stat-cell"><span class="stat-val${/★|S$|100%/.test(String(v)) ? " gold" : ""}">${v}</span><span class="stat-key">${k}</span></div>`
  ).join("");

  // achievements: session-earned lit, rest dimmed
  const unlockedEver = loadJSON(ACH_KEY, []);
  $("end-achievements").innerHTML = Object.entries(ACHIEVEMENTS).map(([id, a]) => {
    const got = state.sessionAch.includes(id) || unlockedEver.includes(id);
    return `<span class="ach-chip${got ? "" : " locked"}" title="${a.desc}">${a.name}</span>`;
  }).join("");

  hide($("game"));
  show($("ending"));
}

/* ═══════════ RESTORE (save → DOM) ═══════════ */
function applyStateToDOM() {
  // generated text targets
  $("painting-secret").textContent = state.gen.password;
  // core reveals
  if (state.packageOpened) revealPackage();
  if (state.noteFound) revealNoteFound();
  if (state.booksArranged) {
    const keyOnShelf = !state.inventory.includes("brasskey") && !state.drawerUnlocked;
    revealBooksArranged(keyOnShelf);
    if (!keyOnShelf) $("shelf-caption").textContent = "The colored books rest in their proper order.";
  }
  if (state.drawerUnlocked) revealDrawerOpen();
  if (state.paintingMoved) revealPaintingMoved();
  refreshLaptop();
  if (state.safeOpened) revealSafeOpen();
  if (state.screwdriverFound && !state.inventory.includes("screwdriver") && !state.panelOpened) {
    document.querySelector('.zv-cushion[data-c="1"]').classList.add("lifted");
    show($("sofa-screwdriver"));
  }
  if (state.batteryInserted) revealClockPowered(false);
  else if (state.panelOpened) revealPanelOpen();
  if (state.tableUnlocked) revealTableOpen();
  // secret puzzle
  if (state.boardPried) {
    $("floorboard").classList.add("pried");
    if (state.secretSolved) { show($("board-letter")); $("board-display").textContent = "OPEN"; }
    else show($("board-dial"));
  }
  if (state.docsRead.includes("envelope")) $("envelope").classList.add("read");
  // collectibles already taken: hide their world elements
  state.collected.forEach((id) => { const el = COLLECTIBLES[id].el; if (el) hide($(el)); });
  renderInventory();
  renderNotebook();
  updateProgress();
  showWall(state.wall, 1);
}

/* ═══════════ TITLE FLOW ═══════════ */
function applyDifficultyChrome() {
  document.body.classList.remove("diff-easy", "diff-normal", "diff-expert");
  document.body.classList.add("diff-" + state.difficulty);
  $("diff-badge").textContent = state.difficulty;
  if (isExpert()) hide($("btn-hint")); else show($("btn-hint"));
}
function beginGame() {
  applyDifficultyChrome();
  $("title-screen").classList.add("fading");
  setTimeout(() => hide($("title-screen")), 1200);
  show($("game"));
  startTimer();
  Sound.unlock();
  Atmosphere.begin();
}

document.querySelectorAll(".diff-card").forEach((card) => {
  card.addEventListener("click", () => {
    state = freshState(card.dataset.diff);
    save();
    applyStateToDOM();
    beginGame();
  });
});
$("btn-continue").addEventListener("click", () => {
  const saved = loadSave();
  if (!saved) return;
  state = saved;
  Sound.ensure();
  applyStateToDOM();
  beginGame();
});
$("btn-newgame").addEventListener("click", () => {
  Sound.ensure();
  Sound.click();
  clearSave();
  hide($("title-continue"));
  show($("title-difficulty"));
});

$("btn-mute").addEventListener("click", () => {
  $("audio-panel").classList.toggle("hidden");
  Sound.click();
});
$("btn-restart").addEventListener("click", () => {
  if (confirm("Restart the escape room from the beginning?")) {
    clearSave();
    location.reload();
  }
});
$("btn-replay").addEventListener("click", () => location.reload());

/* ───────── Boot ─────────
   Menu flow is owned by the Fragments platform module (end of file). */

/* ═══════════════════════════════════════════════
   V4 — ATMOSPHERE & LIVING APARTMENT
   Phases derive from puzzle progress; nothing here
   touches puzzle logic, saves, or story flags.
   ═══════════════════════════════════════════════ */

/* ── Audio preferences (persisted) ── */
const PREFS_KEY = "apartment_audio_v1";
const Prefs = Object.assign(
  { amb: 0.8, sfx: 0.8, ambMute: false, sfxMute: false },
  loadJSON(PREFS_KEY, {})
);
function savePrefs() { localStorage.setItem(PREFS_KEY, JSON.stringify(Prefs)); }
function wireAudioPanel() {
  const amb = $("vol-amb"), sfx = $("vol-sfx");
  amb.value = Prefs.amb * 100;
  sfx.value = Prefs.sfx * 100;
  const paint = () => {
    $("mute-amb").classList.toggle("active", Prefs.ambMute);
    $("mute-sfx").classList.toggle("active", Prefs.sfxMute);
    $("mute-amb").textContent = Prefs.ambMute ? "Muted" : "Mute";
    $("mute-sfx").textContent = Prefs.sfxMute ? "Muted" : "Mute";
  };
  amb.addEventListener("input", () => { Prefs.amb = amb.value / 100; Ambience.applyVolume(); savePrefs(); });
  sfx.addEventListener("input", () => { Prefs.sfx = sfx.value / 100; savePrefs(); });
  sfx.addEventListener("change", () => Sound.click());
  $("mute-amb").addEventListener("click", () => { Prefs.ambMute = !Prefs.ambMute; Ambience.applyVolume(); savePrefs(); paint(); });
  $("mute-sfx").addEventListener("click", () => { Prefs.sfxMute = !Prefs.sfxMute; savePrefs(); paint(); });
  paint();
}
wireAudioPanel();
// close the panel when clicking elsewhere
document.addEventListener("click", (e) => {
  if (!$("audio-panel").classList.contains("hidden") &&
      !e.target.closest("#audio-panel") && !e.target.closest("#btn-mute")) {
    hide($("audio-panel"));
  }
});

/* ── Ambience engine: rain + wind from looped noise ── */
const Ambience = {
  started: false,
  rainGain: null, windGain: null, windLfo: null,
  targets: { rain: 0, wind: 0 },
  noiseBuffer() {
    const ctx = Sound.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  },
  makeLayer(filterType, freq, q) {
    const ctx = Sound.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer();
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    return gain;
  },
  start() {
    if (this.started) return;
    Sound.ensure();
    this.started = true;
    this.rainGain = this.makeLayer("bandpass", 1600, 0.4);
    this.windGain = this.makeLayer("lowpass", 240, 0.8);
    // slow wind swell
    const ctx = Sound.ctx;
    this.windLfo = ctx.createOscillator();
    this.windLfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.35;
    this.windLfo.connect(lfoGain).connect(this.windGain.gain);
    this.windLfo.start();
    this.applyVolume();
  },
  setWeather(rain, wind) {
    this.targets = { rain, wind };
    this.applyVolume();
  },
  applyVolume() {
    if (!this.started) return;
    const m = Prefs.ambMute ? 0 : Prefs.amb;
    const t = Sound.ctx.currentTime;
    this.rainGain.gain.cancelScheduledValues(t);
    this.rainGain.gain.setTargetAtTime(this.targets.rain * m, t, 4);
    this.windGain.gain.cancelScheduledValues(t);
    this.windGain.gain.setTargetAtTime(this.targets.wind * m, t, 5);
  },
  // one-shot noise burst (thunder, gust, creak base)
  burst(freq, dur, peak, attack = 0.05) {
    if (Prefs.ambMute || !this.started) return;
    const ctx = Sound.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    const p = peak * (Prefs.ambMute ? 0 : Prefs.amb);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(p, 0.0001), t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.1);
  },
  thunder(strength = 1) {
    this.burst(90, 2.6 * strength, 0.22 * strength, 0.12);
    setTimeout(() => this.burst(60, 3.4 * strength, 0.12 * strength, 0.4), 500);
  },
  gust() { this.burst(300, 2.2, 0.06, 0.7); },
  creak() {
    Sound.tone(140 + Math.random() * 40, 65, 0.5, "triangle", 0.05);
    Sound.tone(95, 70, 0.35, "triangle", 0.03, 0.18);
  },
  knock() {
    Sound.tone(85, 70, 0.12, "sine", 0.16);
    Sound.tone(85, 70, 0.12, "sine", 0.14, 0.35);
  },
  chime() {
    Sound.tone(660, 655, 0.9, "sine", 0.06);
    Sound.tone(495, 490, 1.2, "sine", 0.05, 0.9);
  },
  ping() { Sound.tone(1320, 1310, 0.18, "sine", 0.06); Sound.tone(1760, 1750, 0.22, "sine", 0.04, 0.16); },
};

/* ── Atmosphere phases & random events ── */
const Atmosphere = {
  phase: -1,
  lastEventAt: 0,
  eventTimes: {},   // per-event last fired
  seenText: {},     // first-time flavor lines shown once per session
  schedulerId: null,

  currentPhase() {
    if (!state) return 0;
    const done = PROGRESS_FLAGS.filter((f) => state[f]).length;
    return done >= 8 ? 2 : done >= 4 ? 1 : 0;
  },

  update() {
    refreshMemoryDetails();
    const p = this.currentPhase();
    if (p === this.phase) return;
    this.phase = p;
    document.body.classList.remove("phase-0", "phase-1", "phase-2");
    document.body.classList.add("phase-" + p);
    if (Ambience.started) {
      if (p === 0) Ambience.setWeather(0, 0);
      if (p === 1) Ambience.setWeather(0.035, 0.02);
      if (p === 2) Ambience.setWeather(0.075, 0.045);
    }
    // phase-transition beat: the weather arrives with the memories
    if (p === 1 && !this.seenText.rainStart) {
      this.seenText.rainStart = true;
      setTimeout(() => { toast("Somewhere beyond the fog, it has started to rain.", 4200, true); Ambience.gust(); }, 6000);
    }
    if (p === 2 && !this.seenText.stormStart) {
      this.seenText.stormStart = true;
      setTimeout(() => { toast("The storm is closer now. It remembers this night too.", 4200, true); Ambience.thunder(0.8); }, 5000);
    }
  },

  begin() {
    Ambience.start();
    this.phase = -1;
    this.update();
    if (!this.schedulerId) this.schedulerId = setInterval(() => this.tickEvents(), 9000);
  },

  /* Random ambient events: phase-gated, cooled down, never back-to-back. */
  EVENTS: [
    { id: "creak",     minPhase: 1, cd: 70,  w: 3, fn: () => Ambience.creak(),
      text: "A floorboard settles somewhere behind you." },
    { id: "thunder",   minPhase: 1, cd: 90,  w: 3, fn: () => Ambience.thunder(0.7 + Math.random() * 0.5) },
    { id: "gust",      minPhase: 1, cd: 80,  w: 2, fn: () => Ambience.gust(),
      text: "Wind presses briefly against the glass." },
    { id: "chime",     minPhase: 1, cd: 200, w: 1, cond: () => state.batteryInserted, fn: () => Ambience.chime(),
      text: "The clock chimes once. It shouldn't be able to do that." },
    { id: "knock",     minPhase: 1, cd: 280, w: 1, fn: () => Ambience.knock(),
      text: "Two knocks at the door. Or the pipes. It stops before you're sure." },
    { id: "flicker",   minPhase: 2, cd: 65,  w: 3, fn: () => {
        $("viewport").classList.add("flicker");
        setTimeout(() => $("viewport").classList.remove("flicker"), 750);
      } },
    { id: "lightning", minPhase: 2, cd: 75,  w: 3, fn: () => {
        const fx = $("fx-lightning");
        fx.classList.remove("flash");
        void fx.offsetWidth;               // restart the animation
        fx.classList.add("flash");
        setTimeout(() => Ambience.thunder(1), 600 + Math.random() * 700);
      } },
    { id: "ping",      minPhase: 2, cd: 170, w: 1, cond: () => state.usbInserted, fn: () => Ambience.ping(),
      text: "A soft notification chirp from the laptop. There is no one to send it." },
    { id: "glitch",    minPhase: 2, cd: 120, w: 1, cond: () => currentZoom === "zoom-laptop",
      fn: () => {
        const s = $("laptop-screen");
        s.classList.add("glitch");
        setTimeout(() => s.classList.remove("glitch"), 400);
      } },
  ],
  lastEventId: null,

  tickEvents() {
    if (!state || state.escaped || document.hidden) return;
    if ($("game").classList.contains("hidden")) return;
    const now = Date.now();
    if (now - this.lastEventAt < 25000) return;
    if (Math.random() > 0.35) return;
    const pool = this.EVENTS.filter((e) =>
      this.phase >= e.minPhase &&
      e.id !== this.lastEventId &&
      (!e.cond || e.cond()) &&
      now - (this.eventTimes[e.id] || 0) > e.cd * 1000);
    if (!pool.length) return;
    // weighted pick
    const total = pool.reduce((s, e) => s + e.w, 0);
    let r = Math.random() * total;
    const ev = pool.find((e) => (r -= e.w) <= 0) || pool[0];
    this.lastEventAt = now;
    this.eventTimes[ev.id] = now;
    this.lastEventId = ev.id;
    ev.fn();
    if (ev.text && !this.seenText[ev.id]) {
      this.seenText[ev.id] = true;
      setTimeout(() => toast(ev.text, 4200, true), 400);
    }
  },
};

/* ── Apartment memory details (derived from story flags) ── */
function refreshMemoryDetails() {
  if (!state) return;
  const phase = Atmosphere.currentPhase();
  // the blank frame gains a faded photograph once the painting gave up its word…
  if (state.paintingMoved) show($("frame-photo")); else hide($("frame-photo"));
  // …then the photograph itself distorts as the memory frays
  const photo = $("frame-photo");
  photo.classList.toggle("fading", phase === 2 && !state.tableUnlocked);
  photo.classList.toggle("alone", phase === 2 && state.tableUnlocked);
  // the calendar gains a circled date once the clock tells its minute
  if (state.batteryInserted) show($("cal-circle")); else hide($("cal-circle"));
  // near the end, handwriting appears under the circle
  if (phase === 2 && state.batteryInserted) show($("cal-note")); else hide($("cal-note"));
}

/* ── Laptop sleep/wake ── */
let lastLaptopVisit = 0;
function laptopWake() {
  const idle = Date.now() - lastLaptopVisit;
  lastLaptopVisit = Date.now();
  if (idle < 75000 || !state || (!state.usbInserted && !state.laptopUnlocked)) return;
  const screen = $("laptop-screen");
  screen.classList.add("sleeping");
  setTimeout(() => {
    screen.classList.remove("sleeping");
    screen.classList.add("waking");
    Sound.tone(880, 1100, 0.2, "sine", 0.05);
    setTimeout(() => screen.classList.remove("waking"), 900);
  }, 700);
}

/* ── Clock ticks once it lives (only when nearby) ── */
setInterval(() => {
  if (!state || !state.batteryInserted || state.escaped) return;
  if ($("game").classList.contains("hidden") || document.hidden) return;
  const nearClock = currentZoom === "zoom-clock" ||
    (currentZoom === null && state.wall === 3);
  if (nearClock) Sound.tone(1500, 1350, 0.03, "square", 0.02);
}, 1000);

/* ── Parallax: room leans gently with the cursor ── */
(function parallax() {
  let raf = null;
  document.addEventListener("mousemove", (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = null;
      const px = (e.clientX / window.innerWidth - 0.5) * 2;
      const py = (e.clientY / window.innerHeight - 0.5) * 2;
      $("viewport").style.setProperty("--px", px.toFixed(3));
      $("viewport").style.setProperty("--py", py.toFixed(3));
    });
  });
})();

/* ── Contextual narration pools ── */
const LINES = {
  drawerLocked: [
    "The drawer refuses to move. The wood around the brass lock is worn smooth.",
    "Locked. Someone opened this often — and locked it every single time.",
    "It doesn't budge. The keyhole is small, brass, and recently used.",
  ],
  doorLocked: [
    "The deadbolt doesn't move. It was installed to be final.",
    "The handle turns; the bolt doesn't. This door wants a very particular key.",
    "You lean into it. Nothing. Whoever locked this meant it.",
  ],
  panelStuck: [
    "The panel is screwed shut. Fingernails won't do it.",
    "One small screw between you and whatever stopped this clock.",
  ],
};
const lineIndex = {};
function pickLine(pool) {
  lineIndex[pool] = ((lineIndex[pool] || 0) + 1) % LINES[pool].length;
  return LINES[pool][lineIndex[pool]];
}

/* ── Hidden micro-interactions: lore for the curious ── */
function bindLore(ref, lines) {
  const el = $(ref) || document.querySelector("." + ref);
  if (!el) return;
  let i = -1;
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    i = (i + 1) % lines.length;
    const line = typeof lines[i] === "function" ? lines[i]() : lines[i];
    toast(line, 4200, true);
    Sound.page();
  });
}
bindLore("table-mug", [
  () => Atmosphere.phase === 0
    ? "A half-finished coffee. Faintly, impossibly, still warm."
    : Atmosphere.phase === 1
      ? "The coffee has gone lukewarm while you weren't looking."
      : "Stone cold. As if hours have passed. Have hours passed?",
  "Your mug. The chip on the rim is exactly where you remember it.",
]);
/* desk-frame is handled by the Memory Echo system (V5) below */
bindLore("desk-calendar", [
  () => state && state.batteryInserted
    ? "October. One date is now circled — circled so hard the pen tore the paper."
    : "A desk calendar, open to October. No appointments. No marks. Yet.",
]);
bindLore("zv-handle-big", [
  "The brass handle is polished bright in the middle. Held often. Held long.",
  "You realize you're gripping it the way you'd grip it to leave — or to stay.",
]);

// re-clicking the front rug after the coin is a lore beat too
// (handled in its click handler via the "nothing else" line)

/* ── Boot-time atmosphere state (for continued games) ── */
document.addEventListener("visibilitychange", () => {
  // pause ambience when tab hidden; resume on return
  if (!Ambience.started) return;
  if (document.hidden) Ambience.setWeather(0, 0);
  else Atmosphere.phase = -1, Atmosphere.update();
});

/* ═══════════════════════════════════════════════
   V5 — MEMORY DISTORTION & PSYCHOLOGICAL LAYER
   Narrative-only. No puzzle, save, or ending logic
   is altered; distortions derive from phases.
   ═══════════════════════════════════════════════ */

/* ── Interactive flashbacks ── */
let fbTimer = null;
function flashback(scene, text) {
  const fb = $("flashback");
  if (!fb.classList.contains("hidden")) return;   // never stack
  $("fb-scene").className = "fb-scene " + scene;
  $("fb-text").textContent = text;
  show(fb);
  // a soft, distant pad under the memory
  Sound.tone(196, 194, 3.5, "sine", 0.05);
  Sound.tone(147, 146, 4.2, "sine", 0.04, 0.4);
  clearTimeout(fbTimer);
  fbTimer = setTimeout(closeFlashback, 9000);
}
function closeFlashback() {
  const fb = $("flashback");
  if (fb.classList.contains("hidden") || fb.classList.contains("leaving")) return;
  clearTimeout(fbTimer);
  fb.classList.add("leaving");
  setTimeout(() => { fb.classList.remove("leaving"); hide(fb); }, 780);
}
$("flashback").addEventListener("click", closeFlashback);

/* Milestone flashbacks: fire once when a flag first flips this session.
   Initialized from current state, so continued games never replay them. */
const FLASHBACK_MAP = {
  booksArranged: ["fb-cake",
    "A candle. A wish you didn't say out loud. Someone laughing at your silence — kindly."],
  drawerUnlocked: ["fb-rain",
    "A street, lacquered with rain. You walked it twice that night. Once in each direction."],
  laptopUnlocked: ["fb-phone",
    "A phone rang for a long time that night. You watched it ring until it stopped."],
  batteryInserted: ["fb-train",
    "A platform. A departures board. You are running, or you are standing still — the memory refuses to say."],
};
let fbSeenFlags = null;
function checkFlashbacks() {
  if (!state) return;
  if (!fbSeenFlags) {   // first call: adopt existing progress silently
    fbSeenFlags = new Set(PROGRESS_FLAGS.filter((f) => state[f]));
    return;
  }
  for (const flag of Object.keys(FLASHBACK_MAP)) {
    if (state[flag] && !fbSeenFlags.has(flag)) {
      fbSeenFlags.add(flag);
      const [scene, text] = FLASHBACK_MAP[flag];
      setTimeout(() => flashback(scene, text), 2600);
    }
  }
  PROGRESS_FLAGS.forEach((f) => { if (state[f]) fbSeenFlags.add(f); });
}

/* ── Memory echoes: the photo frame rewards return visits ── */
function frameEchoStage() {
  if (!state.echoes) state.echoes = {};
  return state.echoes.frame || 0;
}
$("desk-frame").addEventListener("click", (e) => {
  e.stopPropagation();
  if (!state.echoes) state.echoes = {};
  const stage = state.echoes.frame || 0;
  if (!state.paintingMoved) {
    toast("An empty photo frame. Who keeps an empty frame on their desk?", 4200, true);
    Sound.page();
    return;
  }
  if (stage === 0) {
    toast("The frame isn't empty anymore. Two figures, over-exposed, on a platform. When did that appear?", 4600, true);
  } else if (stage === 1) {
    toast("You turn the frame over. On the back, pencilled: a date in October. The 14th.", 4600, true);
    note("<b>The frame</b> — a date pencilled on the back: October 14th.");
  } else if (stage === 2) {
    $("desk-frame").classList.add("cracked");
    toast("A hairline crack crosses the glass now. You would swear it wasn't there a moment ago.", 4600, true);
    Sound.tone(1900, 1400, 0.08, "triangle", 0.06);
  } else if (stage === 3) {
    readDoc("frame_note", `Wedged behind the photograph, a strip of paper:<br><br>
      &ldquo;Appointment card &mdash; MNEMOSYNE INSTITUTE.<br>
      Preparation interview: <b>October 12th</b>.<br>
      Reconstruction subject: <b>the apartment, as it stood on the 14th</b>.&rdquo;`);
    note("<b>Behind the photo</b> — an appointment card. The interview was two days before the night itself.");
  } else {
    toast("The frame has given you everything it holds. The two figures stay where they are.", 4200, true);
    Sound.page();
    return;
  }
  state.echoes.frame = stage + 1;
  Sound.page();
  save();
});

/* ── False memory: exactly one, late, harmless ── */
let fakeMemoryDone = false;
function maybeFalseMemory() {
  if (fakeMemoryDone || !state || Atmosphere.currentPhase() < 2) return;
  if (currentZoom !== "zoom-sofa") return;
  fakeMemoryDone = true;
  const ghost = document.createElement("div");
  ghost.className = "collectible coin";
  ghost.style.cssText = "position:absolute;right:16%;bottom:30px;";
  ghost.title = "An old coin";
  $("zoom-sofa").querySelector(".zv-sofa").appendChild(ghost);
  ghost.addEventListener("click", (e) => {
    e.stopPropagation();
    ghost.remove();
    showNote(`Your fingers close on nothing. There is no coin.<br><br>
      <b>&ldquo;Not every memory belongs to you.&rdquo;</b>`);
    state.notebook.push({ t: formatTime(elapsedNow()), html: "<b>MEMORY</b> — <i>I reached for a coin that was never there.</i>" });
    renderNotebook();
    save();
  }, { once: true });
  // if ignored, it quietly stops existing
  setTimeout(() => ghost.remove(), 45000);
}

/* ── Dynamic notebook: older entries gain annotations ── */
function annotateNotebook() {
  if (!state || state.annotated || Atmosphere.currentPhase() < 2) return;
  state.annotated = true;
  let touched = 0;
  for (const entry of state.notebook) {
    if (touched >= 2) break;
    if (/envelope|Book order/.test(entry.html) && !entry.html.includes("nb-anno")) {
      entry.html += ' <i class="nb-anno">— you have written this before.</i>';
      touched++;
    }
  }
  state.notebook.push({
    t: formatTime(elapsedNow()),
    html: '<span class="nb-strange"><b>UNFAMILIAR HANDWRITING</b> — <i>The ink on the early pages looks older than tonight. Sessions leave layers.</i></span>',
  });
  renderNotebook();
  save();
}

/* ── Clock rewind: a distortion event, never a puzzle change ── */
Atmosphere.EVENTS.push({
  id: "rewind", minPhase: 2, cd: 160, w: 1,
  cond: () => state.batteryInserted,
  text: "For three seconds, the clock runs backwards. Then it pretends it didn't.",
  fn: () => {
    const a = clockAngles();
    const pairs = [
      [$("clock-hour"), a.hour], [$("clock-minute"), a.minute],
      [document.querySelector("#wall-back .clock-hand.hour"), a.hour],
      [document.querySelector("#wall-back .clock-hand.minute"), a.minute],
    ];
    pairs.forEach(([el, base]) => {
      el.classList.add("rewinding");
      el.style.transform = `rotate(${base - 42}deg)`;
    });
    Sound.tone(1500, 900, 0.5, "square", 0.02);
    setTimeout(() => {
      pairs.forEach(([el, base]) => {
        el.style.transform = `rotate(${base}deg)`;
        setTimeout(() => el.classList.remove("rewinding"), 1500);
      });
    }, 1500);
  },
});

/* ── Session transcript on the laptop (story fragment) ── */
function refreshTranscript() {
  const line = $("laptop-transcript");
  if (state && state.laptopUnlocked) show(line); else hide(line);
}
$("laptop-transcript").addEventListener("click", () => {
  showNote(`<b>session_transcript.txt</b> — fragment:<br><br>
    <i>Q: When you picture the apartment, what do you see first?<br>
    A: The clock. It's always the clock.<br>
    Q: And what time does it show?<br>
    A: (pause) You already know what time it shows.</i>`);
  state.notebook.push({ t: formatTime(elapsedNow()), html: "<b>Transcript fragment</b> — “It's always the clock.”" });
  renderNotebook();
  save();
});
hide($("laptop-transcript"));

/* ── Adaptive narration: descriptions grow personal ── */
const WINDOW_CAPTIONS = [
  "Sealed shut. Outside, only fog. No city, no street. Nothing.",
  "Sealed shut. Rain crosses the glass. You used to watch the street from here — there is no street.",
  "You've stood at this window before, waiting for headlights that never turned in. The fog remembers the shape of your waiting.",
];
function adaptCaptions(phase) {
  $("window-caption").textContent = WINDOW_CAPTIONS[phase];
}

/* ── Wire the distortion layer into the existing hooks ── */
const _atmosUpdate = Atmosphere.update.bind(Atmosphere);
Atmosphere.update = function () {
  _atmosUpdate();
  checkFlashbacks();
  annotateNotebook();
  refreshTranscript();
  adaptCaptions(this.currentPhase());
};
const _openZoom = openZoom;
openZoom = function (id) {
  _openZoom(id);
  maybeFalseMemory();
};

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
const HISTORY_KEY = "apartment_history_v1";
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
  if (Date.now() - lastActivity > 30000) behavior().idleMs += 5000;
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
  setTimeout(() => toast(line.text, 4600, true), 1200);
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

/* ═══════════════════════════════════════════════
   V7 — FRAGMENTS PLATFORM
   Chapter framework. Memory 01 (The Apartment) is
   the first registered memory; future memories add
   an entry here plus their own content — the shared
   systems (inventory, save, notebook, achievements,
   behavior, difficulty, atmosphere, events, story
   flags, distortion, audio, statistics) are reused.
   ═══════════════════════════════════════════════ */

const Fragments = {
  PROG_KEY: "fragments_progress_v1",

  /* Memory registry. To add a memory: append an entry with an id,
     a launch() that shows its content, and set available: true.
     Locked entries render as silhouettes with hidden names. */
  registry: [
    { id: "m01", num: "01", title: "The Apartment", available: true,
      launch() { Fragments.launchM01(); } },
    { id: "m02", num: "02", title: "The Platform", available: false },
    { id: "m03", num: "03", title: "The Office", available: false },
    { id: "m04", num: "04", title: "The White Room", available: false },
  ],

  progress: Object.assign({ unlocked: 1, completed: {}, flags: [] },
    loadJSON("fragments_progress_v1", {})),
  saveProgress() { localStorage.setItem(this.PROG_KEY, JSON.stringify(this.progress)); },

  /* Cross-memory story flags: future memories can test discoveries
     made in earlier ones, e.g. Fragments.hasFlag("faced_the_minute"). */
  flag(name) {
    if (!this.progress.flags.includes(name)) {
      this.progress.flags.push(name);
      this.saveProgress();
    }
  },
  hasFlag(name) { return this.progress.flags.includes(name); },

  complete(id) {
    const idx = this.registry.findIndex((m) => m.id === id);
    if (idx === -1) return;
    const first = !this.progress.completed[id];
    this.progress.completed[id] = true;
    this.progress.unlocked = Math.max(this.progress.unlocked, idx + 2);
    this.saveProgress();
    if (first && this.registry[idx + 1]) {
      setTimeout(() => toast("A new memory is surfacing. Check Memory Select.", 5000, true), 1500);
    }
  },

  /* ── Screens ── */
  SCREENS: ["title-main", "title-continue", "title-select", "title-credits", "title-difficulty"],
  showScreen(id) {
    this.SCREENS.forEach((s) => hide($(s)));
    show($(id));
  },

  refreshMenu() {
    if (loadSave()) show($("menu-continue")); else hide($("menu-continue"));
  },

  renderMemorySelect() {
    const box = $("memory-cards");
    box.innerHTML = "";
    this.registry.forEach((m, i) => {
      const unlocked = i < this.progress.unlocked;
      const done = !!this.progress.completed[m.id];
      const card = document.createElement("button");
      const playable = unlocked && m.available;
      card.className = "mem-card " + (playable ? "playable" : "locked");
      const name = !unlocked ? "?????" : (m.available ? m.title : "Recovering…");
      const status = done ? "Recalled — replay anytime"
        : !unlocked ? "Locked"
        : m.available ? (loadSave() ? "Recall in progress" : "Ready to recall")
        : "This memory has not surfaced yet";
      card.innerHTML =
        `<span class="mem-num">${m.num}</span>
         <span class="mem-info"><span class="mem-name">${name}</span>
         <span class="mem-status">${status}</span></span>` +
        (done ? `<span class="mem-check">&#10003;</span>` : `<span class="mem-silhouette"></span>`);
      card.addEventListener("click", () => {
        Sound.click();
        if (!unlocked) { toast("This memory is still buried. Finish the one before it."); return; }
        if (!m.available) { toast("This memory has not surfaced yet. It will, in time."); return; }
        m.launch();
      });
      box.appendChild(card);
    });
  },

  launchM01() {
    const saved = loadSave();
    if (saved) {
      $("continue-sub").innerHTML =
        `An unfinished recall was found — <b>${saved.difficulty.toUpperCase()}</b>, ` +
        `${PROGRESS_FLAGS.filter((f) => saved[f]).length}/12 solved, ${formatTime(saved.elapsed)} on the clock.`;
      this.showScreen("title-continue");
    } else {
      this.showScreen("title-difficulty");
    }
  },
};

/* ── Menu wiring ── */
$("menu-continue").addEventListener("click", () => {
  Sound.ensure(); Sound.click();
  $("btn-continue").click();
});
$("menu-new").addEventListener("click", () => {
  Sound.ensure(); Sound.click();
  if (loadSave() && !confirm("A recall is in progress. Beginning again will abandon it. Continue?")) return;
  clearSave();
  Fragments.showScreen("title-difficulty");
});
$("menu-select").addEventListener("click", () => {
  Sound.ensure(); Sound.click();
  Fragments.renderMemorySelect();
  Fragments.showScreen("title-select");
});
$("menu-achievements").addEventListener("click", () => { Sound.ensure(); openArchive("ach"); });
$("menu-memories").addEventListener("click", () => { Sound.ensure(); openArchive("mem"); });
$("menu-settings").addEventListener("click", () => {
  Sound.ensure(); Sound.click();
  $("audio-panel").classList.toggle("hidden");
});
$("menu-credits").addEventListener("click", () => {
  Sound.ensure(); Sound.click();
  Fragments.showScreen("title-credits");
});
document.querySelectorAll(".menu-back").forEach((b) =>
  b.addEventListener("click", () => { Sound.click(); Fragments.showScreen("title-main"); Fragments.refreshMenu(); }));

/* ── Completing Memory 01 feeds the platform ── */
const _endGame7 = endGame;
endGame = function () {
  _endGame7();
  Fragments.complete("m01");
  Fragments.flag("faced_the_minute");                     // future memories may reference this
  if (state.letterRead) Fragments.flag("knows_it_was_chosen");
  if (state.collected.length === 8) Fragments.flag("found_all_coins");
};

/* ── Platform boot ── */
Fragments.refreshMenu();
