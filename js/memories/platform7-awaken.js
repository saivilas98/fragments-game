/* ═══════════════════════════════════════════════
   MEMORY 02 — SPRINT 4: THE STATION AWAKENS
   Emotional escalation only. Stage-gated dressing,
   an evolving soundscape, living-memory deltas,
   Platform 7 as centerpiece, adaptive announcements
   with one personal moment, and the finale:
   a train heard, never seen.
   Loads after platform7-story.js.
   ═══════════════════════════════════════════════ */

"use strict";

const M2W = {
  escGain: null, ventGain: null,
  annTimer: null,
  init() {
    if (M2.s.trainHeard === undefined) M2.s.trainHeard = false;
    if (M2.s.personalAnn === undefined) M2.s.personalAnn = false;
  },
};
M2W.init();

/* ═══════════ STAGE-GATED DRESSING ═══════════ */

// State 2+: the machines get their lights back (CSS handles glow)
// State 3+: ads cycle, escalator runs, robot wakes briefly, edge lights, steam
m2Dress("tickethall", 0, [
  ["st-adpanel need-s3 m2-lore", "right:8%;bottom:34%", { title: "Advertising panel",
    lore: ["The ad panel cycles again: a beach, a watch, a bank. Advertising to nobody, beautifully. The bank ad promises 'time that works for you.' The station declines to comment."] }],
  ["st-robot need-s3 m2-lore", "left:8%;bottom:22%", { title: "Cleaning robot dock",
    lore: ["A floor-cleaning robot on its dock. As you watch, it lights up, rolls one hopeful half-meter, pauses — and reverses back to exactly where it was. It remembered. Then it remembered better."] }],
]);
m2Dress("waiting", 0, [
  ["st-escalator need-s3 m2-lore", "right:12%;bottom:26%", { title: "Escalator",
    lore: ["The escalator to the footbridge is running again, patient as a millwheel, carrying no one up to a bridge that leads to more of the same station.",
           "You ride it once, up and back down. Somewhere a counter records the station's only passenger."] }],
  ["st-fog need-s4", "bottom:22%"],
]);
m2Dress("p1", 0, [
  ["st-edgelights need-s3", ""],
  ["st-steamjet need-s3", "left:12%;bottom:30%"],
]);
m2Dress("p2", 0, [
  ["st-edgelights need-s3", ""],
  ["st-fog need-s4", "bottom:20%"],
]);
m2Dress("p7", 0, [
  ["st-edgelights need-s3", ""],
  ["st-lineend", ""],
  ["st-rainbeyond", ""],
  ["st-board main need-s3", "left:50%;top:30%;transform:translateX(-50%) scale(0.8)", { board: true }],
  ["st-fog need-s4", "bottom:20%"],
  ["st-steamjet need-s4", "right:30%;bottom:32%"],
]);
m2Dress("entrance", 0, [
  ["st-adpanel need-s3", "right:30%;bottom:26%"],
]);

/* ── Living memories: revisits find the memory clearer ── */
m2Dress("waiting", 0, [
  ["st-tablenews need-s3 m2-lore", "left:38%;bottom:23%", { title: "The newspaper",
    lore: [() => { M2Y.note("c-news", "The waiting-hall newspaper has turned a page on its own. The memory is still settling.");
      return "The newspaper on the bench — you'd swear it was folded to the rail schedules. It has turned a page: the crossword now, half done, in two different pens. Two people took turns at it once."; }] }],
]);
m2Dress("p1", 0, [
  ["st-cup need-s3 m2-lore", "left:36%;bottom:31%;transform:rotate(84deg)", { title: "The tipped cup",
    lore: [() => { M2Y.note("c-cup", "A cup on Platform 1 tipped over between visits. Nothing moves here. Something moved.");
      return "The coffee cup by the bench has tipped over. You didn't touch it. Nothing here moves — and the ring of condensation says it happened minutes ago. The memory is becoming clearer, and clearer memories have weather."; }] }],
]);
m2Dress("office", 0, [
  ["st-tape need-s3 m2-lore", "left:48%;bottom:30%", { title: "The clipboard",
    lore: ["The maintenance clipboard shows a second page now, lifted by no draft you felt. It's a requisition form: ONE REPLACEMENT CLOCK MOVEMENT, PLATFORM 7. Stamped: REFUSED — NO FAULT FOUND.",
           "No fault found. The clock that stopped at 22:17 was, by every test they had, working perfectly."] }],
]);
m2Dress("tickethall", 0, [
  ["st-mapposter need-s4 m2-lore", "left:38%;bottom:36%", { title: "The station map",
    lore: [() => { M2Y.note("c-line", "On the illuminated map, one line glows brighter than the rest: Northgate to Riverside. Her line.");
      return "The map is backlit now, and one line glows a shade brighter than the others — Northgate to Riverside, the pen-softened route from the office. The station has a favorite. The station has a memory of its own."; }] }],
]);
m2Dress("lostfound", 0, [
  ["st-umbrella need-s4 m2-lore", "left:60%;bottom:26%", { title: "A new tag",
    lore: [() => { M2Y.mark2217(); M2Y.note("c-umbrella", "The entrance umbrella is now in Lost & Found, tagged: RECOVERED — PLATFORM 7 — 22:17. It was at the entrance an hour ago. Somebody is still doing their job.");
      return "A tag that wasn't here before: TAG 0241 — one umbrella, black, wooden handle, one bent rib. RECOVERED: PLATFORM 7 — 22:17. You saw this umbrella at the entrance. You are almost sure you saw it at the entrance."; }] }],
]);

/* ═══════════ SOUNDSCAPE ═══════════ */
const _m2wAmb = M2.startAmbience.bind(M2);
M2.startAmbience = function () {
  _m2wAmb();
  // retire the old random garble (index 2: drip, brakes, tannoy) —
  // announcements now follow the awakening stages below
  const old = this.timers[2];
  if (old) { clearInterval(old); }
  if (!M2W.escGain) {
    M2W.escGain = Ambience.makeLayer("bandpass", 65, 3);    // escalator motor
    M2W.ventGain = Ambience.makeLayer("highpass", 3200, 0.5); // ventilation hiss
  }
  M2W.annTimer = setInterval(() => M2W.announce(), 47000);
  this.timers.push(M2W.annTimer);
};

/* stage-driven mixing (called from the systems refresh) */
const _m2wRefresh = M2S.refreshWorld.bind(M2S);
M2S.refreshWorld = function () {
  _m2wRefresh();
  const st = M2S.stage();
  if (Ambience.started && M2W.escGain) {
    const m = Prefs.ambMute ? 0 : Prefs.amb;
    const t = Sound.ctx.currentTime;
    M2W.escGain.gain.setTargetAtTime((st >= 3 ? 0.02 : 0) * m, t, 4);
    M2W.ventGain.gain.setTargetAtTime((st >= 3 ? 0.012 : 0) * m, t, 5);
  }
  // State 4: the rain eases; the station is brighter than the weather
  if (M2.active && Ambience.started && st >= 4) Ambience.setWeather(0.04, 0.025);
};

/* ═══════════ ADAPTIVE ANNOUNCEMENTS ═══════════ */
M2W.POOLS = {
  2: [
    "“Please stand behind the yellow line.”",
    "“This station is monitored by CCTV.”",
    "“Please keep your belongings with you at all times.” The station has been keeping everyone's belongings for years. It sounds almost proud.",
  ],
  3: [
    "“Maintenance personnel, report to Platform 7.” No one reports. The announcement doesn't seem surprised.",
    "“Access to Platform 7 remains restricted.” You have stood on Platform 7. The station is announcing a rule from another year.",
    "“The next service to Platform 7 will depart… will depart…” The sentence loses its way in the echo and doesn't come back.",
    "“We apologise for the delay to the—” a breath of static “—service. We apologise. We apologise.”",
  ],
  4: [
    "“This station is now fully operational. We thank you for your patience.” Every light is on. Every board is lit. The hall holds its breath and stays empty.",
    "“The 20:15 service… remains…” — a pause too long to be mechanical — “…waiting.”",
  ],
};
M2W.announce = function () {
  if (!M2.active || document.hidden) return;
  const st = M2S.stage();
  if (st < 2 || Math.random() > 0.45) return;
  // the personal moment: once, late, and never again
  if (st >= 4 && !M2.s.personalAnn && M2.areaId !== "p7" && Math.random() < 0.5) {
    M2.s.personalAnn = true;
    M2.save();
    M2S.chime();
    setTimeout(() => M2.caption("“Passenger…”"), 1400);
    setTimeout(() => {
      M2.caption("“…please proceed to Platform 7.”");
      M2Y.note("c-passenger", "The tannoy said 'Passenger'. Singular. There is exactly one passenger in this station, and it paused before addressing them.", true);
    }, 4600);
    return;
  }
  const pool = M2W.POOLS[Math.min(st, 4)] || M2W.POOLS[2];
  const line = pool[Math.floor(Math.random() * pool.length)];
  M2S.chime();
  setTimeout(() => M2.caption(line), 1100);
};

/* ═══════════ PLATFORM 7 & THE TRAIN DOORS ═══════════ */
// scene carries its area id so P7 can be styled as the centerpiece
const _m2wRender = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2wRender(a, v, d);
  const scene = $("m2-stage").lastElementChild;
  if (scene) scene.setAttribute("data-area", a);
  M2W.checkFinale(a);
};

// at State 4 the sealed doors acknowledge the player
(() => {
  const v0 = M2_AREAS.p7.views[0].items;
  const door = v0.find(([c]) => c === "st-traindoor");
  if (door) {
    delete door[2].lockedExit;
    door[2].lockedExitFn = () => M2S.stage() >= 4
      ? "The doors are powered now. When you rest your palm on them they shiver, very slightly, like something deciding. Not yet. But no longer never."
      : "The doors are sealed. Not locked — sealed. Whatever opens them, you don't have it yet.";
  }
})();

/* ═══════════ THE FINAL MOMENT ═══════════
   Once everything works and no one has come:
   a train, heard and never seen. */
M2W.checkFinale = function (areaId) {
  if (M2.s.trainHeard || !M2.s.ops.power) return;
  if (!["p1", "p2", "p7"].includes(areaId)) return;
  M2.s.trainHeard = true;
  M2.save();
  const seq = [
    [4000, () => {
      Ambience.burst(70, 5, 0.05, 2.5);
      M2.caption("Far down the line — something. A rumble you feel in the platform before you hear it in the air.");
    }],
    [9500, () => {
      Sound.tone(2400, 2300, 2.8, "sine", 0.02);
      Sound.tone(2410, 2320, 2.8, "sine", 0.015, 0.3);
      Ambience.burst(90, 5, 0.09, 2);
      M2.caption("The rails begin to sing — that thin, high note metal makes when something far away has already decided to arrive.");
    }],
    [15500, () => {
      Sound.tone(1600, 300, 3.2, "sawtooth", 0.035);
      Ambience.burst(120, 4, 0.14, 1);
      Ambience.gust();
      M2.caption("Brakes. Metal. Wind out of the tunnel, pushing rain ahead of it. You turn toward the tracks before you decide to.");
    }],
    [20500, () => {
      const fade = document.createElement("div");
      fade.id = "m2-fade";
      fade.innerHTML = `<p class="fade-line">For the first time since you arrived, the station is not the only thing making sound.<br><br>
        <span style="letter-spacing:0.3em;font-style:normal;font-size:0.7rem;color:#8a93a3">PLATFORM 7 — TO BE CONTINUED</span></p>`;
      $("m2").appendChild(fade);
      requestAnimationFrame(() => fade.classList.add("on"));
      Ambience.burst(60, 8, 0.06, 4);
      M2Y.note("c-train", "I heard a train arrive. I never saw it. When the dark lifted, the tracks were empty and the board still said GONE.", true);
    }],
    [29000, () => {
      const fade = $("m2-fade");
      if (fade) {
        fade.classList.remove("on");
        setTimeout(() => fade.remove(), 4200);
      }
      Ambience.setWeather(0.04, 0.025);
      setTimeout(() => M2.caption("The tracks are empty. The board still says GONE. But the air is still moving, the way it does when something has just passed — or just stopped pretending to be gone."), 4600);
    }],
  ];
  seq.forEach(([t, fn]) => setTimeout(() => { if (M2.active) fn(); }, t));
};
