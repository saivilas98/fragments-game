/* ═══════════════════════════════════════════════
   TITLE SCREEN AMBIENCE
   A quieter, slower cousin of the Void — reusing the
   same Ambience/Sound engine and the same dust/shaft
   building blocks, at reduced density and volume.

   No new systems: this file only calls existing
   engine functions (Sound.ensure, Ambience.start,
   Ambience.setWeather, Ambience.burst, Sound.tone)
   with quieter parameters, and toggles a CSS class
   defined in ui.css. No new localStorage keys — the
   "has the player interacted yet" flag is in-memory
   only, for this page load.
   Loads last (after engine.js/atmosphere.js, which
   define Sound/Ambience/Prefs).
   ═══════════════════════════════════════════════ */

"use strict";

(function titleAmbience() {
  const layer = $("title-ambience");
  if (!layer) return;

  // visual fade-in, independent of audio — starts as soon as the title
  // screen is on screen, purely decorative, no interaction required
  requestAnimationFrame(() => layer.classList.add("on"));

  let audioStarted = false;   // in-memory only; never persisted
  let tickTimer = null;

  function titleScreenGone() {
    const el = $("title-screen");
    return !el || el.classList.contains("hidden") || el.classList.contains("fading");
  }

  function stop() {
    // Only ever clears this file's own timer/listeners. Deliberately does
    // NOT touch Ambience's weather — by the time the title screen is gone,
    // whatever screen replaced it (Void, a memory) has already taken
    // ownership of the shared soundscape via its own setWeather() call,
    // and a late tick here must not clobber it.
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
    document.removeEventListener("pointerdown", startAudio);
    document.removeEventListener("keydown", startAudio);
  }

  function startAudio() {
    if (audioStarted || titleScreenGone()) return;
    audioStarted = true;
    document.removeEventListener("pointerdown", startAudio);
    document.removeEventListener("keydown", startAudio);

    Sound.ensure();                 // browser-autoplay-safe: creates/resumes the AudioContext
    Ambience.start();               // reuses the shared rain/wind noise engine
    Ambience.setWeather(0, 0.01);   // wind through nothing — quieter than the Void's own 0.018+

    // a rare, quiet whisper/motif — same primitives the Void uses, longer gap, lower ceiling
    tickTimer = setInterval(() => {
      if (titleScreenGone()) { stop(); return; }
      if (document.hidden) return;
      const r = Math.random();
      if (r < 0.5) {
        Sound.tone(196, 194, 2.8, "sine", 0.014);           // the motif, from very far away
        Sound.tone(147, 146, 3.2, "sine", 0.01, 0.4);
      } else if (r < 0.72) {
        Ambience.burst(2200, 1.6, 0.01, 0.6);               // a whisper that isn't words
      }
      // otherwise: nothing this tick — silence is most of what plays here
    }, 52000);
  }

  document.addEventListener("pointerdown", startAudio, { once: false });
  document.addEventListener("keydown", startAudio, { once: false });

  // safety net: if the player never interacts and never leaves (unlikely,
  // but the layer must still be inert rather than leak timers forever)
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    if (titleScreenGone()) stop();
  });
})();
