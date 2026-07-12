/* ═══════════════════════════════════════════════
   MEMORY 02 — BOTTOM INVENTORY BAR
   Memory 01 keeps carried items in a persistent
   bottom-of-screen bar (#inventory) — click to
   select, click a target to use. Memory 02 only had
   the Field Kit panel (open a HUD button, read a
   list) with no equivalent, so carried items had
   nowhere predictable to live. This adds the same
   bar, reusing #inventory's own CSS (.inv-slot,
   .inv-tooltip) for visual parity.

   M2's world objects already auto-detect possession
   (M2M.has(id)) the moment you click the correct
   target — nothing needs an item to be "selected" to
   work. So selection here is a UX affordance, not a
   new requirement layered onto the puzzle chain:
   selecting an item gives the same "Selected: X.
   Click where you want to use it." feedback Memory 01
   gives, and any further click in the scene clears it
   again, since the real effect already happened (or
   didn't) via the existing possession check.
   Loads after every M2 content file, so M2_KIT is
   fully assembled.
   ═══════════════════════════════════════════════ */

"use strict";

const _m2iBuild = M2.build.bind(M2);
M2.build = function () {
  const already = this.built;
  _m2iBuild();
  if (already || $("m2-inventory")) return;
  const bar = document.createElement("div");
  bar.id = "m2-inventory";
  bar.className = "hidden";
  bar.innerHTML = `<span class="inv-label">CARRIED</span><div id="m2-inv-slots"></div>`;
  $("m2").appendChild(bar);
};

M2M.selectedItem = null;
M2M.renderInventoryBar = function () {
  const bar = $("m2-inventory");
  if (!bar) return;
  const slots = $("m2-inv-slots");
  slots.innerHTML = "";
  M2.s.kit.forEach((id) => {
    const it = M2_KIT[id];
    if (!it) return;
    const slot = document.createElement("div");
    slot.className = "inv-slot" + (M2M.selectedItem === id ? " selected" : "");
    slot.innerHTML = `<div class="${it.icon}"></div><span class="inv-tooltip">${it.name}</span>`;
    slot.addEventListener("click", (e) => { e.stopPropagation(); M2M.onInvClick(id); });
    slots.appendChild(slot);
  });
  bar.classList.toggle("hidden", M2.s.kit.length === 0);
  $("m2").classList.toggle("has-inv", M2.s.kit.length > 0);
};
M2M.onInvClick = function (id) {
  Sound.click();
  M2M.selectedItem = M2M.selectedItem === id ? null : id;
  M2M.renderInventoryBar();
  if (M2M.selectedItem) M2.caption(`Selected: ${M2_KIT[id].name}. Click where you want to use it.`);
};
// any click elsewhere in the scene clears the selection glow — the actual
// use already happens automatically on the right target via M2M.has(),
// this just resets the affordance so it doesn't look stuck "selected"
document.addEventListener("click", (e) => {
  if (!M2.active || !M2M.selectedItem) return;
  if (e.target.closest("#m2-inv-slots") || e.target.closest("#m2-panel")) return;
  M2M.selectedItem = null;
  M2M.renderInventoryBar();
});

const _m2iGive = M2M.give.bind(M2M);
M2M.give = function (item, name, line) {
  _m2iGive(item, name, line);
  M2M.renderInventoryBar();
};

const _m2iStart = M2.start.bind(M2);
M2.start = function () {
  _m2iStart();
  M2M.renderInventoryBar();
};
