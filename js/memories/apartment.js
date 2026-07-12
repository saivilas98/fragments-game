/* ═══════════════════════════════════════════════
   MEMORY 01 — THE APARTMENT
   Self-contained memory content: collectibles,
   secret puzzle, the 12-step puzzle chain, hints,
   endings, and state restore. Runs on the shared
   engine (js/core). To build a new memory, copy
   this file's shape — see docs/ARCHITECTURE.md.
   ═══════════════════════════════════════════════ */

/* ═══════════ COLLECTIBLES ═══════════ */
// Coins carry the digits of the floorboard code, in numbered order.
const COIN_INDEX = { coin1: 0, coin2: 1, coin3: 2, coin4: 3 };
const ROMAN = ["I", "II", "III", "IV"];
function collect(id, silent) {
  if (state.collected.includes(id)) return;
  state.collected.push(id);
  Events.emit("collectibleFound", { id });
  const conf = COLLECTIBLES[id];
  if (conf.el) hide($(conf.el));
  if (silent) return;
  Sound.pickup();
  toast(`Collectible found: ${conf.name} (${state.collected.length}/8)`);
  if (id in COIN_INDEX) {
    const i = COIN_INDEX[id];
    const digit = state.gen.secretCode[i];
    readDoc("coin_" + id, `A heavy old coin. One face is stamped <b>${ROMAN[i]}</b>,
      the other a single digit: <b>${digit}</b>.`);
    note(`<b>Coin ${ROMAN[i]}</b> — stamped with the digit <b>${digit}</b>.`);
  }
  if (state.collected.length === 8) {
    note("<b>All eight collectibles found.</b> The four coins spell a four-digit sequence — I've seen a tiny dial under the rug on the right wall…");
    toast("All 8 collectibles found. The coins must mean something…", 4000);
  }
  updateCollectibleCount();
  save();
}

// Collectible pickups
$("col-photo2").addEventListener("click", () => {
  collect("photo_sill");
  readDoc("photo_sill", `A photograph of this exact room &mdash; but taken from outside the window.<br><br>
    There is no outside. There is only fog.<br><br>
    <i>On the back, printed small: RECONSTRUCTION 7 OF 7 — APPROVED.</i>`);
});
$("col-clipping").addEventListener("click", () => {
  collect("clipping");
  readDoc("clipping", `A newspaper clipping, carefully trimmed:<br><br>
    &ldquo;MNEMOSYNE INSTITUTE OPENS RECALL WING &mdash; 'We rebuild the rooms
    where lives turned,' says its director. 'The subject walks back in.
    What they do next is up to them.'&rdquo;`);
});
$("col-journal").addEventListener("click", () => {
  collect("journal");
  readDoc("journal", `A journal page in handwriting you know too well:<br><br>
    &ldquo;Session 6 failed. I keep flinching before the clock. The staff say most people stop at six.<br>
    I've asked for a seventh. I've hidden four coins in the reconstruction &mdash;
    if the version of me who wakes up there finds all of them,
    then that version is paying attention. That version deserves the truth under the floor.&rdquo;`);
});
$("col-coin2").addEventListener("click", () => collect("coin2"));
$("col-coin3").addEventListener("click", () => collect("coin3"));
$("col-coin4").addEventListener("click", () => collect("coin4"));

// Front rug hides coin I
$("obj-rug-front").addEventListener("click", () => {
  if (state.collected.includes("coin1")) {
    toast("Nothing else under the rug but clean floorboards.");
    Sound.click();
    return;
  }
  collect("coin1");
});

// ECHO book hides a photograph
$("echo-book").addEventListener("click", () => {
  if (state.collected.includes("photo_echo")) {
    toast("ECHO. Its pages are all blank now.");
    Sound.page();
    return;
  }
  collect("photo_echo");
  readDoc("photo_echo", `Tucked in &ldquo;ECHO&rdquo;: a faded photograph of two people
    on a train platform, laughing at something outside the frame.<br><br>
    One face has been scratched out.<br>
    You recognize the hand that did the scratching. It was yours.`);
});

// Plant pot: first click inspects, digging reveals coin II
$("plant-pot").addEventListener("click", () => {
  if (state.collected.includes("coin2")) {
    toast("Just soil and roots now.");
    Sound.click();
    return;
  }
  show($("col-coin2"));
  $("plant-caption").textContent = "You brush the soil aside. Something round and metallic glints beneath.";
  Sound.drawer();
});

/* ═══════════ SECRET PUZZLE: floorboard ═══════════ */
document.querySelector("#floorboard .board-lines").addEventListener("click", () => {
  state.boardPried = true;
  $("floorboard").classList.add("pried");
  show($("board-dial"));
  $("floorboard-caption").textContent =
    "The board lifts away. Beneath: a four-digit dial, older than everything else in this room.";
  Sound.drawer();
  save();
});
createKeypad({
  keysSelector: "#board-dial .keypad-grid button", dataAttr: "b", displayId: "board-display",
  padId: "board", idle: "----",
  getBuf: () => state.boardBuf, setBuf: (v) => { state.boardBuf = v; },
  isSolved: () => state.secretSolved,
  code: () => state.gen.secretCode,
  format: (buf) => buf.padEnd(4, "-"),
  onSolve() {
    state.secretSolved = true;
    Sound.safe();
    $("board-display").textContent = "OPEN";
    hide($("board-dial"));
    show($("board-letter"));
    $("floorboard-caption").textContent = "The dial clicks four times. A sealed letter rises from the cavity.";
    save();
  },
});
$("board-letter").addEventListener("click", () => {
  state.letterRead = true;
  readDoc("letter", `A consent form, signed in your handwriting:<br><br>
    <b>MNEMOSYNE INSTITUTE — VOLUNTARY RECALL, SESSION 7 OF 7</b><br><br>
    &ldquo;Subject requests full reconstruction of the apartment as it stood
    the night of the departure. Subject understands that nothing in the room
    can be changed &mdash; only faced.<br><br>
    Reason given, in the subject's own words:
    <i>I wanted one final chance.</i>&rdquo;<br><br>
    You signed this. You chose to wake up here.`);
  note("<b>The consent form</b> — Session 7 of 7. I signed it. I chose this room.");
  memory("No one locked you in. You asked for the door to be locked.");
  save();
});

/* ═══════════ CORE PUZZLES ═══════════
   Each step has a reveal function usable both by
   its click handler and by save-restore.        */

/* ── 1. Package: intro card ── */
function revealPackage() {
  $("package-box").classList.add("opened");
  show($("package-card"));
  if (!state.collected.includes("journal")) show($("col-journal"));
  $("package-caption").textContent = "A single card rests inside. Something else is tucked beneath it.";
}
$("package-box").addEventListener("click", (e) => {
  if (e.target.closest("#col-journal")) return;
  if (!state.packageOpened) {
    state.packageOpened = true;
    revealPackage();
    Sound.drawer();
    if (!state.docsRead.includes("card")) {
      readDoc("card", `The card inside the package:<br><br>
        &ldquo;Everything in this room, you put here. Everything you need, you already know.<br><br>
        Start with the story that doesn't belong. You shelved it yourself, once.&rdquo;`);
    }
    note("<b>The package</b> — “Start with the story that doesn't belong. You shelved it yourself, once.”");
    memory("Someone used to tease you about that shelf. About the one book you never read.");
    updateProgress();
  } else if (!state.docsRead.includes("card")) {
    readDoc("card", `&ldquo;Everything in this room, you put here. Everything you need, you already know.<br><br>
      Start with the story that doesn't belong. You shelved it yourself, once.&rdquo;`);
  }
});
$("desk-package").addEventListener("click", (e) => { e.stopPropagation(); openZoom("zoom-package"); });
$("desk-laptop-link").addEventListener("click", (e) => { e.stopPropagation(); openZoom("zoom-laptop"); });

/* ── 2. Loose book: the order note ── */
function revealNoteFound() {
  const book = $("loose-book");
  book.classList.add("read");
  book.removeAttribute("title");
  $("shelf-caption").textContent = "The colored books on the top shelf look like they want an order.";
}
$("loose-book").addEventListener("click", () => {
  if (!state.noteFound) {
    state.noteFound = true;
    revealNoteFound();
    addItem("notepage");
    readDoc("notepage", `A torn notebook page slips out of &ldquo;NOTES&rdquo;:<br><br>` + bookClueHTML(state.gen.bookOrder));
    note(`<b>Book order</b> — ` + state.gen.bookOrder.map((k) => COLOR_WORD[k]).join(" &rarr; "));
    updateProgress();
  } else {
    readDoc("notepage", bookClueHTML(state.gen.bookOrder));
  }
});

/* ── 3. Bookshelf order ── */
function revealBooksArranged(withKey) {
  document.querySelectorAll("#puzzle-books .big-book").forEach((x) => x.classList.add("pressed"));
  if (withKey) show($("shelf-key"));
  $("shelf-caption").textContent = "A click behind the shelf — a small brass key drops onto the lower shelf.";
}
document.querySelectorAll("#puzzle-books .big-book").forEach((b) => {
  b.addEventListener("click", () => {
    if (state.booksArranged) return;
    if (!state.noteFound) {
      toast("These books feel loose, but you don't know the right order yet.");
      Sound.click();
      return;
    }
    Sound.tick();
    b.classList.add("pressed");
    state.bookSeq.push(b.dataset.color);
    for (let i = 0; i < state.bookSeq.length; i++) {
      if (state.bookSeq[i] !== state.gen.bookOrder[i]) {
        registerWrong(null);
        toast("The books settle back. That order felt wrong.");
        state.bookSeq = [];
        setTimeout(() => document.querySelectorAll("#puzzle-books .big-book")
          .forEach((x) => x.classList.remove("pressed")), 400);
        return;
      }
    }
    if (state.bookSeq.length === 4) {
      state.booksArranged = true;
      Sound.unlock();
      revealBooksArranged(true);
      note("<b>Bookshelf solved</b> — a small brass key was hidden behind the books.");
      memory("Four birthdays in a row, the same wrapping paper. The fourth book still smells new.");
      updateProgress();
    }
  });
});
$("shelf-key").addEventListener("click", () => { hide($("shelf-key")); addItem("brasskey"); });

/* ── 4. Desk drawer ── */
function revealDrawerOpen() {
  const drawer = $("desk-drawer");
  drawer.classList.add("open");
  drawer.removeAttribute("title");
  show(drawer.querySelector(".zv-drawer-contents"));
  if (state.usbInserted || state.inventory.includes("usb")) hide($("drawer-usb"));
  if (state.inventory.includes("sticky")) hide($("drawer-sticky"));
  $("desk-caption").textContent = "The drawer slides open. A USB drive and a sticky note sit inside.";
}
$("desk-drawer").addEventListener("click", () => {
  if (state.drawerUnlocked) return;
  if (useSelected("brasskey")) {
    state.drawerUnlocked = true;
    removeItem("brasskey");
    revealDrawerOpen();
    Sound.drawer();
    note("<b>Desk drawer opened</b> — it held a USB drive and a sticky note.");
    memory("You kept this drawer locked for years. Not to protect what was inside. To avoid it.");
    updateProgress();
  } else {
    Sound.error();
    toast(pickLine("drawerLocked"));
  }
});
$("drawer-usb").addEventListener("click", (e) => { e.stopPropagation(); hide(e.target); addItem("usb"); });
$("drawer-sticky").addEventListener("click", (e) => {
  e.stopPropagation(); hide(e.target); addItem("sticky");
  note("<b>Sticky note</b> — “The word you never said out loud. Behind the art.”");
});

/* ── 5. Painting → password ── */
function revealPaintingMoved() {
  $("painting-swing").classList.add("swung");
  $("painting-secret").textContent = state.gen.password;
  show($("painting-secret"));
  if (!state.collected.includes("coin3")) show($("col-coin3"));
  $("painting-caption").innerHTML =
    `Painted on the wall behind the frame, in careful brushwork: <b>${state.gen.password}</b>. ` +
    `The word you never said out loud.` +
    (state.collected.includes("coin3") ? "" : " Something small rests on the frame's ledge.");
}
$("painting-swing").addEventListener("click", () => {
  const p = $("painting-swing");
  if (!p.classList.contains("swung")) {
    Sound.drawer();
    if (!state.paintingMoved) {
      state.paintingMoved = true;
      revealPaintingMoved();
      note(`<b>Password found</b> — behind the painting: <b>${state.gen.password}</b>.`);
      memory("She painted this the last winter. You stopped asking what it meant. She stopped telling you.");
      updateProgress();
    } else {
      revealPaintingMoved();
    }
  } else {
    p.classList.remove("swung");
  }
});

/* ── 6–7. Laptop ── */
function refreshLaptop() {
  hide($("laptop-msg")); hide($("laptop-login")); hide($("laptop-files"));
  if (state.laptopUnlocked) {
    $("laptop-combo").textContent = "SAFE: " + fmtCode(state.gen.safeCode);
    show($("laptop-files"));
    $("laptop-caption").textContent = "The safe combination glows on screen: " + fmtCode(state.gen.safeCode, " ") + ".";
  } else if (state.usbInserted) {
    $("usb-port").classList.add("filled");
    show($("laptop-login"));
    $("laptop-caption").textContent = "The drive boots — but it wants a password.";
  } else {
    show($("laptop-msg"));
    $("laptop-caption").textContent = "The laptop is on, but has nothing to boot from.";
  }
}
$("usb-port").addEventListener("click", () => {
  if (state.usbInserted) return;
  if (useSelected("usb")) {
    state.usbInserted = true;
    removeItem("usb");
    Sound.unlock();
    refreshLaptop();
    note("<b>USB inserted</b> — the laptop boots to a password prompt.");
    updateProgress();
    setTimeout(() => $("pw-input").focus(), 300);
  } else {
    Sound.error();
    toast("An empty USB port. You'd need a drive to boot from.");
  }
});
$("laptop-screen").addEventListener("click", () => {
  if (!state.usbInserted) toast("A blinking message: NO BOOT DEVICE FOUND. There's a USB port on the side.");
});
function tryPassword() {
  if (padLocked("laptop")) return;
  const val = $("pw-input").value.trim().toUpperCase();
  if (val === state.gen.password) {
    state.laptopUnlocked = true;
    Sound.unlock();
    refreshLaptop();
    note(`<b>Safe combination</b> — the laptop file says: <b>${fmtCode(state.gen.safeCode, " ")}</b>.`);
    updateProgress();
  } else {
    registerWrong("laptop");
    show($("pw-error"));
    setTimeout(() => hide($("pw-error")), 1200);
  }
}
$("pw-submit").addEventListener("click", tryPassword);
$("pw-input").addEventListener("keydown", (e) => { if (e.key === "Enter") tryPassword(); });
$("laptop-draft").addEventListener("click", () => {
  const first = !state.docsRead.includes("email");
  readDoc("email", `<b>draft_unsent.txt</b> — never sent:<br><br>
    &ldquo;I know it's late. I know the train leaves tonight.<br>
    If I'm not on the platform, it isn't because I didn't&mdash;&rdquo;<br><br>
    <i>The draft ends mid-sentence. It was never finished, never sent.</i>`);
  if (first) note("<b>The unsent draft</b> — “the train leaves tonight.” It ends mid-sentence.");
});

/* ── 8. Safe ── */
function revealSafeOpen() {
  $("safe-display").textContent = "OPEN";
  $("safe-door").classList.add("open");
  show($("safe-inside"));
  if (state.batteryInserted || state.inventory.includes("battery")) hide($("safe-battery"));
  if (state.collected.includes("coin4")) hide($("col-coin4"));
  $("safe-caption").textContent = "The door swings wide. A battery — and an old coin — sit inside.";
}
createKeypad({
  keysSelector: ".safe-keys button", dataAttr: "s", displayId: "safe-display",
  padId: "safe", idle: "- - - -",
  getBuf: () => state.safeBuf, setBuf: (v) => { state.safeBuf = v; },
  isSolved: () => state.safeOpened,
  code: () => state.gen.safeCode,
  format: (buf) => buf.padEnd(4, "-").split("").join(" "),
  onSolve() {
    state.safeOpened = true;
    Sound.safe();
    revealSafeOpen();
    note("<b>Safe opened</b> — inside: a battery and an old coin.");
    memory("You didn't lock things away to keep them safe. You locked them away to stop looking at them.");
    updateProgress();
  },
});
$("safe-battery").addEventListener("click", () => { hide($("safe-battery")); addItem("battery"); });

/* ── Sofa cushions: screwdriver + clipping ── */
document.querySelectorAll(".zv-cushion").forEach((c, i) => {
  c.addEventListener("click", () => {
    c.classList.toggle("lifted");
    Sound.drawer();
    if (i === 1 && !state.screwdriverFound) {
      state.screwdriverFound = true;
      show($("sofa-screwdriver"));
      $("sofa-caption").textContent = "Something was wedged under the middle cushion — a screwdriver.";
      save();
    }
    if (i === 2 && !state.collected.includes("clipping")) show($("col-clipping"));
  });
});
$("sofa-screwdriver").addEventListener("click", () => { hide($("sofa-screwdriver")); addItem("screwdriver"); });

/* ── 9–10. Clock ── */
function revealPanelOpen() {
  const panel = $("clock-panel");
  panel.classList.add("open");
  panel.title = "Battery slot";
  show($("battery-slot"));
  $("clock-caption").textContent = "The panel comes off. Inside: an empty battery slot.";
}
function clockAngles() {
  const g = state.gen;
  return {
    hour: (g.clockHour % 12) * 30 + g.clockMinute * 0.5,
    minute: g.clockMinute * 6,
  };
}
function revealClockPowered(animate) {
  const panel = $("clock-panel");
  panel.classList.add("open");
  panel.removeAttribute("title");
  show($("battery-slot"));
  $("battery-slot").innerHTML = '<div class="item-battery"></div>';
  $("zv-clock-face").classList.add("powered");
  const a = clockAngles();
  const setHands = () => {
    $("clock-hour").style.transform = `rotate(${a.hour}deg)`;
    $("clock-minute").style.transform = `rotate(${a.minute}deg)`;
    document.querySelector("#wall-back .clock-hand.hour").style.transform = `rotate(${a.hour}deg)`;
    document.querySelector("#wall-back .clock-hand.minute").style.transform = `rotate(${a.minute}deg)`;
  };
  if (animate) requestAnimationFrame(setHands); else setHands();
  $("clock-caption").innerHTML =
    `The clock whirs to life… and stops dead at <b>${fmtClock(state.gen)}</b>. It isn't telling the time. It's telling you a number.`;
}
$("clock-panel").addEventListener("click", () => {
  if (!state.panelOpened) {
    if (useSelected("screwdriver")) {
      state.panelOpened = true;
      revealPanelOpen();
      Sound.drawer();
      note("<b>Clock panel opened</b> — an empty battery slot inside.");
      updateProgress();
    } else {
      Sound.error();
      toast(pickLine("panelStuck"));
    }
    return;
  }
  if (!state.batteryInserted) {
    if (useSelected("battery")) {
      state.batteryInserted = true;
      removeItem("battery");
      Sound.unlock();
      revealClockPowered(true);
      setTimeout(() => Sound.tick(), 1700);
      note(`<b>The clock stopped at ${fmtClock(state.gen)}</b> — four digits: <b>${state.gen.tableCode}</b>?`);
      memory(`${fmtClock(state.gen)}. The train left the platform at ${fmtClock(state.gen)}. You were here, watching this clock.`);
      updateProgress();
    } else {
      Sound.error();
      toast("An empty battery slot. It takes one large cell.");
    }
  }
});

/* ── 11. Coffee-table keypad ── */
function revealTableOpen() {
  $("keypad-display").textContent = "OPEN";
  hide($("keypad"));
  show($("table-drawer-contents"));
  if (state.escaped || state.inventory.includes("masterkey")) hide($("table-masterkey"));
  $("table-caption").textContent = "The drawer releases with a soft click. Inside lies an ornate key.";
}
createKeypad({
  keysSelector: "#keypad .keypad-grid button", dataAttr: "k", displayId: "keypad-display",
  padId: "table", idle: "----",
  getBuf: () => state.keypadBuf, setBuf: (v) => { state.keypadBuf = v; },
  isSolved: () => state.tableUnlocked,
  code: () => state.gen.tableCode,
  format: (buf) => buf.padEnd(4, "-"),
  onAlt: (buf) => checkLoopCode(buf),   // NG+ hidden puzzle intercept
  onSolve() {
    state.tableUnlocked = true;
    Sound.safe();
    revealTableOpen();
    note("<b>Coffee-table drawer opened</b> — the master key is yours.");
    memory("The minute the train left became a combination. You made it one. So you would have to type it, once, deliberately.");
    updateProgress();
  },
});
$("table-masterkey").addEventListener("click", () => { hide($("table-masterkey")); addItem("masterkey"); });

/* ── The envelope: where the story begins ── */
$("envelope").addEventListener("click", () => {
  const first = !state.docsRead.includes("envelope");
  $("envelope").classList.add("read");
  readDoc("envelope", `A single line, in handwriting that looks uncomfortably like yours:<br><br>
    <b>&ldquo;You wanted one final chance.&rdquo;</b>`);
  if (first) {
    note("<b>The envelope</b> — “You wanted one final chance.” Wanted? Past tense. My handwriting.");
    memory("You have stood in this apartment before. You are almost sure of it.");
  }
});

/* ── 12. Door → escape ── */
$("door-lock").addEventListener("click", () => {
  if (state.escaped) return;
  if (useSelected("masterkey")) {
    state.escaped = true;
    removeItem("masterkey");
    Sound.door();
    $("door-caption").textContent = "The deadbolt turns. The door drifts open onto pure white light.";
    document.querySelector(".zv-door-panel").classList.add("opening");
    updateProgress();
    finalMs = elapsedNow();
    clearInterval(timerId);
    setTimeout(() => {
      hide($("game"));
      show($("white-room"));
      // the voice: two soft, clinical tones
      Sound.tone(520, 520, 0.5, "sine", 0.08, 2.2);
      Sound.tone(392, 392, 0.9, "sine", 0.08, 2.8);
    }, 2200);
  } else {
    Sound.error();
    toast(pickLine("doorLocked"));
  }
});

/* ═══════════ HINTS ═══════════ */
const HINT_STAGES = [
  { flag: "packageOpened", hints: [
    "That package on the desk didn't leave itself there.",
    "Go to the left wall, zoom into the desk, and open the black box.",
    "Click the desk → click the black package → click it to open it and read the card."] },
  { flag: "noteFound", hints: [
    "The card said to start with a story that doesn't belong.",
    "One book on the shelf sticks out from the others.",
    "On the bookshelf's lower row, click the tilted grey book called NOTES."] },
  { flag: "booksArranged", hints: [
    "The notebook page describes an order for the colored books.",
    "First, second, third, last — the page names each position.",
    () => "Click the top-shelf books in this order: " +
      state.gen.bookOrder.map((k) => COLOR_WORD[k].toUpperCase()).join(", ") + "."] },
  { flag: "drawerUnlocked", hints: [
    "That little brass key must fit a little brass lock.",
    "The desk has a locked drawer.",
    "Select the brass key in your inventory, then click the desk drawer."] },
  { flag: "usbInserted", hints: [
    "The drawer gave you something a computer might want.",
    "The laptop has no boot device… and a port on its side.",
    "Select the USB drive, then click the port on the laptop's base."] },
  { flag: "paintingMoved", hints: [
    "The sticky note mentions a hiding place.",
    "\"Behind the art\" — what art is in this room?",
    "Zoom into the painting on the front wall and click it to swing it aside."] },
  { flag: "laptopUnlocked", hints: [
    "The laptop wants a password someone wrote down.",
    "Check what was hidden behind the painting.",
    () => `Type ${state.gen.password} into the laptop and press Enter.`] },
  { flag: "safeOpened", hints: [
    "The laptop's file names a combination.",
    "The safe is on the back wall.",
    () => `Enter ${fmtCode(state.gen.safeCode, " ")} on the safe keypad and press ✓.`] },
  { flag: "panelOpened", hints: [
    "The safe held a battery. Something in this room is dead.",
    "The wall clock has a side panel — but it's screwed shut. Check under the sofa cushions for a tool.",
    "Lift the sofa's middle cushion for a screwdriver, select it, then click the clock's side panel."] },
  { flag: "batteryInserted", hints: [
    "The panel is open. The slot is empty.",
    "You're carrying exactly what fits in there.",
    "Select the battery, then click the clock's open panel."] },
  { flag: "tableUnlocked", hints: [
    "The clock stopped at a very deliberate time.",
    () => `${fmtClock(state.gen)} isn't a time. It's four digits.`,
    () => `Enter ${fmtCode(state.gen.tableCode, " ")} on the coffee-table keypad and press ✓.`] },
  { flag: "escaped", hints: [
    "You hold an ornate key. There's only one lock left.",
    "The front door's deadbolt is waiting.",
    "Select the master key, then click the lock plate on the door (zoom into the door first)."] },
];
const HINT_LIMIT = { easy: Infinity, normal: 3, expert: 0 };

$("btn-hint").addEventListener("click", () => {
  if (isExpert()) return;
  if (state.hintsUsed >= HINT_LIMIT[state.difficulty]) {
    toast("No hints remaining. You're on your own now.");
    Sound.error();
    return;
  }
  const stageIdx = HINT_STAGES.findIndex((s) => !state[s.flag]);
  if (stageIdx === -1) return;
  if (stageIdx !== state.hintStage) { state.hintStage = stageIdx; state.hintLevel = 0; }
  const stage = HINT_STAGES[stageIdx];
  const level = Math.min(state.hintLevel, 2);
  let text = stage.hints[level];
  if (typeof text === "function") text = text();
  state.hintsUsed++;
  Events.emit("hintUsed", { total: state.hintsUsed });
  state.hintLevel = Math.min(state.hintLevel + 1, 3);
  const remaining = HINT_LIMIT[state.difficulty] - state.hintsUsed;
  $("hint-text").innerHTML =
    `<span class="hint-level">HINT ${level + 1} OF 3` +
    (isFinite(remaining) ? ` &middot; ${remaining} LEFT` : "") + `</span>` + text;
  show($("hint-panel"));
  Sound.page();
  save();
});
$("hint-close").addEventListener("click", () => hide($("hint-panel")));

/* ═══════════ ENDINGS & STATS ═══════════ */
function determineEnding(ms) {
  if (state.letterRead) {
    return { id: "secret", title: "SESSION 7 OF 7 — TERMINATED BY SUBJECT",
      extra: "You walked in knowing. You signed the form, chose the room, hid the coins for yourself. " +
        "The voice says “Session Complete,” but you correct it quietly: not complete. Chosen. " +
        "Whatever the departure cost you, you finally stood in the minute it happened — on purpose." };
  }
  if (state.hintsUsed === 0 && state.wrongAttempts === 0 && ms < 10 * 60000) {
    return { id: "perfect", title: "SESSION COMPLETE — NO DEVIATIONS",
      extra: "You moved through the memory without hesitating once. The technicians will call it a perfect recall. You're not sure that's a compliment." };
  }
  const allDocs = DOC_IDS.every((d) => state.docsRead.includes(d));
  if (allDocs && state.collected.length === 8) {
    return { id: "curious", title: "SESSION COMPLETE — FULL RECALL",
      extra: "You read every page, turned over every cushion, faced every photograph. Whoever built this room hid nothing from you that you didn't find." };
  }
  return { id: "standard", title: "SESSION COMPLETE", extra: null };
}
function expertRank(ms) {
  if (state.wrongAttempts === 0 && ms < 8 * 60000) return "S";
  if (ms < 12 * 60000 && state.wrongAttempts <= 3) return "A";
  if (ms < 20 * 60000) return "B";
  return "C";
}
function completionPct() {
  const total = PROGRESS_FLAGS.length + 8 + DOC_IDS.length + 1; // steps + collectibles + docs + secret
  const done = PROGRESS_FLAGS.filter((f) => state[f]).length +
    state.collected.length +
    DOC_IDS.filter((d) => state.docsRead.includes(d)).length +
    (state.letterRead ? 1 : 0);
  return Math.round((done / total) * 100);
}

let finalMs = 0;
$("btn-white-continue").addEventListener("click", () => {
  hide($("white-room"));
  endGame();
});
function endGame() {
  const ms = finalMs;
  clearSave();

  // achievements settled at the end
  if (ms < 8 * 60000) award("escape_artist");
  if (state.hintsUsed === 0) award("master_solver");
  if (state.wrongAttempts === 0) award("perfectionist");
  checkLiveAchievements();

  // best time per difficulty
  const best = loadJSON(BEST_KEY, {});
  const prev = best[state.difficulty];
  const isRecord = !prev || ms < prev;
  if (isRecord) { best[state.difficulty] = ms; localStorage.setItem(BEST_KEY, JSON.stringify(best)); }

  const ending = determineEnding(ms);
  $("end-ending-title").textContent = ending.title;
  if (ending.extra) {
    $("end-secret-text").textContent = ending.extra;
    show($("end-secret-text"));
  }

  // who was this player? (V6: reflective profile + analysis)
  const profile = determineProfile(ms);
  $("end-profile").textContent = profile.name;
  $("end-analysis").innerHTML = profile.lines.map((l) => `<p>${l}</p>`).join("");
  updateHistory(ms, ending, profile);

  // stats dashboard
  const cells = [
    ["Time", formatTime(ms) + (isRecord ? " ★" : "")],
    ["Best (" + state.difficulty + ")", formatTime(best[state.difficulty])],
    ["Difficulty", state.difficulty.toUpperCase()],
    ["Completion", completionPct() + "%"],
    ["Objects inspected", state.inspected.length + " / " + ZOOM_IDS.length],
    ["Documents read", DOC_IDS.filter((d) => state.docsRead.includes(d)).length + " / " + DOC_IDS.length],
    ["Collectibles", state.collected.length + " / 8"],
    ["Hints used", state.hintsUsed],
    ["Wrong attempts", state.wrongAttempts],
  ];
  if (isExpert()) cells.push(["Rank", expertRank(ms)]);
  $("end-stats").innerHTML = cells.map(([k, v]) =>
    `<div class="stat-cell"><span class="stat-val${/★|S$|100%/.test(String(v)) ? " gold" : ""}">${v}</span><span class="stat-key">${k}</span></div>`
  ).join("");

  // achievements: session-earned lit, rest dimmed
  const unlockedEver = loadJSON(ACH_KEY, []);
  $("end-achievements").innerHTML = Object.entries(ACHIEVEMENTS).map(([id, a]) => {
    const got = state.sessionAch.includes(id) || unlockedEver.includes(id);
    return `<span class="ach-chip${got ? "" : " locked"}" title="${a.desc}">${a.name}</span>`;
  }).join("");

  hide($("game"));
  show($("ending"));
}

/* ═══════════ RESTORE (save → DOM) ═══════════ */
function applyStateToDOM() {
  // generated text targets
  $("painting-secret").textContent = state.gen.password;
  // core reveals
  if (state.packageOpened) revealPackage();
  if (state.noteFound) revealNoteFound();
  if (state.booksArranged) {
    const keyOnShelf = !state.inventory.includes("brasskey") && !state.drawerUnlocked;
    revealBooksArranged(keyOnShelf);
    if (!keyOnShelf) $("shelf-caption").textContent = "The colored books rest in their proper order.";
  }
  if (state.drawerUnlocked) revealDrawerOpen();
  if (state.paintingMoved) revealPaintingMoved();
  refreshLaptop();
  if (state.safeOpened) revealSafeOpen();
  if (state.screwdriverFound && !state.inventory.includes("screwdriver") && !state.panelOpened) {
    document.querySelector('.zv-cushion[data-c="1"]').classList.add("lifted");
    show($("sofa-screwdriver"));
  }
  if (state.batteryInserted) revealClockPowered(false);
  else if (state.panelOpened) revealPanelOpen();
  if (state.tableUnlocked) revealTableOpen();
  // secret puzzle
  if (state.boardPried) {
    $("floorboard").classList.add("pried");
    if (state.secretSolved) { show($("board-letter")); $("board-display").textContent = "OPEN"; }
    else show($("board-dial"));
  }
  if (state.docsRead.includes("envelope")) $("envelope").classList.add("read");
  // collectibles already taken: hide their world elements
  state.collected.forEach((id) => { const el = COLLECTIBLES[id].el; if (el) hide($(el)); });
  renderInventory();
  renderNotebook();
  updateProgress();
  showWall(state.wall, 1);
}

/* ═══════════ TITLE FLOW ═══════════ */
function applyDifficultyChrome() {
  document.body.classList.remove("diff-easy", "diff-normal", "diff-expert");
  document.body.classList.add("diff-" + state.difficulty);
  $("diff-badge").textContent = state.difficulty;
  if (isExpert()) hide($("btn-hint")); else show($("btn-hint"));
}
function beginGame() {
  applyDifficultyChrome();
  $("title-screen").classList.add("fading");
  setTimeout(() => hide($("title-screen")), 1200);
  show($("game"));
  startTimer();
  Sound.unlock();
  Atmosphere.begin();
}

document.querySelectorAll(".diff-card").forEach((card) => {
  card.addEventListener("click", () => {
    state = freshState(card.dataset.diff);
    save();
    applyStateToDOM();
    beginGame();
  });
});
$("btn-continue").addEventListener("click", () => {
  const saved = loadSave();
  if (!saved) return;
  state = saved;
  Sound.ensure();
  applyStateToDOM();
  beginGame();
});
$("btn-newgame").addEventListener("click", () => {
  Sound.ensure();
  Sound.click();
  clearSave();
  hide($("title-continue"));
  show($("title-difficulty"));
});

$("btn-mute").addEventListener("click", () => {
  $("audio-panel").classList.toggle("hidden");
  Sound.click();
});
$("btn-restart").addEventListener("click", () => {
  if (confirm("Begin this memory again from the start? Your progress will be lost.")) {
    clearSave();
    location.reload();
  }
});
$("btn-replay").addEventListener("click", () => location.reload());

/* ───────── Boot ─────────
   Menu flow is owned by the Fragments platform module (end of file). */

