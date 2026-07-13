/* ═══════════════════════════════════════════════
   MEMORY 02 — OPTIONAL CONTENT: ARCHIVE, ANOMALY, SIDE MISSIONS
   REDESIGNED (playtesting feedback): the old
   "Verify station operations" self-test mission and
   the mission-3 rewrite it depended on are gone —
   there are only the 5 tasks defined in
   platform7-missions.js now. Everything in this file
   is optional flavor: the Station Archive, the First
   Anomaly (a scripted atmosphere beat), the portable
   radio, and 3 side missions. None of it appears in
   the required objectives and none of it gates the
   ending.
   Loads after platform7-missions.js.
   ═══════════════════════════════════════════════ */

"use strict";

const M2O = {
  radioTimer: null,
  init() {
    const d = { anomalySeen: false, sidePhone: false, sideKiosk: false, sideDb: false };
    for (const k in d) if (M2.s[k] === undefined) M2.s[k] = d[k];
    M2.save();
  },
};
M2O.init();

/* ═══════════ STATION ARCHIVE (optional area) ═══════════ */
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
          "Last page: 'She waited past the last train once. I kept the lights on. Some things you don't fix — you just keep them company.'"] }],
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

/* ═══════════ THE FIRST ANOMALY ═══════════
   A scripted, non-interactive mystery beat — pure
   atmosphere, can't be missed or failed. Now
   triggers off the clock being repaired (task 3)
   instead of the cut signal chain, since that's the
   moment the station first has a working "time" for
   the anomaly to interrupt. */
M2O.anomaly = function () {
  if (M2.s.anomalySeen || !M2.active) return;
  M2.s.anomalySeen = true;
  M2.save();
  const root = $("m2");
  root.classList.add("m2-anomaly");
  document.querySelectorAll("#m2-stage .st-digital").forEach((el) => { el.textContent = "22:17"; });
  document.querySelectorAll("#m2-stage .st-board").forEach((el) => {
    el.innerHTML = `<div class="b-row"></div><div class="b-row">22:17&nbsp;&nbsp;&nbsp;22:17&nbsp;&nbsp;&nbsp;22:17&nbsp;&nbsp;&nbsp;22:17</div><div class="b-row"></div>`;
  });
  if (Ambience.started) Ambience.setWeather(0, 0);
  Sound.tone(55, 54, 4, "sine", 0.05);
  setTimeout(() => {
    root.classList.remove("m2-anomaly");
    M2S.refreshWorld();
    M2.applyPhase();
    Ambience.burst(300, 0.6, 0.03, 0.05);
    setTimeout(() => {
      M2.caption("For six seconds, every clock, board, and display in Northgate read 22:17 — all of them, at once. Then they went back to your time, and the station carried on as if you had imagined it. You did not imagine it.");
      M2Y.mark2217();
      M2Y.note("c-anomaly", "THE ANOMALY: the whole station flashed 22:17 simultaneously, then resumed. The systems obey my clock — except, for six seconds, they obeyed something else.", true);
    }, 2500);
  }, 6000);
};
const _m2oRefresh = M2S.refreshWorld.bind(M2S);
M2S.refreshWorld = function () {
  _m2oRefresh();
  if (M2.s.clockFound && !M2.s.anomalySeen && !M2O._anomalyQueued) {
    M2O._anomalyQueued = true;
    setTimeout(() => M2O.anomaly(), 22000);
  }
};

/* ═══════════ SIDE MISSIONS (optional, bonus tokens only) ═══════════ */
// 1) the emergency phone (waiting hall, view 1)
(() => {
  const ph = M2_AREAS.waiting.views[1].items.find(([, , o]) => o && o.title === "Emergency phone");
  if (ph) ph[2].lore.unshift(() => {
    if (!M2.s.emLight) return "The emergency phone hangs dead on its cord. Phones need a station before they can need answering.";
    if (!M2.s.sidePhone) {
      M2.s.sidePhone = true;
      M2.s.tokens.push("t12");
      M2.save(); M2.refreshTokens();
      Sound.pickup();
      M2Y.note("c-phone", "I repaired the emergency phone. It rang once, immediately — then stopped before I could lift it. Behind the coin plate, an old station token. Phones and I have history.", true);
      return "You jiggle the frayed cord back into its cradle. The phone rings once — immediately, as if it had been waiting in a queue — and stops before your hand arrives. In the coin return: a station token, and your own pulse.";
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
  if (!M2.s.emLight) { M2.caption("An information kiosk, dark. Information requires a station with something to say."); return; }
  if (!M2.s.sideKiosk) {
    M2.s.sideKiosk = true;
    M2.s.tokens.push("t13");
    M2.save(); M2.refreshTokens();
    el.classList.add("fixed");
    Sound.pickup();
    M2Y.note("c-kiosk", "The information kiosk boots to WELCOME TO NORTHGATE and lists today's services as: —. A dash. The most honest sign in the station. Its maintenance tray held a token.", false);
    M2.caption("You reseat the loose display ribbon and the kiosk blooms: WELCOME TO NORTHGATE. SERVICES TODAY: —. A single dash, perfectly centered, tells no lies. In the maintenance tray: a station token.");
    return;
  }
  M2.caption("WELCOME TO NORTHGATE. SERVICES TODAY: —. The kiosk stands by its dash.");
};
M2O.lpdb = function () {
  if (!M2.s.emLight) { M2.caption("A terminal for the lost property ledger, dead. The paper tags have outlasted it. Paper usually wins."); return; }
  if (!M2.s.sideDb) {
    M2.s.sideDb = true;
    M2.s.tokens.push("t14");
    M2.save(); M2.refreshTokens();
    Sound.pickup();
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
