// Rack 01 Controller: Auto Phone Audio I/O, Trim, Master Out & Logo LED
export function initRack01(ctx = {}) {
  const root = document.getElementById("rack01");
  if (!root) return null;

  const lockAutoRouting = () => {
    const inputSelect = root.querySelector("#inputSelect");
    const inputModeSelect = root.querySelector("#inputModeSelect");
    const outputSelect = root.querySelector("#outputSelect");
    const outChannelMode = root.querySelector("#outChannelMode");

    if (inputSelect) {
      inputSelect.value = "auto-phone";
      inputSelect.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (inputModeSelect) {
      inputModeSelect.value = "stereo";
      inputModeSelect.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (outputSelect) {
      outputSelect.value = "default";
      outputSelect.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (outChannelMode) {
      outChannelMode.value = "stereo";
      outChannelMode.dispatchEvent(new Event("change", { bubbles: true }));
    }
  };

  lockAutoRouting();

  const initAutoPhoneInput = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: { ideal: 2 },
          sampleRate: { ideal: 48000 },
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });
      window.__bintoroAutoAudioStream = stream;
      return stream;
    } catch {
      return null;
    }
  };

  const triggerOnce = () => {
    lockAutoRouting();
    initAutoPhoneInput();
    window.removeEventListener("pointerdown", triggerOnce);
    window.removeEventListener("touchstart", triggerOnce);
  };
  window.addEventListener("pointerdown", triggerOnce, { passive: true });
  window.addEventListener("touchstart", triggerOnce, { passive: true });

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

  return { root, ctx, lockAutoRouting, initAutoPhoneInput };
}
