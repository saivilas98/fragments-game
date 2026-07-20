/* ═══════════════════════════════════════════════
   MEMORY 02 — SPRINT 3: ENVIRONMENTAL STORYTELLING
   The station is not abandoned. It is frozen —
   at exactly 22:17. This sprint seeds that number,
   adds audio logs, a CCTV archive, an expanded
   Lost & Found, ~14 miniature human stories,
   memory flashes, and Case Notes.
   No new mechanics. No answers. Loads after
   platform7-systems.js.
   ═══════════════════════════════════════════════ */

"use strict";

const M2Y = {
  init() {
    if (!M2.s.case) M2.s.case = [];
    if (M2.s.seen2217 === undefined) M2.s.seen2217 = 0;
    if (!M2.s.flashes) M2.s.flashes = [];
    if (!M2.s.tapes) M2.s.tapes = [];
    if (!M2.s.cams) M2.s.cams = [];
  },

  /* ── Case notes: dedup by id, reviewed in the map overlay ── */
  note(id, text, big) {
    if (M2.s.case.some((c) => c.id === id)) return;
    M2.s.case.push({ id, text, big: !!big });
    M2.save();
  },

  /* ── The number: every sighting counts, questions accumulate ── */
  mark2217() {
    M2.s.seen2217++;
    const n = M2.s.seen2217;
    if (n === 1) this.note("c1", "A clock stopped at 22:17. Noted.");
    if (n === 3) this.note("c3", "22:17 again. Twice was coincidence. This is not coincidence.");
    if (n === 5) this.note("c5", "It is everywhere. Every ended thing in this station ended at 22:17.");
    if (n === 7) {
      this.note("c7", "WHAT HAPPENED AT 22:17?", true);
      setTimeout(() => M2.caption("Seven times now. The number has stopped being a detail and become a question: what happened at 22:17?"), 1200);
    }
    M2.save();
  },

  /* ── Memory flashes: seconds, never explained ── */
  flash(id, scene, text, dur = 4200) {
    if (M2.s.flashes.includes(id)) return;
    M2.s.flashes.push(id);
    M2.save();
    setTimeout(() => {
      flashback(scene, text);
      setTimeout(closeFlashback, dur);
    }, 900);
  },

  /* ── Audio logs: tape hiss + a transcript that arrives line by line ── */
  playTape(id, meta, lines) {
    const first = !M2.s.tapes.includes(id);
    if (first) { M2.s.tapes.push(id); M2.save(); }
    Ambience.burst(1600, 1.2, 0.03, 0.1); // tape hiss
    Sound.tone(400, 380, 0.08, "square", 0.05);
    const ov = M2S.panel("RECOVERED RECORDING", meta,
      `<div class="tape-lines" id="tape-lines"></div>
       <p class="panel-note">The tape keeps turning a moment after the voice stops, the way tapes do.</p>`);
    const box = ov.querySelector("#tape-lines");
    lines.forEach((line, i) => {
      setTimeout(() => {
        if (!document.body.contains(box)) return;
        const p = document.createElement("p");
        p.className = "tape-line" + (line.startsWith("[") ? " static" : "");
        p.textContent = line;
        box.appendChild(p);
        if (!line.startsWith("[")) Sound.tone(220 + Math.random() * 60, 210, 0.14, "sine", 0.02);
        else Ambience.burst(1400, 0.7, 0.025, 0.08);
      }, 600 + i * 2600);
    });
    if (first && id === "tape-emergency") setTimeout(() => this.mark2217(), 600 + (lines.length - 1) * 2600);
  },

  /* ── CCTV archive ── */
  CAMS: [
    { id: "cam-ent", label: "CAM 01 — ENTRANCE", start: "22:14:52",
      body: "Commuters leave in ones and twos, shaking rain off their shoulders. At 22:16 every figure in frame pauses at once — as if the rain changed key.",
      glitch: false },
    { id: "cam-hall", label: "CAM 04 — TICKET HALL", start: "22:15:30",
      body: "A cleaner mops the same tile, unhurried, at peace with it. At 22:16:40 he straightens and looks toward the platforms. He does not look away again.",
      glitch: false },
    { id: "cam-p1", label: "CAM 09 — PLATFORM 1", start: "22:15:58",
      body: "An empty platform. A pigeon crosses the frame, stops on the yellow line, and stays. Nothing else moves. Nothing else needs to.",
      glitch: false },
    { id: "cam-p7", label: "CAM 12 — PLATFORM 7", start: "22:16:31",
      body: "A figure on the bench. Umbrella closed, though it is raining somewhere above. Sitting very straight, the way people sit when they have decided something. At 22:16:55 the figure stands—",
      glitch: true },
  ],
  openCCTV() {
    const ov = M2S.panel("CCTV ARCHIVE", "NORTHGATE SECURITY — RETAINED FOOTAGE · FINAL ENTRIES",
      `<div class="ops-btnrow" style="flex-wrap:wrap">` +
      this.CAMS.map((c) =>
        `<button class="ops-btn" data-cam="${c.id}">${c.label.split("—")[0].trim()}${M2.s.cams.includes(c.id) ? " ✓" : ""}</button>`).join("") +
      `</div><div id="cctv-slot"></div>
      <p class="panel-note">Four tapes survived. Every one of them ends at the same timestamp. There is no tape of what came after, because there is no after.</p>`);
    ov.querySelectorAll("[data-cam]").forEach((b) =>
      b.addEventListener("click", () => this.playCam(b.dataset.cam, ov.querySelector("#cctv-slot"))));
  },
  playCam(camId, slot) {
    const cam = this.CAMS.find((c) => c.id === camId);
    slot.innerHTML = `<div class="cctv-screen">
      <div class="noise"></div>
      <span class="cam-label">${cam.label}</span>
      <span class="stamp">${cam.start}</span>
      <div class="cctv-body"></div>
      <div class="feedend">FEED ENDS — 22:17:00</div>
    </div>`;
    const screen = slot.firstElementChild;
    const stamp = screen.querySelector(".stamp");
    const body = screen.querySelector(".cctv-body");
    Sound.tone(1100, 1000, 0.06, "square", 0.04);
    // the timestamp runs toward the moment
    let [h, m, s] = cam.start.split(":").map(Number);
    let t = h * 3600 + m * 60 + s;
    const END = 22 * 3600 + 17 * 60;
    setTimeout(() => { body.textContent = cam.body; }, 1200);
    const iv = setInterval(() => {
      if (!document.body.contains(stamp)) return clearInterval(iv);
      t += 2;
      if (t >= END) {
        clearInterval(iv);
        stamp.textContent = "22:17:00";
        if (cam.glitch) {
          screen.classList.add("glitching");
          Ambience.burst(600, 0.5, 0.06, 0.05);
        }
        setTimeout(() => {
          screen.classList.add("ended");
          Sound.tone(180, 60, 0.4, "triangle", 0.06);
          if (!M2.s.cams.includes(camId)) {
            M2.s.cams.push(camId);
            M2.save();
            this.mark2217();
            if (camId === "cam-p7") {
              this.note("c-p7", "The Platform 7 tape: someone stood up at 22:16:55. The feed ends five seconds later. The missing five seconds are the whole mystery.");
              this.flash("fl-cctv", "fb-rain", "Rain. A platform. Someone stands. Somewhere behind the rain, a voice — “Wait—”", 3800);
            }
          }
        }, cam.glitch ? 600 : 100);
        return;
      }
      stamp.textContent =
        String(Math.floor(t / 3600)).padStart(2, "0") + ":" +
        String(Math.floor((t % 3600) / 60)).padStart(2, "0") + ":" +
        String(t % 60).padStart(2, "0");
    }, 120);
  },
};
M2Y.init();

/* ═══════════ WORLD MUTATIONS ═══════════ */

/* helper: lore entry that also counts a 22:17 sighting / files a case note */
const L2217 = (text, caseId, caseText) => () => {
  M2Y.mark2217();
  if (caseId) M2Y.note(caseId, caseText || text);
  return text;
};

/* ── The frozen number, seeded through the station ── */
(() => {
  // analog clocks: their lore now names the minute
  const clocks = [
    [M2_AREAS.waiting.views[0].items, "Station clock"],
    [M2_AREAS.p2.views[0].items, "Platform clock"],
    [M2_AREAS.p7.views[0].items, "Platform clock"],
    [M2_AREAS.control.views[0].items, "Control room clock"],
  ];
  clocks.forEach(([items, title]) => {
    const c = items.find(([, , o]) => o && o.title === title);
    if (c && c[2].lore) c[2].lore.unshift(
      L2217("Stopped at 22:17. You check it against the others later and wish you hadn't: they all say 22:17. Every one."));
  });
  // the P7 bench time is the same minute
  const bench = M2_AREAS.p7.views[0].items.find(([, , o]) => o && o.title === "The bench");
  if (bench) bench[2].lore.push(
    L2217("The time inked on the armrest, small and certain: 22:17.", "c-bench",
      "22:17 is written on the Platform 7 bench — by hand. Someone knew the minute mattered before it happened. Or wrote it after. Which is worse?"));
})();

// kiosk receipt, maintenance log, cleaning sheet, lost property tags
m2Dress("tickethall", 0, [
  ["st-cup m2-lore", "right:40%;bottom:26%", { title: "A kiosk receipt under a cup",
    lore: [L2217("A receipt pinned under the cup: 1× FLAT WHITE, EXTRA SHOT — PRINTED 22:17. The kiosk printed its last receipt at the exact minute everything else stopped. Nobody bought coffee at 22:17. The machine just… finished.")] }],
]);
(() => {
  const cab = M2_AREAS.p7.views[1].items.find(([, , o]) => o && o.title === "Electrical cabinet");
  if (cab) cab[2].lore.push(
    L2217("Inside the cabinet door, a maintenance log. Entries every night for years, in the same square handwriting. The last line: '22:17 — inspecting fault on plat—' The pen stops mid-word. The pen never comes back."));
  const cart = M2_AREAS.waiting.views[1].items.find(([, , o]) => o && o.title === "Cleaning cart");
  if (cart) cart[2].lore.push(
    L2217("The clock-in sheet again. IN: 18:00. The OUT column has the start of a numeral — a 2, half-formed. He was signing out. It was 22:17."));
})();
// the undelivered announcement (fires once, a while after the master
// clock restores the announcement system — Mission 2's dark echo; the
// long delay lets the clock's own captions and the Last Announcement
// beat finish first)
(() => {
  const _wind = M2S.openConsole.bind(M2S);
  M2S.openConsole = function () {
    const first = !M2.s.clockFound;
    _wind();
    if (first && !M2.s.case.some((c) => c.id === "c-queue")) {
      setTimeout(() => {
        M2.caption("Below the console's schedule feed, one queued item the announcement system never got to say: AUTOMATED ANNOUNCEMENT — 22:17 — HOLD. Undelivered. Held forever.");
        M2Y.mark2217();
        M2Y.note("c-queue", "The P.A. has an announcement queued for 22:17 that never played. What does a station announce at 22:17, two hours after its last train?");
      }, 23000);
    }
  };
})();

/* ── Audio logs: five tapes, five small voices ── */
m2Dress("office", 0, [
  ["st-tape m2-lore", "left:30%;bottom:34%", { title: "A dictaphone", tape: "tape-master" }],
]);
m2Dress("waiting", 1, [
  ["st-tape m2-lore", "left:30%;bottom:28%", { title: "A tape on the cart", tape: "tape-cleaner" }],
]);
m2Dress("control", 0, [
  ["st-tape m2-lore", "left:64%;bottom:26%", { title: "An operator's tape", tape: "tape-operator" }],
]);
m2Dress("tickethall", 0, [
  ["st-tape m2-lore", "left:22%;bottom:24%", { title: "A counter tape", tape: "tape-services" }],
]);
m2Dress("control", 0, [
  ["st-tape m2-lore", "left:20%;bottom:24%", { title: "A tape by the phone", tape: "tape-emergency" }],
]);
const M2_TAPES = {
  "tape-master": ["STATION MASTER · PERSONAL DICTAPHONE · UNDATED", [
    "…last service ran empty again. That's four nights.",
    "There's still someone out on seven. Same as yesterday. Same bench.",
    "Regulations say close the gates at ten. [pause]",
    "I'm not closing the gates while she's—",
    "[TAPE CLICKS OFF]",
  ]],
  "tape-cleaner": ["CLEANING STAFF · SHIFT TAPE · SIDE B", [
    "You get to know a station by its floors. Happy days, the floors are filthy. Umbrella days, worse.",
    "That winter the floors stayed clean. Nobody coming through. Just her, evenings, and the fella with the flat whites pretending he wasn't watching the platform too.",
    "Thirty-one years I clocked out at ten sharp. [pause] Funny. I don't remember clocking out.",
    "[HISS — END OF SIDE]",
  ]],
  "tape-operator": ["TRAIN OPERATOR · CAB RADIO LOG", [
    "Control, this is the 20:15. Ran empty tonight. Again. Not one soul boarded at Northgate.",
    "There was a woman on the platform. Didn't board. Just watched the doors the whole stop, like they might say something.",
    "Control — request we hold the last service ten minutes tonight. [static] Say again? [static]",
    "Control? [static] Control, what's wrong with the clock—",
    "[TRANSMISSION ENDS]",
  ]],
  "tape-services": ["PASSENGER SERVICES · COUNTER TAPE", [
    "…no, madam, the 20:15 doesn't stop here anymore. That service was withdrawn. Yes. Yes, I'm sure.",
    "She asks every evening. Buys the same ticket anyway. Two seats. Always two.",
    "One evening I asked who the second seat was for. She said: 'In case he's late.' [pause]",
    "We stopped charging her for it. Don't put that in the report.",
    "[TAPE CLICKS OFF]",
  ]],
  "tape-emergency": ["EMERGENCY CONTROL · REGIONAL FREQUENCY", [
    "[STATIC]",
    "…all stations, time check follows… [static] …repeat, we are showing synchronization failure, all Northgate clocks…",
    "…confirm your master reads twenty-two seventeen… say again, twenty-two seventeen…",
    "…Northgate, respond. [long static] Northgate, respond.",
    "[NO FURTHER ENTRIES]",
  ]],
};

/* ── CCTV monitor in the office ── */
m2Dress("office", 0, [
  ["st-monitor m2-lore", "right:38%;bottom:44%", { title: "Security monitor", cctv: true }],
]);

/* ── Lost & Found: expanded shelf of small lives ── */
m2Dress("lostfound", 0, [
  ["st-backpack m2-lore", "left:34%;bottom:24%", { title: "Tagged: child's backpack",
    lore: ["TAG 0214 — one small backpack, one bear inside, extremely loved, one ear gone. The claim line says a father phoned every day for two weeks. The bear is still here. The child will be grown now, and somewhere, missing nothing they can name."] }],
  ["st-luggage m2-lore", "left:52%;bottom:24%", { title: "Tagged: instrument case",
    lore: ["TAG 0198 — a cello case, stickers from six cities. Inside the lid: a set list, and a phone number with 'call when you land' beneath it. Whoever landed, they landed without it.",
      L2217("The recovery time on the tag: 22:17. The case was logged as found the minute the station stopped. Found by whom?")] }],
  ["st-cup m2-lore", "right:38%;bottom:28%", { title: "Tagged: ring box",
    lore: ["TAG 0201 — a small velvet box, empty. Found on Platform 1 the morning after a proposal, or instead of one. The finder's note says only: 'she said yes anyway.' The best object in this room."] }],
  ["st-umbrella m2-lore", "right:30%;bottom:24%", { title: "Tagged: red scarf",
    lore: ["TAG 0227 — a red scarf, hand-knitted, one dropped stitch a proud grandmother would point out first. It smells faintly of a house you've never been in. You put it back gently."] }],
  ["st-tape m2-lore", "left:24%;bottom:36%", { title: "Tagged: film camera",
    lore: ["TAG 0233 — an old camera, film still inside, eleven of twenty-four frames used. Thirteen photographs that were never worth finishing the roll for. Or one that was, and then nothing after.",
      "The last frame's counter sits at eleven. You resist the urge to wind it to twelve. Some things should stay mid-roll."] }],
  ["st-luggage m2-lore", "left:66%;bottom:26%", { title: "Tagged: bundle of letters",
    lore: ["TAG 0240 — letters, tied with string, all addressed and stamped and never posted. The top one has been opened and re-sealed so many times the flap is soft as cloth.",
      "You don't read them. The room approves. You feel it approve."] }],
]);

/* ── Miniature stories, station-wide ── */
m2Dress("waiting", 0, [
  ["st-chair m2-lore", "left:60%;bottom:26%", { title: "A single chair",
    lore: ["One chair, apart from the benches, turned to face the platforms. Someone carried it here from the office and sat alone, apart, watching. Stations are full of chairs but this one is an empty chair, which is different.",
      "You will see this chair again. Not this chair. But this chair."] }],
]);
m2Dress("entrance", 0, [
  ["st-bird m2-lore", "left:56%;bottom:27%", { title: "A pigeon",
    lore: ["A pigeon on the turnstile, quite still. Not hurt, not stuffed, not dead. Still, in the way the whole station is still — mid-thought.",
      "Its head is angled toward Platform 7. Even the birds were watching."] }],
]);
m2Dress("p1", 0, [
  ["st-cup m2-lore", "left:22%;bottom:33%", { title: "A child's shoe",
    lore: ["One small shoe by the bench leg, laces still bowed. Somewhere a parent carried a one-shoed child home, furious and laughing. The station kept the shoe the way stations keep everything: hopefully."] }],
]);
m2Dress("p2", 0, [
  ["st-balloon m2-lore", "right:30%;bottom:31%", { title: "A deflated balloon",
    lore: ["A silver balloon, long deflated, its ribbon still tied to the bench. WELCOME HOME, it says, in letters that have folded in on themselves. Someone was met here once. Someone was so met."] }],
]);
m2Dress("tickethall", 0, [
  ["st-spot m2-lore", "left:60%;bottom:22%", { title: "Chalk marks",
    lore: ["Hopscotch squares chalked on the tiles, half mopped away, numbered one to seven. The seventh square is drawn twice as large as the rest. Children know things."] }],
]);
m2Dress("office", 0, [
  ["st-cup m2-lore", "left:70%;bottom:30%", { title: "A retirement watch, boxed",
    lore: ["A wristwatch in a presentation box: FOR 31 YEARS OF SERVICE. Never worn. The card underneath is signed by everyone except the man it was for — his line is blank, waiting for a retirement party that the station never got to.",
      L2217("The watch was never wound. It reads 22:17 anyway. You put the lid back on.")] }],
]);
m2Dress("control", 0, [
  ["st-cup m2-lore", "right:34%;bottom:22%", { title: "A key on a nail",
    lore: ["A single key hung on a nail, oiled and cared for, labeled in fading marker: LAMP ROOM. There is no lamp room on any map of this station. Keys outlive their doors. You know a room in an apartment that taught you that."] }],
]);

/* ── Hidden lore: deeper, older, no answers ── */
m2Dress("waiting", 1, [
  ["st-tablenews m2-lore", "right:24%;bottom:26%", { title: "An old newspaper page",
    lore: ["A yellowed page, folded to a small item: NORTHGATE 'GHOST STATION' TO STAY OPEN — 'The service review found one reason to keep the station operational,' says the report, 'and declined to name it.'",
      "The photograph above the article: this station at night, one figure on Platform 7, too far away to be anyone."] }],
]);
m2Dress("lostfound", 0, [
  ["st-mapposter m2-lore", "left:12%;bottom:44%", { title: "Station blueprints",
    lore: ["Blueprints, older than the tiles. Platforms 1 through 6. There is no Platform 7 on the original drawings — it was added later, in different ink, by a different hand.",
      "Buildings get extensions. Stations get platforms. Memories get the places they need."] }],
]);

/* ═══════════ INTEGRATION ═══════════ */

/* decorate: bind tapes, CCTV, frozen digitals */
/* frozen displays survive every world refresh until the clock is wound */
const _m2yRefresh = M2S.refreshWorld.bind(M2S);
M2S.refreshWorld = function () {
  _m2yRefresh();
  if (!M2.s.clockFound) {
    document.querySelectorAll("#m2-stage .st-digital").forEach((el) => {
      el.textContent = "22:17";
      el.classList.add("frozen");
    });
  }
};

const _m2sDecorate = M2S.decorate.bind(M2S);
M2S.decorate = function () {
  _m2sDecorate();
  const scene = $("m2-stage").lastElementChild;
  if (!scene) return;
  const area = M2_AREAS[M2.areaId];
  const view = area && area.views[M2.viewIdx];
  if (view) {
    // match rendered elements to data items by order of matching class
    const tapes = view.items.filter(([, , o]) => o && o.tape);
    const els = scene.querySelectorAll(".st-tape");
    tapes.forEach(([, , o], i) => {
      const el = els[i];
      if (!el) return;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const [meta, lines] = M2_TAPES[o.tape];
        M2Y.playTape(o.tape, meta, lines);
      });
    });
    if (view.items.some(([, , o]) => o && o.cctv)) {
      const mon = scene.querySelector(".st-monitor");
      if (mon) mon.addEventListener("click", (e) => { e.stopPropagation(); M2Y.openCCTV(); });
    }
  }
  // digitals: clickable while frozen
  if (!M2.s.clockFound) {
    scene.querySelectorAll(".st-digital").forEach((el) => {
      el.classList.add("m2-lore");
      el.title = "A frozen display";
      if (!el._bound) {
        el._bound = true;
        let seen = false;
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          M2.caption("The display isn't dead — it's holding. 22:17, dim but insistent, like a held breath.");
          if (!seen) { seen = true; M2Y.mark2217(); }
          Sound.page();
        });
      }
    });
  }
};

/* memory flashes on first arrivals (short, never explained) */
const _m2yFirst = M2.onFirstVisit.bind(M2);
M2.onFirstVisit = function (areaId) {
  _m2yFirst(areaId);
  if (areaId === "p7") {
    M2Y.flash("fl-p7", "fb-train", "For half a breath the platform is crowded — umbrellas, steam of breath, a train's doors standing open. Someone is running. Then the rain again, and no one.", 4600);
    M2Y.note("c-p7arrive", "Platform 7 felt briefly full. It has been empty for years. Both of these are true.");
  }
  if (areaId === "lostfound") {
    M2Y.flash("fl-lf", "fb-cake", "A child's laugh, one candle's worth of light, gone before the wish.", 3200);
  }
  if (areaId === "control") {
    M2Y.flash("fl-tunnel", "fb-rain", "Rain on a street you know. Two directions, walked once each. A voice, distant, blurred by years: “Wait—”", 4200);
  }
};

/* case notes ride in the map overlay, above the operations log */
const _m2yMap = M2.toggleMap.bind(M2);
M2.toggleMap = function () {
  _m2yMap();
  const ov = $("m2-map");
  if (!ov || !M2.s.case.length) return;
  const panel = ov.querySelector(".m2-map-panel");
  const wrap = document.createElement("div");
  wrap.innerHTML = `<p class="m2-case-head">CASE NOTES · 22:17 SIGHTINGS: ${M2.s.seen2217}</p>` +
    M2.s.case.map((c) => `<p class="m2-case-entry${c.big ? " big" : ""}">${c.text}</p>`).join("");
  const log = panel.querySelector(".m2-log-head");
  if (log) panel.insertBefore(wrap, log); else panel.appendChild(wrap);
};
