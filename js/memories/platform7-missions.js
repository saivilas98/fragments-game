/* ═══════════════════════════════════════════════
   MEMORY 02 — ONBOARDING LAYER (Sprint 1 retrofit)
   Additive over the finished chapter: Mission
   Control objectives tracking the existing
   progression, Field Kit, the emergency-lighting
   opening puzzle, Station Status, and contextual
   maintenance-note hints. Nothing shipped changes.
   Loads after platform7-finale.js.
   ═══════════════════════════════════════════════ */

"use strict";

const M2M = {
  init() {
    if (!M2.s.kit) M2.s.kit = [];
    if (M2.s.emLight === undefined) M2.s.emLight = false;
    if (M2.s.missionSeen === undefined) M2.s.missionSeen = 0;
    if (M2.s.introAnn === undefined) M2.s.introAnn = false;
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

/* ═══════════ MISSIONS ═══════════ */
const M2_KIT = {
  flashlight: { name: "Station Flashlight", icon: "st-flash",
    desc: "Half-charged, warm-handled. Someone put it back on the trolley properly, even at the end." },
  mkey: { name: "Maintenance Key", icon: "st-mkey",
    desc: "Stamped M-7. Opens maintenance fittings — cabinets, panels, the small locked parts of a station." },
  fmap: { name: "Folded Station Map", icon: "st-fmap",
    desc: "Soft at the creases. With this you can navigate directly from the station directory." },
};

const M2_MISSIONS = [
  { id: "m1", name: "Investigate why Platform 7 is offline",
    objs: [
      { t: "Explore the station", done: () => ["entrance", "tickethall", "waiting"].every((a) => M2.s.visited.includes(a)) },
      { t: "Find the maintenance key", done: () => M2M.has("mkey") || M2.s.emLight },
      { t: "Restore emergency lighting", done: () => M2.s.emLight },
    ],
    hint: () => !["entrance", "tickethall", "waiting"].every((a) => M2.s.visited.includes(a))
      ? "New starter? Walk the place first — entrance, ticket hall, waiting hall. You can't fix a station you haven't met."
      : !M2M.has("mkey")
        ? "Lost the M-7 key again? Check by the WAY OUT signs — I always leave it near the bin at the entrance. Don't tell facilities."
        : "Backup breaker's in the emergency cabinet, Waiting Hall, by the pillar. M-7 key opens it. One lever. Even you can't miss it.",
    complete: "RECOVERED — the station has emergency light. And across the concourse, a sign you never saw flickers on: STATION OPERATIONS." },
  { id: "m2", name: "Restore main power",
    objs: [
      { t: "Reach Platform 7", done: () => M2.s.visited.includes("p7") },
      { t: "Find Station Operations", done: () => M2.s.visited.includes("control") },
      { t: "Wind the master clock", done: () => M2.s.clockFound },
      { t: "Bring every system online", done: () => M2.s.ops.power },
    ],
    hint: () => !M2.s.visited.includes("p7")
      ? "The platforms are past the waiting hall. Seven is the far one. It's always the far one."
      : !M2.s.visited.includes("control")
        ? "Station Operations is beyond the Station Master's office, past Platform 7. Follow the STAFF ONLY signs — you're staff now, near enough."
        : !M2.s.clockFound
          ? "In Operations there's a console with a dustless shape around it. The master clock. Everything in this station answers to it."
          : "The clock drives the ticket office; tickets open gates; gates release signals; signals feed the tunnel. Work the chain. The consoles will tell you their hours.",
    complete: "MISSION COMPLETE — main power restored. Every system in Northgate answers to the clock, and the clock answers to you." },
  { id: "m3", name: "The 22:17",
    objs: [
      { t: "Hear it", done: () => M2.s.trainHeard },
      { t: "Meet it", done: () => M2.s.trainArrived },
      { t: "Board it", done: () => M2.s.finaleDone },
    ],
    hint: () => "The boards say SERVICE READY. Platform 7. It has waited this long — it will wait for you to be ready too.",
    complete: null },
];

M2M.current = function () {
  return M2_MISSIONS.find((m) => m.objs.some((o) => !o.done())) || null;
};
M2M.check = function () {
  // announce newly completed missions (index persists in the save)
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
      if (next) setTimeout(() => M2.caption(`STILL UNRECOVERED — ${next.name}.`), 7200);
      // the generator-restoration wing (mission 2, after this sprint's
      // "Restore main power" splice) is a real jump in scope from mission
      // 1 — found during a full playtest. Not a UI tutorial popup (breaks
      // the game's own onboarding philosophy: teach through in-fiction
      // observation, never quest markers); framed instead as one more
      // found note in the maintenance worker's voice the Hint system
      // already established, so it reads as world detail, not a system
      // message.
      if (done.id === "m1") {
        setTimeout(() => M2.caption(
          "Taped under the sign, in the same hand as the other notes: " +
          "“Emergency light is the easy part. Main power's a longer job — " +
          "blueprint, both generators, the fuse cage. Take it in pieces.” " +
          "— M., maintenance"
        ), 13000);
      }
    }
  }
};

/* ═══════════ FIELD KIT ═══════════ */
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

/* ═══════════ CONTEXTUAL HINTS (maintenance notes) ═══════════ */
M2M.hint = function () {
  const m = this.current();
  const text = m ? m.hint() : "Nothing left to fix. Some things you don't fix; you just keep them company until the train comes.";
  Sound.page();
  M2S.panel("", "FOUND TUCKED BEHIND THE NEAREST PANEL",
    `<div class="m2-hintnote">${text}<span class="sig">— M., maintenance</span></div>`);
};

/* ═══════════ PICKUPS & THE EMERGENCY CABINET ═══════════ */
m2Dress("entrance", 1, [
  ["st-mkey m2-lore", "left:26%;bottom:22%", { title: "A small key", pickup: "mkey" }],
]);
m2Dress("waiting", 1, [
  ["st-flash m2-lore", "left:30%;bottom:32%", { title: "A flashlight", pickup: "flashlight" }],
]);
m2Dress("tickethall", 0, [
  ["st-fmap m2-lore", "right:20%;bottom:24%", { title: "A folded map", pickup: "fmap" }],
]);
m2Dress("waiting", 0, [
  ["st-emcab m2-lore", "left:13%;bottom:26%", { title: "Emergency electrical cabinet", emcab: true }],
]);
// the sign the emergency light reveals (visible once emlight is on)
m2Dress("p7", 0, [
  ["st-sign amber need-em", "right:8%;top:34%", { text: "STATION OPERATIONS →" }],
]);

M2M.pickupLines = {
  mkey: "A maintenance key on a worn fob, stamped M-7, left by the bin like someone knew the next shift would need it.",
  flashlight: "A station flashlight from the trolley. Its beam is the color of every late shift ever worked.",
  fmap: "A folded station map, soft at the creases. The directory can take you places now, not just show them.",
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
    M2Y.note("c-emlight", "Emergency lighting restored. In the new half-light, a sign I never saw before: STATION OPERATIONS.", false);
    setTimeout(() => M2M.check(), 4000);
    setTimeout(() => M2S.refreshWorld(), 100);
  });
};

/* ═══════════ STATION STATUS ═══════════ */
M2M.statusRows = function () {
  const s = M2.s;
  const dot = (c) => `<span class="sdot ${c}"></span>`;
  const rows = [
    ["POWER", s.ops.power ? ["green", "Main"] : s.emLight ? ["amber", "Emergency"] : ["red", "Offline"]],
    ["COMMUNICATIONS", s.ops.pa ? ["green", "Online"] : s.ops.signals ? ["amber", "Feed only"] : ["red", "Offline"]],
    ["SIGNALS", s.ops.signals ? ["green", "Routed"] : s.ops.validated ? ["amber", "Interlock free"] : ["red", "Offline"]],
    ["TRAIN SERVICE", s.trainArrived ? ["green", "Boarding"] : s.trainHeard ? ["amber", "Inbound"] : ["red", "Suspended"]],
    ["PLATFORM 7", s.ops.power ? ["green", "Energized"] : s.clockFound ? ["amber", "Limited power"] : ["red", "Dark"]],
  ];
  return `<div class="m2-status">` + rows.map(([k, [c, v]]) =>
    `<div class="m2-status-row">${dot(c)}${k}<span class="sval">${v}</span></div>`).join("") + `</div>`;
};

/* ═══════════ INTEGRATION ═══════════ */

/* pickups render through the standard item pipeline */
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
};

/* emergency light class + flashlight beam survive refreshes */
const _m2mRefresh = M2S.refreshWorld.bind(M2S);
M2S.refreshWorld = function () {
  _m2mRefresh();
  $("m2").classList.toggle("emlight", !!M2.s.emLight);
  const wantTorch = M2M.has("flashlight") && !M2.s.emLight && M2.phase() < 2;
  let torch = $("m2-torch");
  if (wantTorch && !torch) {
    torch = document.createElement("div");
    torch.id = "m2-torch";
    $("m2").appendChild(torch);
  } else if (!wantTorch && torch) torch.remove();
};
document.addEventListener("mousemove", (e) => {
  const torch = $("m2-torch");
  if (!torch || !M2.active) return;
  torch.style.setProperty("--tx", ((e.clientX / window.innerWidth) * 100).toFixed(1) + "%");
  torch.style.setProperty("--ty", ((e.clientY / window.innerHeight) * 100).toFixed(1) + "%");
});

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
      : `<p class="m2-mission-name">This memory has given all it can.</p>`) +
    `<div class="m2-mission-divider"></div>
     <p class="m2-mission-head" style="color:#d8973c">STATION STATUS</p>` +
    M2M.statusRows() +
    `<div class="m2-mission-divider"></div>`;
  panel.insertBefore(wrap, panel.children[1]); // right under the directory heading
  // fast travel needs the folded map
  if (!M2M.has("fmap")) {
    panel.querySelectorAll(".m2-map-row.seen").forEach((row) => {
      row.classList.add("unseen");
      row.classList.remove("seen");
      row.addEventListener("click", (e) => e.stopImmediatePropagation(), true);
    });
    const note = document.createElement("p");
    note.className = "m2-case-entry";
    note.textContent = "The directory shows where things are, but without a station map in hand you'll have to walk it.";
    panel.appendChild(note);
  }
};

/* opening: the suspended-service announcement + mission briefing */
const _m2mStart = M2.start.bind(M2);
M2.start = function () {
  _m2mStart();
  M2M.injectHud();
  if (!M2.s.introAnn) {
    M2.s.introAnn = true;
    M2.save();
    setTimeout(() => M2.caption("“…service suspended…”"), 8600);
    setTimeout(() => M2.caption("“…await further instruction…”"), 12400);
    setTimeout(() => {
      if (M2.active && !$("m2-map")) M2.toggleMap();   // the notebook opens itself, once
    }, 16800);
  }
  M2M.check();
};

/* objective checks ride on area visits and the systems chain */
const _m2mFirst = M2.onFirstVisit.bind(M2);
M2.onFirstVisit = function (a) {
  _m2mFirst(a);
  setTimeout(() => M2M.check(), 2500);
};
const _m2mTime = M2S.applyTime.bind(M2S);
M2S.applyTime = function () {
  _m2mTime();
  M2M.check();
};
const _m2mRender3 = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2mRender3(a, v, d);
  M2M.check();
};
