/* ═══════════════════════════════════════════════
   MEMORY 02 — PLATFORM 7 (Sprint 1: the world)
   Explorable station: 10 areas, 14 viewpoints,
   gradual unlocks, tokens, lore, ambience, map.
   No puzzle chain or ending yet (later sprints).
   Runs on the shared engine (Sound, Ambience,
   toast, bindLore-style interactions).
   ═══════════════════════════════════════════════ */

"use strict";

const M2 = {
  KEY: "fragments_m02_v1",
  active: false,
  built: false,
  areaId: null,
  viewIdx: 0,
  timers: [],
  humGain: null,
  s: Object.assign(
    { visited: [], tokens: [], loreSeen: 0 },
    loadJSON("fragments_m02_v1", {})
  ),
  save() { localStorage.setItem(this.KEY, JSON.stringify(this.s)); },

  /* phase: 0 asleep · 1 storm rising (reached the platforms) · 2 power restored */
  phase() {
    if (this.s.visited.includes("control")) return 2;
    if (this.s.visited.includes("p7")) return 1;
    return 0;
  },
};

/* ═══════════ WORLD DATA ═══════════
   Each area: name, prereq (area that unlocks it), views.
   Each view: bg class + items. Item: [cls, style, opts]
   opts: { title, lore: [lines], token: "t1", exit: "areaId",
           label (exit text), locked: fn -> string|false } */
const M2_LINE = (a, b) => () => [a, a, b][M2.phase()];

const M2_AREAS = {
  entrance: {
    name: "STATION ENTRANCE", prereq: null,
    views: [
      { bg: "m2bg-entrance", items: [
        ["st-rainfall", "inset:0"],
        ["st-sign", "left:50%;top:12%;transform:translateX(-50%);font-size:1.05rem", { title: "Station sign",
          text: "NORTHGATE STATION",
          lore: ["The station sign. One letter's lamp is dead — it has been dead a long time; the dark letter is rain-streaked like the live ones.",
                 "NORTHGATE. You knew this station the way you know a word you've stopped hearing: completely, and not at all."] }],
        ["st-lamp flicker", "left:18%;top:22%;width:180px"],
        ["st-lamp", "right:18%;top:22%;width:180px"],
        ["st-turnstile", "left:26%;bottom:26%", { title: "Turnstile",
          lore: ["A turnstile, unlocked, spinning freely when pushed. Nothing here charges admission anymore.",
                 "It counts you through anyway. Somewhere, a number went up by one."] }],
        ["st-turnstile", "left:44%;bottom:26%", { title: "Turnstile",
          lore: ["The middle turnstile sticks halfway, the way it always did. The reconstruction kept the fault. Faults are memories too."] }],
        ["st-turnstile", "left:62%;bottom:26%", { title: "Turnstile",
          lore: ["The last turnstile. Someone's ticket is still jammed in the slot, gone soft with rain."] }],
        ["st-umbrella", "left:14%;bottom:24%", { title: "An umbrella",
          lore: [M2_LINE("An umbrella leans by the gate, still wet.", "Still wet. It has been 'still wet' the whole time you've been here."),
                 "Black, wooden handle, one bent rib. Left behind by someone who decided the rain no longer mattered."] }],
        ["st-drippool", "left:30%;bottom:2%"],
        ["st-cctv", "right:8%;top:18%", { title: "CCTV camera",
          lore: [M2_LINE("A camera watches the gates. Its lens is dark.", "The red light is on now. You wave. Nothing suggests anyone waved back."),
                 "Cameras remember everything and understand nothing. You have some sympathy for them."] }],
        ["st-token", "right:24%;bottom:23%", { token: "t1", title: "Something glints" }],
        ["st-exit", "left:50%;bottom:8%;transform:translateX(-50%)", { exit: "tickethall", label: "Ticket Hall →" }],
      ]},
      { bg: "m2bg-entrance", items: [
        ["st-rainfall", "inset:0"],
        ["st-sign amber", "left:50%;top:16%;transform:translateX(-50%)", { text: "WAY OUT",
          title: "Way out", lore: ["WAY OUT — pointing at the rain and the fog and nothing else. The sign is technically correct. The fog begins where the streetlights should."] }],
        ["st-bin", "left:20%;bottom:24%", { title: "A bin",
          lore: ["A bin holding one item: a folded timetable, dry, placed rather than thrown.",
                 "Somebody gave up on a schedule gently, the way you set down something that might still matter."] }],
        ["st-drippool", "left:52%;bottom:4%"],
        ["st-cup", "left:36%;bottom:25%", { title: "A coffee cup",
          lore: [M2_LINE("A takeaway cup by the gate. Cold.", "Still exactly as cold. Time isn't passing here; it's circling."),
                 "Lipstick on the rim. Two sugars, by the smell. Someone braced themselves for something."] }],
        ["st-exit", "left:50%;bottom:8%;transform:translateX(-50%)", { exit: "tickethall", label: "Ticket Hall →" }],
      ]},
    ],
  },

  tickethall: {
    name: "TICKET HALL", prereq: "entrance",
    views: [
      { bg: "m2bg-hall", items: [
        ["st-floor", ""],
        ["st-lamp flicker", "left:12%;top:10%;width:220px"],
        ["st-lamp", "right:12%;top:10%;width:220px"],
        ["st-tmachine", "left:14%;bottom:28%", { title: "Ticket machine",
          lore: [M2_LINE("A ticket machine, screen dark. The coin slot is worn bright.", "The screen glows now: ONE ADULT — RETURN? It has been asking the air for a while."),
                 "The coin return is taped over. Under the tape, someone has written: 'it never gives anything back.'"] }],
        ["st-tmachine", "left:30%;bottom:28%", { title: "Ticket machine",
          lore: ["The second machine is out of order. The OUT OF ORDER notice is itself yellowed and curling — out of order about being out of order."] }],
        ["st-board", "left:50%;top:16%;transform:translateX(-50%)", { title: "Departure board",
          board: true,
          lore: [M2_LINE("The departure board is dark.", "Every line reads ON TIME except one. One line just says: GONE."),
                 "You read the board twice. The second reading is not for information."] }],
        ["st-mapposter", "right:14%;bottom:34%", { title: "Station map",
          lore: ["A map of the station. Platforms 1 through 7. Someone has circled Platform 7 in pen — pressed hard, twice around.",
                 "Circles again. You stopped being surprised one memory ago."] }],
        ["st-speaker", "left:48%;top:8%", { title: "PA speaker",
          lore: [M2_LINE("A tannoy speaker, silent.", "It crackles at intervals now, clearing a throat it doesn't have."),
                 "Speakers in stations only ever say two things: wait, and hurry. Never both. Never neither."] }],
        ["st-token", "left:33%;bottom:26%", { token: "t2", title: "Something glints" }],
        ["st-exit", "left:6%;bottom:9%", { exit: "entrance", label: "← Entrance" }],
        ["st-exit", "right:6%;bottom:9%", { exit: "waiting", label: "Waiting Hall →" }],
      ]},
    ],
  },

  waiting: {
    name: "WAITING HALL", prereq: "tickethall",
    views: [
      { bg: "m2bg-hall", items: [
        ["st-floor", ""],
        ["st-lamp", "left:20%;top:9%;width:260px"],
        ["st-lamp flicker", "right:20%;top:9%;width:260px"],
        ["st-pillar", "left:10%"], ["st-pillar", "right:10%"],
        ["st-bench", "left:24%;bottom:26%", { title: "A bench",
          lore: [M2_LINE("A long wooden bench, polished by decades of waiting.", "The bench is warm at one end. You don't sit there."),
                 "Initials carved and sanded and carved again. People insist on being remembered by furniture."] }],
        ["st-bench", "right:24%;bottom:26%", { title: "A bench",
          lore: ["Under the bench: a paperback, spine up, tented at page 214. Whoever it was meant to come back to it."] }],
        ["st-clockround", "left:50%;top:12%;transform:translateX(-50%)", { title: "Station clock",
          lore: [M2_LINE("The station clock is stopped. You don't need to check the time it shows.", "The clock is running now — but it runs a few seconds, hesitates, runs again. Learning to trust itself."),
                 "Every clock in this station stopped at the same minute. You knew that before you looked."] }],
        ["st-vending", "left:12%;bottom:27%", { title: "Vending machine",
          lore: [M2_LINE("A vending machine, dark. Row C is empty.", "Lit now. Row C is still empty — C3, specifically. Someone's regular choice."),
                 "There's a coin in the tray. Not enough for anything. Enough to keep checking."] }],
        ["st-backpack", "right:16%;bottom:24%", { title: "A backpack",
          lore: ["A canvas backpack, packed and abandoned mid-decision: one strap done up, one loose.",
                 "You don't open it. Some luggage is a question you don't put your hands inside."] }],
        ["st-token", "left:52%;bottom:23%", { token: "t3", title: "Something glints" }],
        ["st-exit", "left:6%;bottom:9%", { exit: "tickethall", label: "← Ticket Hall" }],
        ["st-exit", "right:6%;bottom:9%", { exit: "p1", label: "Platforms →" }],
        ["st-exit", "right:6%;bottom:20%", { exit: "lostfound", label: "Lost & Found →" }],
      ]},
      { bg: "m2bg-hall", items: [
        ["st-floor", ""],
        ["st-lamp", "left:30%;top:10%;width:300px"],
        ["st-mop", "left:16%;bottom:26%", { title: "A mop",
          lore: ["A mop, mid-lean, as if the cleaner stepped away between one tile and the next.",
                 "The floor around it is spotless. The rest of the hall is not. The work stopped exactly here."] }],
        ["st-bucket", "left:19%;bottom:23%", { title: "A bucket",
          lore: ["Grey water, perfectly still. It holds the ceiling's reflection better than the ceiling deserves."] }],
        ["st-ephone", "right:22%;bottom:40%", { title: "Emergency phone",
          lore: [M2_LINE("An emergency phone. The receiver hangs by its cord.", "The dial tone is back. It hums, patient, the most patient sound in the world."),
                 "Phones again. You put the receiver to your ear anyway. Nothing. Or nothing yet."] }],
        ["st-extinguisher", "right:14%;bottom:38%", { title: "Fire extinguisher",
          lore: ["Inspection tag signed monthly for years, the same initials, then — three months of blank lines."] }],
        ["st-token", "right:30%;bottom:24%", { token: "t4", title: "Something glints" }],
        ["st-exit", "left:6%;bottom:9%", { exit: "tickethall", label: "← Ticket Hall" }],
      ]},
    ],
  },

  lostfound: {
    name: "LOST & FOUND", prereq: "waiting",
    views: [
      { bg: "m2bg-office", items: [
        ["st-floor", ""],
        ["st-lamp flicker", "left:26%;top:9%;width:240px"],
        ["st-lockers", "left:10%;bottom:28%", { title: "Storage shelves",
          lore: ["Shelves of the left-behind: gloves without partners, keys without doors, books without readers.",
                 "Every object tagged with a date. The dates stop, all of them, in October.",
                 "One shelf is labeled UNCLAIMED — 90+ DAYS. It is the fullest shelf. People rarely come back for what they lose. They come back for what they left."] }],
        ["st-luggage", "right:26%;bottom:24%", { title: "A suitcase",
          lore: [M2_LINE("A suitcase with a lost-and-found tag: FOUND — PLATFORM 7.", "The tag's handwriting is careful, deliberate. Found ON the platform. Not left. Found."),
                 "It is exactly the weight of a decision. You put it down."] }],
        ["st-umbrella", "right:16%;bottom:26%", { title: "Umbrellas",
          lore: ["A stand of forgotten umbrellas. It rains here forever and still nobody comes back for them."] }],
        ["st-sign amber", "left:50%;top:14%;transform:translateX(-50%)", { text: "LOST PROPERTY", title: "Office sign",
          lore: ["LOST PROPERTY. The sign does not specify what kinds."] }],
        ["st-token", "left:20%;bottom:25%", { token: "t5", title: "Something glints" }],
        ["st-exit", "left:6%;bottom:9%", { exit: "waiting", label: "← Waiting Hall" }],
      ]},
    ],
  },

  p1: {
    name: "PLATFORM 1", prereq: "waiting",
    views: [
      { bg: "m2bg-platform", items: [
        ["st-track", ""], ["st-edge", ""],
        ["st-sodium", "left:16%;top:0"], ["st-sodium", "right:16%;top:0"],
        ["st-sign", "left:12%;top:14%", { text: "PLATFORM 1", title: "Platform sign",
          lore: ["Platform 1. Local services. The paint on the 1 is newest — repainted often, used most."] }],
        ["st-bench", "left:30%;bottom:34%", { title: "A bench",
          lore: ["This bench faces the tracks at the exact angle of someone who checks the tunnel every few seconds."] }],
        ["st-board", "right:10%;top:14%", { title: "Departure board", board: true,
          lore: [M2_LINE("Dark, like everything else that's supposed to tell you when.", "Alive now, cycling destinations you half-recognize, like names from another school year.")] }],
        ["st-bin", "left:14%;bottom:32%", { title: "A bin",
          lore: ["Coffee cups, all the same kiosk, all the same order scrawled on the side: flat white, extra shot. A regular. A creature of habit. You feel observed by a bin."] }],
        ["st-token", "right:30%;bottom:30%", { token: "t6", title: "Something glints" }],
        ["st-exit", "left:6%;bottom:9%", { exit: "waiting", label: "← Waiting Hall" }],
        ["st-exit", "right:6%;bottom:9%", { exit: "p2", label: "Platform 2 →" }],
      ]},
    ],
  },

  p2: {
    name: "PLATFORM 2", prereq: "p1",
    views: [
      { bg: "m2bg-platform", items: [
        ["st-track", ""], ["st-edge", ""],
        ["st-sodium", "left:30%;top:0"],
        ["st-sign", "left:12%;top:14%", { text: "PLATFORM 2", title: "Platform sign",
          lore: ["Platform 2. The lamp above the sign buzzes at a pitch you will hear for an hour after leaving."] }],
        ["st-clockround", "right:20%;top:12%", { title: "Platform clock",
          lore: [M2_LINE("Stopped. The same minute as every other clock here.", "Ticking now — but this one ticks slightly behind the waiting hall clock, as if reluctant."),
                 "You check it against a watch you are not wearing."] }],
        ["st-speaker", "left:46%;top:8%", { title: "PA speaker",
          lore: [M2_LINE("Silent.", "Between announcements it makes a sound like someone about to speak and deciding not to.")] }],
        ["st-cup", "left:40%;bottom:33%", { title: "A coffee cup",
          lore: ["A cup placed carefully on the platform edge line, dead center, like a marker. Or a memorial."] }],
        ["st-drippool", "left:60%;bottom:14%"],
        ["st-token", "left:24%;bottom:31%", { token: "t7", title: "Something glints" }],
        ["st-exit", "left:6%;bottom:9%", { exit: "p1", label: "← Platform 1" }],
        ["st-exit", "right:6%;bottom:9%", { exit: "p7", label: "Platform 7 →" }],
      ]},
    ],
  },

  p7: {
    name: "PLATFORM 7", prereq: "p2",
    views: [
      { bg: "m2bg-platform", items: [
        ["st-track", ""], ["st-edge", ""],
        ["st-train", "", { title: "The train",
          lore: ["A train waits at Platform 7 with its lights off. Trains are not supposed to be able to look patient.",
                 "It has been 'about to leave' for as long as you've been here. You recognize the condition."] }],
        ["st-traindoor", "right:22%", { title: "Train door", lockedExit: "The doors are sealed. Not locked — sealed. Whatever opens them, you don't have it yet." }],
        ["st-sodium", "left:12%;top:0"],
        ["st-sign amber", "left:10%;top:12%", { text: "PLATFORM 7", title: "Platform sign",
          lore: ["Platform 7. The sign is cleaner than the others — or you're seeing it the way memory keeps important things: too clearly.",
                 "This is where it happened. The platform doesn't say so. It doesn't have to."] }],
        ["st-clockround", "left:30%;top:10%", { title: "Platform clock",
          lore: [M2_LINE("Stopped, of course. This is the clock. The one all the others copied.", "Every clock in the station has restarted except this one. It is waiting for something other than power."),
                 "You stand under it a while. It doesn't tick. Neither do you."] }],
        ["st-bench", "left:44%;bottom:34%", { title: "The bench",
          lore: ["Someone waited here long past the last departure. The bench remembers weight the way floors remember scuffs.",
                 "On the armrest, in pen, small: a time. The same minute. Written by a hand you'd know anywhere — yours, or one that held yours."] }],
        ["st-token", "left:64%;bottom:32%", { token: "t8", title: "Something glints" }],
        ["st-exit", "left:6%;bottom:9%", { exit: "p2", label: "← Platform 2" }],
        ["st-exit", "right:6%;bottom:9%", { exit: "office", label: "Station Office →" }],
      ]},
      { bg: "m2bg-platform", items: [
        ["st-track", ""], ["st-edge", ""],
        ["st-arch", "", { title: "The tunnel",
          lore: ["The tunnel mouth breathes cold air in slow intervals. Stations are the only buildings with lungs.",
                 "Wind, water, distance. Every sound the tunnel makes is a kind of leaving."] }],
        ["st-gate", "", { title: "Maintenance gate",
          lockedExitFn: () => M2.phase() < 2
            ? "A maintenance gate, bolted. The bolt is electric — dead, like everything else here. Something would have to wake the station first."
            : null, exit: "tunnel", label: "" }],
        ["st-sodium", "right:20%;top:0"],
        ["st-cabinet", "right:10%;bottom:30%", { title: "Electrical cabinet",
          lore: [M2_LINE("An electrical cabinet, humming faintly even with the power down. Something in the station never fully sleeps.", "Humming properly now. The station's pulse, restored."),
                 "A maintenance sticker: LAST SERVICED — the date is smudged, but the year is wrong. Too recent. Someone has been keeping this dead station alive."] }],
        ["st-drippool", "left:40%;bottom:14%"],
        ["st-exit", "left:6%;bottom:9%", { exit: "p2", label: "← Platform 2" }],
        ["st-exit", "right:6%;bottom:9%", { exit: "office", label: "Station Office →" }],
      ]},
    ],
  },

  office: {
    name: "STATION MASTER'S OFFICE", prereq: "p7",
    views: [
      { bg: "m2bg-office", items: [
        ["st-floor", ""],
        ["st-lamp", "left:30%;top:9%;width:240px"],
        ["st-lockers", "right:8%;bottom:28%", { title: "Key lockers",
          lore: ["Rows of small lockers, each with a brass key stub. One locker has no keyhole at all. You file that away.",
                 "Locker 7 is the one without a keyhole. Of course it's 7."] }],
        ["st-sign amber", "left:50%;top:13%;transform:translateX(-50%)", { text: "STATION MASTER", title: "Office sign",
          lore: ["STATION MASTER. The 'please knock' notice below is worn away to 'please'. That feels about right."] }],
        ["st-bench", "left:16%;bottom:26%", { title: "A cot bench",
          lore: ["A bench with a folded blanket — someone slept in this office. Recently, and often.",
                 "Folded in thirds. Your chest does something complicated."] }],
        ["st-cup", "left:24%;bottom:32%", { title: "A coffee cup",
          lore: ["Flat white, extra shot, scrawled on the side. The bin on Platform 1 already told you about this person. You are following someone through their leavings."] }],
        ["st-mapposter", "left:38%;bottom:36%", { title: "Route map",
          lore: ["A rail route map. One line has been traced in pen so many times the paper has gone soft: Northgate to a city you have never let yourself name."] }],
        ["st-token", "right:32%;bottom:25%", { token: "t9", title: "Something glints" }],
        ["st-exit", "left:6%;bottom:9%", { exit: "p7", label: "← Platform 7" }],
        ["st-exit", "right:6%;bottom:9%", { exit: "control", label: "Signal Control →" }],
      ]},
    ],
  },

  control: {
    name: "SIGNAL CONTROL ROOM", prereq: "office",
    views: [
      { bg: "m2bg-tunnel", items: [
        ["st-floor", ""],
        ["st-cabinet", "left:14%;bottom:28%", { title: "Signal cabinet",
          lore: ["Banks of relays labeled in a shorthand two generations dead. Signals for trains that no longer ask permission."] }],
        ["st-cabinet", "left:32%;bottom:28%", { title: "Breaker cabinet",
          lore: [() => {
            if (M2.phase() < 2) return "The main breaker cabinet. Every switch is down. Your hand moves toward them on its own.";
            return "The breakers are up now. You did that. The station is awake because you wanted it to be — remember that, later.";
          }] }],
        ["st-board", "right:10%;top:16%", { title: "Signal board", board: true,
          lore: [M2_LINE("A wall of dead indicator lamps.", "Green lights, all the way down the board. Every line clear. Everything permitted to leave. Nothing leaving.")] }],
        ["st-speaker", "right:40%;top:9%", { title: "PA console",
          lore: [M2_LINE("The announcement console. A microphone on a gooseneck, switched off.", "The console is live. You do not test the microphone. Some silences you keep on purpose.")] }],
        ["st-clockround", "left:52%;top:12%", { title: "Control room clock",
          lore: ["The master clock. The one that tells all the others what to believe."] }],
        ["st-token", "left:46%;bottom:26%", { token: "t10", title: "Something glints" }],
        ["st-exit", "left:6%;bottom:9%", { exit: "office", label: "← Office" }],
      ]},
    ],
  },

  tunnel: {
    name: "MAINTENANCE TUNNEL", prereq: "control",
    views: [
      { bg: "m2bg-tunnel", items: [
        ["st-arch", "", { title: "The tunnel",
          lore: ["Beyond the gate the dark is layered — dark in front of darker in front of darkest. The station keeps its oldest silence down here.",
                 "Water somewhere, finding its patient way down. It has all the time you don't."] }],
        ["st-drippool", "left:34%;bottom:16%"],
        ["st-drippool", "left:56%;bottom:12%"],
        ["st-extinguisher", "left:16%;bottom:34%", { title: "Fire point",
          lore: ["A fire point with everything present and correct. Down here, readiness outlived purpose."] }],
        ["st-lamp flicker", "left:38%;top:14%;width:160px"],
        ["st-exit", "left:6%;bottom:9%", { exit: "p7", label: "← Platform 7" }],
        ["st-exit", "left:50%;bottom:22%;transform:translateX(-50%)", { label: "Deeper ↓", lockedExit: "The walkway continues into the dark. Not yet. Whatever is down there belongs to a later part of this memory." }],
      ]},
    ],
  },
};

const M2_BOARD_ROWS = [
  "19:58   CENTRAL      PLAT 1   ON TIME",
  "20:04   RIVERSIDE    PLAT 2   ON TIME",
  "20:15   ————————     PLAT 7   GONE",
  "20:31   NORTH LOOP   PLAT 1   ON TIME",
];

/* ═══════════ BUILD ═══════════ */
M2.build = function () {
  if (this.built) return;
  this.built = true;
  const root = document.createElement("div");
  root.id = "m2";
  root.className = "hidden";
  root.innerHTML = `
    <div id="m2-hud">
      <span id="m2-area">STATION</span>
      <div class="hud-right">
        <span id="m2-tokens"></span>
        <button class="hud-btn hud-more-btn" title="More">&#8942;</button>
        <div class="hud-secondary">
          <button id="m2-map-btn" class="hud-btn">Map</button>
          <button id="m2-exit-btn" class="hud-btn">Leave Memory</button>
        </div>
      </div>
    </div>
    <div id="m2-stage"></div>
    <button id="m2-left" class="nav-arrow" style="left:18px">&#10094;</button>
    <button id="m2-right" class="nav-arrow" style="right:18px">&#10095;</button>
    <div id="m2-viewdots"></div>`;
  document.body.appendChild(root);

  $("m2-exit-btn").addEventListener("click", () => this.leave());
  $("m2-map-btn").addEventListener("click", () => this.toggleMap());
  $("m2-left").addEventListener("click", () => this.cycleView(-1));
  $("m2-right").addEventListener("click", () => this.cycleView(1));
  document.addEventListener("keydown", (e) => {
    if (!this.active) return;
    if (e.key === "Escape") {
      const map = $("m2-map");
      if (map) { map.remove(); return; }
    }
    if (e.key === "ArrowLeft") this.cycleView(-1);
    if (e.key === "ArrowRight") this.cycleView(1);
    if (e.key.toLowerCase() === "n" || e.key.toLowerCase() === "m") this.toggleMap();
  });
};

/* Render one view of one area */
M2.render = function (areaId, viewIdx, dir) {
  const area = M2_AREAS[areaId];
  const view = area.views[viewIdx];
  const stage = $("m2-stage");
  const old = stage.firstElementChild;
  if (old) { old.classList.add("leaving"); setTimeout(() => old.remove(), 320); }

  const scene = document.createElement("div");
  scene.className = "m2-scene " + view.bg;
  view.items.forEach(([cls, style, opts]) => {
    opts = opts || {};
    if (opts.token && this.s.tokens.includes(opts.token)) return;
    const el = document.createElement(opts.exit !== undefined || opts.lockedExit ? "button" : "div");
    el.className = cls;
    if (style) el.style.cssText = style;
    if (opts.text) el.textContent = opts.text;
    if (opts.label) el.textContent = opts.label;
    if (opts.title) el.title = opts.title;
    if (opts.board) el.innerHTML = M2_BOARD_ROWS.map((r) =>
      `<div class="b-row${r.includes("GONE") ? " gone" : ""}">${r}</div>`).join("");
    // interactions
    if (opts.token) {
      el.addEventListener("click", () => this.takeToken(opts.token, el));
    } else if (opts.lockedExitFn) {
      el.classList.add("m2-lore");
      el.addEventListener("click", () => {
        const msg = opts.lockedExitFn();
        if (msg) { Sound.error(); this.caption(msg); }
        else this.go(opts.exit);
      });
    } else if (opts.lockedExit) {
      el.classList.add(opts.label ? "locked" : "m2-lore");
      el.addEventListener("click", () => { Sound.error(); this.caption(opts.lockedExit); });
    } else if (opts.exit) {
      el.addEventListener("click", () => this.go(opts.exit));
    } else if (opts.lore) {
      el.classList.add("m2-lore");
      let i = -1;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        i = (i + 1) % opts.lore.length;
        const line = typeof opts.lore[i] === "function" ? opts.lore[i]() : opts.lore[i];
        this.caption(line);
        this.s.loreSeen++;
        this.save();
        Sound.page();
      });
    }
    scene.appendChild(el);
  });
  stage.appendChild(scene);

  $("m2-area").textContent = area.name;
  // view dots
  $("m2-viewdots").innerHTML = area.views.map((_, i) =>
    `<i class="${i === viewIdx ? "on" : ""}"></i>`).join("");
  const multi = area.views.length > 1;
  $("m2-left").style.display = multi ? "" : "none";
  $("m2-right").style.display = multi ? "" : "none";
};

/* ═══════════ NAVIGATION ═══════════ */
M2.go = function (areaId) {
  const area = M2_AREAS[areaId];
  if (!area) return;
  // gradual unlock: an area opens once its prerequisite has been visited
  if (area.prereq && !this.s.visited.includes(area.prereq) && !this.s.visited.includes(areaId)) {
    this.caption("That part of the station hasn't surfaced yet.");
    return;
  }
  this.areaId = areaId;
  this.viewIdx = 0;
  const firstVisit = !this.s.visited.includes(areaId);
  if (firstVisit) {
    this.s.visited.push(areaId);
    this.save();
    this.onFirstVisit(areaId);
  }
  this.footsteps();
  this.render(areaId, 0, 1);
  this.applyPhase();
};
M2.cycleView = function (d) {
  const area = M2_AREAS[this.areaId];
  if (!area || area.views.length < 2) return;
  this.viewIdx = (this.viewIdx + d + area.views.length) % area.views.length;
  Sound.click();
  this.render(this.areaId, this.viewIdx, d);
};

M2.onFirstVisit = function (areaId) {
  const lines = {
    entrance: "Northgate Station. The rain was already here, waiting for you.",
    tickethall: "The ticket hall. Your footsteps come back to you a half-second late.",
    waiting: "The waiting hall. Everything here is shaped like patience.",
    lostfound: "Lost & Found. A room that admits what stations really collect.",
    p1: "Platform 1. Wind moves through like something remembering how.",
    p2: "Platform 2. Almost there is its own kind of place.",
    p7: "Platform 7. You know this platform. Your body knew it before you did.",
    office: "The Station Master's office. Someone lived their whole waiting here.",
    control: "Signal Control. The station's held breath, in switch form.",
    tunnel: "The maintenance tunnel. Below every station there is an older station.",
  };
  setTimeout(() => this.caption(lines[areaId]), 700);
  // power restoration beat
  if (areaId === "control") {
    setTimeout(() => {
      this.applyPhase();
      Sound.unlock();
      Ambience.thunder(0.5);
      this.caption("Somewhere below, a breaker closes. Light crawls back through the station like feeling into a numb hand.");
    }, 3600);
  }
  if (areaId === "p7") {
    setTimeout(() => { Ambience.gust(); this.applyPhase(); }, 2500);
  }
};

/* ═══════════ TOKENS ═══════════ */
M2.takeToken = function (id, el) {
  if (this.s.tokens.includes(id)) return;
  this.s.tokens.push(id);
  this.save();
  el.remove();
  Sound.pickup();
  this.refreshTokens();
  this.caption(`A station token — old brass, a hole through the middle. ${this.s.tokens.length} of 10. They stopped minting these decades ago.`);
  if (this.s.tokens.length === 10) {
    setTimeout(() => this.caption("Ten tokens. A complete set. Something, somewhere in this station, accepts exactly these. But not yet."), 5200);
  }
};
M2.refreshTokens = function () {
  $("m2-tokens").innerHTML = `TOKENS <b>${this.s.tokens.length}</b>/10`;
};

/* ═══════════ MAP ═══════════ */
M2.toggleMap = function () {
  const existing = $("m2-map");
  if (existing) { existing.remove(); return; }
  Sound.page();
  const order = ["entrance", "tickethall", "waiting", "lostfound", "p1", "p2", "p7", "office", "control", "tunnel"];
  const ov = document.createElement("div");
  ov.id = "m2-map";
  ov.innerHTML = `<div class="m2-map-panel"><h3>NORTHGATE — STATION DIRECTORY</h3>` +
    order.map((id) => {
      const seen = this.s.visited.includes(id);
      return `<button class="m2-map-row ${seen ? "seen" : "unseen"}" data-area="${id}">
        <span class="dot"></span>${seen ? M2_AREAS[id].name : "— — —"}
        ${id === this.areaId ? '<span class="here">YOU ARE HERE</span>' : ""}</button>`;
    }).join("") + `</div>`;
  ov.addEventListener("click", (e) => {
    const row = e.target.closest(".m2-map-row");
    if (row && this.s.visited.includes(row.dataset.area)) {
      ov.remove();
      this.go(row.dataset.area);
    } else if (e.target === ov) ov.remove();
  });
  document.body.appendChild(ov);
};

/* ═══════════ ATMOSPHERE ═══════════ */
M2.caption = function (text) {
  const old = $("m2-caption");
  if (old) old.remove();
  const c = document.createElement("p");
  c.id = "m2-caption";
  c.textContent = text;
  $("m2").appendChild(c);
  clearTimeout(this._capT);
  this._capT = setTimeout(() => c.remove(), 5600);
};
M2.footsteps = function () {
  // echoing steps: two low taps and their fainter echoes
  [0, 0.32, 0.75, 1.07].forEach((t, i) =>
    Sound.tone(120 - i * 6, 80, 0.09, "triangle", i < 2 ? 0.07 : 0.025, t));
};
M2.applyPhase = function () {
  const p = this.phase();
  const root = $("m2");
  root.classList.remove("m2p0", "m2p1", "m2p2");
  root.classList.add("m2p" + p);
  if (Ambience.started) {
    // heavier rain than the apartment ever had; wind lives in the tunnels
    Ambience.setWeather(p === 0 ? 0.05 : 0.085, p === 0 ? 0.03 : 0.055);
    if (this.humGain) {
      const m = (Prefs.ambMute ? 0 : Prefs.amb);
      this.humGain.gain.setTargetAtTime((p === 2 ? 0.035 : 0.015) * m, Sound.ctx.currentTime, 3);
    }
  }
};
M2.startAmbience = function () {
  Ambience.start();
  if (!this.humGain) this.humGain = Ambience.makeLayer("lowpass", 130, 2); // electrical hum
  this.applyPhase();
  // drips, distant brakes, announcements
  this.timers.push(setInterval(() => {
    if (!this.active || document.hidden) return;
    if (Math.random() < 0.5) Sound.tone(2100, 1500, 0.06, "sine", 0.035);          // drip
  }, 7000));
  this.timers.push(setInterval(() => {
    if (!this.active || document.hidden || Math.random() > 0.3) return;
    Sound.tone(880, 240, 2.4, "sawtooth", 0.012);                                   // distant brakes
  }, 41000));
  this.timers.push(setInterval(() => {
    if (!this.active || document.hidden || this.phase() < 2 || Math.random() > 0.45) return;
    // tannoy: chime, then words that never resolve
    Sound.tone(660, 660, 0.3, "sine", 0.05);
    Sound.tone(880, 880, 0.3, "sine", 0.05, 0.35);
    Sound.tone(550, 550, 0.4, "sine", 0.05, 0.7);
    Ambience.burst(900, 2.4, 0.02, 0.4);
    setTimeout(() => this.caption("The tannoy says something almost like a destination. The echo keeps the words and hands back only the tone."), 1400);
  }, 65000));
};

/* ═══════════ ENTER / LEAVE ═══════════ */
M2.start = function () {
  this.build();
  Sound.ensure();
  hide($("title-screen"));
  $("title-screen").classList.remove("fading");
  const root = $("m2");
  show(root);
  this.active = true;
  this.refreshTokens();
  this.startAmbience();
  this.go(this.s.visited.length ? (this.s.visited.includes(this.areaId) ? this.areaId : "entrance") : "entrance");
  if (!this.s.visited.length || this.s.visited.length === 1) {
    setTimeout(() => this.caption("Sprint one of this memory: the station is here to be walked. What happened on Platform 7 comes later."), 6500);
  }
};
M2.leave = function () {
  this.active = false;
  this.timers.forEach(clearInterval);
  this.timers = [];
  if (Ambience.started) {
    Ambience.setWeather(0, 0);
    if (this.humGain) this.humGain.gain.setTargetAtTime(0, Sound.ctx.currentTime, 1);
  }
  hide($("m2"));
  const map = $("m2-map");
  if (map) map.remove();
  Atmosphere.phase = -1;   // so Memory 01's weather re-applies cleanly on next update
  show($("title-screen"));
  Fragments.showScreen("title-main");
  Fragments.refreshMenu();
};

/* ═══════════ REGISTER WITH THE PLATFORM ═══════════ */
(() => {
  const m02 = Fragments.registry.find((m) => m.id === "m02");
  m02.available = true;
  m02.launch = () => M2.start();
})();
