/* ═══════════════════════════════════════════════
   THE VOID — the hub between memories
   A physical place, not a menu. Memories launch
   from pedestals and return here; the space heals
   and fills with recovered objects as fragments
   are completed. Autosaves on entry; the game
   resumes here across sessions. Loads last.
   ═══════════════════════════════════════════════ */

"use strict";

const Void = {
  built: false,
  active: false,
  timers: [],
  windGain: null,

  stage() {
    const c = Fragments.progress.completed;
    return (c.m01 ? 1 : 0) + (c.m02 ? 1 : 0);
  },

  /* ── build once ── */
  build() {
    if (this.built) return;
    this.built = true;
    const v = document.createElement("div");
    v.id = "void";
    v.className = "hidden";
    v.innerHTML = `
      <p class="vd-name">THE VOID</p>
      <button id="vd-menu">Menu</button>
      <div class="vd-shaft" style="left:16%"></div>
      <div class="vd-shaft" style="right:20%;animation-delay:-3s"></div>
      <div class="vd-dust">${Array.from({ length: 10 }, (_, i) =>
        `<i style="left:${12 + i * 8}%;top:${14 + (i * 37) % 46}%;animation-delay:-${i * 2.6}s;animation-duration:${17 + (i % 5) * 4}s"></i>`).join("")}</div>
      <div class="vd-slab" style="--r:3deg;left:6%;top:14%;width:190px;height:26px"></div>
      <div class="vd-slab s2" style="--r:-2deg;right:8%;top:20%;width:150px;height:20px"></div>
      <div class="vd-slab s3" style="--r:1.5deg;left:20%;bottom:10%;width:120px;height:16px"></div>
      <div class="vd-slab s2 vd-extra e1" style="--r:-3deg;left:38%;top:9%;width:110px;height:14px"></div>
      <div class="vd-slab s3 vd-extra" style="--r:2deg;right:26%;bottom:14%;width:170px;height:22px"></div>
      <div class="vd-platlight" style="right:12%;top:26%"></div>
      <div id="vd-exhibits"></div>
      <div id="vd-peds"></div>`;
    document.body.appendChild(v);
    $("vd-menu").addEventListener("click", () => this.leaveToMenu());
  },

  /* ── pedestals from the registry ── */
  ICONS: { m01: '<div class="vdi-door"></div>', m02: '<div class="vdi-roundel">7</div>',
           m03: '<div class="vdi-304">304</div>', m04: '<div class="vdi-chair"></div>' },
  renderPeds() {
    const box = $("vd-peds");
    box.innerHTML = "";
    Fragments.registry.forEach((m, i) => {
      const unlocked = i < Fragments.progress.unlocked;
      const done = !!Fragments.progress.completed[m.id];
      const ped = document.createElement("div");
      ped.className = "vd-ped " + (done ? "lit" : unlocked && m.available ? "avail" : "dormant");
      const label = !unlocked ? "· · · · ·" : (m.available || m.reveal ? m.title : "Surfacing");
      const stateTxt = done ? "Recovered" : unlocked && m.available
        ? (m.id === "m01" && loadSave() ? "Unfinished" : "Waiting")
        : unlocked ? "Not yet surfaced" : "Dormant";
      ped.innerHTML = `<div class="icon">${this.ICONS[m.id] || ""}</div>
        <div class="plinth"></div>
        <span class="ped-label">${label}</span><span class="ped-state">${stateTxt}</span>`;
      ped.addEventListener("click", () => this.pedClick(m, unlocked));
      box.appendChild(ped);
    });
  },

  pedClick(m, unlocked) {
    if (!unlocked) {
      Sound.tone(180, 120, 0.4, "sine", 0.05);
      toast("The fragment is still buried. Recover what comes before it.", 4200, true);
      return;
    }
    if (!m.available) {
      Sound.tone(220, 180, 0.4, "sine", 0.05);
      toast("This memory is still surfacing. You can almost make out its shape.", 4200, true);
      return;
    }
    Sound.unlock();
    localStorage.removeItem("fragments_in_void");
    if (m.id === "m01" && window._m01Dirty) {
      // memory 01's room needs a clean reconstruction between runs
      sessionStorage.setItem("fragments_resume", "m01");
      location.reload();
      return;
    }
    this.exit();
    if (m.id === "m01") show($("title-screen"));   // m01 flows through resume/difficulty screens
    m.launch();
  },

  /* ── exhibits: what the memories gave back ── */
  renderExhibits() {
    const box = $("vd-exhibits");
    box.innerHTML = "";
    const add = (cls, style, title, inner = "") => {
      const el = document.createElement("div");
      el.className = "vd-exhibit " + cls;
      el.style.cssText = style;
      if (title) el.title = title;
      el.innerHTML = inner;
      box.appendChild(el);
    };
    // Memory 01: the apartment's keepsakes
    add("from-m01 vdx-photo", "left:11%;top:34%;animation-delay:-2s", "A photograph", '<div class="ph"></div>');
    add("from-m01 vdx-envelope", "left:24%;top:52%;animation-delay:-5s", "The envelope");
    add("from-m01 vdx-mug", "left:16%;top:64%;animation-delay:-8s", "A chipped mug");
    // Memory 02: pieces of the station (reusing its own set)
    add("from-m02", "right:9%;top:40%;animation-delay:-3s", "The platform clock",
      '<div class="st-clockround" style="position:relative;width:64px;height:64px"></div>');
    add("from-m02", "right:16%;bottom:22%;animation-delay:-6s", "A railway bench",
      '<div class="st-bench" style="position:relative;width:140px;height:46px"></div>');
    add("from-m02", "right:28%;top:30%;animation-delay:-9s", "Platform 7",
      '<div class="st-roundel" style="position:relative;width:60px;height:60px;font-size:1.4rem;border-width:6px">7</div>');
    add("from-m02", "right:7%;top:24%;animation-delay:-4s", "A speaker",
      '<div class="st-speaker" style="position:relative"></div>');
  },

  /* ── ambience: never empty ── */
  startAmbience() {
    Ambience.start();
    Ambience.setWeather(0, 0.018 + this.stage() * 0.006);   // wind through nothing
    this.timers.push(setInterval(() => {
      if (!this.active || document.hidden) return;
      const r = Math.random();
      if (r < 0.30) {                                        // a whisper that isn't words
        Ambience.burst(2400, 1.6, 0.015, 0.5);
        Sound.tone(340, 220, 1.2, "sine", 0.015);
      } else if (r < 0.42) {
        Sound.tone(196, 194, 2.6, "sine", 0.02);             // the theme, from far away
        Sound.tone(147, 146, 3, "sine", 0.015, 0.4);
      } else if (r < 0.5 && this.stage() >= 2) {             // an echo from the station
        Sound.tone(660, 660, 0.3, "sine", 0.018);
        Sound.tone(880, 880, 0.3, "sine", 0.015, 0.35);
        toastLater("Somewhere in the dark, very faint: a platform announcement, too far away to carry words.", 4600, 900, true, () => this.active);
      } else if (r < 0.56 && this.stage() >= 1) {
        Ambience.burst(900, 1.2, 0.012, 0.4);                // static, fading as the void heals
      }
    }, 26000));
  },
  stopAmbience() {
    this.timers.forEach(clearInterval);
    this.timers = [];
    if (Ambience.started) Ambience.setWeather(0, 0);
  },

  /* ── enter / exit ── */
  enter() {
    this.build();
    hide($("title-screen"));
    $("title-screen").classList.remove("fading");
    const v = $("void");
    v.classList.remove("vd-stage-1", "vd-stage-2");
    const st = this.stage();
    if (st >= 1) v.classList.add("vd-stage-" + Math.min(st, 2));
    this.renderPeds();
    this.renderExhibits();
    show(v);
    this.active = true;
    localStorage.setItem("fragments_in_void", "1");  // the game resumes here
    Fragments.saveProgress();                         // the void is the save point
    if (typeof state !== "undefined" && state && !state.escaped) save();
    Sound.ensure();
    this.startAmbience();
    if (!localStorage.getItem("fragments_void_seen")) {
      localStorage.setItem("fragments_void_seen", "1");
      toastLater("The space between memories. What you recover, it keeps.", 5600, 2600, true, () => this.active);
    }
  },
  exit() {
    this.active = false;
    this.stopAmbience();
    hide($("void"));
  },
  leaveToMenu() {
    localStorage.removeItem("fragments_in_void");
    this.exit();
    show($("title-screen"));
    Fragments.showScreen("title-main");
    Fragments.refreshMenu();
    Sound.click();
  },
};

/* ═══════════ WIRING ═══════════ */

/* menu routes through the void */
(() => {
  const sel = $("menu-select");
  if (sel) {
    sel.textContent = "The Void";
    const clone = sel.cloneNode(true);          // strip the old memory-select handler
    sel.replaceWith(clone);
    clone.addEventListener("click", () => { Sound.ensure(); Void.enter(); });
  }
  const cont = $("menu-continue");
  if (cont) {
    const clone = cont.cloneNode(true);
    cont.replaceWith(clone);
    clone.addEventListener("click", () => { Sound.ensure(); Void.enter(); });
  }
  const nw = $("menu-new");
  if (nw) {
    const clone = nw.cloneNode(true);
    nw.replaceWith(clone);
    clone.addEventListener("click", () => {
      Sound.ensure(); Sound.click();
      if (loadSave() && !confirm("A recall is in progress. Beginning again will abandon it. Continue?")) return;
      clearSave();
      Void.enter();
    });
  }
})();

/* memory 01 marks its room dirty; endings return to the void */
(() => {
  const _bg = beginGame;
  beginGame = function () {
    window._m01Dirty = true;
    _bg();
  };
  const replay = $("btn-replay");
  if (replay) {
    replay.textContent = "Return to the Void";
    const clone = replay.cloneNode(true);
    replay.replaceWith(clone);
    clone.addEventListener("click", () => {
      sessionStorage.setItem("fragments_resume", "void");
      location.reload();
    });
  }
  // mid-session exit — Memory 01 previously had no way back to the Void
  // short of a full reload; Memory 02 already has this via #m2-exit-btn /
  // M2.leave(), this mirrors that. Non-destructive: state already
  // autosaves after nearly every action, same reasoning as M2.leave().
  const leaveBtn = $("btn-leave");
  if (leaveBtn) {
    leaveBtn.addEventListener("click", () => {
      Sound.ensure(); Sound.click();
      save();
      if (Ambience.started) Ambience.setWeather(0, 0);
      Atmosphere.phase = -1;   // so weather re-applies cleanly if m01 is resumed later
      hide($("game"));
      Void.enter();
    });
  }
})();

/* memory 02 returns to the void when left or completed */
(() => {
  const _leave = M2.leave.bind(M2);
  M2.leave = function () {
    _leave();
    Void.enter();
  };
})();

/* boot: the game continues from the void */
(() => {
  const r = sessionStorage.getItem("fragments_resume");
  sessionStorage.removeItem("fragments_resume");
  if (r === "m01") {
    Void.build();
    Fragments.launchM01();
  } else if (r === "void" || localStorage.getItem("fragments_in_void")) {
    Void.enter();
  }
})();
