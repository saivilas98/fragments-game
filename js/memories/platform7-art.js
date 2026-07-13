/* ═══════════════════════════════════════════════
   MEMORY 02 — SPRINT 1.5: ART DIRECTION PASS
   Additive only: dresses the existing scenes with
   signage, depth layers, rain grounding, the
   central departure-board landmark, parallax, and
   a cinematic opening. No puzzles, no story.
   Loads after platform7.js.
   ═══════════════════════════════════════════════ */

"use strict";

/* ── Helper: push items into an area's view ── */
function m2Dress(areaId, viewIdx, items) {
  const area = M2_AREAS[areaId];
  if (!area || !area.views[viewIdx]) return;
  // depth layers go under everything else that was already there
  area.views[viewIdx].items.push(...items);
}

/* ── Unique area identities: tint classes on backgrounds ── */
M2_AREAS.lostfound.views[0].bg += " m2-lf";
M2_AREAS.control.views[0].bg += " m2-ctrl";

/* ── The landmark: main departure board in the ticket hall,
      distant echoes of it visible from the halls & platforms ── */
(() => {
  const hall = M2_AREAS.tickethall.views[0].items;
  const board = hall.find(([, , o]) => o && o.board);
  if (board) {
    board[0] = "st-board main";
    board[1] = "left:50%;top:13%;transform:translateX(-50%)";
  }
})();
const FAR_BOARD = (pos) => ["st-board far", pos, { board: true }];

/* ── Set dressing, area by area ── */
// Entrance: night identity, exit/directional signage, rain grounding
m2Dress("entrance", 0, [
  ["st-farwall", "top:34%;height:22%"],
  ["st-exitsign", "left:8%;top:14%", { text: "EXIT ↑" }],
  ["st-dirsign", "right:20%;top:32%", { text: "TICKETS · PLATFORMS →" }],
  ["st-puddle", "left:24%;bottom:4%;width:130px"],
  ["st-puddle", "right:20%;bottom:2%;width:90px"],
  ["st-debris", "left:40%;bottom:6%"],
  ["st-lightpool", "left:14%;bottom:20%;width:220px"],
  ["st-lightpool", "right:14%;bottom:20%;width:220px"],
  ["st-fgshadow l", ""], ["st-fgshadow r", ""],
]);
m2Dress("entrance", 1, [
  ["st-puddle", "left:40%;bottom:3%;width:160px"],
  ["st-debris", "right:30%;bottom:8%"],
  ["st-fgshadow l", ""],
]);

// Ticket hall: the landmark board + info, safety and wayfinding
m2Dress("tickethall", 0, [
  ["st-beam", "top:6%"],
  ["st-farwall", "top:36%;height:20%"],
  ["st-roundel", "left:6%;top:30%;width:74px;height:74px;font-size:1.5rem", { text: "N", title: "Station roundel",
    lore: ["The Northgate roundel. Enamel, older than everything else in the hall, kept polished when nothing else was."] }],
  ["st-exitsign", "left:6%;top:14%", { text: "← WAY OUT" }],
  ["st-dirsign", "right:6%;top:26%", { text: "PLATFORMS 1–7 →" }],
  ["st-infoboard", "right:26%;bottom:36%", { title: "Information board",
    lore: ["Service notices, all expired. The newest one apologizes for a delay that has, by now, lasted years.",
           "Pinned in the corner, handwritten: 'If found waiting after last service, please—' The rest is torn off."] }],
  ["st-wetsign", "left:44%;bottom:24%", { title: "Wet floor sign",
    lore: ["CAUTION — WET FLOOR. In a station where it always rains, this sign is less a warning than a description."] }],
  ["st-puddle", "left:38%;bottom:6%;width:120px"],
  ["st-lightpool", "left:20%;bottom:24%;width:260px"],
  ["st-lightpool", "right:20%;bottom:24%;width:260px"],
  ["st-fgshadow l", ""], ["st-fgshadow r", ""],
]);

// Waiting hall: distant board keeps you oriented toward the hall
// (board sits below the full-width .st-frieze band at top:27%/34px tall —
// higher up it collided with the frieze and lost 2 of its 4 rows)
m2Dress("waiting", 0, [
  ["st-beam", "top:5%"],
  FAR_BOARD("left:8%;top:36%"),
  ["st-exitsign", "left:6%;top:12%", { text: "← TICKET HALL" }],
  ["st-dirsign", "right:6%;top:26%", { text: "PLATFORMS →" }],
  ["st-safesign", "left:40%;top:30%", { text: "CCTV IN OPERATION" }],
  ["st-cup", "left:46%;bottom:24%", { title: "A coffee cup",
    lore: ["Another cup. Same kiosk. This one is full — bought, carried here, and never drunk at all."] }],
  ["st-puddle", "right:36%;bottom:4%;width:100px"],
  ["st-lightpool", "left:24%;bottom:24%;width:300px"],
  ["st-fgshadow l", ""], ["st-fgshadow r", ""],
]);
m2Dress("waiting", 1, [
  ["st-beam", "top:5%"],
  ["st-cart", "left:24%;bottom:24%", { title: "Cleaning cart",
    lore: ["A cleaning cart, fully stocked, parked with care. The clock-in sheet on its handle shows the same shift, signed in, never signed out."] }],
  ["st-lightpool", "left:30%;bottom:24%;width:260px"],
  ["st-fgshadow r", ""],
]);

// Lost & found
m2Dress("lostfound", 0, [
  ["st-infoboard", "left:44%;bottom:40%", { title: "Claims board",
    lore: ["Claim forms in a wall pocket, blank. A pen on a chain, long dry. The bureaucracy of loss, self-service."] }],
  ["st-safesign", "right:8%;top:16%", { text: "ITEMS HELD 90 DAYS" }],
  ["st-lightpool", "left:26%;bottom:26%;width:240px"],
  ["st-fgshadow l", ""],
]);

// Platforms: roundels, far boards, edge/puddle grounding
// (p1 already has its own "Departure board" in its base definition — no
// FAR_BOARD here, that was overlapping it)
m2Dress("p1", 0, [
  ["st-roundel", "left:44%;top:10%", { text: "1", title: "Platform 1 roundel",
    lore: ["Platform 1's roundel, grime in the enamel. The everyday platform. Nobody photographs the everyday platform."] }],
  ["st-sodium", "left:55%;top:0"],
  ["st-puddle", "left:30%;bottom:22%;width:120px"],
  ["st-lightpool amber", "left:12%;bottom:32%;width:240px"],
  ["st-debris", "left:56%;bottom:34%"],
  ["st-fgshadow l", ""], ["st-fgshadow r", ""],
]);
m2Dress("p2", 0, [
  ["st-roundel", "left:44%;top:10%", { text: "2", title: "Platform 2 roundel",
    lore: ["Platform 2. Someone has touched the roundel's rim so often there's a clean arc in the dust, like a moon phase."] }],
  // was left:10%;top:16% — sat directly on top of the "PLATFORM 2" sign
  // (also left:12%;top:14%, in this area's base definition)
  FAR_BOARD("left:10%;top:32%"),
  ["st-sodium", "right:34%;top:0"],
  ["st-puddle", "left:52%;bottom:22%;width:140px"],
  ["st-lightpool amber", "right:16%;bottom:32%;width:240px"],
  ["st-fgshadow l", ""], ["st-fgshadow r", ""],
]);
m2Dress("p7", 0, [
  ["st-roundel", "left:50%;top:8%;transform:translateX(-50%);width:110px;height:110px;font-size:2.8rem", { text: "7", title: "Platform 7 roundel",
    lore: ["Platform 7's roundel, and it is spotless. Of all the things this reconstruction chose to keep perfect, it chose this.",
           "Seven. You have started seeing the number the way you see her handwriting: instantly, involuntarily."] }],
  FAR_BOARD("left:8%;top:18%"),
  ["st-safesign", "left:10%;top:26%", { text: "STAND BACK — TRAINS PASS" }],
  ["st-puddle", "left:36%;bottom:24%;width:170px"],
  ["st-lightpool amber", "left:20%;bottom:34%;width:300px"],
  ["st-debris", "left:30%;bottom:36%"],
  ["st-fgshadow l", ""], ["st-fgshadow r", ""],
]);
m2Dress("p7", 1, [
  ["st-beam", "top:7%"],
  ["st-safesign", "left:20%;top:20%", { text: "NO ENTRY — STAFF ONLY" }],
  ["st-puddle", "left:24%;bottom:22%;width:110px"],
  ["st-fgshadow r", ""],
]);

// Office & control: warmer / teal identities, working light pools
m2Dress("office", 0, [
  ["st-beam", "top:6%"],
  ["st-infoboard", "left:56%;bottom:40%", { title: "Staff notices",
    lore: ["Rotas, safety circulars, a retirement card never signed. And one photograph of the platforms at night, pinned dead center, loved."] }],
  ["st-lightpool", "left:30%;bottom:24%;width:280px"],
  ["st-fgshadow l", ""],
]);
m2Dress("control", 0, [
  ["st-beam", "top:6%"],
  ["st-safesign", "left:44%;top:24%", { text: "AUTHORISED PERSONNEL" }],
  ["st-lightpool", "left:20%;bottom:24%;width:220px"],
  ["st-fgshadow l", ""], ["st-fgshadow r", ""],
]);

// Tunnel: deepest dark, water everywhere
m2Dress("tunnel", 0, [
  ["st-puddle", "left:28%;bottom:12%;width:140px"],
  ["st-puddle", "right:24%;bottom:16%;width:100px"],
  ["st-safesign", "left:12%;top:22%", { text: "DANGER — LIVE RAILS" }],
  ["st-fgshadow l", ""], ["st-fgshadow r", ""],
]);

/* ── Parallax: the station leans with the cursor ── */
(() => {
  let raf = null;
  document.addEventListener("mousemove", (e) => {
    if (!M2.active || raf) return;
    raf = requestAnimationFrame(() => {
      raf = null;
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      $("m2").style.setProperty("--m2x", x.toFixed(3));
    });
  });
})();

/* ── Cinematic opening ──
   Black → rain → a distant announcement → the lights
   stutter on → control handed to the player. Click skips. */
const _m2Start = M2.start.bind(M2);
M2.start = function () {
  _m2Start();
  // saved (not just in-memory) so the cinematic doesn't replay after a
  // page reload — e.g. closing and reopening the tab, or the browser
  // restoring the session — only once per playthrough, same as a real
  // player would expect from a "skip" they already used.
  if (this.s.introSeen) return;
  this.s.introSeen = true;
  this.save();
  const intro = document.createElement("div");
  intro.id = "m2-intro";
  intro.innerHTML = `
    <p class="intro-title">NORTHGATE STATION</p>
    <p class="intro-sub">Memory 02 — the night, from the other side</p>
    <p class="intro-skip">click to skip</p>`;
  $("m2").appendChild(intro);

  // sound design: rain is already rising; add the far-off tannoy
  setTimeout(() => {
    Sound.tone(660, 660, 0.35, "sine", 0.045);
    Sound.tone(880, 880, 0.35, "sine", 0.045, 0.4);
    Sound.tone(550, 550, 0.5, "sine", 0.045, 0.8);
    Ambience.burst(800, 2.2, 0.018, 0.5);
  }, 1800);
  // lamps stutter on as the black lifts
  const lift = setTimeout(() => {
    intro.classList.add("lifting");
    Sound.tone(90, 60, 0.5, "triangle", 0.05);
    setTimeout(() => intro.remove(), 3300);
  }, 4200);
  intro.addEventListener("click", () => {
    clearTimeout(lift);
    intro.remove();
  });
};


/* ── Sprint 1.5b: real-metro language — friezes, hung signs, light shafts ── */
["tickethall", "waiting"].forEach((a) => m2Dress(a, 0, [["st-frieze", ""]]));
m2Dress("waiting", 1, [["st-frieze", ""]]);
m2Dress("lostfound", 0, [["st-frieze", "top:24%"]]);
m2Dress("tickethall", 0, [
  ["st-shaft", "left:16%"], ["st-shaft", "right:16%"],
]);
m2Dress("waiting", 0, [["st-shaft", "left:24%"], ["st-shaft", "right:28%"]]);
m2Dress("p1", 0, [["st-shaft amber", "left:14%"], ["st-shaft amber", "right:20%"]]);
m2Dress("p2", 0, [["st-shaft amber", "left:28%"]]);
m2Dress("p7", 0, [["st-shaft amber", "left:10%"], ["st-shaft amber", "right:30%"]]);
m2Dress("office", 0, [["st-shaft", "left:30%"]]);
// suspend the wayfinding from the ceiling like real metro signage
Object.values(M2_AREAS).forEach((area) => area.views.forEach((v) =>
  v.items.forEach((it) => {
    if (it[0] === "st-dirsign" || it[0] === "st-exitsign") {
      it[0] += " st-hang";
      it[1] = it[1].replace(/top:\d+%/, "top:15%");
    }
  })));
