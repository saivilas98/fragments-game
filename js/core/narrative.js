/* ═══════════════════════════════════════════════
   V5 — MEMORY DISTORTION & PSYCHOLOGICAL LAYER
   Narrative-only. No puzzle, save, or ending logic
   is altered; distortions derive from phases.
   ═══════════════════════════════════════════════ */

/* ── Interactive flashbacks ── */
let fbTimer = null;
function flashback(scene, text) {
  const fb = $("flashback");
  if (!fb.classList.contains("hidden")) return;   // never stack
  $("fb-scene").className = "fb-scene " + scene;
  $("fb-text").textContent = text;
  show(fb);
  // a soft, distant pad under the memory
  Sound.tone(196, 194, 3.5, "sine", 0.05);
  Sound.tone(147, 146, 4.2, "sine", 0.04, 0.4);
  clearTimeout(fbTimer);
  fbTimer = setTimeout(closeFlashback, 9000);
}
function closeFlashback() {
  const fb = $("flashback");
  if (fb.classList.contains("hidden") || fb.classList.contains("leaving")) return;
  clearTimeout(fbTimer);
  fb.classList.add("leaving");
  setTimeout(() => { fb.classList.remove("leaving"); hide(fb); }, 780);
}
$("flashback").addEventListener("click", closeFlashback);

/* Milestone flashbacks: fire once when a flag first flips this session.
   Initialized from current state, so continued games never replay them. */
const FLASHBACK_MAP = {
  booksArranged: ["fb-cake",
    "A candle. A wish you didn't say out loud. Someone laughing at your silence — kindly."],
  drawerUnlocked: ["fb-rain",
    "A street, lacquered with rain. You walked it twice that night. Once in each direction."],
  laptopUnlocked: ["fb-phone",
    "A phone rang for a long time that night. You watched it ring until it stopped."],
  batteryInserted: ["fb-train",
    "A platform. A departures board. You are running, or you are standing still — the memory refuses to say."],
};
let fbSeenFlags = null;
function checkFlashbacks() {
  if (!state) return;
  if (!fbSeenFlags) {   // first call: adopt existing progress silently
    fbSeenFlags = new Set(PROGRESS_FLAGS.filter((f) => state[f]));
    return;
  }
  for (const flag of Object.keys(FLASHBACK_MAP)) {
    if (state[flag] && !fbSeenFlags.has(flag)) {
      fbSeenFlags.add(flag);
      const [scene, text] = FLASHBACK_MAP[flag];
      setTimeout(() => flashback(scene, text), 2600);
    }
  }
  PROGRESS_FLAGS.forEach((f) => { if (state[f]) fbSeenFlags.add(f); });
}

/* ── Memory echoes: the photo frame rewards return visits ── */
function frameEchoStage() {
  if (!state.echoes) state.echoes = {};
  return state.echoes.frame || 0;
}
$("desk-frame").addEventListener("click", (e) => {
  e.stopPropagation();
  if (!state.echoes) state.echoes = {};
  const stage = state.echoes.frame || 0;
  if (!state.paintingMoved) {
    toast("An empty photo frame. Who keeps an empty frame on their desk?", 4200, true);
    Sound.page();
    return;
  }
  if (stage === 0) {
    toast("The frame isn't empty anymore. Two figures, over-exposed, on a platform. When did that appear?", 4600, true);
  } else if (stage === 1) {
    toast("You turn the frame over. On the back, pencilled: a date in October. The 14th.", 4600, true);
    note("<b>The frame</b> — a date pencilled on the back: October 14th.");
  } else if (stage === 2) {
    $("desk-frame").classList.add("cracked");
    toast("A hairline crack crosses the glass now. You would swear it wasn't there a moment ago.", 4600, true);
    Sound.tone(1900, 1400, 0.08, "triangle", 0.06);
  } else if (stage === 3) {
    readDoc("frame_note", `Wedged behind the photograph, a strip of paper:<br><br>
      &ldquo;Appointment card &mdash; MNEMOSYNE INSTITUTE.<br>
      Preparation interview: <b>October 12th</b>.<br>
      Reconstruction subject: <b>the apartment, as it stood on the 14th</b>.&rdquo;`);
    note("<b>Behind the photo</b> — an appointment card. The interview was two days before the night itself.");
  } else {
    toast("The frame has given you everything it holds. The two figures stay where they are.", 4200, true);
    Sound.page();
    return;
  }
  state.echoes.frame = stage + 1;
  Sound.page();
  save();
});

/* ── False memory: exactly one, late, harmless ── */
let fakeMemoryDone = false;
function maybeFalseMemory() {
  if (fakeMemoryDone || !state || Atmosphere.currentPhase() < 2) return;
  if (currentZoom !== "zoom-sofa") return;
  fakeMemoryDone = true;
  const ghost = document.createElement("div");
  ghost.className = "collectible coin";
  ghost.style.cssText = "position:absolute;right:16%;bottom:30px;";
  ghost.title = "An old coin";
  $("zoom-sofa").querySelector(".zv-sofa").appendChild(ghost);
  makeActivatable(ghost);   // created after boot, the static sweep never sees it
  ghost.addEventListener("click", (e) => {
    e.stopPropagation();
    ghost.remove();
    showNote(`Your fingers close on nothing. There is no coin.<br><br>
      <b>&ldquo;Not every memory belongs to you.&rdquo;</b>`);
    state.notebook.push({ t: formatTime(elapsedNow()), html: "<b>MEMORY</b> — <i>I reached for a coin that was never there.</i>" });
    renderNotebook();
    save();
  }, { once: true });
  // if ignored, it quietly stops existing
  setTimeout(() => ghost.remove(), 45000);
}

/* ── Dynamic notebook: older entries gain annotations ── */
function annotateNotebook() {
  if (!state || state.annotated || Atmosphere.currentPhase() < 2) return;
  state.annotated = true;
  let touched = 0;
  for (const entry of state.notebook) {
    if (touched >= 2) break;
    if (/envelope|Book order/.test(entry.html) && !entry.html.includes("nb-anno")) {
      entry.html += ' <i class="nb-anno">— you have written this before.</i>';
      touched++;
    }
  }
  state.notebook.push({
    t: formatTime(elapsedNow()),
    html: '<span class="nb-strange"><b>UNFAMILIAR HANDWRITING</b> — <i>The ink on the early pages looks older than tonight. Sessions leave layers.</i></span>',
  });
  renderNotebook();
  save();
}

/* ── Clock rewind: a distortion event, never a puzzle change ── */
Atmosphere.EVENTS.push({
  id: "rewind", minPhase: 2, cd: 160, w: 1,
  cond: () => state.batteryInserted,
  text: "For three seconds, the clock runs backwards. Then it pretends it didn't.",
  fn: () => {
    const a = clockAngles();
    const pairs = [
      [$("clock-hour"), a.hour], [$("clock-minute"), a.minute],
      [document.querySelector("#wall-back .clock-hand.hour"), a.hour],
      [document.querySelector("#wall-back .clock-hand.minute"), a.minute],
    ];
    pairs.forEach(([el, base]) => {
      el.classList.add("rewinding");
      el.style.transform = `rotate(${base - 42}deg)`;
    });
    Sound.tone(1500, 900, 0.5, "square", 0.02);
    setTimeout(() => {
      pairs.forEach(([el, base]) => {
        el.style.transform = `rotate(${base}deg)`;
        setTimeout(() => el.classList.remove("rewinding"), 1500);
      });
    }, 1500);
  },
});

/* ── Session transcript on the laptop (story fragment) ── */
function refreshTranscript() {
  const line = $("laptop-transcript");
  if (state && state.laptopUnlocked) show(line); else hide(line);
}
$("laptop-transcript").addEventListener("click", () => {
  showNote(`<b>session_transcript.txt</b> — fragment:<br><br>
    <i>Q: When you picture the apartment, what do you see first?<br>
    A: The clock. It's always the clock.<br>
    Q: And what time does it show?<br>
    A: (pause) You already know what time it shows.</i>`);
  state.notebook.push({ t: formatTime(elapsedNow()), html: "<b>Transcript fragment</b> — “It's always the clock.”" });
  renderNotebook();
  save();
});
hide($("laptop-transcript"));

/* ── Adaptive narration: descriptions grow personal ── */
const WINDOW_CAPTIONS = [
  "Sealed shut. Outside, only fog. No city, no street. Nothing.",
  "Sealed shut. Rain crosses the glass. You used to watch the street from here — there is no street.",
  "You've stood at this window before, waiting for headlights that never turned in. The fog remembers the shape of your waiting.",
];
function adaptCaptions(phase) {
  $("window-caption").textContent = WINDOW_CAPTIONS[phase];
}

/* ── Wire the distortion layer into the existing hooks ── */
const _atmosUpdate = Atmosphere.update.bind(Atmosphere);
Atmosphere.update = function () {
  _atmosUpdate();
  checkFlashbacks();
  annotateNotebook();
  refreshTranscript();
  adaptCaptions(this.currentPhase());
};
const _openZoom = openZoom;
openZoom = function (id) {
  _openZoom(id);
  maybeFalseMemory();
};

