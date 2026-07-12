/* ═══════════════════════════════════════════════
   ONBOARDING — teach through observation
   Cinematic opens, a once-only controls strip,
   a first-interaction cue, per-memory opening
   lines, immersive transitions, and the Memory
   Log (recovered / observed / questions — never
   hints). No popups, no quest markers.
   Loads last.
   ═══════════════════════════════════════════════ */

"use strict";

const Onboard = {
  CTRL_KEY: "fragments_controls_seen",

  /* ── controls strip: shown once, ever ── */
  controls(force) {
    if (!force && localStorage.getItem(this.CTRL_KEY)) return;
    localStorage.setItem(this.CTRL_KEY, "1");
    const old = $("controls-strip");
    if (old) old.remove();
    const el = document.createElement("div");
    el.id = "controls-strip";
    el.innerHTML = [
      ["← →", "Look around"], ["Click", "Inspect"], ["N", "Notebook"], ["Esc", "Pause"],
    ].map(([k, l]) => `<div class="ctrl-item"><span class="ctrl-key">${k}</span><span class="ctrl-label">${l}</span></div>`).join("");
    document.body.appendChild(el);
    setTimeout(() => el.classList.add("fading"), 6500);
    setTimeout(() => el.remove(), 8500);
  },

  /* ── cinematic title card (memory 01, fresh games) ── */
  openCard() {
    const ov = document.createElement("div");
    ov.id = "onboard-open";
    ov.innerHTML = `<div class="ob-inner">
      <p class="ob-title">FRAGMENTS</p>
      <p class="ob-frag">MEMORY FRAGMENT 01</p>
      <p class="ob-status">STATUS: UNSTABLE</p>
      <p class="ob-lines">Some memories fade.<br>Some refuse to disappear.</p>
      <p class="ob-find">FIND WHAT REMAINS</p>
    </div>`;
    document.body.appendChild(ov);
    Sound.tone(196, 194, 3, "sine", 0.04);
    Sound.tone(147, 146, 3.6, "sine", 0.03, 0.5);
    const lift = () => {
      ov.classList.add("lifting");
      setTimeout(() => ov.remove(), 2500);
      setTimeout(() => this.controls(), 2800);
    };
    const t = setTimeout(lift, 9500);
    ov.addEventListener("click", () => { clearTimeout(t); lift(); });
  },

  /* ── transition card (memory 02) ── */
  transitionCard(pct) {
    const ov = document.createElement("div");
    ov.id = "mem-transition";
    ov.innerHTML = `<div class="mt-inner">
      <p class="mt-name">MEMORY FRAGMENT 02</p>
      <p class="mt-row">RECOVERED MEMORY: <b>${pct}%</b></p>
      <p class="mt-row">SIGNAL STABILITY: <b>WEAK</b></p>
      <p class="mt-load">LOADING</p>
    </div>`;
    document.body.appendChild(ov);
    Sound.tone(1400, 1350, 0.05, "square", 0.03);
    setTimeout(() => {
      ov.classList.add("lifting");
      setTimeout(() => ov.remove(), 1800);
    }, 2800);
  },
};

/* ═══════════ MEMORY 01 ═══════════ */

/* cinematic open + first-interaction cue on fresh games */
const _obBegin = beginGame;
beginGame = function () {
  _obBegin();
  const fresh = state && !PROGRESS_FLAGS.some((f) => state[f]);
  if (fresh && !state.obIntroSeen) {
    state.obIntroSeen = true;
    save();
    Onboard.openCard();
    document.body.classList.add("onboard-cue");   // the desk breathes, gently, until first inspection
  } else {
    setTimeout(() => Onboard.controls(), 1500);
    if (state && state.inspected.length === 0) document.body.classList.add("onboard-cue");
  }
};
/* the cue retires itself after the first inspection — teaching complete */
const _obZoom = openZoom;
openZoom = function (id) {
  _obZoom(id);
  document.body.classList.remove("onboard-cue");
};

/* memory log: recovered / questions, prepended to the notebook */
const OB_DOCNAMES = {
  envelope: "The envelope", card: "The package card", notepage: "The notebook page",
  sticky: "The sticky note", email: "The unsent draft", journal: "A journal page",
  clipping: "A newspaper clipping", photo_echo: "A photograph", photo_sill: "A photograph",
  letter: "The consent form", frame_note: "The appointment card",
};
function obLog01() {
  const scroll = $("notebook-scroll");
  if (!scroll || !state) return;
  const old = $("memlog-01");
  if (old) old.remove();
  const rec = state.docsRead.filter((d) => OB_DOCNAMES[d]).map((d) => OB_DOCNAMES[d]);
  state.inventory.forEach((i) => rec.push(ITEMS[i] ? ITEMS[i].name : i));
  const qs = [];
  if (!state.escaped) qs.push("Whose apartment is this — mine, or someone I'm remembering?");
  if (state.paintingMoved && !state.laptopUnlocked) qs.push("Why was that word hidden behind the painting?");
  if (state.batteryInserted && !state.tableUnlocked) qs.push("Why did the clock stop at that exact minute?");
  if (state.collected.length > 0 && state.collected.length < 8) qs.push("Who left coins hidden in a reconstruction?");
  if (state.letterRead) qs.push("If I chose this room — what was I hoping to change?");
  const div = document.createElement("div");
  div.id = "memlog-01";
  div.className = "memlog";
  div.innerHTML = `<h5>MEMORY FRAGMENT 01 — LOG</h5>` +
    (rec.length ? `<h5>Recovered</h5>` + rec.slice(-8).map((r) => `<div class="ml-item"><b>✓</b>${r}</div>`).join("") : "") +
    (qs.length ? `<h5>Questions</h5>` + qs.slice(0, 3).map((q) => `<div class="ml-q">• ${q}</div>`).join("") : "") +
    `<div class="memlog-divider"></div>`;
  scroll.insertBefore(div, scroll.firstChild);
}
const _obNotebook = toggleNotebook;
toggleNotebook = function (force) {
  _obNotebook(force);
  if (!$("notebook-overlay").classList.contains("hidden")) obLog01();
};

/* ═══════════ MEMORY 02 ═══════════ */

/* transition card + the sleeping-station lines (never "restore power") */
const _obM2Start = M2.start.bind(M2);
M2.start = function () {
  const pct = Math.min(96, 20 + Math.round((M2.s.visited.length / 17) * 70));
  Onboard.transitionCard(pct);
  _obM2Start();
  if (!M2.s.asleepShown) {
    M2.s.asleepShown = true;
    M2.save();
    setTimeout(() => M2.caption("This station is asleep."), 21000);
    setTimeout(() => M2.caption("It won't wake on its own."), 25500);
  }
};

/* memory log block atop the station directory */
function obLog02() {
  const ov = $("m2-map");
  if (!ov) return;
  const panel = ov.querySelector(".m2-map-panel");
  const s = M2.s;
  const rec = [];
  if (s.emLight) rec.push("Emergency lighting");
  if (s.visited.includes("opsoffice")) rec.push("Station Operations Office");
  if (s.visited.includes("genroom")) rec.push("Generator Room");
  if (s.mainPower) rec.push("Main power");
  if (s.clockFound) rec.push("The master clock");
  if (s.journalRead) rec.push("The Conductor's Journal");
  const obs = [];
  if (s.seen2217 >= 2) obs.push("Every stopped thing here stopped at the same minute.");
  if (s.ops.pa) obs.push("The announcement system still works. It says the train will wait.");
  if (s.anomalySeen) obs.push("For six seconds, every display disagreed with my clock.");
  const qs = [];
  qs.push("Why is the station empty?");
  if (s.ops.pa) qs.push("Who is the announcement for?");
  if (s.seen2217 >= 5) qs.push("What happened at 22:17?");
  const div = document.createElement("div");
  div.className = "memlog";
  div.innerHTML = `<h5>MEMORY FRAGMENT 02 — LOG</h5>` +
    (rec.length ? `<h5>Recovered</h5>` + rec.map((r) => `<div class="ml-item"><b>✓</b>${r}</div>`).join("") : "") +
    (obs.length ? `<h5>Observed</h5>` + obs.map((o) => `<div class="ml-q">• ${o}</div>`).join("") : "") +
    `<h5>Questions</h5>` + qs.slice(0, 3).map((q) => `<div class="ml-q">• ${q}</div>`).join("") +
    `<div class="memlog-divider"></div>`;
  panel.insertBefore(div, panel.children[1]);
}
const _obM2Map = M2.toggleMap.bind(M2);
M2.toggleMap = function () {
  _obM2Map();
  obLog02();
};

/* controls remain available on request, from settings */
(() => {
  const panel = $("audio-panel");
  if (!panel) return;
  const row = document.createElement("div");
  row.className = "audio-row";
  row.innerHTML = `<label>Help</label>`;
  const btn = document.createElement("button");
  btn.className = "btn-small";
  btn.textContent = "Show controls";
  btn.addEventListener("click", () => { Onboard.controls(true); Sound.click(); });
  row.appendChild(btn);
  panel.appendChild(row);
})();

/* ═══════════════════════════════════════════════
   V10b — objective, progression feedback,
   completion state, exit flow, memory guide
   ═══════════════════════════════════════════════ */

/* richer premise in the opening card */
(() => {
  const _open = Onboard.openCard.bind(Onboard);
  Onboard.openCard = function () {
    _open();
    const lines = document.querySelector("#onboard-open .ob-lines");
    if (lines) lines.innerHTML =
      "Some memories fade.<br>Some refuse to disappear.<br><br>" +
      "Every memory holds pieces, waiting to be recovered.<br>Look closely. Nothing here is accidental.";
    // the in-world objective, once the room is visible — only as a nudge
    // for a player who hasn't started yet; a flat timer with no progress
    // check could fire right alongside a real "you found something" beat
    // for anyone who moves fast, which reads as contradictory
    setTimeout(() => {
      if (state && !state.escaped && PROGRESS_FLAGS.filter((f) => state[f]).length === 0) {
        toast("This memory feels incomplete. Recover what remains.", 5600, true);
      }
    }, 13500);
  };
})();

/* PART 3 — the memory stabilizes as it's recovered (memory 01) */
const OB_MILESTONES = {
  3: "The memory grows clearer.",
  6: "This place remembers. It is remembering more of itself around you.",
  9: "Something has changed — the air, maybe. The fragment is nearly whole.",
};
Events.on("puzzleSolved", ({ solved }) => {
  if (!state || state.escaped) return;
  if (!state.obMilestones) state.obMilestones = [];
  // PART 4 + 5 — completion state: everything recovered but the leaving
  if (solved === PROGRESS_FLAGS.length - 1) {
    if (!state.obMilestones.includes("done")) {
      state.obMilestones.push("done");
      save();
      setTimeout(() => {
        toast("This memory has given all it can. Nothing else here calls to you — except, faintly, the light under the front door.", 6800, true);
        Sound.tone(392, 390, 2.2, "sine", 0.05);
      }, 2600);
    }
    document.body.classList.add("exit-calls");
    $("door-caption").textContent = "Light presses through the seams of the door now, warm and patient. The lock is waiting for the ornate key.";
    const lock = $("door-lock");
    if (lock) lock.title = "Step forward";
    return;
  }
  if (OB_MILESTONES[solved] && !state.obMilestones.includes(solved)) {
    state.obMilestones.push(solved);
    save();
    toastLater(OB_MILESTONES[solved], 4600, 2200, true,
      () => state && !state.escaped && !$("game").classList.contains("hidden"));
  }
});

/* PART 6 — the recovered card, between the door and the white room */
Events.on("puzzleSolved", ({ solved, total }) => {
  if (solved !== total || !state || !state.escaped) return;
  document.body.classList.remove("exit-calls");
  setTimeout(() => {
    const card = document.createElement("div");
    card.id = "recovered-card";
    card.innerHTML = `<div style="text-align:center">
      <p class="rc-frag">MEMORY FRAGMENT 01</p>
      <p class="rc-word">RECOVERED</p>
      <p class="rc-sub">Some questions remain.</p>
    </div>`;
    document.body.appendChild(card);
    setTimeout(() => {
      card.classList.add("lifting");
      setTimeout(() => card.remove(), 2400);
    }, 5200);
  }, 2300);
});

/* PART 7 — the memory guide */
Fragments.SCREENS.push("title-guide");
$("menu-guide").addEventListener("click", () => {
  Sound.ensure(); Sound.click();
  Fragments.showScreen("title-guide");
});

/* restore the exit cue for continued saves already at the threshold */
(() => {
  const _bg2 = beginGame;
  beginGame = function () {
    _bg2();
    if (state && PROGRESS_FLAGS.filter((f) => state[f]).length === PROGRESS_FLAGS.length - 1) {
      document.body.classList.add("exit-calls");
    } else {
      document.body.classList.remove("exit-calls");
    }
  };
})();
