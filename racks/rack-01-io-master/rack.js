// Rack 01 Controller: Single Hardwired Loopback I/O, Trim, Master Out & Logo LED
export function initRack01(ctx = {}) {
  const root = document.getElementById("rack01");
  if (!root) return null;

  const lockAutoRouting = () => {
    const inputSelect = root.querySelector("#inputSelect");
    const inputModeSelect = root.querySelector("#inputModeSelect");
    const outputSelect = root.querySelector("#outputSelect");
    const outChannelMode = root.querySelector("#outChannelMode");

    const syncSelect = (el, value) => {
      if (!el) return;
      if (el.value !== value) {
        el.value = value;
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
      el.setAttribute("tabindex", "-1");
      el.setAttribute("aria-hidden", "true");
    };

    syncSelect(inputSelect, "auto-phone");
    syncSelect(inputModeSelect, "stereo");
    syncSelect(outputSelect, "default");
    syncSelect(outChannelMode, "stereo");

    ["captureTabBtn", "scanIoBtn"].forEach((id) => {
      const btn = root.querySelector(`#${id}`);
      if (btn) {
        btn.setAttribute("tabindex", "-1");
        btn.setAttribute("aria-hidden", "true");
      }
    });
  };

  lockAutoRouting();

  const onSampleRateUpdated = (ev) => {
    const srBadge = root.querySelector("#srBadge");
    const sr = ev?.detail?.sampleRate;
    if (srBadge && sr) {
      srBadge.textContent = `AUTO IN · ${(Number(sr) / 1000).toFixed(1)} KHZ`;
    }
  };
  window.addEventListener("bintoro:sr-updated", onSampleRateUpdated);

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

  return {
    root,
    ctx,
    lockAutoRouting,
    destroy: () => {
      window.removeEventListener("bintoro:sr-updated", onSampleRateUpdated);
    },
  };
}
