/* ═══════════════════════════════════════════════
   FRAGMENTS — main bootstrap
   Loads last. Exposes the manager facade, the
   memory loader, settings, credits, save slots,
   and the (development-only) dev mode.
   ═══════════════════════════════════════════════ */

"use strict";

const VERSION = "1.0.0";

/* ── Manager facade: stable names for the core systems ──
   Future memories should reach systems through these. */
const Managers = {
  Game: Fragments,                                   // registry, progression, screens, story flags
  Save: { save, load: loadSave, clear: clearSave, setSlot, get slot() { return activeSlot; } },
  Inventory: { add: addItem, remove: removeItem, use: useSelected, render: renderInventory },
  Audio: { Sound, Ambience, Prefs },
  UI: { toast, showNote, openZoom, closeZoom, showWall, openArchive },
  Notebook: { note, render: renderNotebook, toggle: toggleNotebook },
  Achievements: { award, defs: ACHIEVEMENTS },
  Timeline: { entries: TIMELINE, render: renderArchive },
  Atmosphere,
  Narrative: { memory, flashback, readDoc, pickLine, bindLore },
  Puzzles: { createKeypad },
  Events,
};

/* ── Memory loader ── */
function loadMemory(name) {
  const m = Fragments.registry.find(
    (x) => x.title === name || x.id === name || x.id === "m" + name);
  if (!m) return console.warn("Unknown memory:", name);
  if (!m.available) return toast("This memory has not surfaced yet.");
  m.launch();
}

/* ═══════════ SETTINGS ═══════════ */
Object.assign(Prefs, {
  textSize: Prefs.textSize || "m",
  anim: Prefs.anim || "full",
  cb: Prefs.cb || false,
  autosave: Prefs.autosave !== false,
});
function applySettings() {
  const root = document.documentElement;
  root.classList.remove("text-s", "text-m", "text-l");
  root.classList.add("text-" + Prefs.textSize);
  document.body.classList.toggle("reduce-anim", Prefs.anim === "calm");
  document.body.classList.toggle("cb-mode", !!Prefs.cb);
  const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
  set("set-anim", Prefs.anim === "calm" ? "Calm" : "Full");
  set("set-cb", Prefs.cb ? "On" : "Off");
  set("set-autosave", Prefs.autosave ? "On" : "Off");
  document.querySelectorAll("[data-ts]").forEach((b) =>
    b.classList.toggle("active", b.dataset.ts === Prefs.textSize));
}
document.querySelectorAll("[data-ts]").forEach((b) =>
  b.addEventListener("click", () => { Prefs.textSize = b.dataset.ts; savePrefs(); applySettings(); Sound.click(); }));
$("set-anim").addEventListener("click", () => {
  Prefs.anim = Prefs.anim === "calm" ? "full" : "calm"; savePrefs(); applySettings(); Sound.click();
});
$("set-cb").addEventListener("click", () => {
  Prefs.cb = !Prefs.cb; savePrefs(); applySettings(); Sound.click();
});
$("set-autosave").addEventListener("click", () => {
  Prefs.autosave = !Prefs.autosave; savePrefs(); applySettings(); Sound.click();
  if (Prefs.autosave && state) save();
});
$("set-fullscreen").addEventListener("click", () => {
  Sound.click();
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => toast("Fullscreen is unavailable here."));
});
applySettings();

/* ═══════════ SAVE SLOTS ═══════════ */
function refreshSlotButton() {
  $("menu-slot").textContent = "Save Slot " + activeSlot;
}
$("menu-slot").addEventListener("click", () => {
  setSlot(activeSlot % 3 + 1);
  refreshSlotButton();
  Fragments.refreshMenu();
  Sound.click();
  const s = loadSave();
  toast(s
    ? `Slot ${activeSlot}: recall in progress — ${PROGRESS_FLAGS.filter((f) => s[f]).length}/12 solved.`
    : `Slot ${activeSlot}: empty.`);
});
refreshSlotButton();

/* ═══════════ CREDITS ═══════════ */
Fragments.SCREENS.push("title-credits");
$("menu-credits").addEventListener("click", () => {
  Sound.ensure(); Sound.click();
  const ach = loadJSON(ACH_KEY, []);
  $("credits-stats").innerHTML =
    `Version ${VERSION} &middot; ${History.plays} completed recall${History.plays === 1 ? "" : "s"} &middot; ` +
    `${ach.length}/${Object.keys(ACHIEVEMENTS).length} achievements`;
  Fragments.showScreen("title-credits");
});

/* ═══════════ DEV MODE (development only) ═══════════
   Ctrl+Shift+D on localhost or with ?dev=1 in the URL. */
const DEV_ALLOWED = /^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname) ||
  new URLSearchParams(location.search).has("dev");
function devPanel() {
  let panel = $("dev-panel");
  if (panel) { panel.remove(); return; }
  panel = document.createElement("div");
  panel.id = "dev-panel";
  const btn = (label, fn) => {
    const b = document.createElement("button");
    b.className = "btn-small";
    b.textContent = label;
    b.addEventListener("click", fn);
    return b;
  };
  const head = document.createElement("p");
  head.textContent = "DEV MODE";
  panel.appendChild(head);
  panel.appendChild(btn("Unlock all memories", () => {
    Fragments.progress.unlocked = Fragments.registry.length;
    Fragments.saveProgress();
    toast("All memories unlocked.");
  }));
  panel.appendChild(btn("Complete Memory 01", () => { Fragments.complete("m01"); toast("m01 marked complete."); }));
  panel.appendChild(btn("Spawn all items", () => {
    if (!state) return toast("Start a game first.");
    Object.keys(ITEMS).forEach(addItem);
  }));
  panel.appendChild(btn("Solve all (pre-door)", () => {
    if (!state) return toast("Start a game first.");
    PROGRESS_FLAGS.filter((f) => f !== "escaped").forEach((f) => { state[f] = true; });
    state.screwdriverFound = true;
    addItem("masterkey");
    applyStateToDOM();
    toast("At the door. Use the master key.");
  }));
  panel.appendChild(btn("Test ending", () => {
    if (!state) return toast("Start a game first.");
    finalMs = elapsedNow();
    state.escaped = true;
    endGame();
  }));
  panel.appendChild(btn("Dump state", () => {
    console.log("state", state, "history", History, "progress", Fragments.progress);
    toast("State dumped to console.");
  }));
  panel.appendChild(btn("List story flags", () => {
    toast("Flags: " + (Fragments.progress.flags.join(", ") || "none"), 5000);
  }));
  panel.appendChild(btn("Reset achievements", () => {
    localStorage.removeItem(ACH_KEY);
    toast("Achievements reset.");
  }));
  panel.appendChild(btn("Wipe ALL data", () => {
    if (confirm("Wipe every save, history, and preference?")) { localStorage.clear(); location.reload(); }
  }));
  document.body.appendChild(panel);
}
if (DEV_ALLOWED) {
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") { e.preventDefault(); devPanel(); }
  });
}
