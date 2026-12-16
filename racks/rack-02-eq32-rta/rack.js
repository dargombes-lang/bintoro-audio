
// Rack 02 Controller: 32-Band EQ, RTA Visualizer & Crossover
export function initRack02(ctx = {}) {
  const root = document.getElementById("rack02");
  if (!root) return null;

  const inBar = root.querySelector("#inLedSegments");
  const outBar = root.querySelector("#outLedSegments");
  [inBar, outBar].forEach((bar) => {
    if (bar && bar.children.length === 0) {
      for (let i = 0; i < 24; i++) {
        const seg = document.createElement("span");
        seg.className = "led-seg";
        bar.appendChild(seg);
      }
    }
  });

  return { root, ctx };
}
