// Rack 03 Controller: Subwoofer, Master Prametrix PEQ, Noise Gate & Compressor
export function initRack03(ctx = {}) {
  const root = document.getElementById("rack03");
  if (!root) return null;

  return { root, ctx };
}
