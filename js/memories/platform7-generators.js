/* ═══════════════════════════════════════════════
   MEMORY 02 — SPRINT 2 LAYER: RESTORE MAIN POWER
   The maintenance wing: Operations Office →
   Corridor → Generator Room / Electrical Storage →
   Cable Access. Blueprint → fuse → cutter → gloves
   → crank loop. "Main power" becomes the canonical
   bridge between emergency lighting and the
   master-clock chain; existing saves that already
   reached Signal Control are grandfathered.
   Loads after platform7-missions.js.
   ═══════════════════════════════════════════════ */

"use strict";

const M2G = {
  init() {
    const d = { genA: false, genB: false, spliced: false, fuseIn: false,
      mainPower: false, vendDone: false, resetOrder: null, cableFeed: null };
    for (const k in d) if (M2.s[k] === undefined) M2.s[k] = d[k];
    if (!M2.s.resetOrder) {
      M2.s.resetOrder = ["A", "B", "C"].sort(() => Math.random() - 0.5);
      M2.s.cableFeed = Math.floor(Math.random() * 3);
    }
    // grandfather: saves that already woke the station keep main power
    if (M2.s.visited.includes("control") && !M2.s.mainPower) {
      M2.s.mainPower = true;
      M2.s.genA = M2.s.genB = M2.s.fuseIn = true;
    }
    if (M2.s.mainPower && !M2.s.emLight) M2.s.emLight = true;
    M2.save();
  },
};
M2G.init();

/* main power now owns phase 2 (visiting control no longer flips it) */
M2.phase = function () {
  if (this.s.mainPower) return 2;
  if (this.s.visited.includes("p7")) return 1;
  return 0;
};

/* ═══════════ NEW AREAS ═══════════ */
Object.assign(M2_AREAS, {
  opsoffice: {
    name: "STATION OPERATIONS OFFICE", prereq: "p7",
    views: [
      { bg: "m2bg-office", items: [
        ["st-floor", ""],
        ["st-lamp flicker", "left:30%;top:10%;width:200px"],
        ["st-bptable m2-lore", "left:16%;bottom:28%", { title: "Blueprint table", bptable: true }],
        ["st-lockers", "right:8%;bottom:28%", { title: "Plan drawers",
          lore: ["Flat drawers of station drawings, every one signed out and signed back in. The only drawing missing is the one that would be useful. It always is."] }],
        ["st-flash m2-lore", "left:44%;bottom:24%;width:54px", { title: "Industrial flashlight", pickup: "iflash" }],
        ["st-cup m2-lore", "left:56%;bottom:26%", { title: "An electrical logbook",
          lore: ["The electrical logbook. Daily entries, decades of them, in rotating hands. They stop — all of them — on the 14th of October. The last line: 'all systems nominal.'",
            "Nominal. Every checklist in this office ends unfinished on the same date. Whatever stopped this station, the electricity never saw it coming."] }],
        ["st-sign amber", "left:50%;top:14%;transform:translateX(-50%)", { text: "STATION OPERATIONS", title: "Office sign",
          lore: ["STATION OPERATIONS. The room the emergency light chose to show you first."] }],
        ["st-exit", "left:6%;bottom:9%", { exit: "p7", label: "← Platform 7" }],
        ["st-exit", "right:6%;bottom:9%", { exit: "corridor", label: "Maintenance Corridor →",
          lockedExitFn: () => M2M.has("iflash") ? null
            : "The corridor beyond is dark — not station-dark, mine-dark. You'd want a proper light before walking into that." }],
      ]},
    ],
  },
  corridor: {
    name: "MAINTENANCE CORRIDOR", prereq: "opsoffice", dark: true,
    views: [
      { bg: "m2bg-wing", items: [
        ["st-floor", ""],
        ["st-pipes", "top:12%"], ["st-pipes", "top:20%"],
        ["st-lockers m2-lore", "left:10%;bottom:28%", { title: "Maintenance lockers",
          lore: ["Staff lockers. One hangs open: overalls, a thermos, a photo of a dog taped inside the door. The dog looks extremely good. Someone should tell it.",
            "In the open locker, folded on the shelf: heavy rubber gloves.", ] }],
        ["st-mkey m2-lore", "left:16%;bottom:30%;width:46px", { title: "Maintenance gloves", pickup: "gloves" }],
        ["st-coffee m2-lore", "right:22%;bottom:28%", { title: "Break-room coffee machine",
          lore: ["A break-room alcove: two chairs, a kettle, a coffee machine with a handwritten tariff. 'FIXED THE MACHINE AGAIN — YOU ALL OWE ME. — M.' Paid in full, M. Paid in full.",
            "The mugs on the shelf each have a name. One says 22:17? No — GARETH. You need to stop doing that."] }],
        ["st-cup m2-lore", "right:36%;bottom:26%", { title: "Safety poster",
          lore: ["A safety poster: a cartoon bolt of electricity chasing a cartoon man. YOUR SHORTCUTS HAVE CONSEQUENCES. Underneath, in pen: 'so do yours, brian.'"] }],
        ["st-exit", "left:6%;bottom:9%", { exit: "opsoffice", label: "← Operations" }],
        ["st-exit", "right:6%;bottom:20%", { exit: "genroom", label: "Generator Room →" }],
        ["st-exit", "right:6%;bottom:9%", { exit: "storage", label: "Electrical Storage →" }],
      ]},
    ],
  },
  genroom: {
    name: "GENERATOR ROOM", prereq: "corridor", dark: true,
    views: [
      { bg: "m2bg-wing", items: [
        ["st-floor", ""],
        ["st-pipes", "top:10%"],
        ["st-generator m2-lore", "left:10%;bottom:26%", { title: "Generator A", gen: "A" }],
        ["st-generator m2-lore", "right:12%;bottom:26%", { title: "Generator B", gen: "B" }],
        ["st-mainpanel m2-lore", "left:46%;bottom:28%", { title: "Main distribution panel", mainpanel: true }],
        ["st-cup m2-lore", "left:38%;bottom:24%", { title: "Inspection stickers",
          lore: ["Inspection stickers up the generator flank like tree rings. Monthly, initialed, years deep. The final sticker is filled out except the signature — dated the 14th of October."] }],
        ["st-exit", "left:6%;bottom:9%", { exit: "corridor", label: "← Corridor" }],
      ]},
    ],
  },
  storage: {
    name: "ELECTRICAL STORAGE", prereq: "corridor", dark: true,
    views: [
      { bg: "m2bg-wing", items: [
        ["st-floor", ""],
        ["st-shelves m2-lore", "left:8%;bottom:28%", { title: "Parts shelving",
          lore: ["Shelving in exact order: lamps, relays, sign letters (a full alphabet except one dead letter for the entrance sign, forever on order). Whoever kept this room believed the station would always need parts. They were nearly right."] }],
        ["st-cage m2-lore", "right:14%;bottom:28%", { title: "Secure cage", cage: true }],
        ["st-mkey m2-lore", "left:30%;bottom:44%;width:52px", { title: "Generator crank", pickup: "crank" }],
        ["st-cup m2-lore", "left:48%;bottom:26%", { title: "Fuse cabinet labels",
          lore: ["A fuse cabinet, every slot labeled in the square handwriting: SIGNALS. LIGHTING. TANNOY. And one long slot, empty, labeled MAIN — 400A. The label is worn from being read.",
            "Below it, a note: 'main fuse in the cage. cutters too. if you need both at once, something has gone very wrong. — M.'"] }],
        ["st-exit", "left:6%;bottom:9%", { exit: "corridor", label: "← Corridor" }],
        ["st-exit", "right:6%;bottom:9%", { exit: "cables", label: "Cable Access →" }],
      ]},
    ],
  },
  cables: {
    name: "CABLE ACCESS ROOM", prereq: "storage", dark: true,
    views: [
      { bg: "m2bg-tunnel", items: [
        ["st-floor", ""],
        ["st-pipes", "top:14%"],
        ["st-cablerun", "top:34%", { cable: 0 }],
        ["st-cablerun", "top:44%", { cable: 1 }],
        ["st-cablerun", "top:54%", { cable: 2 }],
        ["st-cup m2-lore", "left:14%;bottom:26%", { title: "Circuit diagram",
          lore: [() => `A laminated circuit diagram bolted to the wall, tracing each run: A — LIGHTING RING. B — GENERATOR FEED. C — TANNOY LOOP. Someone has underlined ${"ABC"[M2.s.cableFeed]}, twice.`] }],
        ["st-drippool", "left:40%;bottom:12%"],
        ["st-exit", "left:6%;bottom:9%", { exit: "storage", label: "← Storage" }],
      ]},
    ],
  },
});

/* new field-kit items */
Object.assign(M2_KIT, {
  iflash: { name: "Industrial Flashlight", icon: "st-flash",
    desc: "Site-grade, throws a beam like a corridor of its own. The maintenance wing stops being a wall of dark." },
  blueprint: { name: "Electrical Blueprint", icon: "st-fmap",
    desc: "NORTHGATE — MAIN POWER, single sheet. Generator start order, feed runs, and one empty fuse slot circled." },
  cutter: { name: "Cable Cutter", icon: "st-mkey",
    desc: "Long-handled, insulated, heavy enough to mean it." },
  gloves: { name: "Maintenance Gloves", icon: "st-fmap",
    desc: "Class-0 rubber, initials inked in the cuff. You do not splice live-rated cable bare-handed." },
  crank: { name: "Generator Crank", icon: "st-mkey",
    desc: "Cast iron, worn bright where hands go. Generator B is older than the station's manners." },
  fuse: { name: "Main Power Fuse", icon: "st-mkey",
    desc: "400 amps of quiet potential, from the secure cage. The station's whole heartbeat, holdable in one hand." },
});
M2M.pickupLines.iflash = "The industrial flashlight thumps on, and the dark ahead becomes rooms instead of absence.";
M2M.pickupLines.gloves = "Maintenance gloves from the open locker. The initials in the cuff match the notes: M.";
M2M.pickupLines.crank = "The generator crank, heavier than it looks, like most old solutions.";

/* the wing's entrance appears on Platform 7 under the revealed sign */
m2Dress("p7", 0, [
  ["st-exit need-em", "right:6%;bottom:31%", { exit: "opsoffice", label: "Station Operations →" }],
]);

/* ═══════════ MISSION REWRITE (splice, don't redesign) ═══════════ */
M2_MISSIONS.splice(1, 2,
  { id: "m2", name: "Restore main power",
    objs: [
      { t: "Enter Station Operations", done: () => M2.s.visited.includes("opsoffice") || M2.s.mainPower },
      { t: "Locate the electrical blueprint", done: () => M2M.has("blueprint") || M2.s.mainPower },
      { t: "Restore Generator A", done: () => M2.s.genA },
      { t: "Restore Generator B", done: () => M2.s.genB },
      { t: "Replace the main fuse", done: () => M2.s.fuseIn },
      { t: "Restart main power", done: () => M2.s.mainPower },
    ],
    hint: () => !M2.s.visited.includes("opsoffice")
      ? "STATION OPERATIONS is signed off Platform 7 now the emergency light's up. Start there. Everything starts there."
      : !M2M.has("blueprint")
        ? "The main-power blueprint lives on the drawing table in Operations. Take it — the wing makes no sense without it."
        : !M2.s.genA
          ? "Gen A trips its overloads if you reset them out of order. The order's on the blueprint. It's always on the blueprint."
          : !M2.s.genB
            ? M2.s.spliced
              ? "Gen B is hand-start only — the crank's racked in Storage. Wind her till she catches."
              : "B won't see its feed till the damaged run in Cable Access is spliced. Gloves from the lockers, cutters from the cage. Both. I mean it."
            : !M2.s.fuseIn
              ? "Main fuse — 400A — secure cage in Storage. The slot it belongs to is in the distribution panel, Generator Room, circled on your blueprint."
              : "Both generators turning, fuse seated. One red lever left on the distribution panel. You've earned it.",
    complete: "MISSION COMPLETE — main power restored. The whole of Northgate takes one long electric breath." },
  { id: "m3", name: "Restore station communications",
    objs: [
      { t: "Reach Signal Control", done: () => M2.s.visited.includes("control") },
      { t: "Wind the master clock", done: () => M2.s.clockFound },
      { t: "Release the signal interlock", done: () => M2.s.ops.validated },
      { t: "Route the points", done: () => M2.s.ops.signals },
      { t: "Restore the schedule feed", done: () => M2.s.ops.pa },
    ],
    hint: () => !M2.s.visited.includes("control")
      ? "Signal Control is past the Station Master's office. Its door lock needed main power. You have main power."
      : !M2.s.clockFound
        ? "In Signal Control there's a console with a dustless shape around it. The master clock. Wind it."
        : "Clock drives tickets; tickets open gates; gates free the signals; signals feed the tannoy. Work the chain — the consoles state their hours.",
    complete: "MISSION COMPLETE — communications restored. The station can speak again. Listen to what it chooses to say." },
  { id: "m4", name: "The 22:17",
    objs: [
      { t: "Energize traction", done: () => M2.s.ops.power },
      { t: "Hear it", done: () => M2.s.trainHeard },
      { t: "Meet it", done: () => M2.s.trainArrived },
      { t: "Board it", done: () => M2.s.finaleDone },
    ],
    hint: () => !M2.s.ops.power
      ? "Traction latches on shore supply — after 21:00, says the maintenance console in the tunnel. The clock is yours to set."
      : "The boards say SERVICE READY. Platform 7. It has waited this long — it will wait for you to be ready too.",
    complete: null },
);
// normalize announcements for saves made before the mission rewrite
(() => {
  let idx = 0;
  for (const m of M2_MISSIONS) { if (m.objs.every((o) => o.done())) idx++; else break; }
  if (M2.s.missionSeen > idx || M2.s.finaleDone) M2.s.missionSeen = idx;
  M2.save();
})();

/* ═══════════ WING PUZZLES ═══════════ */
M2G.blueprintTable = function () {
  if (!M2M.has("blueprint")) {
    M2M.give("blueprint", "Electrical Blueprint",
      "The main-power blueprint, still pinned square. You fold it with the care of someone borrowing, not taking.");
    M2S.log("BLUEPRINT RECOVERED — generator start order and feed runs documented.");
    M2M.check();
  }
  const o = M2.s.resetOrder.join(" → ");
  M2S.panel("ELECTRICAL BLUEPRINT", "NORTHGATE — MAIN POWER · SHEET 1 OF 1",
    `<div class="bp-sheet">
      GEN A — OVERLOAD RESET ORDER: <b>${o}</b><br>
      GEN B — FEED VIA RUN <b>${"ABC"[M2.s.cableFeed]}</b> (CABLE ACCESS) · HAND START<br>
      MAIN FUSE — 400A — SLOT M1, DISTRIBUTION PANEL <b>(CIRCLED)</b><br>
      NOTE: TWO GENERATORS OR NONE. SHE WON'T HOLD ON ONE.
    </div>
    <p class="panel-note">The circling pen pressed hard. Whoever drew this expected someone to need it in the dark.</p>`);
};

M2G.generator = function (which) {
  if (which === "A") {
    if (M2.s.genA) { M2.caption("Generator A turns over steadily, an old animal happy to be working."); return; }
    if (!M2M.has("blueprint")) {
      M2.caption("Generator A. Three overload breakers, all tripped, and a placard: RESET IN DOCUMENTED ORDER ONLY. Documented where? Somewhere in Operations, if this station is anything.");
      return;
    }
    let pressed = [];
    const ov = M2S.panel("GENERATOR A", "OVERLOAD RESET — DOCUMENTED ORDER ONLY",
      `<div class="ops-breakers">` +
      ["A", "B", "C"].map((n) => `<div class="ops-breaker" data-ob="${n}">${n}</div>`).join("") +
      `</div><p class="panel-note">Blueprint says: ${M2.s.resetOrder.join(" → ")}. Machines don't forgive improvisation. People barely do.</p>`);
    ov.querySelectorAll("[data-ob]").forEach((b) => b.addEventListener("click", () => {
      Sound.tone(200, 120, 0.15, "triangle", 0.1);
      b.classList.add("set");
      pressed.push(b.dataset.ob);
      const ok = pressed.every((p, i) => p === M2.s.resetOrder[i]);
      if (!ok) {
        Sound.error();
        Ambience.burst(160, 1, 0.08, 0.1);
        pressed = [];
        ov.querySelectorAll("[data-ob]").forEach((x) => x.classList.remove("set"));
        M2.caption("The overloads slam back out. Wrong order. The generator says nothing, pointedly.");
      } else if (pressed.length === 3) {
        M2.s.genA = true;
        M2.save();
        M2S.closePanel();
        Sound.safe();
        Ambience.burst(60, 4, 0.08, 1.5);
        M2.caption("Generator A coughs, catches, and settles into a deep old rhythm. Half a heartbeat. The room is warmer already.");
        M2S.log("GENERATOR A ONLINE — overloads reset in documented order.");
        M2S.refreshWorld(); M2M.check();
      }
    }));
  } else {
    if (M2.s.genB) { M2.caption("Generator B runs rougher than A — hand-started engines always sound slightly offended."); return; }
    if (!M2.s.spliced) {
      Sound.error();
      M2.caption("Generator B spins free — no feed. Its supply run comes through Cable Access, and something down there is burnt through.");
      return;
    }
    if (!M2M.has("crank")) {
      Sound.error();
      M2.caption("Feed restored, but B is hand-start only: a crank socket, polished by decades of shoulders. The crank itself is racked somewhere sensible. Storage keeps everything sensible.");
      return;
    }
    let turns = 0;
    const ov = M2S.panel("GENERATOR B", "HAND START — CRANK UNTIL SHE CATCHES",
      `<div class="ops-btnrow"><button class="ops-btn" id="crank-btn" style="font-size:1rem;padding:14px 30px">TURN THE CRANK</button></div>
       <p class="panel-note">The socket takes the crank like it remembers it.</p>`);
    ov.querySelector("#crank-btn").addEventListener("click", () => {
      turns++;
      Sound.tone(80 + turns * 26, 60 + turns * 22, 0.3, "triangle", 0.1);
      Ambience.burst(90, 0.5, 0.04, 0.05);
      if (turns >= 5) {
        M2.s.genB = true;
        M2.save();
        M2S.closePanel();
        Sound.safe();
        Ambience.burst(55, 5, 0.09, 1.5);
        M2.caption("On the fifth turn Generator B fires — a bang, a stagger, then the long rolling settle. Two heartbeats now. The blueprint said she won't hold on one.");
        M2S.log("GENERATOR B ONLINE — hand-started, feed via repaired run.");
        M2S.refreshWorld(); M2M.check();
      }
    });
  }
};

M2G.cage = function () {
  if (M2M.has("fuse") && M2M.has("cutter")) {
    M2.caption("The cage stands open and lighter by exactly one fuse and one cutter.");
    return;
  }
  if (!M2M.has("mkey")) {
    Sound.error();
    M2.caption("A secure mesh cage, maintenance-locked. The same small lock as the emergency cabinet — the M-7 key would turn it.");
    return;
  }
  Sound.drawer();
  M2M.give("cutter", "Cable Cutter", "From the cage: the long-handled cable cutter, insulated to the elbow.");
  setTimeout(() => {
    M2M.give("fuse", "Main Power Fuse", "And the 400-amp main fuse, heavy as a promise. The note said if you need both at once, something has gone very wrong. Something has.");
    M2S.log("CAGE OPENED — main fuse and cutters drawn.");
    M2M.check();
  }, 1800);
};

M2G.cableClick = function (idx, el) {
  const isFeed = idx === M2.s.cableFeed;
  if (!isFeed) {
    M2.caption(`Run ${"ABC"[idx]} — intact, taut, faintly warm. Not this one. Cutting a healthy cable is how you end up on a safety poster.`);
    Sound.page();
    return;
  }
  if (M2.s.spliced) { M2.caption("Your splice on the generator feed, taped and true. M. would grade it a B-plus, which from M. is a medal."); return; }
  if (!M2M.has("cutter") || !M2M.has("gloves")) {
    Sound.error();
    M2.caption("The generator feed, burnt through mid-run — copper showing like a wound. You'd need the cutter for the dead section and Class-0 gloves for your own continued existence.");
    return;
  }
  M2.s.spliced = true;
  M2.save();
  Sound.tone(300, 150, 0.3, "triangle", 0.12);
  Sound.tone(1900, 1500, 0.1, "square", 0.05, 0.4);
  el.classList.remove("damaged");
  el.classList.add("spliced");
  M2.caption("Gloves on. Cut the dead length, strip, splice, tape. Your hands know more of this than you do — someone taught them once, in another kind of room.");
  M2S.log(`CABLE RUN ${"ABC"[M2.s.cableFeed]} SPLICED — generator feed restored.`);
  M2M.check();
};

M2G.mainPanel = function () {
  if (M2.s.mainPower) { M2.caption("The distribution panel, warm and even. MAIN — CLOSED. The station's pulse, and your thumbprint on it."); return; }
  if (!M2.s.genA || !M2.s.genB) {
    Sound.error();
    M2.caption("The distribution panel wants both generators — TWO OR NONE, says the blueprint, says the placard, says the empty dial resting at zero.");
    return;
  }
  if (!M2.s.fuseIn) {
    if (!M2M.has("fuse")) {
      Sound.error();
      M2.caption("Slot M1 gapes empty, circled on your blueprint. A 400-amp absence. The cage in Storage keeps the spare.");
      return;
    }
    M2.s.fuseIn = true;
    M2.save();
    Sound.unlock();
    M2.caption("The main fuse seats with a clunk you feel in your teeth. Slot M1, satisfied after all these years.");
    M2S.log("MAIN FUSE SEATED — slot M1.");
    M2M.check();
    return;
  }
  // the restart
  M2.s.mainPower = true;
  M2.save();
  Sound.safe();
  Ambience.burst(50, 6, 0.1, 2);
  $("m2").classList.add("mainpower");
  M2S.refreshWorld();
  const beats = [
    [1500, "The lever goes over. A second of absolute nothing — then the station inhales: hall by hall, platform by platform, light."],
    [7000, "Escalators shudder into motion. Boards refresh. Somewhere far off, the tannoy crackles like a throat clearing after years."],
    [13000, "A calm automated voice, the first voice: “Station power restored.”"],
    [17500, "“Communications offline.”"],
  ];
  beats.forEach(([t, c]) => setTimeout(() => { if (M2.active) M2.caption(c); }, t));
  setTimeout(() => { Sound.tone(660, 660, 0.4, "sine", 0.06); Sound.tone(495, 495, 0.6, "sine", 0.05, 0.5); }, 12600);
  setTimeout(() => {
    M2S.log("MAIN POWER RESTORED — both generators holding, communications offline.");
    M2Y.note("c-mainpower", "Main power is mine to give now. Every checklist down there ended on October 14th. The electricity never saw it coming.");
    M2M.check();
  }, 19000);
};

/* ── Side mission: the vending machine ── */
(() => {
  const vend = M2_AREAS.waiting.views[0].items.find(([, , o]) => o && o.title === "Vending machine");
  if (vend) vend[2].lore.unshift(() => {
    if (M2.s.mainPower && !M2.s.vendDone) {
      M2.s.vendDone = true;
      M2.s.tokens.push("t11");
      M2.save();
      Sound.pickup();
      M2.refreshTokens();
      M2S.log("VENDING MACHINE RESTORED — dispensed: one station token, decades in the coin return.");
      M2Y.note("c-vending", "I powered the vending machine. It dispensed nothing from its rows — but the coin return held an old station token, waiting like small change from another century.", false);
      return "With main power up, the vending machine hums to life, considers its empty row C for a long moment — then, with great dignity, drops something into the coin return. A station token. It has been holding it for someone since the tokens went out of circulation.";
    }
    return M2.s.vendDone
      ? "The vending machine glows, fully operational, selling nothing to no one. Row C stays empty. Some absences are load-bearing."
      : "A vending machine, dark. Row C is empty.";
  });
})();

/* ═══════════ INTEGRATION ═══════════ */

// token display handles the bonus token
M2.refreshTokens = function () {
  const n = M2.s.tokens.length;
  $("m2-tokens").innerHTML = `TOKENS <b>${Math.min(n, 10)}${n > 10 ? "+1" : ""}</b>/10`;
};

// signal control's door now needs main power (grandfathered saves pass)
(() => {
  const off = M2_AREAS.office.views[0].items.find(([, , o]) => o && o.exit === "control");
  if (off) {
    off[2].lockedExitFn = () => M2.s.mainPower ? null
      : "Signal Control's door is electrically held shut. MAIN POWER REQUIRED, reads the plate — and main power, per the notices, lives below Platform 7.";
  }
  // the master clock waits for main power too
  const _console = M2S.openConsole.bind(M2S);
  M2S.openConsole = function () {
    if (!M2.s.mainPower) {
      Sound.error();
      M2.caption("The console is dead — properly dead, not sleeping. It draws from the main bus. The generator room decides when this room matters.");
      return;
    }
    _console();
  };
})();

// dark-wing rendering + wing element bindings
const _m2gRender = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2gRender(a, v, d);
  const scene = $("m2-stage").lastElementChild;
  if (!scene) return;
  if (M2_AREAS[a] && M2_AREAS[a].dark) scene.classList.add("m2-darkwing");
  $("m2").classList.toggle("mainpower", !!M2.s.mainPower);
  $("m2").classList.toggle("iflash", M2M.has("iflash"));
  // wing interactions
  const view = M2_AREAS[a].views[v];
  view.items.forEach(([cls, , o]) => {
    if (!o) return;
    const pick = (sel) => scene.querySelector(sel);
    if (o.bptable) { const el = pick(".st-bptable"); if (el) el.addEventListener("click", (e) => { e.stopPropagation(); M2G.blueprintTable(); }); }
    if (o.gen) {
      const els = scene.querySelectorAll(".st-generator");
      const el = o.gen === "A" ? els[0] : els[1];
      if (el) {
        el.classList.toggle("running", o.gen === "A" ? M2.s.genA : M2.s.genB);
        el.addEventListener("click", (e) => { e.stopPropagation(); M2G.generator(o.gen); });
      }
    }
    if (o.mainpanel) { const el = pick(".st-mainpanel"); if (el) el.addEventListener("click", (e) => { e.stopPropagation(); M2G.mainPanel(); }); }
    if (o.cage) { const el = pick(".st-cage"); if (el) el.addEventListener("click", (e) => { e.stopPropagation(); M2G.cage(); }); }
    if (o.cable !== undefined) {
      const el = scene.querySelectorAll(".st-cablerun")[o.cable];
      if (el) {
        el.innerHTML = `<span class="runtag">${"ABC"[o.cable]}</span>`;
        if (o.cable === M2.s.cableFeed) el.classList.add(M2.s.spliced ? "spliced" : "damaged");
        el.addEventListener("click", (e) => { e.stopPropagation(); M2G.cableClick(o.cable, el); });
      }
    }
  });
};

// map directory: append the wing (base delegation handles travel)
const _m2gMap = M2.toggleMap.bind(M2);
M2.toggleMap = function () {
  _m2gMap();
  const ov = $("m2-map");
  if (!ov) return;
  const panel = ov.querySelector(".m2-map-panel");
  const rows = panel.querySelectorAll(".m2-map-row");
  const last = rows[rows.length - 1];
  ["opsoffice", "corridor", "genroom", "storage", "cables"].forEach((id) => {
    const seen = M2.s.visited.includes(id);
    const row = document.createElement("button");
    row.className = "m2-map-row " + (seen ? "seen" : "unseen");
    row.dataset.area = id;
    row.innerHTML = `<span class="dot"></span>${seen ? M2_AREAS[id].name : "— — —"}` +
      (id === M2.areaId ? '<span class="here">YOU ARE HERE</span>' : "");
    last.after(row);
  });
};

// arrival lines for the wing
const _m2gFirst = M2.onFirstVisit.bind(M2);
M2.onFirstVisit = function (a) {
  _m2gFirst(a);
  const lines = {
    opsoffice: "Station Operations. Every light in Northgate was somebody's job. This desk is where the somebody sat.",
    corridor: "The maintenance corridor. The station's backstage — pipe-runs, lockers, and the smell of honest grease.",
    genroom: "The generator room. Two iron hearts, both stopped. The room is waiting to be loud again.",
    storage: "Electrical storage. A room that believed in spares. In being ready. In next time.",
    cables: "Cable access. The station's veins, laid bare along the wall.",
  };
  if (lines[a]) setTimeout(() => M2.caption(lines[a]), 700);
};
