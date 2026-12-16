
// Rack 01 Controller: I/O Routing, Trim, Master Out & Logo LED
export function initRack01(ctx = {}) {
  const root = document.getElementById("rack01");
  if (!root) return null;

  const modeBtn = root.querySelector("#logoLedModeBtn");
  const modes = ["LED: SPECTRUM", "LED: BEAT PULSE", "LED: VU METER"];
  let modeIdx = 0;

  if (modeBtn) {
    modeBtn.addEventListener("click", () => {
      modeIdx = (modeIdx + 1) % modes.length;
      modeBtn.textContent = modes[modeIdx];
      root.dataset.ledMode = modes[modeIdx];
    });
  }

  return { root, ctx };
}
