/* ═══════════════════════════════════════════════
   MEMORY 02 — MISSIONS, FIELD KIT, HINTS
   SIMPLIFIED AGAIN (second playtesting pass): three
   missions, not five tasks. Restore Power → Restore
   Time → Reach Platform 7. Repairing the one master
   clock brings back everything time-flavored at once
   (departure boards, digital clocks, announcements,
   platform lighting) — one satisfying interaction
   instead of three separate switches hunting.

   Hints stay player-chosen, 3 levels per mission,
   plain language leading, with the "M., maintenance"
   voice as light seasoning.
   Loads after platform7-finale.js.
   ═══════════════════════════════════════════════ */

"use strict";

const M2M = {
  init() {
    if (!M2.s.kit) M2.s.kit = [];
    if (M2.s.emLight === undefined) M2.s.emLight = false;
    if (M2.s.missionSeen === undefined) M2.s.missionSeen = 0;
    if (M2.s.introAnn === undefined) M2.s.introAnn = false;
    if (M2.s.hintLevel === undefined) M2.s.hintLevel = {}; // per-task, how many hint levels opened
  },
  has(item) { return M2.s.kit.includes(item); },
  give(item, name, line) {
    if (this.has(item)) return;
    M2.s.kit.push(item);
    M2.save();
    Sound.pickup();
    M2.caption(line || `${name} — added to your field kit.`);
    M2Y.note("kit-" + item, `Field kit: ${name}.`);
  },
};
M2M.init();

/* ═══════════ FIELD KIT ITEMS ═══════════
   Just the one item this redesign needs. */
const M2_KIT = {
  mkey: { name: "Maintenance Key", icon: "st-mkey",
    desc: "Stamped M-7. Opens maintenance fittings — cabinets, panels, the small locked parts of a station." },
};

/* ═══════════ THE 3 MISSIONS ═══════════
   Framed once at the start ("the station is fading");
   each mission still gets a fanfare + caption on
   completion, same mechanism as before. */
const M2_MISSIONS = [
  { id: "power", name: "Restore power",
    objs: [{ t: "Restore station power", done: () => M2.s.emLight }],
    hints: [
      "Something in this station still has power, if you know where to look.",
      "The emergency cabinet in the Waiting Hall might still work.",
      "You'll need the maintenance key first — check near the entrance, by the bin. Then use it on the emergency cabinet in the Waiting Hall.",
    ],
    complete: "RECOVERED — the station has power. Lamp after lamp, the dark gives the halls back." },
  { id: "time", name: "Restore time",
    objs: [{ t: "Repair the master station clock", done: () => M2.s.clockFound }],
    hints: [
      "Every clock in this station stopped at the same minute. One clock tells all the others what to believe.",
      "The master clock is a console in Signal Control — through the Station Master's office, at the end of Platform 7.",
      "Wind the master clock console in Signal Control. Everything that runs on time — boards, clocks, announcements — will follow it.",
    ],
    complete: "RECOVERED — the master clock turns, and the station follows: boards flicker awake, speakers clear their throats, the platform lamps catch. It has a now again." },
  { id: "reach", name: "Reach Platform 7",
    objs: [
      { t: "Read the Conductor's Journal", done: () => M2.s.journalRead },
      { t: "Unlock the platform gate", done: () => M2.s.gateOpen },
    ],
    hints: [
      "The station is running again. What's left is at the end of Platform 7 — someone's story, and one gate still holding.",
      "The Conductor's Office door is at the end of Platform 7. The gate mechanism is on the platform itself.",
      "Read the Conductor's Journal in the Conductor's Office, then open the gate mechanism on Platform 7 and walk to the yellow line.",
    ],
    complete: "RECOVERED — the way to the end of Platform 7 stands open." },
];

/* a save from the previous five-task shape counted missionSeen up to 5;
   re-baseline it against this 3-mission list (idempotent for current
   saves — check() keeps missionSeen equal to this count anyway) so
   completion fanfares still fire at the right moments mid-save */
(() => {
  let idx = 0;
  for (const m of M2_MISSIONS) { if (m.objs.every((o) => o.done())) idx++; else break; }
  if (M2.s.missionSeen !== idx) { M2.s.missionSeen = idx; M2.save(); }
})();

M2M.current = function () {
  return M2_MISSIONS.find((m) => m.objs.some((o) => !o.done())) || null;
};
M2M.allDone = function () {
  return M2_MISSIONS.every((m) => m.objs.every((o) => o.done()));
};
M2M.check = function () {
  let idx = 0;
  for (const m of M2_MISSIONS) {
    if (m.objs.every((o) => o.done())) idx++;
    else break;
  }
  if (idx > M2.s.missionSeen) {
    M2.s.missionSeen = idx;
    M2.save();
    const done = M2_MISSIONS[idx - 1];
    const next = M2_MISSIONS[idx];
    if (done && done.complete) {
      Sound.fanfare();
      setTimeout(() => M2.caption(done.complete), 800);
      if (next) setTimeout(() => M2.caption(`STILL UNRECOVERED — ${next.name}.`), 5200);
      else setTimeout(() => M2.caption("Every system in the station is running. Walk to the yellow line at the end of Platform 7."), 5200);
    }
  }
};

/* ═══════════ FIELD KIT PANEL ═══════════ */
M2M.openKit = function () {
  Sound.page();
  const rows = M2.s.kit.length
    ? M2.s.kit.map((k) => {
        const it = M2_KIT[k];
        return `<div class="kit-row"><div class="kit-icon"><div class="${it.icon}"></div></div>
          <div><div class="kit-name">${it.name}</div><div class="kit-desc">${it.desc}</div></div></div>`;
      }).join("")
    : `<p class="panel-note">Empty. Stations reward people who look under and behind things.</p>`;
  M2S.panel("FIELD KIT", "CARRIED EQUIPMENT", rows);
};

/* ═══════════ HINTS — 3 player-chosen levels per task ═══════════
   Gentle direction, then a specific location, then near-explicit
   guidance. Each level is requested on purpose, one click at a time —
   nothing is forced on a player who only wants a nudge. */
M2M.hint = function () {
  const m = this.current();
  Sound.page();
  if (!m) {
    const note = M2.s.trainHeard
      ? "Nothing left to fix. Some things you don't fix; you just keep them company until the train comes."
      : "Everything's fixed. All that's left is to go stand at the yellow line, at the end of Platform 7, and let the train find you.";
    M2S.panel("", "FOUND TUCKED BEHIND THE NEAREST PANEL",
      `<div class="m2-hintnote">${note}<span class="sig">— M., maintenance</span></div>`);
    return;
  }
  const opened = M2.s.hintLevel[m.id] || 0;
  this.renderHintPanel(m, opened);
};
M2M.renderHintPanel = function (m, opened) {
  const shown = m.hints.slice(0, opened)
    .map((h, i) => `<div class="m2-hintnote"><b>HINT ${i + 1}</b><br>${h}<span class="sig">— M., maintenance</span></div>`)
    .join("");
  const nextLevel = opened < m.hints.length
    ? `<button class="ops-btn" id="m2-hint-more" style="display:block;margin:14px auto 0">
        ${opened === 0 ? "Show Hint 1" : `Show Hint ${opened + 1}`}</button>`
    : "";
  const ov = M2S.panel(m.name.toUpperCase(), "NEED A HAND?",
    (shown || `<p class="panel-note">Still figuring it out on your own? Fair enough. Ask when you're ready.</p>`) + nextLevel);
  const btn = ov.querySelector("#m2-hint-more");
  if (btn) btn.addEventListener("click", () => {
    const n = (M2.s.hintLevel[m.id] || 0) + 1;
    M2.s.hintLevel[m.id] = n;
    M2.save();
    Sound.click();
    this.renderHintPanel(m, n);
  });
};

/* ═══════════ TASK 1: RESTORE STATION POWER ═══════════ */
m2Dress("entrance", 1, [
  ["st-mkey m2-lore", "left:26%;bottom:22%", { title: "A small key", pickup: "mkey" }],
]);
m2Dress("waiting", 0, [
  ["st-emcab m2-lore", "left:13%;bottom:26%", { title: "Emergency electrical cabinet", emcab: true }],
]);

M2M.pickupLines = {
  mkey: "A maintenance key on a worn fob, stamped M-7, left by the bin like someone knew the next shift would need it.",
};

M2M.emergencyCabinet = function () {
  if (M2.s.emLight) {
    M2.caption("The backup breaker holds, warm under your hand. The emergency circuit hums its small dependable hum.");
    return;
  }
  if (!this.has("mkey")) {
    Sound.error();
    M2.caption("The emergency cabinet is locked — a small maintenance lock, well-kept. Whoever kept this station kept a key, and kept it somewhere sensible.");
    return;
  }
  const ov = M2S.panel("EMERGENCY ELECTRICAL CABINET", "BACKUP CIRCUIT — HAND OPERATION ONLY",
    `<div class="ops-levers"><div class="ops-lever down" id="em-lever">
      <div class="slot"><div class="knob"></div></div><span class="tag">BACKUP</span></div></div>
     <p class="panel-note">The M-7 key turns like it was oiled yesterday. One lever, painted the yellow of things that matter.</p>`);
  ov.querySelector("#em-lever").addEventListener("click", () => {
    M2S.closePanel();
    M2.s.emLight = true;
    M2.save();
    Sound.tone(180, 90, 0.25, "triangle", 0.14);
    Sound.unlock();
    Ambience.burst(300, 1.5, 0.05, 0.3);
    $("m2").classList.add("emlight");
    M2.caption("The backup breaker bites. Down the halls, lamp after lamp shoulders awake — not bright, but enough. Enough to see how much station there is.");
    M2Y.note("c-emlight", "Emergency lighting restored. Lamp after lamp, the station's halls come back out of the dark.", false);
    setTimeout(() => M2M.check(), 1200);
    setTimeout(() => M2S.refreshWorld(), 100);
  });
};

/* ═══════════ MISSION 3: UNLOCK THE PLATFORM GATE ═══════════
   .st-gatebox is a small dedicated prop, not the big barred .st-gate
   silhouette (that class belongs to the tunnel elsewhere and is far too
   large for a single clickable mechanism — reusing it here caused the
   platform to render giant overlapping bars over the props/exit). */
m2Dress("p7", 0, [
  ["st-gatebox sys-gate m2-lore", "left:46%;bottom:11%", { title: "Platform gate mechanism" }],
]);
M2M.platformGate = function () {
  if (M2.s.gateOpen) {
    M2.caption("The gate stands open. Nothing holds the platform closed anymore.");
    return;
  }
  const ready = M2.s.emLight && M2.s.clockFound;
  if (!ready) {
    Sound.error();
    M2.caption("The gate mechanism is dead to the touch. It wants what the rest of the station wants: power, and a working clock.");
    return;
  }
  Sound.click();
  M2.s.gateOpen = true;
  M2.save();
  Sound.unlock();
  Ambience.burst(350, 1.6, 0.06, 0.3);
  M2S.refreshWorld();
  M2.caption("The gate mechanism releases with a sound like something exhaling. Platform 7 is open, end to end, all the way to the yellow line.");
  setTimeout(() => M2M.check(), 1200);
};

/* ═══════════ STATION STATUS ═══════════ */
M2M.statusRows = function () {
  const s = M2.s;
  const dot = (c) => `<span class="sdot ${c}"></span>`;
  const rows = [
    ["POWER", s.emLight ? ["green", "Restored"] : ["red", "Offline"]],
    ["MASTER CLOCK", s.clockFound ? ["green", "Running"] : ["red", "Stopped"]],
    ["BOARDS · ANNOUNCEMENTS · LIGHTS", s.clockFound ? ["green", "Following the clock"] : ["red", "Waiting on the clock"]],
    ["PLATFORM GATE", s.gateOpen ? ["green", "Open"] : ["red", "Locked"]],
    ["TRAIN SERVICE", s.trainArrived ? ["green", "Boarding"] : s.trainHeard ? ["amber", "Inbound"] :
      M2M.allDone() ? ["amber", "Awaiting departure — go to the yellow line"] : ["red", "Suspended"]],
  ];
  return `<div class="m2-status">` + rows.map(([k, [c, v]]) =>
    `<div class="m2-status-row">${dot(c)}${k}<span class="sval">${v}</span></div>`).join("") + `</div>`;
};

/* ═══════════ INTEGRATION ═══════════ */

/* pickups + task interactions render through the standard item pipeline */
const _m2mDecorate = M2S.decorate.bind(M2S);
M2S.decorate = function () {
  _m2mDecorate();
  const area = M2_AREAS[M2.areaId];
  const view = area && area.views[M2.viewIdx];
  const scene = $("m2-stage").lastElementChild;
  if (!view || !scene) return;
  view.items.forEach(([cls, , o]) => {
    if (!o) return;
    if (o.pickup) {
      const el = scene.querySelector("." + cls.split(" ")[0]);
      if (!el) return;
      if (M2M.has(o.pickup)) { el.remove(); return; }
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        M2M.give(o.pickup, M2_KIT[o.pickup].name, M2M.pickupLines[o.pickup]);
        el.remove();
        M2M.check();
      });
    }
    if (o.emcab) {
      const el = scene.querySelector(".st-emcab");
      if (el) el.addEventListener("click", (e) => { e.stopPropagation(); M2M.emergencyCabinet(); });
    }
  });
  const bind = (sel, fn) => scene.querySelectorAll(sel).forEach((el) =>
    el.addEventListener("click", (e) => { e.stopPropagation(); fn(); }));
  bind(".sys-gate", () => M2M.platformGate());
};

/* emergency/platform light classes survive refreshes */
const _m2mRefresh = M2S.refreshWorld.bind(M2S);
M2S.refreshWorld = function () {
  _m2mRefresh();
  $("m2").classList.toggle("emlight", !!M2.s.emLight);
  $("m2").classList.toggle("platformlit", !!M2.s.platformLit);
};

/* HUD: Field Kit + Hint buttons (the HUD exists only after M2.build) */
M2M.injectHud = function () {
  const right = document.querySelector("#m2-hud .hud-right");
  if (!right || $("m2-kit-btn")) return;
  const kit = document.createElement("button");
  kit.id = "m2-kit-btn";
  kit.className = "hud-btn"; kit.textContent = "Field Kit";
  kit.addEventListener("click", () => M2M.openKit());
  const hint = document.createElement("button");
  hint.className = "hud-btn"; hint.textContent = "Hint";
  hint.addEventListener("click", () => M2M.hint());
  right.insertBefore(hint, right.firstChild);
  right.insertBefore(kit, right.firstChild);
};

/* mission control + station status head the map overlay */
const _m2mMap = M2.toggleMap.bind(M2);
M2.toggleMap = function () {
  _m2mMap();
  const ov = $("m2-map");
  if (!ov) return;
  const panel = ov.querySelector(".m2-map-panel");
  const wrap = document.createElement("div");
  const cur = M2M.current();
  wrap.innerHTML =
    `<p class="m2-mission-head">RECOVERY</p>` +
    (cur
      ? `<p class="m2-mission-name">${cur.name}</p>` +
        cur.objs.map((o) => `<div class="m2-obj${o.done() ? " done" : ""}">
          <span class="box">${o.done() ? "[x]" : "[ ]"}</span>${o.t}</div>`).join("")
      : `<p class="m2-mission-name">The station is awake.</p>
         <div class="m2-obj${M2.s.trainHeard ? " done" : ""}">
           <span class="box">${M2.s.trainHeard ? "[x]" : "[ ]"}</span>Walk to the yellow line at the end of Platform 7</div>`) +
    `<div class="m2-mission-divider"></div>
     <p class="m2-mission-head" style="color:#d8973c">STATION STATUS</p>` +
    M2M.statusRows() +
    `<div class="m2-mission-divider"></div>`;
  panel.insertBefore(wrap, panel.children[1]); // right under the directory heading
};

/* opening: the suspended-service announcement + the mission framing */
const _m2mStart = M2.start.bind(M2);
M2.start = function () {
  _m2mStart();
  M2M.injectHud();
  if (!M2.s.introAnn) {
    M2.s.introAnn = true;
    M2.save();
    setTimeout(() => M2.caption("“…service suspended…”"), 8600);
    setTimeout(() => M2.caption("“…await further instruction…”"), 12400);
    setTimeout(() => M2.caption("The station is fading. Bring it back to life before it disappears."), 16400);
    setTimeout(() => {
      if (M2.active && !$("m2-map")) M2.toggleMap();   // the notebook opens itself, once
    }, 20000);
  }
  M2M.check();
};

/* objective checks ride on area visits and task completion */
const _m2mFirst = M2.onFirstVisit.bind(M2);
M2.onFirstVisit = function (a) {
  _m2mFirst(a);
  setTimeout(() => M2M.check(), 2500);
};
const _m2mRender3 = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2mRender3(a, v, d);
  M2M.check();
};
