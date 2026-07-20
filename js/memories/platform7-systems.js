/* ═══════════════════════════════════════════════
   MEMORY 02 — STATION SYSTEMS
   SIMPLIFIED (second playtesting pass): the master
   clock is Mission 2 in its entirety — one click,
   and everything time-flavored comes back with it
   (boards, digital clocks, announcements, platform
   lighting). No separate switches to hunt.

   `M2S.stage()` still exists as a simple 0-4 counter
   over the underlying flags, purely to drive the
   station's existing cosmetic "stage-gated dressing"
   (ad panels, escalator, fog, lamp brightness) —
   none of that logic changes.
   Loads after platform7-art.js.
   ═══════════════════════════════════════════════ */

"use strict";

const M2S = {
  /* ── state (merged into M2.s so it persists with the memory) ── */
  init() {
    const d = { clockFound: false, paOn: false, platformLit: false, gateOpen: false };
    for (const k in d) if (M2.s[k] === undefined) M2.s[k] = d[k];
  },

  /* how many of the 4 non-final tasks are done — purely cosmetic gating
     for the existing "stage-gated dressing" CSS (.need-s2/.need-s3/.need-s4) */
  stage() {
    let n = 0;
    if (M2.s.emLight) n++;
    if (M2.s.paOn) n++;
    if (M2.s.clockFound) n++;
    if (M2.s.platformLit) n++;
    return n;
  },

  /* ═══════ WORLD REFRESH (boards, displays, lamps, classes) ═══════ */
  boardRows() {
    if (!M2.s.clockFound) return null; // static/frozen until the clock is repaired
    return M2_BOARD_ROWS;
  },
  refreshWorld() {
    const root = $("m2");
    if (!root) return;
    const st = this.stage();
    ["m2s1", "m2s2", "m2s3", "m2s4"].forEach((c, i) => root.classList.toggle(c, st >= i + 1));
    root.classList.toggle("trainlit", M2.s.gateOpen);
    // hum rises with the station
    if (M2.humGain && Ambience.started) {
      const m = Prefs.ambMute ? 0 : Prefs.amb;
      M2.humGain.gain.setTargetAtTime((0.012 + st * 0.008) * m, Sound.ctx.currentTime, 3);
    }
    // live scene elements
    document.querySelectorAll("#m2-stage .st-digital").forEach((el) => {
      el.textContent = M2.s.clockFound ? "19:30" : "-- : --";
    });
    const rows = this.boardRows();
    if (rows) {
      document.querySelectorAll("#m2-stage .st-board").forEach((el) => {
        el.innerHTML = rows.map((r) =>
          `<div class="b-row${r.includes("GONE") ? " gone" : ""}">${r}</div>`).join("");
      });
    }
  },

  /* ═══════ PANELS (industrial control UI) ═══════ */
  panel(title, sub, bodyHTML) {
    this.closePanel();
    const ov = document.createElement("div");
    ov.id = "m2-panel";
    ov.innerHTML = `<div class="m2-panel-box">
      <button class="btn-small panel-close">Close</button>
      <h3>${title}</h3><p class="panel-sub">${sub}</p>${bodyHTML}</div>`;
    ov.addEventListener("click", (e) => { if (e.target === ov || e.target.closest(".panel-close")) this.closePanel(); });
    document.body.appendChild(ov);
    return ov;
  },
  closePanel() { const p = $("m2-panel"); if (p) p.remove(); },

  chime() {
    Sound.tone(660, 660, 0.28, "sine", 0.05);
    Sound.tone(880, 880, 0.28, "sine", 0.05, 0.32);
    Sound.tone(550, 550, 0.4, "sine", 0.05, 0.64);
  },

  /* ═══════ MISSION 2: RESTORE TIME ═══════
     One interaction, one big payoff: winding the master clock brings
     back everything that runs on the station's time — boards, digital
     clocks, the announcement system, the platform lighting banks. */
  openConsole() {
    if (M2.s.clockFound) {
      M2.caption("The master clock, running steady. Every display in the station still agrees with it: 19:30.");
      return;
    }
    M2.s.clockFound = true;
    M2.s.paOn = true;
    M2.s.platformLit = true;
    Sound.unlock();
    Sound.tone(1400, 1200, 0.03, "square", 0.04);
    Sound.tone(300, 260, 0.05, "square", 0.05, 0.04);
    Ambience.burst(300, 1.6, 0.05, 0.4);
    $("m2").classList.add("platformlit");
    M2.caption("You wind the master clock. Every display in the station shivers, then agrees: 19:30.");
    setTimeout(() => M2.caption("And the station follows its clock: departure boards flicker awake, platform lamps catch bank by bank, and somewhere a speaker clears its throat."), 5800);
    this.refreshWorld();
    M2.save();
    // the reborn announcement system's first words — the Last Announcement
    setTimeout(() => M2C.lastAnnouncement(), 11000);
    setTimeout(() => M2M.check(), 600);
  },

  /* ═══════ SCENE INTEGRATION ═══════ */
  decorate() {
    this.refreshWorld();
    const bind = (sel, fn) => document.querySelectorAll("#m2-stage " + sel).forEach((el) =>
      el.addEventListener("click", (e) => { e.stopPropagation(); fn(); }));
    bind(".sys-console", () => this.openConsole());
  },
};

/* ── Mutate the world data: system objects & clue placement ── */
M2S.init();

// digital displays hung through the station
m2Dress("waiting", 0, [["st-digital", "left:50%;top:27%;transform:translateX(-50%)"]]);
m2Dress("p1", 0, [["st-digital", "right:12%;top:30%"]]);
m2Dress("p2", 0, [["st-digital", "left:28%;top:28%"]]);
m2Dress("p7", 0, [["st-digital", "right:14%;top:22%"]]);

// the master console in the control room
m2Dress("control", 0, [
  ["st-console sys-console m2-lore", "left:56%;bottom:28%", { title: "Master station clock console" }],
]);
// the control room's PA/signal props stay as pure lore now (no separate systems)
(() => {
  const ctrl = M2_AREAS.control.views[0].items;
  const sig = ctrl.find(([c, , o]) => o && o.title === "Signal cabinet");
  if (sig) sig[2].lore = ["Banks of relays labeled in a shorthand two generations dead. Whatever they once controlled, they're just old iron now — the station doesn't need them anymore to come back to life."];
})();

/* ── Hook into the memory's lifecycle ── */
const _m2Render = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2Render(a, v, d);
  M2S.decorate();
};
const _m2Apply = M2.applyPhase.bind(M2);
M2.applyPhase = function () {
  _m2Apply();
  M2S.refreshWorld();
};

/* Esc closes operations panels before anything else */
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("m2-panel")) { e.stopImmediatePropagation(); M2S.closePanel(); }
}, true);

/* first-visit teaching beat for the control room now points at the console */
const _m2First = M2.onFirstVisit.bind(M2);
M2.onFirstVisit = function (areaId) {
  _m2First(areaId);
  if (areaId === "control" && !M2.s.clockFound) {
    setTimeout(() => M2.caption("Among the dead panels, one console has a keyhole shape of dustlessness around it. Someone used it until the very end. The master clock."), 8200);
  }
};
