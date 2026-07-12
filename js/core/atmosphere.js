/* ═══════════════════════════════════════════════
   V4 — ATMOSPHERE & LIVING APARTMENT
   Phases derive from puzzle progress; nothing here
   touches puzzle logic, saves, or story flags.
   ═══════════════════════════════════════════════ */

/* ── Audio preferences (persisted) ── */
const PREFS_KEY = "apartment_audio_v1";
const Prefs = Object.assign(
  { amb: 0.8, sfx: 0.8, ambMute: false, sfxMute: false },
  loadJSON(PREFS_KEY, {})
);
function savePrefs() { localStorage.setItem(PREFS_KEY, JSON.stringify(Prefs)); }
function wireAudioPanel() {
  const amb = $("vol-amb"), sfx = $("vol-sfx");
  amb.value = Prefs.amb * 100;
  sfx.value = Prefs.sfx * 100;
  const paint = () => {
    $("mute-amb").classList.toggle("active", Prefs.ambMute);
    $("mute-sfx").classList.toggle("active", Prefs.sfxMute);
    $("mute-amb").textContent = Prefs.ambMute ? "Muted" : "Mute";
    $("mute-sfx").textContent = Prefs.sfxMute ? "Muted" : "Mute";
  };
  amb.addEventListener("input", () => { Prefs.amb = amb.value / 100; Ambience.applyVolume(); savePrefs(); });
  sfx.addEventListener("input", () => { Prefs.sfx = sfx.value / 100; savePrefs(); });
  sfx.addEventListener("change", () => Sound.click());
  $("mute-amb").addEventListener("click", () => { Prefs.ambMute = !Prefs.ambMute; Ambience.applyVolume(); savePrefs(); paint(); });
  $("mute-sfx").addEventListener("click", () => { Prefs.sfxMute = !Prefs.sfxMute; savePrefs(); paint(); });
  paint();
}
wireAudioPanel();
// close the panel when clicking elsewhere (but not on the click that just
// opened it — #menu-settings is the title-screen opener, #btn-mute the
// in-game HUD opener; both need to be excluded here, same as each other)
document.addEventListener("click", (e) => {
  if (!$("audio-panel").classList.contains("hidden") &&
      !e.target.closest("#audio-panel") && !e.target.closest("#btn-mute") &&
      !e.target.closest("#menu-settings")) {
    hide($("audio-panel"));
  }
});

/* ── Ambience engine: rain + wind from looped noise ── */
const Ambience = {
  started: false,
  rainGain: null, windGain: null, windLfo: null,
  targets: { rain: 0, wind: 0 },
  noiseBuffer() {
    const ctx = Sound.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  },
  makeLayer(filterType, freq, q) {
    const ctx = Sound.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer();
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    return gain;
  },
  start() {
    if (this.started) return;
    Sound.ensure();
    this.started = true;
    this.rainGain = this.makeLayer("bandpass", 1600, 0.4);
    this.windGain = this.makeLayer("lowpass", 240, 0.8);
    // slow wind swell
    const ctx = Sound.ctx;
    this.windLfo = ctx.createOscillator();
    this.windLfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.35;
    this.windLfo.connect(lfoGain).connect(this.windGain.gain);
    this.windLfo.start();
    this.applyVolume();
  },
  setWeather(rain, wind) {
    this.targets = { rain, wind };
    this.applyVolume();
  },
  applyVolume() {
    if (!this.started) return;
    const m = Prefs.ambMute ? 0 : Prefs.amb;
    const t = Sound.ctx.currentTime;
    this.rainGain.gain.cancelScheduledValues(t);
    this.rainGain.gain.setTargetAtTime(this.targets.rain * m, t, 4);
    this.windGain.gain.cancelScheduledValues(t);
    this.windGain.gain.setTargetAtTime(this.targets.wind * m, t, 5);
  },
  // one-shot noise burst (thunder, gust, creak base)
  burst(freq, dur, peak, attack = 0.05) {
    if (Prefs.ambMute || !this.started) return;
    const ctx = Sound.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    const p = peak * (Prefs.ambMute ? 0 : Prefs.amb);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(p, 0.0001), t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.1);
  },
  thunder(strength = 1) {
    this.burst(90, 2.6 * strength, 0.22 * strength, 0.12);
    setTimeout(() => this.burst(60, 3.4 * strength, 0.12 * strength, 0.4), 500);
  },
  gust() { this.burst(300, 2.2, 0.06, 0.7); },
  creak() {
    Sound.tone(140 + Math.random() * 40, 65, 0.5, "triangle", 0.05);
    Sound.tone(95, 70, 0.35, "triangle", 0.03, 0.18);
  },
  knock() {
    Sound.tone(85, 70, 0.12, "sine", 0.16);
    Sound.tone(85, 70, 0.12, "sine", 0.14, 0.35);
  },
  chime() {
    Sound.tone(660, 655, 0.9, "sine", 0.06);
    Sound.tone(495, 490, 1.2, "sine", 0.05, 0.9);
  },
  ping() { Sound.tone(1320, 1310, 0.18, "sine", 0.06); Sound.tone(1760, 1750, 0.22, "sine", 0.04, 0.16); },
};

/* ── Atmosphere phases & random events ── */
const Atmosphere = {
  phase: -1,
  lastEventAt: 0,
  eventTimes: {},   // per-event last fired
  seenText: {},     // first-time flavor lines shown once per session
  schedulerId: null,

  currentPhase() {
    if (!state) return 0;
    const done = PROGRESS_FLAGS.filter((f) => state[f]).length;
    return done >= 8 ? 2 : done >= 4 ? 1 : 0;
  },

  update() {
    refreshMemoryDetails();
    const p = this.currentPhase();
    if (p === this.phase) return;
    this.phase = p;
    document.body.classList.remove("phase-0", "phase-1", "phase-2");
    document.body.classList.add("phase-" + p);
    Events.emit("environmentChange", { phase: p });
    if (Ambience.started) {
      if (p === 0) Ambience.setWeather(0, 0);
      if (p === 1) Ambience.setWeather(0.035, 0.02);
      if (p === 2) Ambience.setWeather(0.075, 0.045);
    }
    // phase-transition beat: the weather arrives with the memories
    if (p === 1 && !this.seenText.rainStart) {
      this.seenText.rainStart = true;
      setTimeout(() => { toast("Somewhere beyond the fog, it has started to rain.", 4200, true); Ambience.gust(); }, 6000);
    }
    if (p === 2 && !this.seenText.stormStart) {
      this.seenText.stormStart = true;
      setTimeout(() => { toast("The storm is closer now. It remembers this night too.", 4200, true); Ambience.thunder(0.8); }, 5000);
    }
  },

  begin() {
    Ambience.start();
    this.phase = -1;
    this.update();
    if (!this.schedulerId) this.schedulerId = setInterval(() => this.tickEvents(), 9000);
  },

  /* Random ambient events: phase-gated, cooled down, never back-to-back. */
  EVENTS: [
    { id: "creak",     minPhase: 1, cd: 70,  w: 3, fn: () => Ambience.creak(),
      text: "A floorboard settles somewhere behind you." },
    { id: "thunder",   minPhase: 1, cd: 90,  w: 3, fn: () => Ambience.thunder(0.7 + Math.random() * 0.5) },
    { id: "gust",      minPhase: 1, cd: 80,  w: 2, fn: () => Ambience.gust(),
      text: "Wind presses briefly against the glass." },
    { id: "chime",     minPhase: 1, cd: 200, w: 1, cond: () => state.batteryInserted, fn: () => Ambience.chime(),
      text: "The clock chimes once. It shouldn't be able to do that." },
    { id: "knock",     minPhase: 1, cd: 280, w: 1, fn: () => Ambience.knock(),
      text: "Two knocks at the door. Or the pipes. It stops before you're sure." },
    { id: "flicker",   minPhase: 2, cd: 65,  w: 3, fn: () => {
        $("viewport").classList.add("flicker");
        setTimeout(() => $("viewport").classList.remove("flicker"), 750);
      } },
    { id: "lightning", minPhase: 2, cd: 75,  w: 3, fn: () => {
        const fx = $("fx-lightning");
        fx.classList.remove("flash");
        void fx.offsetWidth;               // restart the animation
        fx.classList.add("flash");
        setTimeout(() => Ambience.thunder(1), 600 + Math.random() * 700);
      } },
    { id: "ping",      minPhase: 2, cd: 170, w: 1, cond: () => state.usbInserted, fn: () => Ambience.ping(),
      text: "A soft notification chirp from the laptop. There is no one to send it." },
    { id: "glitch",    minPhase: 2, cd: 120, w: 1, cond: () => currentZoom === "zoom-laptop",
      fn: () => {
        const s = $("laptop-screen");
        s.classList.add("glitch");
        setTimeout(() => s.classList.remove("glitch"), 400);
      } },
  ],
  lastEventId: null,

  tickEvents() {
    if (!state || state.escaped || document.hidden) return;
    if ($("game").classList.contains("hidden")) return;
    const now = Date.now();
    if (now - this.lastEventAt < 25000) return;
    if (Math.random() > 0.35) return;
    const pool = this.EVENTS.filter((e) =>
      this.phase >= e.minPhase &&
      e.id !== this.lastEventId &&
      (!e.cond || e.cond()) &&
      now - (this.eventTimes[e.id] || 0) > e.cd * 1000);
    if (!pool.length) return;
    // weighted pick
    const total = pool.reduce((s, e) => s + e.w, 0);
    let r = Math.random() * total;
    const ev = pool.find((e) => (r -= e.w) <= 0) || pool[0];
    this.lastEventAt = now;
    this.eventTimes[ev.id] = now;
    this.lastEventId = ev.id;
    ev.fn();
    if (ev.text && !this.seenText[ev.id]) {
      this.seenText[ev.id] = true;
      toastLater(ev.text, 4200, 400, true,
        () => state && !state.escaped && !$("game").classList.contains("hidden"));
    }
  },
};

/* ── Apartment memory details (derived from story flags) ── */
function refreshMemoryDetails() {
  if (!state) return;
  const phase = Atmosphere.currentPhase();
  // the blank frame gains a faded photograph once the painting gave up its word…
  if (state.paintingMoved) show($("frame-photo")); else hide($("frame-photo"));
  // …then the photograph itself distorts as the memory frays
  const photo = $("frame-photo");
  photo.classList.toggle("fading", phase === 2 && !state.tableUnlocked);
  photo.classList.toggle("alone", phase === 2 && state.tableUnlocked);
  // the calendar gains a circled date once the clock tells its minute
  if (state.batteryInserted) show($("cal-circle")); else hide($("cal-circle"));
  // near the end, handwriting appears under the circle
  if (phase === 2 && state.batteryInserted) show($("cal-note")); else hide($("cal-note"));
}

/* ── Laptop sleep/wake ── */
let lastLaptopVisit = 0;
function laptopWake() {
  const idle = Date.now() - lastLaptopVisit;
  lastLaptopVisit = Date.now();
  if (idle < 75000 || !state || (!state.usbInserted && !state.laptopUnlocked)) return;
  const screen = $("laptop-screen");
  screen.classList.add("sleeping");
  setTimeout(() => {
    screen.classList.remove("sleeping");
    screen.classList.add("waking");
    Sound.tone(880, 1100, 0.2, "sine", 0.05);
    setTimeout(() => screen.classList.remove("waking"), 900);
  }, 700);
}

/* ── Clock ticks once it lives (only when nearby) ── */
setInterval(() => {
  if (!state || !state.batteryInserted || state.escaped) return;
  if ($("game").classList.contains("hidden") || document.hidden) return;
  const nearClock = currentZoom === "zoom-clock" ||
    (currentZoom === null && state.wall === 3);
  if (nearClock) Sound.tone(1500, 1350, 0.03, "square", 0.02);
}, 1000);

/* ── Parallax: room leans gently with the cursor ── */
(function parallax() {
  let raf = null;
  document.addEventListener("mousemove", (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = null;
      const px = (e.clientX / window.innerWidth - 0.5) * 2;
      const py = (e.clientY / window.innerHeight - 0.5) * 2;
      $("viewport").style.setProperty("--px", px.toFixed(3));
      $("viewport").style.setProperty("--py", py.toFixed(3));
    });
  });
})();

/* ── Contextual narration pools ── */
const LINES = {
  drawerLocked: [
    "The drawer refuses to move. The wood around the brass lock is worn smooth.",
    "Locked. Someone opened this often — and locked it every single time.",
    "It doesn't budge. The keyhole is small, brass, and recently used.",
  ],
  doorLocked: [
    "The deadbolt doesn't move. It was installed to be final.",
    "The handle turns; the bolt doesn't. This door wants a very particular key.",
    "You lean into it. Nothing. Whoever locked this meant it.",
  ],
  panelStuck: [
    "The panel is screwed shut. Fingernails won't do it.",
    "One small screw between you and whatever stopped this clock.",
  ],
};
const lineIndex = {};
function pickLine(pool) {
  lineIndex[pool] = ((lineIndex[pool] || 0) + 1) % LINES[pool].length;
  return LINES[pool][lineIndex[pool]];
}

/* ── Hidden micro-interactions: lore for the curious ── */
function bindLore(ref, lines) {
  const el = $(ref) || document.querySelector("." + ref);
  if (!el) return;
  let i = -1;
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    i = (i + 1) % lines.length;
    const line = typeof lines[i] === "function" ? lines[i]() : lines[i];
    toast(line, 4200, true);
    Sound.page();
  });
}
bindLore("table-mug", [
  () => Atmosphere.phase === 0
    ? "A half-finished coffee. Faintly, impossibly, still warm."
    : Atmosphere.phase === 1
      ? "The coffee has gone lukewarm while you weren't looking."
      : "Stone cold. As if hours have passed. Have hours passed?",
  "Your mug. The chip on the rim is exactly where you remember it.",
]);
/* desk-frame is handled by the Memory Echo system (V5) below */
bindLore("desk-calendar", [
  () => state && state.batteryInserted
    ? "October. One date is now circled — circled so hard the pen tore the paper."
    : "A desk calendar, open to October. No appointments. No marks. Yet.",
]);
bindLore("zv-handle-big", [
  "The brass handle is polished bright in the middle. Held often. Held long.",
  "You realize you're gripping it the way you'd grip it to leave — or to stay.",
]);

// re-clicking the front rug after the coin is a lore beat too
// (handled in its click handler via the "nothing else" line)

/* ── Boot-time atmosphere state (for continued games) ── */
document.addEventListener("visibilitychange", () => {
  // pause ambience when tab hidden; resume on return
  if (!Ambience.started) return;
  if (document.hidden) Ambience.setWeather(0, 0);
  else Atmosphere.phase = -1, Atmosphere.update();
});

