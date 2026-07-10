/* ═══════════════════════════════════════════════
   MEMORY 01 — ENVIRONMENTAL INTERACTION PASS
   ~35 optional micro-objects, 100+ handcrafted
   observations. No puzzles, no story changes.
   Texts shift with story phase: objective (early),
   familiar (mid), personal (late). Loads after
   adaptive.js (uses bindLore / Atmosphere).
   ═══════════════════════════════════════════════ */

"use strict";

/* Phase-aware line: early / mid / late */
const ph = (a, b, c) => () => [a, b, c][Atmosphere.currentPhase()];

/* ── Spawn micro-objects into walls and close-ups ── */
[
  // front wall
  ["#wall-front", "lo-doormat", "Doormat"],
  ["#wall-front", "lo-coatrack", "Coat rack"],
  ["#wall-front", "lo-coat", "A wool coat"],
  ["#wall-front", "lo-shoes", "Shoes"],
  ["#wall-front", "lo-switch lo-switch-front", "Light switch"],
  ["#wall-front", "lo-scuff", "Scuff marks"],
  ["#wall-front", "lo-crack", "A hairline crack"],
  ["#wall-front", "lo-dustlight", "Dust in the light"],
  // left wall
  ["#wall-left", "lo-box", "An empty box"],
  ["#wall-left", "lo-deskchair", "Desk chair"],
  ["#wall-left", "lo-outlet lo-outlet-left", "Power outlet"],
  // right wall
  ["#wall-right", "lo-curtain lo-curtain-l", "Curtain"],
  ["#wall-right", "lo-curtain lo-curtain-r", "Curtain"],
  ["#wall-right", "lo-news", "Old newspapers"],
  ["#wall-right", "lo-blanket", "A throw blanket"],
  ["#wall-right", "lo-outlet lo-outlet-right", "Power outlet"],
  // back wall
  ["#wall-back", "lo-keyhook", "A small hook"],
  ["#wall-back", "lo-switch lo-switch-back", "Light switch"],
  // desk zoom
  [".zv-desk-surface", "lo-pencup", "A cup of pens"],
  [".zv-desk-surface", "lo-pen", "A fountain pen"],
  [".zv-desk-surface", "lo-medicine", "A prescription bottle"],
  [".zv-desk-surface", "lo-receipt", "A receipt"],
  [".zv-desk-surface", "lo-cable", "A coiled cable"],
  [".zv-desk-surface", "lo-coaster", "A cork coaster"],
  // coffee-table zoom
  [".zv-table-top", "lo-keybowl", "Key bowl"],
  [".zv-table-top", "lo-wallet", "A wallet"],
  [".zv-table-top", "lo-remote", "A TV remote"],
  [".zv-table-top", "lo-tablenews", "A newspaper"],
  // sofa zoom
  [".zv-sofa", "lo-arm lo-arm-l", "The left armrest"],
  [".zv-sofa", "lo-arm lo-arm-r", "The right armrest"],
  // window zoom
  [".zv-window", "lo-latch", "The window latch"],
  ["#zoom-window .zv-window", "lo-zcurtain lo-zcurtain-l", "Curtain"],
  ["#zoom-window .zv-window", "lo-zcurtain lo-zcurtain-r", "Curtain"],
  [".zv-sill", "lo-silldust", "Dust on the sill"],
  // plant + door zooms
  [".zv-plant", "lo-saucer", "The pot's saucer"],
  [".zv-door-panel", "lo-hinges", "Door hinges"],
].forEach(([parentSel, cls, title], i) => {
  const parent = document.querySelector(parentSel);
  if (!parent) return;
  const el = document.createElement("div");
  el.className = "decor-lore " + cls;
  el.id = "lore-" + i;
  el.title = title;
  parent.appendChild(el);
});

const loreBy = (cls, lines) => {
  document.querySelectorAll(".decor-lore." + cls).forEach((el) => bindLore(el.id, lines));
};

/* ═══════════ THE OBSERVATIONS ═══════════ */

/* ── Front wall: the threshold ── */
loreBy("lo-doormat", [
  ph("A plain doormat, worn in the middle.",
     "Worn by one set of feet. Always the same weight, always the same hesitation.",
     "You stood here for a long time once, keys in hand, going nowhere. The mat remembers the standing better than the leaving."),
  "Under it: nothing. You check anyway. You always check.",
]);
loreBy("lo-coatrack", [
  ph("A coat rack by the door. One coat.",
     "Two hooks. One coat. The bare hook has lost its shine — nothing has warmed it in a long time.",
     "Her hook. It has been empty long enough that calling it hers is a habit, not a fact."),
]);
loreBy("lo-coat", [
  ph("A charcoal wool coat, heavy for this weather.",
     "Rain-stained at the shoulders. Stained twice — the marks overlap like tide lines.",
     "You wore it up and down the same street that night. Once in each direction. It never dried quite right afterwards, and neither did the street."),
  "In the pocket: a folded transfer ticket, bus to station. Never stamped.",
]);
loreBy("lo-shoes", [
  ph("A pair of leather shoes, neatly aligned.",
     "The heels are worn on the outside edge. A pacer's wear. A hallway-walker's wear.",
     "Still laced from the last time. You never unlace them — quicker to leave, you told yourself. You never left."),
]);
loreBy("lo-switch", [
  ph("A light switch. You flick it. Nothing changes.",
     "Flick. Nothing. The room's light answers to something other than switches.",
     "The light here follows the story, not the wiring. You suspect it always did, even before."),
  "You flick it twice more. The room declines to acknowledge this.",
]);
loreBy("lo-scuff", [
  ph("Scuff marks on the floor by the door.",
     "The exact scuff of a suitcase set down, picked up, and set down again.",
     "Set down, picked up, set down. The floor kept a transcript of your indecision."),
]);
loreBy("lo-crack", [
  ph("A hairline crack in the plaster.",
     "It follows the same line every time you look. That is more than can be said for the rest of this room.",
     "The only thing here that doesn't change. You find yourself grateful to a crack in a wall."),
]);
loreBy("lo-dustlight", [
  ph("Dust turning slowly in the light.",
     "The dust never settles. It just turns, patiently, like it's waiting with you.",
     "Every mote placed by testimony. You described this room down to its dust, and when the interviewer asked how you could know, you said: I never left it."),
]);

/* ── Left wall: the work of avoidance ── */
loreBy("lo-box", [
  ph("A cardboard box, flattened once and refolded.",
     "The address label has been peeled off. Carefully. Twice-used, twice-anonymous.",
     "Big enough for books. Or for everything of hers that was left behind, which fit in one box, which is its own kind of sentence."),
  "It smells faintly of another apartment.",
]);
loreBy("lo-deskchair", [
  ph("A desk chair, angled away from the desk.",
     "Angled toward the window, actually. Whoever sat here spent more time looking than typing.",
     "A chair for thinking, not working. There will be another chair, later. Whiter. You don't know how you know that."),
]);
loreBy("lo-outlet", [
  ph("A power outlet. Nothing plugged in.",
     "A faint halo of dust around one socket. Something warm lived there once and was unplugged deliberately.",
     "The room keeps its own current now. It stopped borrowing power the night it stopped needing the future."),
]);

/* ── Right wall: the soft furniture of a shared life ── */
loreBy("lo-curtain", [
  ph("A linen curtain, tied back.",
     "Tied back the way she liked them. You preferred them drawn. The curtains record who won.",
     "They're tied back now and you've left them that way. You've stopped preferring things. It's easier."),
  ph("Its twin, slightly faded where the sun crossed it.",
     "Faded by afternoons you can't specifically remember. That's what time does — it edits gently and doesn't ask.",
     "Ten thousand ordinary afternoons went into that fading. You would take any one of them back over the extraordinary night you actually kept."),
]);
loreBy("lo-news", [
  ph("Old newspapers, folded once each.",
     "All of them folded to the same page: rail schedules.",
     "You kept checking the timetable for weeks afterwards. As if the train might come back for its minute. Trains don't. Minutes don't."),
]);
loreBy("lo-blanket", [
  ph("A throw blanket, folded in thirds.",
     "Folded her way — thirds, not halves. You used to argue about it, the way people argue when they're happy.",
     "You still fold it in thirds. Identity is mostly the habits that outlive their reasons."),
]);

/* ── Back wall: small monuments ── */
loreBy("lo-keyhook", [
  ph("A small brass hook. Empty.",
     "A hook for keys. Hers hung here — the ring wore a pale circle into the paint.",
     "The circle again. Everything in this room ends in circles. You are starting to think that's the point."),
]);

/* ── Desk close-up: the writing that didn't happen ── */
loreBy("lo-pencup", [
  ph("A cup of pens.",
     "Every pen works. Someone tested them all, one anxious evening, and put them all back.",
     "You tested them the night you wrote the draft. Looking for a better pen was easier than finishing the sentence."),
]);
loreBy("lo-pen", [
  ph("A fountain pen, heavier than it looks.",
     "There was an inscription on the barrel. It has been rubbed unreadable — by a thumb, not by time.",
     "Her gift, year three. Gold nib. You saved it for words that mattered, and so it is nearly unused."),
]);
loreBy("lo-medicine", [
  ph("A prescription bottle. For sleep.",
     "Prescribed the winter of the last painting. Still half full.",
     "Half full after all this time. You kept choosing 4 a.m. and the clock over sleep. Even rest was a decision you found ways to avoid."),
]);
loreBy("lo-receipt", [
  ph("A receipt tucked under the laptop: two coffees.",
     "Two coffees, one pastry, split — the café by the station. The paper has been flattened and kept.",
     "The last ordinary morning. You didn't know it was one. Nobody ever knows; that's what makes them ordinary."),
]);
loreBy("lo-cable", [
  "A cable coiled with unreasonable neatness. Order is what your hands do when nothing else can be fixed.",
  ph("It connects to nothing.",
     "It connects to nothing, and has been kept anyway.",
     "You keep the connectors for things that no longer connect. The room noticed this about you before you did."),
]);
loreBy("lo-coaster", [
  ph("A cork coaster. There's a ring stain anyway.",
     "The ring never came out. The coaster was always two inches from where the mug actually landed.",
     "A circle, again. You have stopped being surprised."),
]);

/* ── Coffee-table close-up: pockets of a life ── */
loreBy("lo-keybowl", [
  ph("A ceramic bowl holding one set of keys.",
     "A bowl made to hold two sets. One key on the ring is a stranger — you check it every time. The front door's spare.",
     "You kept her spare key. Cutting it took ten minutes. Returning it would have taken a conversation."),
]);
loreBy("lo-wallet", [
  ph("A worn leather wallet.",
     "Behind the cards, something stiff — a ticket stub, kept flat and hidden even from yourself.",
     "One ticket. Platform 7. Unused. You paid for the seat you didn't take, and you kept the proof of it."),
]);
loreBy("lo-remote", [
  ph("A TV remote. There is no TV.",
     "The wall opposite has the faint ghost-outline of a screen that's gone.",
     "The TV left in the box by the bookshelf. The remote stayed. You keep the controls for things you no longer have — the room is full of them."),
]);
loreBy("lo-tablenews", [
  ph("A newspaper, folded.",
     "The date has faded off the masthead.",
     "The date has faded off every page. Time behaves badly in reconstructed rooms. Or honestly. It's hard to say which."),
]);

/* ── Sofa close-up: two ends of one sofa ── */
loreBy("lo-arm-l", [
  ph("The armrest fabric is worn glossy.",
     "Worn where a hand rested, evening after evening.",
     "Where your hand rested through the long evenings of saying almost nothing. Almost. The 'almost' is the part you replay."),
]);
loreBy("lo-arm-r", [
  ph("This armrest is nearly new.",
     "Her end. It kept its nap, its color, its softness.",
     "Absence preserves things; presence wears them out. You would trade every preserved thing in this room for a little more wear."),
]);

/* ── Window close-up: the sealed view ── */
loreBy("lo-latch", [
  ph("The latch is painted shut.",
     "Painted over — several coats, deliberate, patient work.",
     "You didn't seal this window. You asked for it sealed. Nothing in the room can be changed. Only faced."),
]);
loreBy("lo-zcurtain", [
  ph("The curtain smells faintly of rain.",
     "It moves, very slightly, though the window is sealed.",
     "It moves because you remember it moving. The reconstruction is only as still as your memory is."),
]);
loreBy("lo-silldust", [
  ph("Dust on the sill, thick and even.",
     "No fingerprints in the dust except the ones you're making now.",
     "The room had no visitors to remember. You are the first person to touch most of your own life in years."),
]);

/* ── Plant, door ── */
loreBy("lo-saucer", [
  ph("The pot's saucer, ringed with mineral stains.",
     "Ring after ring after ring, one for every careful watering.",
     "She left the plant. You kept it alive like an argument — proof that you could have kept other things alive too."),
]);
loreBy("lo-hinges", [
  ph("Three brass hinges, well oiled.",
     "Oiled and silent — for a door that was rarely opened, and never quietly enough.",
     "You maintained the exit you didn't use. Hope does maintenance too. That's mostly what hope is."),
]);

/* ── Existing furniture: extra states, bound to safe elements ── */
bindLore("zv-clock-face", [
  () => state && state.batteryInserted
    ? `${fmtClock(state.gen)}. It will not move on. Neither, the room suspects, have you.`
    : ph("A plain white clock face. Stopped.",
         "Stopped — but no dust on the hands. Stopped recently. Or stopped repeatedly.",
         "The clock isn't broken. It is faithful. It shows the only time this room believes in.")(),
]);
// the blank VOID book, mid-shelf
(() => {
  const books = document.querySelectorAll("#zoom-bookshelf .bk-grey2");
  if (books[0]) {
    books[0].id = books[0].id || "lore-void-book";
    bindLore(books[0].id, [
      ph("'VOID'. The pages are blank.",
         "Not unprinted — erased. There's a difference, and the paper remembers ink.",
         "Some chapters you removed yourself. The room could only rebuild what you were willing to give it."),
      "You put it back exactly where it was. Some gaps are structural.",
    ]);
  }
})();
// the monstera's leaves (container is separate from the pot's coin handler)
(() => {
  const leaves = document.querySelector("#zoom-plant .zv-leaves");
  if (leaves) {
    leaves.id = "lore-leaves";
    leaves.title = "The leaves";
    leaves.classList.add("decor-lore");
    bindLore("lore-leaves", [
      ph("The monstera is thriving.",
         "Thriving oddly — no new leaves, no dead ones. Paused, like everything else here.",
         "A plant that neither grows nor dies. The room couldn't decide what you'd want it to do, so it does neither. You know the feeling."),
    ]);
  }
})();
// the ghost book, only touchable while it half-exists
(() => {
  const gb = $("ghost-book");
  if (gb) {
    gb.title = "A book you don't remember";
    bindLore("ghost-book", [
      "A red spine you don't remember shelving. When you look directly at it, you're less sure it's there at all.",
      "Still there. Or there again. The shelf is doing its best with a memory that keeps revising itself.",
    ]);
  }
})();
