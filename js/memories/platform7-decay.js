/* ═══════════════════════════════════════════════
   MEMORY 02 — THE STATION IS UNSTABLE
   New for the redesign (playtesting feedback): a
   narrative time pressure, purely atmospheric. The
   station's reconstruction can't hold forever —
   lights flicker more, static rises, hairline cracks
   appear the longer the player takes. None of it
   blocks or fails anything; completing the 5 tasks
   always finishes the memory regardless of elapsed
   time. The target playthrough is 10-15 minutes;
   these thresholds sit comfortably above that so a
   player exploring naturally spends most of the
   memory in the calm tier.

   Reuses the existing play-time accumulator
   (M2.s.ms, already kept by platform7-finale.js)
   rather than adding new timer state, and the
   existing lamp-flicker/Ambience-burst machinery
   rather than a new effects system.
   Loads after platform7-finale.js.
   ═══════════════════════════════════════════════ */

"use strict";

const M2D = {
  TIER1_MS: 10 * 60 * 1000,   // mild: flicker + static pick up
  TIER2_MS: 18 * 60 * 1000,   // heavier: cracks appear, static thickens
  timer: null,
  lastTier: 0,

  tier() {
    if (M2.s.finaleDone) return 0;   // no decay once the memory's complete
    const ms = M2.s.ms || 0;
    if (ms >= this.TIER2_MS) return 2;
    if (ms >= this.TIER1_MS) return 1;
    return 0;
  },

  apply() {
    const t = this.tier();
    const root = $("m2");
    if (!root) return;
    root.classList.toggle("m2decay-1", t >= 1);
    root.classList.toggle("m2decay-2", t >= 2);
    if (t !== this.lastTier) {
      this.lastTier = t;
      if (t === 1) {
        M2.caption("Somewhere behind the walls, something ticks that isn't the clock. The reconstruction is holding — but it's holding on.");
      } else if (t === 2) {
        Ambience.burst(400, 2, 0.06, 0.4);
        M2.caption("A hairline crack finds its way across the tile in front of you, slow as a held breath. The station isn't going anywhere yet. But it's not staying out of politeness, either.");
      }
    }
  },

  /* occasional flicker/static bursts, more frequent at higher tiers —
     reuses Sound/Ambience exactly as every other ambient event in this
     memory already does */
  tick() {
    if (!M2.active || document.hidden) return;
    const t = this.tier();
    if (t === 0) return;
    const chance = t === 1 ? 0.25 : 0.5;
    if (Math.random() > chance) return;
    if (Math.random() < 0.5) {
      // a lamp flicker, station-wide
      const lamps = document.querySelectorAll("#m2-stage .st-lamp, #m2-stage .st-sodium");
      const lamp = lamps[Math.floor(Math.random() * lamps.length)];
      if (lamp) {
        lamp.classList.add("decay-flicker");
        setTimeout(() => lamp.classList.remove("decay-flicker"), 900);
      }
      Sound.tone(60, 40, 0.12, "square", 0.02);
    } else {
      Ambience.burst(250, 1.4, t === 1 ? 0.02 : 0.045, 0.15);
    }
  },
};

const _m2dAmb = M2.startAmbience.bind(M2);
M2.startAmbience = function () {
  _m2dAmb();
  M2D.timer = setInterval(() => { M2D.apply(); M2D.tick(); }, 5000);
  this.timers.push(M2D.timer);
};
const _m2dRender = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2dRender(a, v, d);
  M2D.apply();
};
