/* ═══════════════════════════════════════════════
   MEMORY 02 — SPRINT 5 LAYER: THE LAST SERVICE
   The train now arrives only when the player,
   with every mandatory objective complete, walks
   to the yellow line on Platform 7 on purpose.
   Adds the ARRIVING board state and the expanded
   completion screen. Loads last.
   ═══════════════════════════════════════════════ */

"use strict";

const M2L = {
  init() {
    if (M2.s.approached === undefined) M2.s.approached = false;
    if (M2.s.finaleDone || M2.s.trainHeard) M2.s.approached = true; // grandfather
    M2.save();
  },
  ready() {
    return M2.s.ops.power && M2.s.ops.signals && M2.s.journalRead &&
      (M2.s.visited.includes("conductor") || M2.s.finaleDone);
  },
};
M2L.init();

/* ── the train never triggers automatically anymore ── */
const _m2lFinale = M2W.checkFinale.bind(M2W);
M2W.checkFinale = function (areaId) {
  if (!M2.s.approached) return;   // reward intentional action only
  _m2lFinale(areaId);
};

/* ── the yellow line ── */
m2Dress("p7", 0, [
  ["st-edge-hot", "", { title: "The yellow line", yellowline: true }],
]);

M2L.approach = function () {
  if (M2.s.trainHeard || M2.s.trainArrived) {
    M2.caption("You stand at the yellow line. The paint is bright as the day it was stencilled. MIND THE GAP, says the platform, gently, to its one passenger.");
    return;
  }
  if (!M2L.ready()) {
    Sound.page();
    const m = M2M.current();
    M2.caption("You stand at the yellow line a moment. The tracks are quiet. Not yet — the station isn't finished being given back." +
      (m ? ` (${m.name}.)` : ""));
    return;
  }
  M2.s.approached = true;
  M2.save();
  M2.caption("You step up to the yellow line — deliberately, both feet, the way you never let yourself before — and you wait. On purpose. For the first time in two memories, you are early.");
  M2Y.note("c-yellowline", "I walked to the yellow line and waited. Every system I restored is running at my back. Whatever comes next, I asked for it.", true);
  M2S.refreshWorld();
  setTimeout(() => { if (M2.active) M2W.checkFinale("p7"); }, 5200);
  // after the heard-train fade lifts, the arrival begins without needing to walk away
  setTimeout(() => {
    if (M2.active && M2.areaId === "p7" && M2.s.trainHeard && !M2.s.trainArrived) {
      M2.render("p7", 0);
    }
  }, 52000);
};

/* ── boards know the moment ── */
const _m2lRows = M2S.boardRows.bind(M2S);
M2S.boardRows = function () {
  if (M2.s.trainArrived && !M2.s.finaleDone) {
    return ["", "LAST SERVICE     PLATFORM 7    BOARDING", ""];
  }
  if (M2.s.approached && M2.s.trainHeard) {
    return ["", "LAST SERVICE     PLATFORM 7    ARRIVING", ""];
  }
  return _m2lRows();
};

/* ── binding ── */
const _m2lRender = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2lRender(a, v, d);
  const scene = $("m2-stage").lastElementChild;
  if (!scene) return;
  const view = M2_AREAS[a] && M2_AREAS[a].views[v];
  if (view && view.items.some(([, , o]) => o && o.yellowline)) {
    const el = scene.querySelector(".st-edge-hot");
    if (el) el.addEventListener("click", (e) => { e.stopPropagation(); M2L.approach(); });
  }
};

/* ── expanded completion screen ── */
const _m2lComplete = M2F.complete.bind(M2F);
M2F.complete = function () {
  _m2lComplete();
  const ov = $("m2-complete");
  if (!ov) return;
  const s = M2.s;
  // extra stats
  const systems = [s.emLight, s.mainPower, s.clockFound, s.ops.validated,
    s.ops.signals, s.ops.pa, s.verified, s.ops.power].filter(Boolean).length;
  const sides = [s.sidePhone, s.sideKiosk, s.sideDb].filter(Boolean).length;
  const frags = [s.journalRead, ...(s.tapes || []), ...(s.cams || [])].filter(Boolean).length;
  const doneCount = Math.min(s.tokens.length, 14) + (s.tapes || []).length + (s.cams || []).length +
    sides + (s.journalRead ? 1 : 0) + s.visited.length;
  const pct = Math.min(100, Math.round((doneCount / 44) * 100));
  const grid = ov.querySelector(".m2c-stats");
  if (grid) {
    [["Systems restored", systems + " / 8"],
     ["Side missions", sides + " / 3"],
     ["Story fragments", frags],
     ["Completion", pct + "%"]].forEach(([k, v]) => {
      grid.insertAdjacentHTML("beforeend",
        `<div class="stat-cell"><span class="stat-val${v === "100%" ? " gold" : ""}">${v}</span><span class="stat-key">${k}</span></div>`);
    });
  }
  // continue button — offered, never forced
  const row = ov.querySelector(".m2c-btn-row");
  if (row) {
    const btn = document.createElement("button");
    btn.className = "btn-primary ghost";
    btn.textContent = "Continue — Room 304";
    btn.addEventListener("click", () => {
      $("m2c-menu").click();                 // clean up + return to menu…
      Fragments.renderMemorySelect();        // …then straight to the memory timeline
      Fragments.showScreen("title-select");
      // this toast is meant to land on the memory-select screen it just
      // opened — confirm that screen is still the one showing
      toastLater("Room 304 is still surfacing. It will open in a future update — the station will keep.", 5200, 800, true,
        () => $("title-select") && !$("title-select").classList.contains("hidden"));
    });
    row.appendChild(btn);
  }
};
