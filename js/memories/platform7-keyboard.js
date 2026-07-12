/* ═══════════════════════════════════════════════
   MEMORY 02 — KEYBOARD ACCESS
   Extends the keyboard-nav sprint (js/core/keyboard-nav.js,
   makeActivatable()) to Memory 02. Deferred at the time because M2's
   content is rendered dynamically per-view rather than living in a
   static DOM the way Memory 01's does — a one-time sweep at boot would
   see nothing. Uses the same wrap-the-render-function pattern already
   used throughout M2's own codebase (9 other files already do this to
   M2.render) rather than introducing a new integration approach.

   Coverage:
   - Every in-scene object (#m2-stage [title]) — confirmed via a full
     playtest that virtually every interactive M2 object carries a
     title attribute for its hover tooltip, pickups and pure-flavor
     lore objects alike, so it's a reliable single selector.
   - Panel controls (M2S.panel()) that aren't native <button>s — the
     lever/breaker toggles (.ops-lever, .ops-breaker). Most panel
     controls already are real <button> elements and need nothing.
   - The train-interior finale (M2F.showCarriage()), which renders
     outside the normal M2.render() path.
   - The inventory bar built last sprint (js/memories/platform7-inventory.js)
     — its slots were missed when that sprint shipped.
   Loads after every other M2 file, including platform7-inventory.js.
   ═══════════════════════════════════════════════ */

"use strict";

const _m2kRender = M2.render.bind(M2);
M2.render = function (a, v, d) {
  _m2kRender(a, v, d);
  document.querySelectorAll("#m2-stage [title]").forEach(makeActivatable);
};

const _m2kPanel = M2S.panel.bind(M2S);
M2S.panel = function (title, sub, bodyHTML) {
  const ov = _m2kPanel(title, sub, bodyHTML);
  ov.querySelectorAll(".ops-lever, .ops-breaker, [title]").forEach(makeActivatable);
  return ov;
};

const _m2kCarriage = M2F.showCarriage.bind(M2F);
M2F.showCarriage = function (idx) {
  _m2kCarriage(idx);
  document.querySelectorAll("#m2-train [title]").forEach(makeActivatable);
};

const _m2kRenderInv = M2M.renderInventoryBar.bind(M2M);
M2M.renderInventoryBar = function () {
  _m2kRenderInv();
  document.querySelectorAll("#m2-inv-slots .inv-slot").forEach(makeActivatable);
};
