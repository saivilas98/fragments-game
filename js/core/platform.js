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
      // Not tied to one specific screen's fiction, so only a light-touch
      // check: don't speak into a backgrounded tab.
      toastLater("A new memory is surfacing. Check Memory Select.", 5000, 1500, true, () => !document.hidden);
    }
  },

  /* ── Screens ── */
  SCREENS: ["title-main", "title-continue", "title-select", "title-difficulty"],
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
      const name = !unlocked ? "?????" : (m.available || m.reveal ? m.title : "Recovering…");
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
document.querySelectorAll(".menu-back").forEach((b) =>
  b.addEventListener("click", () => { Sound.click(); Fragments.showScreen("title-main"); Fragments.refreshMenu(); }));

/* ── Completing Memory 01 feeds the platform ── */
const _endGame7 = endGame;
endGame = function () {
  _endGame7();
  Events.emit("endingReached", { memory: "m01" });
  Fragments.complete("m01");
  Fragments.flag("faced_the_minute");                     // future memories may reference this
  if (state.letterRead) Fragments.flag("knows_it_was_chosen");
  if (state.collected.length === 8) Fragments.flag("found_all_coins");
};

/* ── Platform boot ── */
Fragments.refreshMenu();

