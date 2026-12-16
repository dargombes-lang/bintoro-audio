// Rack 04 Controller: Dual Mono Mic Preamp 1 & 2
export function initRack04(ctx = {}) {
  const root = document.getElementById("rack04");
  if (!root) return null;

  return { root, ctx };
}
