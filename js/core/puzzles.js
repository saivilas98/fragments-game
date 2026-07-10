/* ═══════════════════════════════════════════════
   FRAGMENTS ENGINE — puzzle framework
   Reusable puzzle constructors. A memory supplies
   data (elements, code source, solve handler); the
   framework supplies the behavior. Current types:
   createKeypad. Sequence puzzles, object placement,
   and inventory-use puzzles follow the same pattern —
   see docs/ARCHITECTURE.md for adding new types.
   ═══════════════════════════════════════════════ */

/* A 4-digit keypad. cfg:
   keysSelector  buttons ("C" clear, "E" enter, digits)
   dataAttr      dataset key holding the button value
   displayId     element that echoes the buffer
   padId         expert-mode lockout bucket (null = none)
   idle          resting display text
   getBuf/setBuf buffer accessors (kept in save state)
   isSolved()    guard, code() answer, onSolve() reveal
   format(buf)   display formatting
   onAlt(buf)    optional pre-check (e.g. NG+ loop code);
                 return true to swallow the entry        */
function createKeypad(cfg) {
  document.querySelectorAll(cfg.keysSelector).forEach((b) => {
    b.addEventListener("click", () => {
      if (cfg.isSolved() || (cfg.padId && padLocked(cfg.padId))) return;
      Sound.keypad();
      const k = b.dataset[cfg.dataAttr];
      let buf = cfg.getBuf();
      if (k === "C") buf = "";
      else if (k === "E") {
        if (cfg.onAlt && cfg.onAlt(buf)) { cfg.setBuf(""); $(cfg.displayId).textContent = cfg.idle; return; }
        if (buf === cfg.code()) { cfg.setBuf(""); cfg.onSolve(); return; }
        registerWrong(cfg.padId);
        cfg.setBuf("");
        $(cfg.displayId).textContent = "ERR";
        setTimeout(() => { if (!cfg.isSolved()) $(cfg.displayId).textContent = cfg.idle; }, 800);
        return;
      } else if (buf.length < 4) buf += k;
      cfg.setBuf(buf);
      $(cfg.displayId).textContent = cfg.format(buf);
    });
  });
}
