/* ═══════════════════════════════════════════════
   DYNAMIC MEMORY EVENTS — a memory is not a
   recording. Reusable engine: each memory
   registers a pool; the engine handles timing,
   weighted selection, cooldowns, and once-only
   events (persisted). Nothing here can block
   progression. No horror. Some players will
   never notice, which is the point.

   Adding a pool for a future memory:
   MemoryEvents.register({
     id, isActive: () => bool, gap: ms,
     events: [{ id, w, cd, once?, cond?, run() }],
   });
   ═══════════════════════════════════════════════ */

"use strict";

const MemoryEvents = {
  KEY: "fragments_dme_v1",
  pools: [],
  fired: loadJSON("fragments_dme_v1", {}),   // once-only events, across sessions
  lastPool: {}, lastEvent: {},

  register(pool) { this.pools.push(pool); },
  markOnce(id) {
    this.fired[id] = true;
    localStorage.setItem(this.KEY, JSON.stringify(this.fired));
  },

  tick() {
    if (document.hidden) return;
    const now = Date.now();
    for (const pool of this.pools) {
      let active = false;
      try { active = pool.isActive(); } catch (e) { continue; }
      if (!active) continue;
      if (now - (this.lastPool[pool.id] || 0) < (pool.gap || 90000)) continue;
      if (Math.random() > 0.35) continue;
      const eligible = pool.events.filter((e) => {
        if (e.once && this.fired[e.id]) return false;
        if (now - (this.lastEvent[e.id] || 0) < (e.cd || 120) * 1000) return false;
        if (this.lastEvent._prev === e.id) return false;   // never twice in a row
        try { return !e.cond || e.cond(); } catch (err) { return false; }
      });
      if (!eligible.length) continue;
      const total = eligible.reduce((s, e) => s + (e.w || 1), 0);
      let r = Math.random() * total;
      const ev = eligible.find((e) => (r -= (e.w || 1)) <= 0) || eligible[0];
      this.lastPool[pool.id] = now;
      this.lastEvent[ev.id] = now;
      this.lastEvent._prev = ev.id;
      if (ev.once) this.markOnce(ev.id);
      try { ev.run(); } catch (e) { console.error("dme", ev.id, e); }
    }
  },
};
setInterval(() => MemoryEvents.tick(), 13000);

/* validity checks for this file's own toastLater() calls — reused across
   the several delayed-toast sites below rather than repeated inline */
const dmeM01Valid = () => typeof state !== "undefined" && state && !state.escaped &&
  !$("game").classList.contains("hidden");
const dmeVoidValid = () => typeof Void !== "undefined" && Void.active;

/* helper: distant, always distant */
const dmeFar = {
  footsteps() { [0, 0.4, 0.85, 1.2].forEach((t, i) =>
    Sound.tone(105 - i * 4, 78, 0.08, "triangle", 0.035 - i * 0.005, t)); },
  horn() { Sound.tone(233, 230, 1.3, "sawtooth", 0.012); Sound.tone(196, 194, 1.3, "sawtooth", 0.01, 0.05); },
  scrape() { Ambience.burst(500, 0.9, 0.03, 0.15); Sound.tone(170, 120, 0.5, "sawtooth", 0.015, 0.1); },
  laugh() { Sound.tone(740, 660, 0.1, "sine", 0.02); Sound.tone(880, 780, 0.09, "sine", 0.018, 0.14);
            Sound.tone(660, 620, 0.12, "sine", 0.014, 0.3); },
};

/* ═══════════ MEMORY 01 POOL ═══════════ */
MemoryEvents.register({
  id: "m01", gap: 80000,
  isActive: () => typeof state !== "undefined" && state && !state.escaped &&
    !$("game").classList.contains("hidden"),
  events: [
    { id: "m1-flick", w: 3, cd: 90, run() {
        $("viewport").classList.add("flicker");
        setTimeout(() => $("viewport").classList.remove("flicker"), 750);
      } },
    { id: "m1-dust", w: 2, cd: 200, run() {
        const d = $("fx-dust");
        d.style.opacity = "2.2";
        setTimeout(() => { d.style.opacity = ""; }, 45000);
      } },
    { id: "m1-curtain", w: 2, cd: 150, run() {
        document.querySelectorAll(".lo-curtain, .lo-zcurtain").forEach((el) => {
          el.classList.add("dme-sway");
          setTimeout(() => el.classList.remove("dme-sway"), 10000);
        });
      } },
    { id: "m1-painting", w: 2, cd: 240, run() {
        const p = $("obj-painting");
        p.classList.add("dme-nudge");
        p.style.transform = p.style.transform ? "" : "rotate(0.9deg)";
      } },
    { id: "m1-chair", w: 2, cd: 240, cond: () => state.wall !== 1, run() {
        const c = document.querySelector(".lo-deskchair");
        if (c) { c.classList.add("dme-nudge"); c.style.transform = c.style.transform ? "" : "translateX(-14px)"; }
      } },
    { id: "m1-photomirror", w: 1, cd: 300, cond: () => state.paintingMoved, run() {
        $("frame-photo").classList.add("dme-mirrored");   // until the next close look
      } },
    { id: "m1-tick", w: 2, cd: 180, once: false, cond: () => !state.batteryInserted, run() {
        Sound.tone(1500, 1350, 0.03, "square", 0.04);
        if (!MemoryEvents.fired["m1-tick-said"]) {
          MemoryEvents.markOnce("m1-tick-said");
          toastLater("One tick. From a clock with no battery in it. Just the one.", 4600, 800, true, dmeM01Valid);
        }
      } },
    { id: "m1-steps", w: 2, cd: 200, run() {
        dmeFar.footsteps();
        if (!MemoryEvents.fired["m1-steps-said"]) {
          MemoryEvents.markOnce("m1-steps-said");
          toastLater("Footsteps, soft, in another room. The apartment has no other rooms.", 4600, 1400, true, dmeM01Valid);
        }
      } },
    { id: "m1-horn", w: 1, cd: 280, run() {
        dmeFar.horn();
        if (!MemoryEvents.fired["m1-horn-said"]) {
          MemoryEvents.markOnce("m1-horn-said");
          toastLater("A train horn, streets away. There are no tracks near this apartment. You checked, once, years ago — why did you check?", 5200, 1600, true, dmeM01Valid);
        }
      } },
    { id: "m1-laugh", w: 1, cd: 340, once: true, run() {
        dmeFar.laugh();
        toastLater("A small laugh, very far off, gone before you can decide whose it was.", 4600, 900, true, dmeM01Valid);
      } },
    { id: "m1-matchbook", w: 1, cd: 999, once: true,
      cond: () => state.drawerUnlocked && state.usbInserted && currentZoom !== "zoom-desk",
      run() { state.dmeMatch = true; save(); } },
  ],
});

/* the matchbook: a drawer you emptied now holds something */
(() => {
  const _dz = openZoom;
  openZoom = function (id) {
    _dz(id);
    if (id === "zoom-desk") {
      $("frame-photo").classList.remove("dme-mirrored");   // the photo rights itself, unseen
      if (state && state.dmeMatch && !$("dme-matchbook")) {
        const box = document.querySelector("#desk-drawer .zv-drawer-contents");
        if (box && !box.classList.contains("hidden")) {
          const m = document.createElement("div");
          m.id = "dme-matchbook";
          m.title = "A matchbook";
          m.style.cssText = "width:34px;height:24px;background:linear-gradient(150deg,#8a4438,#5e2018);border-radius:2px;cursor:pointer";
          m.addEventListener("click", (e) => {
            e.stopPropagation();
            toast("A matchbook, RIVERSIDE CAFÉ. It was not in this drawer when the drawer was everything you thought about. The memory is adding things. Or admitting them.", 6200, true);
            Sound.page();
          });
          box.appendChild(m);
        }
      }
    }
  };
})();

/* ═══════════ MEMORY 02 POOL ═══════════ */
MemoryEvents.register({
  id: "m02", gap: 85000,
  isActive: () => typeof M2 !== "undefined" && M2.active && !$("m2-train") && !M2.s.hushed,
  events: [
    { id: "m2-horn", w: 3, cd: 160, run() {
        dmeFar.horn();
        if (!MemoryEvents.fired["m2-horn-said"]) {
          MemoryEvents.markOnce("m2-horn-said");
          setTimeout(() => M2.caption("A horn, far up the line. Nothing follows it. Announcing itself to no one — you know several things like that now."), 1600);
        }
      } },
    { id: "m2-cutoff", w: 2, cd: 200, cond: () => M2S.stage() >= 2, run() {
        M2S.chime();
        setTimeout(() => M2.caption("“The next serv—” The tannoy thinks better of it, mid-word."), 1200);
      } },
    { id: "m2-scrape", w: 2, cd: 170, run() {
        dmeFar.scrape();
        if (!MemoryEvents.fired["m2-scrape-said"]) {
          MemoryEvents.markOnce("m2-scrape-said");
          setTimeout(() => M2.caption("Somewhere behind you: a bench leg scraping tile, the sound of someone settling in to wait."), 1300);
        }
      } },
    { id: "m2-digital", w: 2, cd: 220, cond: () => M2.s.clockFound && M2.s.anomalySeen, run() {
        const els = document.querySelectorAll("#m2-stage .st-digital");
        if (!els.length) return;
        const el = els[Math.floor(Math.random() * els.length)];
        const keep = el.textContent;
        el.textContent = "22:17";
        setTimeout(() => { if (el.isConnected) el.textContent = keep; }, 2200);
      } },
    { id: "m2-board-yesterday", w: 1, cd: 300, cond: () => M2S.stage() >= 2, run() {
        const b = document.querySelector("#m2-stage .st-board .b-row");
        if (!b) return;
        const keep = b.textContent;
        b.textContent = "YESTERDAY   ————————     PLAT 7   GONE";
        setTimeout(() => { if (b.isConnected) M2S.refreshWorld(); }, 5000);
      } },
    { id: "m2-umbrella", w: 1, cd: 400, cond: () => M2.areaId === "entrance", run() {
        const u = document.querySelector("#m2-stage .st-umbrella");
        if (u) { u.classList.add("dme-nudge"); u.style.marginLeft = u.style.marginLeft ? "" : "26px"; }
      } },
    { id: "m2-static", w: 2, cd: 190, run() { Ambience.burst(1100, 1.4, 0.018, 0.4); } },
    { id: "m2-crane", w: 1, cd: 999, once: true,
      cond: () => M2.s.visited.includes("conductor") && M2.areaId !== "p7",
      run() {
        M2.s.dmeCrane = true;
        M2.save();
        M2_AREAS.p7.views[0].items.push(
          ["st-crane m2-lore", "left:47%;bottom:35%", { title: "The paper crane",
            lore: ["The paper crane is on the Platform 7 bench now. It was on the conductor's desk — you are quite sure it was on the conductor's desk. Folded things travel light in a memory."] }]);
      } },
  ],
});
/* crane persistence across sessions */
if (typeof M2 !== "undefined" && M2.s.dmeCrane) {
  M2_AREAS.p7.views[0].items.push(
    ["st-crane m2-lore", "left:47%;bottom:35%", { title: "The paper crane",
      lore: ["The crane, still on the bench. Still certain it belongs here now."] }]);
}

/* ═══════════ THE VOID POOL ═══════════ */
MemoryEvents.register({
  id: "void", gap: 70000,
  isActive: () => typeof Void !== "undefined" && Void.active,
  events: [
    { id: "vd-nudge", w: 3, cd: 120, run() {
        const ex = document.querySelectorAll("#vd-exhibits .vd-exhibit");
        if (!ex.length) return;
        const el = ex[Math.floor(Math.random() * ex.length)];
        el.classList.add("dme-nudge");
        el.style.marginLeft = el.style.marginLeft ? "" : (Math.random() > 0.5 ? "18px" : "-18px");
      } },
    { id: "vd-shaftblink", w: 2, cd: 150, run() {
        document.querySelectorAll("#void .vd-shaft").forEach((s) => {
          s.style.transition = "opacity 0.4s";
          s.style.opacity = "0.15";
          setTimeout(() => { s.style.opacity = ""; }, 900);
        });
      } },
    { id: "vd-steps", w: 1, cd: 300, once: true, run() {
        dmeFar.footsteps();
        toastLater("Footsteps in the dark, unhurried, neither approaching nor leaving. The void has one visitor. You count again. One.", 5600, 1200, true, dmeVoidValid);
      } },
  ],
});
