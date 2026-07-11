/* ═══════════════════════════════════════════════
   MEMORY 02 — SPRINT 2: STATION SYSTEMS
   The Master Station Clock and the operations that
   hang off it. Chain (each step observable in-world):

   master clock (Signal Control)          → stage 1
   → ticket machine prints in office hours
   → gate validates during boarding       → stage 2
   → signal interlock releases
   → points set per the office diagram    → stage 3
   → maintenance gate + PA schedule live
   → power console: traction on shore supply → stage 4

   No ending, no story resolution. Loads after
   platform7-art.js.
   ═══════════════════════════════════════════════ */

"use strict";

/* ── Timetable (the chapter's single source of truth) ── */
const M2_SERVICES = [
  { t: 19 * 60 + 58, dest: "CENTRAL", plat: 1 },
  { t: 20 * 60 + 4, dest: "RIVERSIDE", plat: 2 },
  { t: 20 * 60 + 15, dest: "————————", plat: 7, gone: true },
];
const TICKET_OPEN = 19 * 60 + 30, TICKET_CLOSE = 19 * 60 + 58;
const SHORE_SUPPLY = 21 * 60;
const BOARD_WINDOW = 8; // minutes before departure

const M2S = {
  ann: {}, // announcements already played this session

  /* ── state (merged into M2.s so it persists with the memory) ── */
  init() {
    const d = {
      clockFound: false, time: null,
      ops: { ticket: false, validated: false, signals: false, pa: false, power: false },
      levers: { A: false, B: false, C: false },        // false = up
      breakers: { light: true, signal: false, traction: false },
      breakersTouched: false,
      sigCode: null, log: [], stageSeen: 0,
    };
    for (const k in d) if (M2.s[k] === undefined) M2.s[k] = d[k];
    if (!M2.s.sigCode) {
      // randomized route, always solvable, never all-up (must differ from rest state)
      do { M2.s.sigCode = ["A", "B", "C"].map(() => Math.random() < 0.5); }
      while (!M2.s.sigCode.some(Boolean));
      M2.save();
    }
  },

  stage() {
    const o = M2.s.ops;
    if (o.power) return 4;
    if (o.signals) return 3;
    if (o.validated) return 2;
    if (M2.s.clockFound) return 1;
    return 0;
  },

  fmt(min) {
    return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");
  },

  boardingService() {
    if (M2.s.time === null) return null;
    return M2_SERVICES.find((s) => !s.gone && M2.s.time >= s.t - BOARD_WINDOW && M2.s.time <= s.t) || null;
  },

  log(text) {
    M2.s.log.push({ t: M2.s.time === null ? "--:--" : this.fmt(M2.s.time), text });
    if (M2.s.log.length > 40) M2.s.log.shift();
    M2.save();
  },

  /* ═══════ TIME ═══════ */
  setTime(delta) {
    M2.s.time = ((M2.s.time + delta) % 1440 + 1440) % 1440;
    // relay clicks + flap flutter
    Sound.tone(1400, 1200, 0.03, "square", 0.04);
    Sound.tone(300, 260, 0.05, "square", 0.05, 0.04);
    this.applyTime();
    M2.save();
  },
  applyTime() {
    this.refreshWorld();
    const flap = document.querySelector("#m2-panel .flap");
    if (flap) flap.textContent = this.fmt(M2.s.time);
    // scheduled announcements enter with their boarding windows (stage ≥ 2)
    const svc = this.boardingService();
    if (svc && this.stage() >= 2 && !this.ann[svc.t]) {
      this.ann[svc.t] = true;
      this.chime();
      const full = svc.plat === 2 && M2.s.ops.signals;
      const text = svc.plat === 1
        ? `“The ${this.fmt(svc.t)} Central service is now boarding at Platform 1.”`
        : full
          ? `“The ${this.fmt(svc.t)} Riverside service is now boarding at Platform 2. Passengers for the 20:15 service — please make your way to Platform 7. The train will wait.”`
          : `“The ${this.fmt(svc.t)} Riverside service is now board—” The announcement collapses into static mid-sentence.`;
      setTimeout(() => { M2.caption(text); this.log("ANNOUNCEMENT: " + text.replace(/[“”]/g, "")); }, 900);
      if (full && !M2.s.ops.pa) {
        M2.s.ops.pa = true;
        this.log("FULL SCHEDULE FEED RESTORED — the 20:15 waits at Platform 7. It waits.");
        M2.save();
      }
    }
  },
  chime() {
    Sound.tone(660, 660, 0.28, "sine", 0.05);
    Sound.tone(880, 880, 0.28, "sine", 0.05, 0.32);
    Sound.tone(550, 550, 0.4, "sine", 0.05, 0.64);
  },

  /* ═══════ WORLD REFRESH (boards, displays, lamps, classes) ═══════ */
  boardRows() {
    if (M2.s.time === null || this.stage() < 2) return null; // static until gates stage
    return M2_SERVICES.map((s) => {
      const status = s.gone ? "GONE"
        : M2.s.time > s.t ? "DEPARTED"
        : M2.s.time >= s.t - BOARD_WINDOW ? "BOARDING"
        : "ON TIME";
      return `${this.fmt(s.t)}   ${s.dest.padEnd(12, " ")} PLAT ${s.plat}   ${status}`;
    });
  },
  refreshWorld() {
    const root = $("m2");
    if (!root) return;
    const st = this.stage();
    ["m2s1", "m2s2", "m2s3", "m2s4"].forEach((c, i) => root.classList.toggle(c, st >= i + 1));
    root.classList.toggle("trainlit", M2.s.ops.power);
    root.classList.toggle("lightsoff", M2.s.breakersTouched && !M2.s.breakers.light && !M2.s.ops.power);
    // hum rises with the station
    if (M2.humGain && Ambience.started) {
      const m = Prefs.ambMute ? 0 : Prefs.amb;
      M2.humGain.gain.setTargetAtTime((0.012 + st * 0.008) * m, Sound.ctx.currentTime, 3);
    }
    // live scene elements
    document.querySelectorAll("#m2-stage .st-digital").forEach((el) => {
      el.textContent = M2.s.clockFound ? this.fmt(M2.s.time) : "-- : --";
    });
    const rows = this.boardRows();
    if (rows) {
      document.querySelectorAll("#m2-stage .st-board").forEach((el) => {
        el.innerHTML = rows.map((r) =>
          `<div class="b-row${r.includes("GONE") ? " gone" : ""}">${r}</div>`).join("");
      });
    }
    document.querySelectorAll("#m2-stage .st-signalpost").forEach((el) => {
      el.classList.toggle("green", !!this.boardingService() && M2.s.clockFound);
    });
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

  lampsHTML() {
    const o = M2.s.ops, st = this.stage();
    const lamps = [
      ["POWER", st >= 1], ["BOARDS", st >= 2], ["GATES", st >= 2],
      ["SIGNALS", o.signals], ["P.A.", o.pa], ["TRACTION", o.power],
    ];
    return `<div class="ops-lamps">` + lamps.map(([n, on]) =>
      `<span class="ops-lamp${on ? " on" : ""}"><i></i>${n}</span>`).join("") + `</div>`;
  },

  openConsole() {
    if (!M2.s.clockFound) {
      M2.s.clockFound = true;
      M2.s.time = TICKET_OPEN; // the clock resumes at 19:30 — where the night begins
      Sound.unlock();
      M2.caption("You wind the master clock. Every display in the station shivers, then agrees: 19:30. The station has a time again. The station has you.");
      this.log("MASTER CLOCK WOUND — station time resumes at 19:30.");
      M2.save();
    }
    const stage = this.stage();
    const guide = [
      "",
      "The clock drives everything. The ticket office keeps hours — the machine in the ticket hall will tell you them.",
      "A validated service releases the signal interlock. The signal cabinet is here, beside you.",
      "Points are set. The maintenance siding is reachable, and the P.A. follows the schedule now — announcements play at service times.",
      "All systems live. The station is operational. It is waiting, same as you.",
    ][stage];
    const rows = this.boardRows();
    const boardHTML = `<div class="ops-board">` +
      (rows || M2_SERVICES.map((s) => `<div class="dim">${this.fmt(s.t)}   ${s.dest.padEnd(12, " ")} PLAT ${s.plat}   —</div>`).join("")) + `</div>`;
    const ov = this.panel("MASTER STATION CLOCK", "NORTHGATE SIGNAL CONTROL · TIME DISTRIBUTION",
      `<div class="ops-time"><span class="flap">${this.fmt(M2.s.time)}</span></div>
       <div class="ops-btnrow">
         <button class="ops-btn" data-dt="-60">−1 h</button>
         <button class="ops-btn" data-dt="-10">−10 m</button>
         <button class="ops-btn" data-dt="-1">−1 m</button>
         <button class="ops-btn" data-dt="1">+1 m</button>
         <button class="ops-btn" data-dt="10">+10 m</button>
         <button class="ops-btn" data-dt="60">+1 h</button>
       </div>
       ${Array.isArray(rows) ? boardHTML : boardHTML}
       ${this.lampsHTML()}
       <p class="panel-note">${guide}</p>`);
    ov.querySelectorAll("[data-dt]").forEach((b) =>
      b.addEventListener("click", () => this.setTime(parseInt(b.dataset.dt, 10))));
  },

  /* ═══════ OPERATIONS ═══════ */
  ticketMachine() {
    if (!M2.s.clockFound) {
      M2.caption("The screen is awake but empty, cycling a single line: AWAITING TIME SIGNAL. Something upstream of this machine has no idea what time it is.");
      return;
    }
    Sound.keypad();
    if (M2.s.ops.ticket) {
      M2.caption("The machine idles. Your ticket — CENTRAL, 19:58, PLATFORM 1 — is safe in your pocket. One ride. One direction.");
      return;
    }
    if (M2.s.time < TICKET_OPEN || M2.s.time > TICKET_CLOSE) {
      M2.caption(`The screen: TICKET OFFICE HOURS 19:30 – 19:58. CURRENT TIME ${this.fmt(M2.s.time)}. OUT OF HOURS. The machine keeps hours in a station where time is yours to set. So set it.`);
      this.log("TICKET MACHINE — office hours 19:30–19:58.");
      return;
    }
    M2.s.ops.ticket = true;
    Sound.pickup();
    Ambience.burst(1200, 0.8, 0.04, 0.05);
    M2.caption("The machine whirs, thinks, and prints one warm ticket: CENTRAL — 19:58 — PLATFORM 1. The first ticket sold here in years. It chose you a destination.");
    this.log("TICKET PRINTED — Central, 19:58, Platform 1.");
    this.refreshWorld();
    M2.save();
  },

  validator() {
    Sound.keypad();
    if (!M2.s.ops.ticket) {
      M2.caption("A ticket gate with a reader slot, patient as all machines are. It wants a ticket you don't have.");
      return;
    }
    if (M2.s.ops.validated) {
      M2.caption("The gate remembers you. VALIDATED, it says, in letters the color of approval.");
      return;
    }
    const svc = this.boardingService();
    if (!svc || svc.plat !== 1) {
      M2.caption("The reader blinks: NO BOARDING SERVICE. Gates only open for a train that is boarding — the board says when the Central service boards.");
      this.log("GATE REFUSED — no boarding service at this time.");
      return;
    }
    M2.s.ops.validated = true;
    Sound.unlock();
    M2.caption("The gate drinks the ticket and beeps — a green, official little sound. Far away in Signal Control, a relay lets go: SIGNAL INTERLOCK RELEASED.");
    this.log("TICKET VALIDATED at Platform 1 — signal interlock released.");
    setTimeout(() => M2.caption("Stage by stage. The boards breathe now; the gates know you. The signal cabinet in the control room has stopped being furniture."), 6200);
    this.refreshWorld();
    M2.save();
  },

  signalCabinet() {
    if (!M2.s.ops.validated) {
      Sound.error();
      M2.caption("The signal cabinet is interlocked. A small lamp explains, in one word: VALIDATE. The station will not let signals move for a passenger it hasn't met.");
      return;
    }
    if (M2.s.ops.signals) {
      M2.caption("ROUTE SET — MAINTENANCE SIDING. The levers are locked over, satisfied.");
      return;
    }
    const code = M2.s.sigCode; // true = down
    const ov = this.panel("SIGNAL CONTROLLER", "POINTS A · B · C — LEVER FRAME",
      `<div class="ops-levers">` +
      ["A", "B", "C"].map((n, i) =>
        `<div class="ops-lever${M2.s.levers[n] ? " down" : ""}" data-lv="${n}">
          <div class="slot"><div class="knob"></div></div><span class="tag">${n}</span></div>`).join("") +
      `</div>
      <div class="ops-btnrow"><button class="ops-btn" id="ops-route">SET ROUTE</button></div>
      <p class="panel-note">A frame of three point levers. Somewhere in this station, someone kept a diagram of the maintenance route — the office kept everything.</p>`);
    ov.querySelectorAll("[data-lv]").forEach((el) => {
      el.addEventListener("click", () => {
        const n = el.dataset.lv;
        M2.s.levers[n] = !M2.s.levers[n];
        el.classList.toggle("down", M2.s.levers[n]);
        Sound.tone(180, 90, 0.18, "triangle", 0.12);
        M2.save();
      });
    });
    ov.querySelector("#ops-route").addEventListener("click", () => {
      const match = ["A", "B", "C"].every((n, i) => M2.s.levers[n] === code[i]);
      if (match) {
        M2.s.ops.signals = true;
        this.ann = {};   // schedule feed restored: announcements may replay in full
        Sound.safe();
        this.closePanel();
        M2.caption("The points slam across, one-two-three, iron agreeing with iron. ROUTE SET: MAINTENANCE SIDING. Down on Platform 7, a bolt you never touched slides open.");
        this.log("SIGNALS ROUTED — maintenance siding open. P.A. schedule feed restored.");
        this.refreshWorld();
        M2.save();
      } else {
        Sound.error();
        Ambience.burst(200, 1.2, 0.08, 0.1);
        M2.caption("The points grind halfway and shrug back. The interlock refuses this route. The correct diagram exists — the office kept everything.");
      }
    });
  },

  paConsole() {
    if (this.stage() < 1) { M2.caption("The announcement console sleeps."); return; }
    Sound.click();
    if (!M2.s.ops.signals) {
      M2.caption("The console is live, but its schedule feed reads NO ROUTE. It will not announce trains it cannot route. Fair enough. Honest machine.");
      return;
    }
    if (M2.s.ops.pa) {
      M2.caption("The P.A. follows the timetable now. Announcements play at service times — the console needs nothing more from you.");
      return;
    }
    M2.caption("SCHEDULED ANNOUNCEMENTS PLAY AT SERVICE TIMES, says the console. The timetable knows the times. Stand the clock inside one and listen.");
    this.log("P.A. CONSOLE — announcements play at service times.");
  },

  powerConsole() {
    if (!M2.s.ops.signals) {
      Sound.error();
      M2.caption("The maintenance console is dark — its feed comes through the siding route. No route, no console.");
      return;
    }
    M2.s.breakersTouched = true;
    const b = M2.s.breakers;
    const render = () => {
      const ov = this.panel("MAINTENANCE POWER DISTRIBUTION", "NIGHT LOAD LIMIT: TWO CIRCUITS · TRACTION REQUIRES SHORE SUPPLY (AFTER 21:00)",
        `<div class="ops-levers">` +
        [["light", "LIGHTING"], ["signal", "SIGNALS"], ["traction", "TRACTION"]].map(([k, n]) =>
          `<div class="ops-lever${b[k] ? "" : " down"}${b[k] ? " lit" : ""}" data-bk="${k}">
            <div class="slot"><div class="knob"></div></div><span class="tag">${n}</span></div>`).join("") +
        `</div>
        ${this.lampsHTML()}
        <p class="panel-note">${M2.s.ops.power
          ? "Traction is latched. The train at Platform 7 has its lights back. Nothing about that should move you as much as it does."
          : "Three circuits, two allowed. Traction only latches on shore supply — the small hours, after 21:00 — and it leans on the signal circuit to hold."}</p>`);
      ov.querySelectorAll("[data-bk]").forEach((el) => {
        el.addEventListener("click", () => {
          const k = el.dataset.bk;
          if (M2.s.ops.power) { Sound.click(); return; } // latched; sprint 2 ends here
          const next = { ...b, [k]: !b[k] };
          const count = Object.values(next).filter(Boolean).length;
          if (count > 2) {
            Sound.error();
            Ambience.burst(150, 1.4, 0.1, 0.08);
            b.light = b.signal = b.traction = false;
            M2.caption("Three circuits bite at once and the load trips everything. Darkness, total, for one long second. Two circuits. The placard means it.");
          } else if (k === "traction" && !b.traction) {
            if (M2.s.time < SHORE_SUPPLY) {
              Sound.error();
              M2.caption(`Traction lunges and drops out. NO SHORE SUPPLY — the placard says after 21:00, and station time says ${this.fmt(M2.s.time)}. The clock is yours. Change the hour.`);
              this.log("TRACTION FAILED — shore supply after 21:00 only.");
            } else if (!b.signal) {
              Sound.error();
              M2.caption("Traction catches, wavers, drops. It leans on the signal circuit to hold — bring SIGNALS up first.");
            } else {
              b.traction = true;
              M2.s.ops.power = true;
              Sound.safe();
              Sound.tone(55, 110, 2.5, "sine", 0.1, 0.4);
              this.log("TRACTION LATCHED on shore supply — Platform 7 train energized.");
              setTimeout(() => M2.caption("A hum you feel in your teeth rolls down the tunnel, and at Platform 7 the waiting train lights up, window by window, like someone remembering. The station is operational. Every system answers to the clock — and the clock answers to you."), 800);
            }
          } else {
            b[k] = !b[k];
            Sound.tone(180, 90, 0.2, "triangle", 0.14);
          }
          M2.save();
          this.refreshWorld();
          render();
        });
      });
    };
    render();
  },

  /* ═══════ SCENE INTEGRATION ═══════ */
  decorate() {
    this.refreshWorld();
    const bind = (sel, fn) => document.querySelectorAll("#m2-stage " + sel).forEach((el) =>
      el.addEventListener("click", (e) => { e.stopPropagation(); fn(); }));
    bind(".sys-console", () => this.openConsole());
    bind(".sys-ticket", () => this.ticketMachine());
    bind(".sys-validator", () => this.validator());
    bind(".sys-signals", () => this.signalCabinet());
    bind(".sys-pa", () => this.paConsole());
    bind(".sys-power", () => this.powerConsole());
  },
};

/* ── Mutate the world data: system objects & clue placement ── */
M2S.init();

// digital displays hung through the station
m2Dress("waiting", 0, [["st-digital", "left:50%;top:27%;transform:translateX(-50%)"]]);
m2Dress("p1", 0, [["st-digital", "right:12%;top:30%"]]);
m2Dress("p2", 0, [["st-digital", "left:28%;top:28%"]]);
m2Dress("p7", 0, [["st-digital", "right:14%;top:22%"]]);

// the master console + system bindings in the control room
m2Dress("control", 0, [
  ["st-console sys-console m2-lore", "left:56%;bottom:28%", { title: "Master station clock console" }],
]);
(() => {
  const ctrl = M2_AREAS.control.views[0].items;
  const pa = ctrl.find(([c, , o]) => o && o.title === "PA console");
  if (pa) { pa[0] += " sys-pa m2-lore"; delete pa[2].lore; }
  const sig = ctrl.find(([c, , o]) => o && o.title === "Signal cabinet");
  if (sig) { sig[0] += " sys-signals m2-lore"; delete sig[2].lore; }
})();

// ticket machine #1 becomes operational
(() => {
  const hall = M2_AREAS.tickethall.views[0].items;
  const tm = hall.find(([c, , o]) => o && o.title === "Ticket machine");
  if (tm) { tm[0] += " sys-ticket m2-lore"; delete tm[2].lore; }
})();

// platform 1: departure signal + ticket gate
m2Dress("p1", 0, [
  ["st-signalpost", "left:66%;bottom:34%", { title: "Departure signal" }],
  ["st-turnstile sys-validator m2-lore", "right:22%;bottom:32%", { title: "Ticket gate" }],
]);

// office: the signal diagram (the observable clue for the lever frame)
m2Dress("office", 0, [
  ["st-infoboard m2-lore", "left:20%;bottom:44%", { title: "Signal diagram",
    lore: [() => {
      const c = M2.s.sigCode.map((down) => (down ? "DOWN" : "UP"));
      M2S.log(`SIGNAL DIAGRAM — maintenance siding: A ${c[0]} · B ${c[1]} · C ${c[2]}.`);
      return `A yellowed diagram, drawn by a careful hand: MAINTENANCE SIDING ACCESS — POINTS A ${c[0]} · B ${c[1]} · C ${c[2]}. The office kept everything.`;
    }] }],
]);

// tunnel: maintenance power console
m2Dress("tunnel", 0, [
  ["st-console sys-power m2-lore", "right:16%;bottom:30%", { title: "Maintenance power console" }],
]);

// timetable clue on the ticket-hall info board (augment existing lore)
(() => {
  const hall = M2_AREAS.tickethall.views[0].items;
  const info = hall.find(([c, , o]) => o && o.title === "Information board");
  if (info) info[2].lore.unshift(() => {
    M2S.log("TIMETABLE — 19:58 Central (P1) · 20:04 Riverside (P2) · 20:15 —— (P7).");
    return "The evening timetable, behind glass: 19:58 CENTRAL — Platform 1. 20:04 RIVERSIDE — Platform 2. 20:15 — the destination is taped over — Platform 7.";
  });
})();

// the maintenance gate now answers to the signals, not just the power
(() => {
  const v1 = M2_AREAS.p7.views[1].items;
  const gate = v1.find(([c]) => c === "st-gate");
  if (gate) gate[2].lockedExitFn = () =>
    M2.s.ops.signals ? null
      : M2.phase() < 2
        ? "A maintenance gate, bolted. The bolt is electric — dead, like everything else here. Something would have to wake the station first."
        : "The gate's bolt is powered now, but held: ROUTE NOT SET. Gates on sidings open for routed trains, not for people. The signals decide.";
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

/* ── Operations log rides inside the station map ── */
const _m2Map = M2.toggleMap.bind(M2);
M2.toggleMap = function () {
  _m2Map();
  const ov = $("m2-map");
  if (!ov || !M2.s.log.length) return;
  const panel = ov.querySelector(".m2-map-panel");
  const wrap = document.createElement("div");
  wrap.innerHTML = `<p class="m2-log-head">OPERATIONS LOG · STATION TIME ${M2.s.time === null ? "--:--" : M2S.fmt(M2.s.time)}</p>` +
    M2.s.log.slice(-12).map((e) => `<p class="m2-log-entry"><b>${e.t}</b> — ${e.text}</p>`).join("");
  panel.appendChild(wrap);
};

/* first-visit teaching beat for the control room now points at the console */
const _m2First = M2.onFirstVisit.bind(M2);
M2.onFirstVisit = function (areaId) {
  _m2First(areaId);
  if (areaId === "control" && !M2.s.clockFound) {
    setTimeout(() => M2.caption("Among the dead panels, one console has a keyhole shape of dustlessness around it. Someone used it until the very end. The master clock."), 8200);
  }
};
