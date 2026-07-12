/* ═══════════════════════════════════════════════
   KEYBOARD NAVIGATION
   Every interactive object a mouse player can click
   should also be reachable by Tab + Enter/Space. This
   file adds that layer on top of existing click
   handlers — it never replaces one, only makes it
   reachable without a pointer. Also adds the Controls
   reference panel (top-right, same dual-entry-point
   pattern as the Settings panel) and folds in the
   backlogged "Esc doesn't close Settings" fix.

   Scope (this sprint): Memory 01's critical path
   (wall hotspots + the objects needed to finish the
   puzzle chain), the inventory, and the Void's
   pedestals. NOT in scope: Memory 01's optional/flavor
   objects and all of Memory 02 — logged in the backlog.
   Loads last, after every other DOM-building script.
   ═══════════════════════════════════════════════ */

"use strict";

/* Adds tabindex + Enter/Space activation to an element that already has a
   click handler. Idempotent — safe to call repeatedly on the same element
   (e.g. every time a dynamically-rendered list re-renders). */
function makeActivatable(el) {
  if (!el || el.dataset.kbReady) return;
  el.dataset.kbReady = "1";
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      el.click();
    }
  });
}

/* ── Memory 01: static content, sweep once ──
   Critical-path objects plus, as of this pass, every optional/flavor
   object too: the ~35 environmental lore objects (.decor-lore, spawned
   synchronously by apartment-lore.js before this file loads — same
   one-time sweep works unchanged), the collectibles (.collectible), the
   memory-echo photo frame, and the two conditional sticky notes (already
   in the DOM at boot, just hidden until earned — .hidden already excludes
   them from the tab order until shown, same reasoning as everything else
   here). */
const M01_KEYBOARD_TARGETS = [
  ".hotspot",                                          // all 12 wall objects
  "#package-box", "#loose-book", ".big-book", "#shelf-key",
  "#desk-package", "#desk-laptop-link", "#desk-drawer", "#drawer-usb", "#drawer-sticky",
  "#laptop-draft", "#laptop-transcript", "#usb-port",
  "#painting-swing",
  ".zv-cushion", "#sofa-screwdriver",
  "#envelope", "#table-masterkey",
  "#clock-panel", "#safe-battery",
  "#door-lock",
  ".decor-lore", ".collectible",
  "#desk-frame", "#helper-sticky", "#ngplus-sticky", "#zv-clock-face",
].join(", ");
document.querySelectorAll(M01_KEYBOARD_TARGETS).forEach(makeActivatable);

/* ── Inventory: re-rendered on every change, hook the render function ── */
const _knRenderInventory = renderInventory;
renderInventory = function () {
  _knRenderInventory();
  document.querySelectorAll("#inv-slots .inv-slot").forEach(makeActivatable);
};

/* ── Void pedestals: re-rendered on every Void entry, same approach ── */
const _knRenderPeds = Void.renderPeds.bind(Void);
Void.renderPeds = function () {
  _knRenderPeds();
  document.querySelectorAll("#vd-peds .vd-ped").forEach(makeActivatable);
};

/* ── Controls panel: same show/hide/outside-click pattern as Settings ── */
function toggleControlsPanel() {
  Sound.click();
  $("controls-panel").classList.toggle("hidden");
}
$("ts-controls-btn").addEventListener("click", () => { Sound.ensure(); toggleControlsPanel(); });
$("btn-controls").addEventListener("click", toggleControlsPanel);
document.addEventListener("click", (e) => {
  if (!$("controls-panel").classList.contains("hidden") &&
      !e.target.closest("#controls-panel") && !e.target.closest("#btn-controls") &&
      !e.target.closest("#ts-controls-btn")) {
    $("controls-panel").classList.add("hidden");
  }
});

/* ── Backlogged fix, folded in: Esc now closes Settings/Controls too ──
   Layered on top rather than editing engine.js's existing Escape handler,
   which is scoped to in-game overlays (notebook/note/zoom) and already
   returns early for those — this one just covers the two panels it
   doesn't know about, from either the title screen or in-game. */
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("audio-panel").classList.contains("hidden")) $("audio-panel").classList.add("hidden");
  if (!$("controls-panel").classList.contains("hidden")) $("controls-panel").classList.add("hidden");
});
