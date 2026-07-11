/* ═══════════════════════════════════════════════
   MEMORY 02 — SPRINT 5: THE LAST TRAIN
   The cinematic conclusion. Board changes → the
   waiting train wakes → free boarding → four
   carriages → the choice → "You were late." →
   ROOM 304 → completion → menu.
   Loads after platform7-awaken.js.
   ═══════════════════════════════════════════════ */

"use strict";

const M2F = {
  arriving: false,
  carriage: 0,
  sat: false, envelopeRead: false, waitedVoice: false,
  motionGain: null, clackTimer: null,
  init() {
    if (M2.s.trainArrived === undefined) M2.s.trainArrived = false;
    if (M2.s.finaleDone === undefined) M2.s.finaleDone = false;
    if (M2.s.ms === undefined) M2.s.ms = 0;
  },
};
M2F.init();

/* play-time accumulator (for the completion screen) */
setInterval(() => { if (M2.active && !document.hidden) { M2.s.ms += 5000; } }, 5000);

/* ═══════════ THE BOARD CHANGES ═══════════ */
const _m2fRows = M2S.boardRows.bind(M2S);
M2S.boardRows = function () {
  if (M2.s.trainHeard) {
    return ["", "22:17   PLATFORM 7            SERVICE READY", ""];
  }
  return _m2fRows();
};

/* ═══════════ THE ARRIVAL ═══════════ */
const _m2fRender = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2fRender(a, v, d);
  $("m2").classList.toggle("arrived", M2.s.trainArrived);
  if (a === "p7" && v === 0 && M2.s.trainHeard && !M2.s.trainArrived && !M2F.arriving) {
    M2F.arrive();
  }
};

M2F.arrive = function () {
  this.arriving = true;
  const scene = $("m2-stage").lastElementChild;
  const light = document.createElement("div");
  light.className = "st-headlight";
  scene.appendChild(light);
  const seq = [
    [2500, () => {
      light.classList.add("coming");
      Ambience.burst(80, 6, 0.05, 3);
      M2.caption("Headlights, far down the line. Two small suns in the dark, taking their time.");
    }],
    [9000, () => {
      Sound.tone(1600, 260, 3.6, "sawtooth", 0.03);
      Ambience.burst(110, 4, 0.1, 1.2);
      Ambience.gust();
      M2.caption("Sound arrives second: rails, brakes, the deep patient weight of it. The waiting train's own lights stir, as if woken by family.");
    }],
    [15500, () => {
      if (!M2.active) return;
      M2.s.trainArrived = true;
      M2.save();
      $("m2").classList.add("arrived");
      Sound.tone(740, 740, 0.22, "sine", 0.07);
      Sound.tone(932, 932, 0.3, "sine", 0.07, 0.26); // door chime, major third
      Ambience.burst(400, 1, 0.05, 0.1);
      M2.caption("The doors open — all of them, the whole length of the platform, one soft breath of warm light.");
      M2F.rebindDoor();
    }],
    [21000, () => {
      if (!M2.active) return;
      M2.caption("No one exits. No one enters. The train waits, doors open, holding its light out to an empty platform. It is the most patient thing you have ever seen.");
      M2Y.note("c-arrival", "The 22:17 is boarding. It arrived with no one aboard and it is in no hurry. It is waiting for exactly one passenger.", true);
    }],
  ];
  seq.forEach(([t, fn]) => setTimeout(() => { if (M2.active) fn(); }, t));
};

M2F.rebindDoor = function () {
  const door = M2_AREAS.p7.views[0].items.find(([c]) => c.startsWith("st-traindoor"));
  if (door) {
    door[2].title = "Board the 22:17";
    door[2].lockedExitFn = () => { M2F.board(); return ""; };
  }
  // refresh the live element if we're standing there
  if (M2.areaId === "p7" && M2.viewIdx === 0) {
    const el = document.querySelector("#m2-stage .st-traindoor");
    if (el) {
      el.title = "Board the 22:17";
      const clone = el.cloneNode(true);
      el.replaceWith(clone);
      clone.addEventListener("click", () => M2F.board());
    }
  }
};

/* ═══════════ BOARDING & CARRIAGES ═══════════ */
M2F.CARRIAGES = [
  { cls: "tr-c1", dest: "22:17 — IN SERVICE", props: [
      ["tr-mug", "left:18%;bottom:38%", "A familiar mug",
        "A mug on the carriage floor, chipped on the rim exactly where you remember it being chipped. It has no business being here. Neither do you, by that logic."],
      ["tr-photo", "right:24%;bottom:37%", "A torn photograph",
        "A photograph, torn once, both halves kept. A platform. Two figures. You know this photograph from a bookshelf in another memory. It is travelling too."],
      ["tr-envelope", "left:46%;bottom:36%", "The envelope",
        "An envelope, cream, familiar as your own hand. You don't open it. It isn't yours yet — or it isn't yours anymore. One of those."],
    ],
    enter: "Carriage one. The seats hold the shapes of no one. Scattered on the floor, small wrong things — objects from an apartment you escaped once." },
  { cls: "tr-c2", dest: "————", props: [],
    enter: "Carriage two. Emptier. The station things are gone — no tickets, no newspapers, no tokens. Outside the windows: nothing. Not darkness. Nothing. And the rain has stopped, the way a held note stops." },
  { cls: "tr-c3", dest: "· · ·", props: [],
    enter: "Carriage three. The windows are showing things that are not outside.", memory: true },
  { cls: "tr-c4", dest: "ARRIVING", props: [], final: true,
    enter: "Carriage four. Almost nothing. One seat. One envelope beside it. Room to sit down, and room to not sit down. Both are allowed." },
];

M2F.board = function () {
  if ($("m2-train")) return;
  Sound.tone(740, 740, 0.2, "sine", 0.06);
  Sound.tone(932, 932, 0.28, "sine", 0.06, 0.24);
  // the world goes quiet; the train's own sound takes over
  Ambience.setWeather(0.02, 0.015);
  if (!this.motionGain) this.motionGain = Ambience.makeLayer("lowpass", 90, 1.2);
  const wrap = document.createElement("div");
  wrap.id = "m2-train";
  $("m2").appendChild(wrap);
  hide($("m2-viewdots"));
  $("m2-left").style.display = "none";
  $("m2-right").style.display = "none";
  this.carriage = 0;
  this.showCarriage(0);
  M2Y.note("c-boarded", "I boarded the 22:17. The doors closed behind me like a decision.");
};

M2F.showCarriage = function (idx) {
  const car = this.CARRIAGES[idx];
  const wrap = $("m2-train");
  wrap.innerHTML = "";
  const el = document.createElement("div");
  el.className = "tr-car " + car.cls;
  el.innerHTML = `
    <div class="tr-shell"></div>
    <div class="tr-lights"></div>
    <span class="tr-dest">${car.dest}</span>
    <div class="tr-windows">
      <div class="tr-window"></div><div class="tr-window"></div><div class="tr-window"></div>
    </div>
    <div class="tr-pole" style="left:22%"></div>
    <div class="tr-pole" style="right:22%"></div>
    <div class="tr-seats"></div>
    <div class="tr-floorline"></div>`;
  wrap.appendChild(el);
  const seats = el.querySelector(".tr-seats");

  if (!car.final) {
    for (let i = 0; i < 5; i++) seats.appendChild(Object.assign(document.createElement("div"), { className: "tr-seat" }));
    const next = document.createElement("button");
    next.className = "tr-next";
    next.innerHTML = "Next carriage &rarr;";
    next.addEventListener("click", () => {
      Sound.tone(300, 200, 0.25, "triangle", 0.08);
      this.carriage = idx + 1;
      this.showCarriage(idx + 1);
    });
    el.appendChild(next);
  } else {
    // one seat, one envelope
    const seat = Object.assign(document.createElement("div"), { className: "tr-seat single", title: "Sit down" });
    seat.style.width = "110px";
    seats.appendChild(seat);
    seat.addEventListener("click", () => this.sit(el));
    const env = document.createElement("div");
    env.className = "tr-prop tr-envelope";
    env.style.cssText = "left:calc(50% + 80px);bottom:22%";
    env.title = "An envelope";
    env.addEventListener("click", () => this.readEnvelope(env));
    el.appendChild(env);
    this.finalCarriage(el);
  }

  // props
  car.props.forEach(([cls, pos, title, text]) => {
    const p = document.createElement("div");
    p.className = "tr-prop " + cls;
    p.style.cssText = pos;
    p.title = title;
    p.addEventListener("click", () => { M2.caption(text); Sound.page(); });
    el.appendChild(p);
  });

  // ambience per carriage
  const m = Prefs.ambMute ? 0 : Prefs.amb;
  if (this.motionGain) this.motionGain.gain.setTargetAtTime(0.03 * m, Sound.ctx.currentTime, 2);
  if (idx >= 1) Ambience.setWeather(0, 0);            // the rain stops
  clearInterval(this.clackTimer);
  this.clackTimer = setInterval(() => {                // rail joints, unhurried
    if (document.hidden || !$("m2-train")) return;
    Sound.tone(95, 70, 0.06, "triangle", 0.05);
    Sound.tone(90, 68, 0.06, "triangle", 0.04, 0.18);
  }, 3400);

  setTimeout(() => M2.caption(car.enter), 1200);

  // carriage three: the windows remember
  if (car.memory) {
    const windows = el.querySelectorAll(".tr-window");
    const scenes = ["fb-train", "fb-phone", "fb-cake", "fb-rain", "fb-white"];
    let wi = 0;
    const show = () => {
      if (!document.body.contains(el)) return;
      const w = windows[wi % windows.length];
      w.innerHTML = `<div class="fb-a"></div><div class="fb-b"></div><div class="fb-c"></div>`;
      w.className = "tr-window " + scenes[Math.floor(Math.random() * scenes.length)];
      Sound.tone(196, 194, 1.4, "sine", 0.03);
      setTimeout(() => { if (document.body.contains(w)) w.className = "tr-window"; }, 3200);
      wi++;
    };
    const iv = setInterval(() => { if ($("m2-train")) show(); else clearInterval(iv); }, 4200);
    setTimeout(show, 2000);
  }
};

/* ═══════════ CARRIAGE FOUR: THE CHOICE ═══════════ */
M2F.finalCarriage = function (el) {
  // the announcement
  setTimeout(() => {
    M2S.chime();
    setTimeout(() => M2.caption("A voice — calm, unhurried, neither machine nor quite person: “You've arrived exactly when you were meant to.”"), 1300);
    setTimeout(() => M2.caption("“The next memory is ready.”"), 6600);
  }, 5000);
  // the game respects the player's pace
  this.waitedVoice = false;
  const waitCheck = setTimeout(() => {
    if (!this.sat && $("m2-train")) {
      this.waitedVoice = true;
      setTimeout(() => M2.caption("“It's alright.”"), 0);
      setTimeout(() => M2.caption("“We can wait.”"), 3800);
      M2Y.note("c-wait", "I stood a while, not sitting. The train said: 'It's alright. We can wait.' Nothing in this station has ever been in a hurry except me.", true);
    }
  }, 42000);
  el._waitCheck = waitCheck;
};

M2F.readEnvelope = function (env) {
  if (this.envelopeRead) { M2.caption("One line. No signature. It says what it says."); return; }
  this.envelopeRead = true;
  Sound.page();
  M2S.panel("", "FOUND ON THE SEAT BESIDE YOURS",
    `<p style="font-family:Georgia,serif;font-style:italic;font-size:1.3rem;text-align:center;
       color:#e8e6e1;letter-spacing:0.06em;padding:34px 10px;line-height:2">
       &ldquo;You were late.&rdquo;</p>
     <p class="panel-note" style="text-align:center">No signature. No explanation.</p>`);
  M2Y.note("c-late", "The envelope on the train held one line: 'You were late.' No signature. It didn't need one.", true);
  env.classList.remove("glow");
};

M2F.sit = function (el) {
  if (this.sat) return;
  this.sat = true;
  clearTimeout(el._waitCheck);
  Sound.tone(120, 90, 0.3, "triangle", 0.08);
  M2.caption("You sit. The seat takes your weight the way benches on Platform 7 take weight: like it has been saving your place.");
  const lights = el.querySelector(".tr-lights");
  const seq = [
    [4000, () => {
      lights.classList.add("flicker");
      this.motionGain.gain.setTargetAtTime(0.05 * (Prefs.ambMute ? 0 : Prefs.amb), Sound.ctx.currentTime, 3);
      Ambience.burst(70, 4, 0.05, 2);
      M2.caption("The train begins to move — so slowly that at first it feels like the station leaving instead.");
    }],
    [10000, () => {
      el.querySelectorAll(".tr-window").forEach((w, i) =>
        setTimeout(() => w.classList.add("foggy"), i * 900));
      M2.caption("Outside, the dark loosens into white fog. The station lets go without a sound. The windows reveal absolutely nothing, generously.");
    }],
    [17000, () => {
      const env = el.querySelector(".tr-envelope");
      if (env && !this.envelopeRead) {
        env.classList.add("glow");
        M2.caption("On the seat beside you: the envelope. It has been beside you the whole time, the way some things are.");
      }
    }],
    [this.envelopeRead ? 22000 : 30000, () => {
      const dest = el.querySelector(".tr-dest");
      Sound.tone(1400, 1300, 0.05, "square", 0.05);
      dest.textContent = "ROOM 304";
      Sound.tone(880, 880, 0.4, "sine", 0.05, 0.4);
      M2.caption("The train slows. The destination display blinks once and settles on something that is not a station: ROOM 304.");
    }],
    [this.envelopeRead ? 28000 : 36000, () => {
      Sound.tone(740, 740, 0.22, "sine", 0.07);
      Sound.tone(932, 932, 0.3, "sine", 0.07, 0.26);
      const white = document.createElement("div");
      white.id = "m2-white";
      $("m2").appendChild(white);
      requestAnimationFrame(() => white.classList.add("flood"));
      M2.caption("The doors open on light — white, total, the light of a corridor you cannot see the end of. Not station light. Hospital light.");
    }],
    [this.envelopeRead ? 34000 : 42000, () => this.complete()],
  ];
  seq.forEach(([t, fn]) => setTimeout(() => { if ($("m2-train")) fn(); }, t));
};

/* ═══════════ COMPLETION ═══════════ */
M2F.piano = function () {
  // minimal piano over the protagonist's two-note theme; rain fades beneath
  const note = (f, t, v = 0.06, d = 2.2) => Sound.tone(f, f * 0.995, d, "sine", v, t);
  const seq = [
    [392, 0], [587, 0.2], [494, 2.6], [440, 4.4], [392, 6.4],
    [294, 6.6], [587, 9.0], [523, 11.2], [494, 13.4], [392, 15.8], [294, 16.0],
  ];
  seq.forEach(([f, t]) => note(f, t));
  note(98, 0, 0.05, 8); note(98, 9, 0.04, 9); // low G pedal
};

M2F.complete = function () {
  if (M2.s.finaleDone) { /* replay still shows the screen */ }
  M2.s.finaleDone = true;
  M2.save();
  clearInterval(this.clackTimer);
  if (this.motionGain) this.motionGain.gain.setTargetAtTime(0, Sound.ctx.currentTime, 2);
  Ambience.setWeather(0.015, 0.01); // rain, fading away
  setTimeout(() => Ambience.setWeather(0, 0), 9000);

  // platform progression + story flags
  Fragments.complete("m02");
  Fragments.flag("heard_the_train");
  Fragments.flag("knows_2217");
  Fragments.flag("saw_room_304");
  const m03 = Fragments.registry.find((m) => m.id === "m03");
  if (m03) { m03.title = "Room 304"; m03.reveal = true; }

  const s = M2.s;
  const mins = Math.max(1, Math.round(s.ms / 60000));
  const cells = [
    ["Time in the station", mins + " min"],
    ["Station tokens", s.tokens.length + " / 10"],
    ["Case notes", s.case.length],
    ["22:17 sightings", s.seen2217],
    ["Recordings heard", s.tapes.length + " / 5"],
    ["CCTV reviewed", s.cams.length + " / 4"],
    ["Areas explored", s.visited.length + " / 10"],
  ];
  const reflect = [];
  if (s.tokens.length === 10) reflect.push("You gathered every token the station hid. It noticed.");
  if (s.tapes.length === 5) reflect.push("You listened to every voice that was left behind. Places remember being listened to.");
  if (s.visited.length === 10 && s.loreSeen > 25) reflect.push("You didn't operate this station. You kept it company.");
  if (this.waitedVoice) reflect.push("And when the train offered to wait — you let it. That will matter.");
  if (!reflect.length) reflect.push("You brought a frozen place back to life and left with its question. That is more than most passengers leave with.");

  const ov = document.createElement("div");
  ov.id = "m2-complete";
  ov.innerHTML = `<div class="m2c-inner">
    <p class="m2c-over">MEMORY FRAGMENT 02 — RECOVERED</p>
    <h2 class="m2c-title">PLATFORM 7</h2>
    <div class="m2c-stats">` +
    cells.map(([k, v]) => `<div class="stat-cell"><span class="stat-val">${v}</span><span class="stat-key">${k}</span></div>`).join("") +
    `</div>
    <p class="m2c-reflect">${reflect.join("<br>")}</p>
    <div class="m2c-unlock">
      <span class="u-label">MEMORY 03 UNLOCKED</span>
      <span class="u-name">ROOM <b>304</b></span>
    </div>
    <div class="m2c-btn-row"><button id="m2c-menu" class="btn-primary">Return to Menu</button></div>
  </div>`;
  document.body.appendChild(ov);
  this.piano();
  setTimeout(() => this.piano(), 19000);
  $("m2c-menu").addEventListener("click", () => {
    ov.remove();
    const train = $("m2-train"); if (train) train.remove();
    const white = $("m2-white"); if (white) white.remove();
    M2F.sat = false; M2F.envelopeRead = false; M2F.carriage = 0;
    M2.leave();
  });
};

/* view dots come back once we're off the train */
const _m2fRender2 = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2fRender2(a, v, d);
  if (!$("m2-train")) show($("m2-viewdots"));
};

/* re-entering a finished memory: the door still offers the ride */
if (M2.s.trainArrived) M2F.rebindDoor();

/* Room 304 stays revealed across sessions */
if (Fragments.hasFlag("saw_room_304")) {
  const m03 = Fragments.registry.find((m) => m.id === "m03");
  if (m03) { m03.title = "Room 304"; m03.reveal = true; }
}
