/* ═══════════════════════════════════════════════
   MEMORY 02 — SPRINT 4 LAYER: CROSSING TO P7
   The Conductor's Office + journal, Platform 7's
   frozen-pristine state, the immovable clock, the
   hush, the clear Last Announcement, and the
   mission split (Reach P7 / Board the Last Train).
   Loads after platform7-operations.js.
   ═══════════════════════════════════════════════ */

"use strict";

const M2C = {
  init() {
    const d = { journalRead: false, hushed: false, lastAnnounced: false };
    for (const k in d) if (M2.s[k] === undefined) M2.s[k] = d[k];
    if (M2.s.finaleDone && !M2.s.journalRead) M2.s.journalRead = true; // grandfather
    M2.save();
  },
};
M2C.init();

/* ═══════════ MISSION SPLIT ═══════════ */
(() => {
  const idx = M2_MISSIONS.findIndex((m) => m.id === "m4");
  if (idx === -1) return;
  M2_MISSIONS.splice(idx, 1,
    { id: "m4", name: "Reach Platform 7",
      objs: [
        { t: "Find a safe route across the tracks", done: () => M2.s.ops.signals },
        { t: "Enter the Conductor's Office", done: () => M2.s.visited.includes("conductor") || M2.s.finaleDone },
        { t: "Recover the Conductor's Log", done: () => M2.s.journalRead },
        { t: "Restore train service", done: () => M2.s.ops.power },
      ],
      hint: () => !M2.s.ops.signals
        ? "Nobody walks live tracks. The signal frame routes the maintenance siding — set the points per the office diagram and the crossing is protected."
        : !M2.s.visited.includes("conductor")
          ? "Since the self-test flagged Platform 7, a door at the platform's end reads CONDUCTOR. The interlock released it. It's been waiting to be noticed."
          : !M2.s.journalRead
            ? "The conductor kept a journal. Red cover, desk drawer, the office. Logs outlast the people who keep them — that's the whole point of logs."
            : "Traction latches on shore supply — after 21:00, says the tunnel console. Set the clock, throw the breakers, give the platform its train back.",
      complete: "MISSION COMPLETE — Platform 7 stands ready: signals green, boards live, one service inbound." },
    { id: "m5", name: "Board the Last Train",
      objs: [
        { t: "Hear it", done: () => M2.s.trainHeard },
        { t: "Meet it", done: () => M2.s.trainArrived },
        { t: "Board it", done: () => M2.s.finaleDone },
      ],
      hint: () => "The boards say SERVICE READY. Platform 7. It has waited this long — it will wait for you to be ready too.",
      complete: null },
  );
  // renormalize announcements after the split
  let done = 0;
  for (const m of M2_MISSIONS) { if (m.objs.every((o) => o.done())) done++; else break; }
  if (M2.s.missionSeen > done || M2.s.finaleDone) M2.s.missionSeen = done;
  M2.save();
})();

/* ═══════════ THE CONDUCTOR'S OFFICE ═══════════ */
M2_AREAS.conductor = {
  name: "CONDUCTOR'S OFFICE", prereq: "p7",
  views: [
    { bg: "m2bg-conductor", items: [
      ["st-floor", ""],
      ["st-lamp", "left:36%;top:10%;width:160px"],
      ["st-manifest m2-lore", "left:14%;bottom:34%", { title: "Train manifests",
        lore: ["Manifests in a wire tray, one per service, passenger counts entered in pencil. The evening services list 0, 0, 0 — and one manifest, the 20:15, lists simply: 'HELD FOR 1.'",
          "Held for one. Trains are not held for one. Except, apparently, here, once, forever."] }],
      ["st-manifest m2-lore", "left:30%;bottom:32%;transform:rotate(3deg)", { title: "Departure schedule",
        lore: ["The working schedule, annotated in red: the 20:15 is struck through, and beside it, rewritten by hand three times, each smaller than the last — HELD. HELD. held."] }],
      ["st-journal m2-lore", "right:34%;bottom:33%", { title: "The Conductor's Journal", journal: true }],
      ["st-radio m2-lore", "right:16%;bottom:34%", { title: "Emergency radio",
        lore: ["The office's emergency set, tuned to dispatch, volume at maximum. Whoever sat here wanted to be sure of hearing an instruction that never came.",
          "A card taped to it: IN THE EVENT OF SERVICE SUSPENSION, AWAIT FURTHER INSTRUCTION. Underneath, in pen: 'still waiting.'"] }],
      ["st-locker1 m2-lore", "left:52%;bottom:28%", { title: "Personal locker",
        lore: ["The conductor's locker: a pressed spare uniform, polished shoes, and a staff photograph taped inside the door — a dozen smiling people on Platform 1. One face is scratched out, carefully, down to the paper.",
          "Not torn out. Not inked over. Scratched — the way you erase someone you cannot stop looking at."] }],
      ["st-crane m2-lore", "left:44%;bottom:26%", { title: "A paper crane",
        lore: ["A child's paper crane on the desk, folded from a used ticket. Somebody small waited in this office once, and somebody patient taught them cranes."] }],
      ["st-cup m2-lore", "left:22%;bottom:26%", { title: "An unsigned letter",
        lore: ["A letter in the out-tray, addressed to the regional office, apologizing — for what, it never quite says. Three drafts deep, each stopping at the same sentence: 'I should have—'. Unsigned. Unsent. Understood."] }],
      ["st-manifest m2-lore", "right:22%;bottom:26%;transform:rotate(-4deg)", { title: "Inspection report",
        lore: ["PLATFORM 7 — QUARTERLY INSPECTION. Filled out completely, dated the 14th of October, never submitted. Every box ticked SATISFACTORY except the last, left blank: GENERAL REMARKS.",
          "What do you write in GENERAL REMARKS about a platform where nothing is wrong and nothing is right?"] }],
      ["st-ticketstub m2-lore", "left:66%;bottom:27%", { title: "A boarding pass",
        lore: [() => { M2Y.mark2217(); return "A boarding pass, fully punched and validated — with no passenger name. The NAME field isn't blank; it's worn, as if written and erased and written and erased. The validation stamp reads 22:17."; }] }],
      ["st-exit", "left:6%;bottom:9%", { exit: "p7", label: "← Platform 7" }],
    ]},
  ],
};

/* the door appears at the platform's end once operations are verified */
m2Dress("p7", 0, [
  ["st-exit", "left:24%;bottom:9%", { label: "Conductor's Office →", exit: "conductor",
    lockedExitFn: () => M2.s.verified || M2.s.finaleDone ? null
      : "A narrow door at the platform's end: CONDUCTOR. Held by the station interlock — it releases only for verified operations. The self-test would know." }],
]);

/* ── Platform 7 props: someone was expected ── */
m2Dress("p7", 0, [
  ["st-flowers m2-lore", "left:56%;bottom:33%", { title: "A bouquet",
    lore: ["A bouquet laid on the platform, wrapped in paper gone soft. The flowers should be dust. They are merely tired. Nothing on this platform has been allowed to finish anything."] }],
  ["st-luggage m2-lore", "left:14%;bottom:32%", { title: "A suitcase, upright",
    lore: ["A suitcase standing upright, handle raised, positioned exactly where the third carriage door would open. Packed by someone who had measured this platform in evenings."] }],
  ["st-tablenews m2-lore", "left:70%;bottom:30%", { title: "A newspaper",
    lore: [() => { M2Y.mark2217(); return "A newspaper on the bench, dated the 14th of October — years old and crisp as this morning. The crossword is untouched except one answer, 7 down: WAIT."; }] }],
  ["st-cup m2-lore", "left:38%;bottom:31%", { title: "An untouched coffee",
    lore: ["A full coffee on the platform edge, lid on, sleeve on, name on the cup in kiosk marker: no name, just a small drawn heart. Never drunk. Never cold, either, you suspect, if you checked. You don't check."] }],
  ["st-ticketstub m2-lore", "right:38%;bottom:30%", { title: "An unused ticket",
    lore: ["A ticket on the bench's empty seat: RIVERSIDE — SINGLE. Unpunched, unridden, facing the tracks. The bench holds one person's worth of empty space beside it, exactly."] }],
]);

/* the platform clock cannot be changed */
(() => {
  const clk = M2_AREAS.p7.views[0].items.find(([, , o]) => o && o.title === "Platform clock");
  if (clk) clk[2].lore.unshift(() =>
    M2.s.mainPower
      ? "Every restored clock in Northgate is running now — you can hear them if you stand still. This one reads 22:17. The master clock has no authority here, and both of you know it."
      : "22:17. Whatever the station's other clocks decide to believe, this one has already decided.");
})();

/* ═══════════ THE JOURNAL ═══════════ */
M2C.readJournal = function () {
  const first = !M2.s.journalRead;
  M2.s.journalRead = true;
  M2.save();
  Sound.page();
  M2S.panel("THE CONDUCTOR'S JOURNAL", "RED COVER · WATER-SWOLLEN · LAST OF ELEVEN VOLUMES",
    `<div class="cj-entry"><p class="cj-date">SEPTEMBER 3</p>
      <p class="cj-text">Quiet week. The 20:15 down to four regulars. Head office wants the route reviewed. I said review it in winter, when people need it most. Bought the machine kiosk girl an umbrella stand — she keeps losing them to the wind.</p></div>
     <div class="cj-entry"><p class="cj-date">SEPTEMBER 27</p>
      <p class="cj-text">The woman from the evening platform asked me today how long a train can be held. Regulations say ninety seconds. I said ten minutes. I don't know why I said ten minutes. She thanked me like I'd given her something.</p></div>
     <div class="cj-entry"><p class="cj-date">OCTOBER 9</p>
      <p class="cj-text">Route review confirmed. The 20:15 finishes end of month. Haven't told her. She buys two seats. I keep thinking about the second seat. It isn't my business. It has become the whole station's business without anyone saying so.</p></div>
     <div class="cj-entry"><p class="cj-date">OCTOBER 14</p>
      <p class="cj-text">Last 20:15 tonight. She's out there already, hours early, sitting straight the way she does. Gareth's put the kettle on twice for her. If he comes — the man from the photographs she doesn't know I've noticed — I'll hold the doors. Ninety seconds, ten minutes, all night. Some things a timetable can lose gracefully.</p></div>
     <div class="cj-entry"><p class="cj-date">OCTOBER 14 — LATER</p>
      <p class="cj-text">Train's gone. She hasn't. Won't hear of the last connection. Says he still might, and looks at the clock like it owes her. I've locked nothing. Left the lights. If she's staying, the station stays. I'll write up the—</p></div>
     <p class="cj-last">22:17</p>
     <p class="panel-note">The entry stops mid-word. The next page is not blank — there is no next page. The remaining leaves have been removed with a blade, cleanly, every one.</p>`);
  if (first) {
    M2Y.mark2217();
    M2Y.note("c-journal", "The Conductor's Journal: she waited past the last train, and the conductor kept the station open around her. The final entry cuts off mid-word at 22:17 — and every page after has been removed with a blade.", true);
    M2S.log("CONDUCTOR'S LOG RECOVERED — final entry 14 OCT, ends mid-word.");
    setTimeout(() => M2M.check(), 1200);
    setTimeout(() => M2C.hush(), 9000);
  }
};

/* ═══════════ THE HUSH ═══════════ */
M2C.hush = function () {
  if (M2.s.hushed || !M2.s.verified) return;
  M2.s.hushed = true;
  M2.save();
  $("m2").classList.add("hushed");
  if (Ambience.started) Ambience.setWeather(0.02, 0.012);
  if (M2.humGain) M2.humGain.gain.setTargetAtTime(0.006, Sound.ctx.currentTime, 6);
  setTimeout(() => M2.caption("Somewhere in the last few minutes, the station went quiet around you. No announcements. The rain down to a whisper. Only your footsteps, the wind, and — far off — the rails. It is not silence. It is a held breath."), 2500);
  M2Y.note("c-hush", "The station has stopped talking. Every restored system is running, and all of it is holding its breath toward Platform 7.");
};
/* announcements and radio respect the hush */
const _m2cAnnounce = M2W.announce.bind(M2W);
M2W.announce = function () { if (!M2.s.hushed) _m2cAnnounce(); };
const _m2cRadio = M2O.radio.bind(M2O);
M2O.radio = function () { if (!M2.s.hushed) _m2cRadio(); };

/* ═══════════ THE LAST ANNOUNCEMENT ═══════════ */
const _m2cFinale = M2W.checkFinale.bind(M2W);
M2W.checkFinale = function (areaId) {
  if (M2.s.trainHeard || !M2.s.ops.power) return;
  if (!["p1", "p2", "p7"].includes(areaId)) return;
  if (!M2.s.lastAnnounced) {
    M2.s.lastAnnounced = true;
    M2.save();
    M2C.hush();
    // for the first time, the tannoy is perfectly clear
    setTimeout(() => M2S.chime(), 1500);
    setTimeout(() => M2.caption("A voice — and for the first time in this entire station, it is perfectly clear: “The final service is now arriving…”"), 3000);
    setTimeout(() => M2.caption("“…Platform 7.” No destination. No train number. No time. And then nothing at all."), 7600);
    setTimeout(() => { if (M2.active) _m2cFinale(areaId); }, 11500);
    return;
  }
  _m2cFinale(areaId);
};

/* ═══════════ INTEGRATION ═══════════ */
const _m2cRender = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2cRender(a, v, d);
  const scene = $("m2-stage").lastElementChild;
  if (!scene) return;
  if (a === "p7" && (M2.s.verified || M2.s.finaleDone)) scene.classList.add("m2-pristine");
  $("m2").classList.toggle("hushed", !!M2.s.hushed);
  const view = M2_AREAS[a] && M2_AREAS[a].views[v];
  if (view && view.items.some(([, , o]) => o && o.journal)) {
    const el = scene.querySelector(".st-journal");
    if (el) el.addEventListener("click", (e) => { e.stopPropagation(); M2C.readJournal(); });
  }
};

const _m2cFirst = M2.onFirstVisit.bind(M2);
M2.onFirstVisit = function (a) {
  _m2cFirst(a);
  if (a === "conductor") setTimeout(() =>
    M2.caption("The Conductor's Office. Small, warm-colored, and arranged like a held pose — the room of a man who stepped out to check on a passenger and meant to come straight back."), 800);
};
