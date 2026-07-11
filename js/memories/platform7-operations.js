/* ═══════════════════════════════════════════════
   MEMORY 02 — SPRINT 3 LAYER: STATION OPERATIONS
   Verification objective + self-test ending, the
   Station Archive, the portable radio, three side
   missions, and the First Anomaly (the 22:17
   takeover). The spec's comms/clock/signal/PA
   rooms map onto the existing Signal Control
   systems rather than duplicating them.
   Loads after platform7-generators.js.
   ═══════════════════════════════════════════════ */

"use strict";

const M2O = {
  radioTimer: null,
  init() {
    const d = { verified: false, anomalySeen: false,
      sidePhone: false, sideKiosk: false, sideDb: false };
    for (const k in d) if (M2.s[k] === undefined) M2.s[k] = d[k];
    if (M2.s.finaleDone && !M2.s.verified) M2.s.verified = true; // grandfather finished runs
    M2.save();
  },
};
M2O.init();

/* ═══════════ MISSION 3 REWRITE ═══════════ */
(() => {
  const m3 = M2_MISSIONS.find((m) => m.id === "m3");
  if (!m3) return;
  m3.name = "Restore station operations";
  m3.objs = [
    { t: "Reach Signal Control", done: () => M2.s.visited.includes("control") },
    { t: "Synchronize the master clock", done: () => M2.s.clockFound },
    { t: "Restore the departure boards", done: () => M2.s.ops.validated },
    { t: "Activate the signal network", done: () => M2.s.ops.signals },
    { t: "Repair the PA schedule feed", done: () => M2.s.ops.pa },
    { t: "Verify station operations", done: () => M2.s.verified },
  ];
  m3.hint = () => !M2.s.visited.includes("control")
    ? "Signal Control, past the Station Master's office. Door's power-held. You have power now."
    : !M2.s.clockFound
      ? "Clock maintenance manual, page one: 'the master movement is in Signal Control. All station timing derives from it.' Wind it and the station has a now again."
      : !M2.s.ops.validated
        ? "Boards come up when the gates see a passenger. Ticket office keeps hours (the machine states them); a printed ticket wants validating at a gate while its service is BOARDING."
        : !M2.s.ops.signals
          ? "Signal calibration guide: 'points move only per the documented route.' The route diagram is in the Station Master's office. It kept everything."
          : !M2.s.ops.pa
            ? "PA repair checklist, last item: 'schedule feed follows routing. Announcements auto-play at service times.' Stand the clock inside the 20:04 window and let it speak."
            : "Engineer's notebook, final page: 'after any full restart — RUN THE SELF-TEST. Console, Signal Control. Verify everything. Trust nothing.'";
  m3.complete = "MISSION COMPLETE — station operations verified. Northgate is, by every measure it owns, a working station again.";
})();

/* status board gains the boards row */
M2M.statusRows = function () {
  const s = M2.s;
  const dot = (c) => `<span class="sdot ${c}"></span>`;
  const rows = [
    ["POWER", s.mainPower ? ["green", "Main"] : s.emLight ? ["amber", "Emergency"] : ["red", "Offline"]],
    ["COMMUNICATIONS", s.ops.pa ? ["green", "Online"] : s.ops.signals ? ["amber", "Feed only"] : ["red", "Offline"]],
    ["DEPARTURE BOARDS", s.ops.validated ? ["green", "Live"] : s.clockFound ? ["amber", "Standby"] : ["red", "Dark"]],
    ["SIGNALS", s.ops.signals ? ["green", "Routed"] : s.ops.validated ? ["amber", "Interlock free"] : ["red", "Offline"]],
    ["PLATFORM 7", s.ops.power ? ["green", "Energized"] : s.verified ? ["amber", "Under investigation"] : s.clockFound ? ["amber", "Limited power"] : ["red", "Dark"]],
    ["TRAIN SERVICE", s.trainArrived ? ["green", "Boarding"] : s.trainHeard ? ["amber", "Inbound"] : ["red", "Suspended"]],
  ];
  return `<div class="m2-status">` + rows.map(([k, [c, v]]) =>
    `<div class="m2-status-row">${dot(c)}${k}<span class="sval">${v}</span></div>`).join("") + `</div>`;
};

/* ═══════════ STATION ARCHIVE (new area) ═══════════ */
M2_AREAS.archive = {
  name: "STATION ARCHIVE", prereq: "office",
  views: [
    { bg: "m2bg-office m2-lf", items: [
      ["st-floor", ""],
      ["st-lamp flicker", "left:34%;top:10%;width:180px"],
      ["st-archive m2-lore", "left:8%;bottom:28%", { title: "Records shelving",
        lore: ["Decades of station records in ribbon-tied boxes: incident books with no incidents, staffing rotas, a complaints file containing one complaint (pigeons; unresolved).",
          "The boxes are labeled by year. The last box is half the thickness of the others, as if the year itself ran short."] }],
      ["st-recordbox m2-lore", "left:42%;bottom:34%", { title: "The Platform 7 file",
        lore: ["A box out of order on the table: PLATFORM 7 — CONSTRUCTION & COMMISSIONING. The papers inside are wrong. Requisitions with no supplier. Drawings signed by no engineer. A commissioning date that predates its own approval.",
          "The final page is a single line, typed: 'PLATFORM 7 ENTERS SERVICE AS REQUIRED.' As required by whom is not recorded anywhere in this building."] }],
      ["st-recordbox m2-lore", "right:30%;bottom:30%", { title: "Engineer's notebook",
        lore: ["A private notebook among the public records — M.'s, by the hand. Circuit sketches, tea stains, and marginalia: 'clock gains nothing, loses nothing. 31 yrs. never seen a movement like it.'",
          "Last page: 'After any full restart — RUN THE SELF-TEST. Verify everything. Trust nothing. Especially the clock.' The last three words are underlined into the next page."] }],
      ["st-radio m2-lore", "left:64%;bottom:26%", { title: "A portable radio", pickup: "radio" }],
      ["st-exit", "left:6%;bottom:9%", { exit: "office", label: "← Office" }],
    ]},
  ],
};
// door from the office
m2Dress("office", 0, [
  ["st-exit", "right:6%;bottom:20%", { exit: "archive", label: "Station Archive →" }],
]);

Object.assign(M2_KIT, {
  radio: { name: "Station Radio", icon: "st-radio",
    desc: "A maintenance-band portable, battery miraculously willing. It picks up whatever the station still says to itself." },
});
M2M.pickupLines.radio = "The station radio crackles on in your hand — maintenance band, mostly silence, occasionally not.";

/* ── Radio broadcasts: never the story, always the edges of it ── */
M2O.BROADCASTS = [
  "RADIO — a weather service, looping: “…rain continuing overnight… clearing toward morning… rain continuing overnight…” It has been almost morning for years.",
  "RADIO — a maintenance channel: “…reminder to all stations: verify operations after any full restart…” Then carrier hiss, patient as rain.",
  "RADIO — a voice mid-list: “…platforms one through six report nominal…” The list ends there. It always ends there.",
  "RADIO — dispatch, faint: “…last service confirmations outstanding: one…” A pen clicks. The channel closes.",
  "RADIO — nothing. Carrier wave. But tuned, somehow, like silence being broadcast on purpose.",
  "RADIO — a time signal, six pips. You count seven. You recount. Six. You leave it alone.",
];
M2O.radio = function () {
  if (!M2M.has("radio") || !M2.active || document.hidden || Math.random() > 0.4) return;
  Sound.tone(1800, 1700, 0.06, "square", 0.03);
  Ambience.burst(1500, 0.8, 0.02, 0.1);
  const line = this.BROADCASTS[Math.floor(Math.random() * this.BROADCASTS.length)];
  setTimeout(() => {
    M2.caption(line);
    const c = $("m2-caption");
    if (c) c.classList.add("radio");
  }, 700);
};

/* ═══════════ THE FIRST ANOMALY ═══════════ */
M2O.anomaly = function () {
  if (M2.s.anomalySeen || !M2.active) return;
  M2.s.anomalySeen = true;
  M2.save();
  const root = $("m2");
  // the takeover: every display, at once
  root.classList.add("m2-anomaly");
  document.querySelectorAll("#m2-stage .st-digital").forEach((el) => { el.textContent = "22:17"; });
  document.querySelectorAll("#m2-stage .st-board").forEach((el) => {
    el.innerHTML = `<div class="b-row"></div><div class="b-row">22:17&nbsp;&nbsp;&nbsp;22:17&nbsp;&nbsp;&nbsp;22:17&nbsp;&nbsp;&nbsp;22:17</div><div class="b-row"></div>`;
  });
  const flap = document.querySelector("#m2-panel .flap");
  if (flap) flap.textContent = "22:17";
  // sound drops out; one low tone
  if (Ambience.started) Ambience.setWeather(0, 0);
  Sound.tone(55, 54, 4, "sine", 0.05);
  // and then everything returns, and nothing acknowledges it
  setTimeout(() => {
    root.classList.remove("m2-anomaly");
    M2S.refreshWorld();
    M2S.applyTime();
    M2.applyPhase();
    Ambience.burst(300, 0.6, 0.03, 0.05);
    setTimeout(() => {
      M2.caption("For six seconds, every clock, board, and display in Northgate read 22:17 — all of them, at once. Then they went back to your time, and the station carried on as if you had imagined it. You did not imagine it.");
      M2Y.mark2217();
      M2Y.note("c-anomaly", "THE ANOMALY: the whole station flashed 22:17 simultaneously, then resumed. The systems obey my clock — except, for six seconds, they obeyed something else.", true);
      M2S.log("TIMING ANOMALY — all displays read 22:17 for approx. six seconds. No fault found.");
    }, 2500);
  }, 6000);
};
// trigger: shortly after the signal network comes up — the "everything finally works" midpoint
const _m2oRefresh = M2S.refreshWorld.bind(M2S);
M2S.refreshWorld = function () {
  _m2oRefresh();
  if (M2.s.ops.signals && !M2.s.anomalySeen && !M2O._anomalyQueued) {
    M2O._anomalyQueued = true;
    setTimeout(() => M2O.anomaly(), 22000);
  }
};

/* ═══════════ VERIFICATION (the sprint's ending) ═══════════ */
M2O.selfTest = function (box) {
  const rows = [
    ["POWER BUS", 800], ["DEPARTURE BOARDS", 1900], ["SIGNAL NETWORK", 3000],
    ["P.A. FEED", 4100], ["PLATFORM SYSTEMS", 5200],
  ];
  const wrap = document.createElement("div");
  wrap.className = "ops-selftest";
  box.appendChild(wrap);
  rows.forEach(([name, t]) => setTimeout(() => {
    if (!document.body.contains(wrap)) return;
    Sound.tone(900, 880, 0.05, "square", 0.04);
    wrap.insertAdjacentHTML("beforeend", `<div class="stest">${name} … <b>OK</b></div>`);
  }, t));
  setTimeout(() => {
    if (document.body.contains(wrap))
      wrap.insertAdjacentHTML("beforeend", `<div class="stest">PLATFORM 7 … <b style="color:#c99a3c">UNVERIFIED</b></div>`);
    Sound.tone(500, 480, 0.2, "square", 0.05);
  }, 6300);
  setTimeout(() => {
    M2S.closePanel();
    M2.s.verified = true;
    M2.save();
    M2S.chime();
    setTimeout(() => M2.caption("“The next service…”"), 1400);
    setTimeout(() => M2.caption("“…Platform 7.”"), 4800);
    setTimeout(() => {
      M2S.log("STATION OPERATIONS VERIFIED — all systems OK. Platform 7: unverified.");
      M2Y.note("c-verify", "The self-test passed everything except Platform 7. UNVERIFIED, it said — a word that sounds like a shrug and lands like a door opening.");
      M2M.check();
      M2S.refreshWorld();
    }, 8000);
  }, 8200);
};
// the verify control appears on the master console once the chain is done
const _m2oConsole = M2S.openConsole.bind(M2S);
M2S.openConsole = function () {
  _m2oConsole();
  const box = document.querySelector("#m2-panel .m2-panel-box");
  if (!box || M2.s.verified) return;
  const o = M2.s.ops;
  if (M2.s.clockFound && o.validated && o.signals && o.pa) {
    const btn = document.createElement("button");
    btn.className = "ops-btn";
    btn.style.cssText = "display:block;margin:16px auto 0;font-size:0.9rem;padding:12px 26px";
    btn.textContent = "RUN STATION SELF-TEST";
    btn.addEventListener("click", () => { btn.remove(); M2O.selfTest(box); Sound.click(); });
    box.appendChild(btn);
  }
};

/* ═══════════ SIDE MISSIONS ═══════════ */
// 1) the emergency phone (waiting hall, view 1)
(() => {
  const ph = M2_AREAS.waiting.views[1].items.find(([, , o]) => o && o.title === "Emergency phone");
  if (ph) ph[2].lore.unshift(() => {
    if (!M2.s.mainPower) return "The emergency phone hangs dead on its cord. Phones need a station before they can need answering.";
    if (!M2.s.sidePhone) {
      if (!M2M.has("gloves")) return "With power up, the phone hums — but the handset cord is frayed to the copper. Rubber gloves and thirty seconds would fix it. M. would insist on the gloves.";
      M2.s.sidePhone = true;
      M2.s.tokens.push("t12");
      M2.save(); M2.refreshTokens();
      Sound.pickup();
      M2S.log("EMERGENCY PHONE REPAIRED — line restored.");
      M2Y.note("c-phone", "I repaired the emergency phone. It rang once, immediately — then stopped before I could lift it. Behind the coin plate, an old station token. Phones and I have history.", true);
      return "Gloves on, cord spliced, plate closed. The phone rings once — immediately, as if it had been waiting in a queue — and stops before your hand arrives. In the coin return: a station token, and your own pulse.";
    }
    return "The repaired phone keeps its dial tone like a held breath. It has not rung again. You check more often than you'd admit.";
  });
})();
// 2) information kiosk (ticket hall)
m2Dress("tickethall", 0, [
  ["st-kiosk m2-lore", "left:70%;bottom:27%", { title: "Information kiosk", kiosk: true }],
]);
// 3) lost property database (lost & found)
m2Dress("lostfound", 0, [
  ["st-monitor m2-lore", "right:12%;bottom:44%", { title: "Lost property terminal", lpdb: true }],
]);

M2O.kiosk = function (el) {
  if (!M2.s.mainPower) { M2.caption("An information kiosk, dark. Information requires a station with something to say."); return; }
  if (!M2.s.sideKiosk) {
    M2.s.sideKiosk = true;
    M2.s.tokens.push("t13");
    M2.save(); M2.refreshTokens();
    el.classList.add("fixed");
    Sound.pickup();
    M2S.log("INFORMATION KIOSK RESTORED — display ribbon reseated.");
    M2Y.note("c-kiosk", "The information kiosk boots to WELCOME TO NORTHGATE and lists today's services as: —. A dash. The most honest sign in the station. Its maintenance tray held a token.", false);
    M2.caption("You reseat the loose display ribbon and the kiosk blooms: WELCOME TO NORTHGATE. SERVICES TODAY: —. A single dash, perfectly centered, tells no lies. In the maintenance tray: a station token.");
    return;
  }
  M2.caption("WELCOME TO NORTHGATE. SERVICES TODAY: —. The kiosk stands by its dash.");
};
M2O.lpdb = function () {
  if (!M2.s.mainPower) { M2.caption("A terminal for the lost property ledger, dead. The paper tags have outlasted it. Paper usually wins."); return; }
  if (!M2.s.sideDb) {
    M2.s.sideDb = true;
    M2.s.tokens.push("t14");
    M2.save(); M2.refreshTokens();
    Sound.pickup();
    M2S.log("LOST PROPERTY DATABASE ONLINE — 241 entries recovered.");
    M2Y.note("c-lpdb", "The lost property database holds 241 entries. 240 were logged by staff. Entry #0241 — the umbrella, recovered Platform 7, 22:17 — was logged by USER: SYSTEM. No one typed it. It typed itself.", true);
    M2Y.mark2217();
    M2.caption("The terminal grinds awake and rebuilds its index: 241 ENTRIES RECOVERED. The last one is the umbrella — PLATFORM 7, 22:17 — logged by USER: SYSTEM. Every other entry has a person's initials. Taped under the keyboard, someone's lucky token.");
    return;
  }
  M2.caption("241 entries, one logged by nobody. The cursor blinks after it, wanting a 242 it will never get.");
};

/* token counter understands multiple bonus tokens */
M2.refreshTokens = function () {
  const n = M2.s.tokens.length;
  const extra = Math.max(0, n - 10);
  $("m2-tokens").innerHTML = `TOKENS <b>${Math.min(n, 10)}${extra ? "+" + extra : ""}</b>/10`;
};

/* ═══════════ INTEGRATION ═══════════ */
const _m2oRender = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2oRender(a, v, d);
  const scene = $("m2-stage").lastElementChild;
  if (!scene) return;
  const view = M2_AREAS[a] && M2_AREAS[a].views[v];
  if (!view) return;
  view.items.forEach(([, , o]) => {
    if (!o) return;
    if (o.kiosk) { const el = scene.querySelector(".st-kiosk"); if (el) {
      el.classList.toggle("fixed", M2.s.sideKiosk);
      el.addEventListener("click", (e) => { e.stopPropagation(); M2O.kiosk(el); }); } }
    if (o.lpdb) {
      const mons = scene.querySelectorAll(".st-monitor");
      const el = mons[mons.length - 1];
      if (el) el.addEventListener("click", (e) => { e.stopPropagation(); M2O.lpdb(); });
    }
  });
};

const _m2oAmb = M2.startAmbience.bind(M2);
M2.startAmbience = function () {
  _m2oAmb();
  M2O.radioTimer = setInterval(() => M2O.radio(), 83000);
  this.timers.push(M2O.radioTimer);
};

const _m2oFirst = M2.onFirstVisit.bind(M2);
M2.onFirstVisit = function (a) {
  _m2oFirst(a);
  if (a === "archive") setTimeout(() =>
    M2.caption("The station archive. Everything a railway writes down, kept in the dark where paper lives longest."), 700);
};
