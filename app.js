(() => {
  const el = (id) => document.getElementById(id);

  const ISO_FREQS = [
    16, 20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500,
    630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000,
    12500, 16000, 20000,
  ];

  const FREQ_LABELS = [
    "16", "20", "25", "31.5", "40", "50", "63", "80", "100", "125", "160", "200",
    "250", "315", "400", "500", "630", "800", "1k", "1.25k", "1.6k", "2k", "2.5k",
    "3.15k", "4k", "5k", "6.3k", "8k", "10k", "13k", "16k", "20k",
  ];

  const FINAL_MASTER_MIN_DB = -60;
  const FINAL_MASTER_MAX_DB = 18;
  const BAND_Q_MIN = 0.5;
  const BAND_Q_MAX = 12.0;
  const BAND_Q_DEFAULT = 4.32;

  const STORAGE_KEY = "bintoro_eq_presets_v1";
  const LEGACY_KEYS = [
    "bintoro_cawet_pro_presets_v1",
    "bintoro_audio_presets_v1",
    "bintoro_audio_presets",
    "cawet_audio_presets",
    "eq32_custom_presets",
  ];

  // Auto Phone Routing (No-Mic + Auto OS Output)
  const ANDROID_AUTO_INPUT = "android-system-loopback";
  const ANDROID_AUTO_OUTPUT = "android-auto-os";

  let audioCtx = null;
  let engineRunning = false;
  let currentStream = null;
  let sourceNode = null;
  let testOsc = null;
  let testGain = null;
  let testRunning = false;
  let isSyncingAutoAudio = false;
  let meterLoopStarted = false;

  // DSP Nodes
  let preGainNode = null;
  let micSumNode = null;
  let gateGainNode = null;
  let hpfNode = null;
  let lpfNode = null;
  let eqFilters = [];
  let subLowShelfNode = null;
  let subLpfNode = null;
  let subSubGainNode = null;
  let subSumNode = null;
  let masterPeqNodes = [];
  let autoTrimNode = null;
  let compNode = null;
  let makeupGainNode = null;
  let satShaperNode = null;
  let satTrimNode = null;
  let limiterNode = null;
  let phaseNode = null;
  let masterGainNode = null;
  let finalMasterGainNode = null;
  let channelSplitter = null;
  let channelMerger = null;
  let inAnalyser = null;
  let outAnalyser = null;
  let rtaAnalyser = null;
  let outputAudioEl = null;

  // Parameter State
  let selectedBand = 15;
  let eqRange = 12;
  let fbqEnabled = true;
  let rtaEnabled = true;
  let peakHoldEnabled = false;
  let eqBypassed = false;
  let gateEnabled = true;
  let compEnabled = true;
  let limiterEnabled = true;
  let phaseInverted = false;
  let satEnabled = true;
  let satDriveDb = 2.0;
  let autoTrimEnabled = true;
  let activeSlot = "A";
  let hpfFreq = 20;
  let lpfFreq = 20000;
  let fineTrimPct = 0;
  let gateThreshDb = -50;
  let gateAttackMs = 5;
  let gateReleaseMs = 120;
  let preGainDb = 0;
  let compThreshDb = -18;
  let compRatioVal = 4.0;
  let compAttackMs = 10;
  let compMakeupDb = 0;
  let masterGainDb = 0;
  let finalMasterDb = 0;
  let finalMasterMuted = false;

  // Subwoofer & Master Parametric EQ (Prametrix)
  let subBoostOn = true;
  let subPhaseInverted = false;
  let subFreq = 65;
  let subBoostDb = 4.0;
  let subLpfFreq = 95;
  let subPunchDb = 2.0;
  let masterPeqOn = true;

  const createDefaultMasterPeq = () => [
    { type: "lowshelf", freq: 75, gain: 1.5, q: 0.8 },
    { type: "peaking", freq: 260, gain: -1.0, q: 1.4 },
    { type: "peaking", freq: 3200, gain: 1.5, q: 1.2 },
    { type: "highshelf", freq: 11500, gain: 2.0, q: 0.9 },
  ];
  let masterPeqBands = createDefaultMasterPeq();

  let logoLedMode = 0;
  const LOGO_LED_MODES = ["LED: SPECTRUM", "LED: BEAT PULSE", "LED: VU METER"];

  let rtaModeIndex = 0;
  const RTA_MODES = ["curve", "led-bar", "solid-bar", "mirror", "dots"];
  const RTA_LABELS = ["RTA: CURVE", "RTA: LED BAR", "RTA: SOLID BAR", "RTA: MIRROR", "RTA: DOTS"];

  const createDefaultBands = () =>
    ISO_FREQS.map((freq) => ({
      freq,
      gain: 0,
      trimGain: 0,
      muted: false,
      q: BAND_Q_DEFAULT,
    }));

  let bands = createDefaultBands();
  let slotABands = createDefaultBands();
  let slotBBands = createDefaultBands();

  let peakHoldBins = new Float32Array(32).fill(-100);
  let smoothRtaBins = new Float32Array(32).fill(-95);
  let dynamicFbqOffsets = new Float32Array(32).fill(0);
  let lastFbqCheckMs = 0;

  // Native Loopback PCM Bridge State
  let nativePcmWorkletNode = null;
  let nativePcmScriptNode = null;
  let nativeWorkletReady = false;
  let nativeListeners = [];
  let nativeBridgeReady = false;
  let nativeChunkCount = 0;
  let nativeByteCount = 0;
  let lastNativeChunkAt = 0;
  const NATIVE_RING_CAP = 96000;
  const nativeRingL = new Float32Array(NATIVE_RING_CAP);
  const nativeRingR = new Float32Array(NATIVE_RING_CAP);
  let nativeWriteIdx = 0;
  let nativeReadIdx = 0;

  function updateLoopbackDiagStatus(prefix) {
    const secAgo = lastNativeChunkAt ? ((performance.now() - lastNativeChunkAt) / 1000).toFixed(1) : "-";
    const mode = nativePcmWorkletNode ? "worklet" : nativePcmScriptNode ? "script" : "none";
    updateAutoPhoneStatus(`${prefix} [${mode} | chunks:${nativeChunkCount} | ${nativeByteCount}B | ${secAgo}s]`);
  }

  const dbToLinear = (db) => Math.pow(10, db / 20);
  const linearToDb = (lin) => (lin <= 0.00001 ? -100 : 20 * Math.log10(lin));
  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

  function installAndroidNoMicGuard() {
    const md = navigator.mediaDevices;
    if (!md || typeof md.getUserMedia !== "function") return;
    if (md.getUserMedia.__bintoroNoMicGuarded) return;
    const orig = md.getUserMedia.bind(md);
    const guarded = async (constraints = {}) => {
      if (constraints && constraints.audio) {
        throw new DOMException("Mic HP dinonaktifkan (Auto Phone Mode).", "NotAllowedError");
      }
      return orig(constraints);
    };
    guarded.__bintoroNoMicGuarded = true;
    md.getUserMedia = guarded;
  }

  async function releaseOutputDeviceLock() {
    const mediaNodes = document.querySelectorAll("audio, video");
    for (const node of mediaNodes) {
      if (typeof node.setSinkId === "function") {
        try {
          await node.setSinkId("");
        } catch (_) {}
      }
    }
  }

  function hideManualRoutingControls() {
    ["inputSelect", "outputSelect", "captureTabBtn", "refreshDevicesBtn"].forEach((id) => {
      const node = el(id);
      if (node) node.style.display = "none";
    });
  }

  function updateAutoPhoneStatus(detail = "") {
    const statusEl = el("routingStatus");
    if (!statusEl) return;
    const state = engineRunning ? "AUTO DSP ON" : "AUTO STANDBY";
    statusEl.textContent = detail
      ? `${state} — ${detail}`
      : `${state} — In: HP Loopback (Mic OFF) | Out: Auto Speaker/Headset`;
  }

  async function bindAutoPhoneAudio(triggerNative = false) {
    if (isSyncingAutoAudio) return;
    isSyncingAutoAudio = true;
    try {
      hideManualRoutingControls();
      await releaseOutputDeviceLock();

      if (currentStream) {
        currentStream.getTracks().forEach((t) => t.stop());
        currentStream = null;
      }
      if (sourceNode) {
        try {
          sourceNode.disconnect();
        } catch (_) {}
        sourceNode = null;
      }

      if (audioCtx && channelMerger) {
        try {
          channelMerger.disconnect(audioCtx.destination);
        } catch (_) {}
        channelMerger.connect(audioCtx.destination);
      }
      if (outputAudioEl) outputAudioEl.muted = true;

      const nativeBridge = window.Capacitor?.Plugins?.BintoroAudioCapture;
      if (triggerNative && nativeBridge && typeof nativeBridge.startSystemLoopback === "function") {
        try {
          const res = await nativeBridge.startSystemLoopback({
            mode: ANDROID_AUTO_INPUT,
            outputMode: ANDROID_AUTO_OUTPUT,
            excludeMic: true,
            usage: "MEDIA",
          });
          const statusText = res?.status === "already_running"
            ? "Native Loopback Sudah Berjalan"
            : "Native Loopback Aktif (Mic OFF • Auto Out)";
          updateAutoPhoneStatus(statusText);
          return;
        } catch (err) {
          updateAutoPhoneStatus(`Loopback fallback: ${err.message}`);
          return;
        }
      }

      updateAutoPhoneStatus();
    } finally {
      isSyncingAutoAudio = false;
    }
  }

  async function stopNativeLoopbackSafe() {
    const plugin = window.Capacitor?.Plugins?.BintoroAudioCapture;
    if (plugin && typeof plugin.stopSystemLoopback === "function") {
      try {
        await plugin.stopSystemLoopback();
      } catch (_) {}
    }
    nativeWriteIdx = 0;
    nativeReadIdx = 0;
    try {
      nativePcmWorkletNode?.port.postMessage({ type: "reset" });
    } catch (_) {}
  }

  function makeSoftSatCurve(driveDb = 2.0, samples = 2048) {
    const drive = Math.pow(10, driveDb / 20) * 1.35;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      const asym = x + 0.08 * x * x;
      curve[i] = Math.tanh(asym * drive) / Math.tanh(drive * 1.08);
    }
    return curve;
  }

  function computeAutoTrimDb() {
    if (!autoTrimEnabled || eqBypassed) return 0;
    let posSum = 0;
    let posCount = 0;
    bands.forEach((b) => {
      if (b.muted) return;
      if (b.gain > 0) {
        posSum += b.gain;
        posCount++;
      }
    });
    const avgBoost = posCount > 0 ? posSum / posCount : 0;
    const subExtra = subBoostOn ? Math.max(0, subBoostDb * 0.35) : 0;
    return clamp(-(avgBoost * 0.45 + subExtra), -9, 0);
  }

  function updateFinalMasterDsp() {
    if (!audioCtx || !finalMasterGainNode) return;
    const now = audioCtx.currentTime;
    const isPolLeft = finalMasterDb <= FINAL_MASTER_MIN_DB + 0.5;
    finalMasterGainNode.gain.cancelScheduledValues(now);
    if (finalMasterMuted || isPolLeft) {
      finalMasterGainNode.gain.setValueAtTime(0, now);
    } else {
      finalMasterGainNode.gain.setTargetAtTime(dbToLinear(finalMasterDb), now, 0.004);
    }
  }

  function syncFinalMasterLabel() {
    const valEl = el("finalMasterVal");
    if (!valEl || valEl.querySelector("input.inline-val-editor")) return;
    const isPolLeft = finalMasterDb <= FINAL_MASTER_MIN_DB + 0.5;
    if (finalMasterMuted) {
      valEl.textContent = "MUTED";
    } else if (isPolLeft) {
      valEl.textContent = "-inf dB (OFF)";
    } else {
      valEl.textContent = `${finalMasterDb >= 0 ? "+" : ""}${finalMasterDb.toFixed(1)} dB`;
    }
  }

  function updateFinalMasterKnobAngle() {
    const cap = el("finalMasterCap");
    if (!cap) return;
    let deg = 0;
    if (finalMasterDb <= 0) {
      const normLeft = clamp((finalMasterDb - FINAL_MASTER_MIN_DB) / (0 - FINAL_MASTER_MIN_DB), 0, 1);
      deg = -135 + normLeft * 135;
    } else {
      const normRight = clamp(finalMasterDb / (FINAL_MASTER_MAX_DB - 0), 0, 1);
      deg = normRight * 135;
    }
    cap.style.transform = `rotate(${deg.toFixed(1)}deg)`;
  }

  function makeValueEditable(valId, getRaw, applyRaw, opts = {}) {
    const target = el(valId);
    if (!target || target.dataset.editBound === "1") return;
    target.dataset.editBound = "1";
    target.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (target.querySelector("input.inline-val-editor")) return;
      const prevText = target.textContent;
      const rawVal = getRaw();
      const input = document.createElement("input");
      input.type = "text";
      input.className = "inline-val-editor" + (opts.mini ? " mini" : "");
      input.value = String(rawVal);
      target.textContent = "";
      target.appendChild(input);
      input.focus();
      input.select();
      let finished = false;
      const commit = () => {
        if (finished) return;
        finished = true;
        let txt = input.value.trim().toLowerCase();
        txt = txt.replace(/db|hz|ms|%|q:|:/g, "").replace(/\s+/g, "").replace(",", ".");
        let mult = 1;
        if (txt.endsWith("k")) {
          mult = 1000;
          txt = txt.slice(0, -1);
        }
        const num = parseFloat(txt) * mult;
        target.textContent = prevText;
        if (!Number.isNaN(num)) applyRaw(num);
      };
      const cancel = () => {
        if (finished) return;
        finished = true;
        target.textContent = prevText;
      };
      input.addEventListener("keydown", (ke) => {
        if (ke.key === "Enter") {
          ke.preventDefault();
          commit();
        } else if (ke.key === "Escape") {
          ke.preventDefault();
          cancel();
        }
      });
      input.addEventListener("blur", commit);
      input.addEventListener("click", (ce) => ce.stopPropagation());
    });
  }

  function getAllSavedPresets() {
    const merged = {};
    try {
      const currentRaw = localStorage.getItem(STORAGE_KEY);
      if (currentRaw) {
        const parsed = JSON.parse(currentRaw);
        if (parsed && typeof parsed === "object") Object.assign(merged, parsed);
      }
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k === STORAGE_KEY) continue;
        if (
          LEGACY_KEYS.includes(k) ||
          k.toLowerCase().includes("bintoro") ||
          k.toLowerCase().includes("preset") ||
          k.toLowerCase().includes("cawet")
        ) {
          try {
            const obj = JSON.parse(localStorage.getItem(k) || "{}");
            if (obj && typeof obj === "object" && !Array.isArray(obj)) {
              Object.entries(obj).forEach(([pName, pVal]) => {
                if (pVal && Array.isArray(pVal.bands) && !merged[pName]) merged[pName] = pVal;
              });
            }
          } catch (_) {}
        }
      }
      if (Object.keys(merged).length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      }
    } catch (_) {}
    return merged;
  }

  function buildLedMeters() {
    ["inLedSegments", "outLedSegments"].forEach((containerId) => {
      const box = el(containerId);
      if (!box || box.children.length === 24) return;
      box.innerHTML = "";
      for (let i = 0; i < 24; i++) {
        const seg = document.createElement("span");
        seg.className = "led-seg";
        box.appendChild(seg);
      }
    });
    ["logoLedTop", "logoLedBottom"].forEach((id) => {
      const strip = el(id);
      if (!strip || strip.children.length === 24) return;
      strip.innerHTML = "";
      for (let i = 0; i < 24; i++) {
        const dot = document.createElement("span");
        dot.className = "logo-led-dot";
        strip.appendChild(dot);
      }
    });
    ["logoLedLeft", "logoLedRight"].forEach((id) => {
      const vu = el(id);
      if (!vu || vu.children.length === 12) return;
      vu.innerHTML = "";
      for (let i = 0; i < 12; i++) {
        const seg = document.createElement("span");
        seg.className = "logo-side-seg";
        vu.appendChild(seg);
      }
    });
  }

  function updateLogoRhythmLeds(outDb) {
    const frame = el("logoLedFrame");
    const topStrip = el("logoLedTop");
    const botStrip = el("logoLedBottom");
    const leftVu = el("logoLedLeft");
    const rightVu = el("logoLedRight");
    if (frame) {
      frame.style.setProperty("--beat-glow", "0");
      frame.style.borderColor = "#283244";
      frame.style.boxShadow = "none";
    }
    if (!topStrip || !botStrip || !leftVu || !rightVu) return;

    const hasSignal = engineRunning || nativeChunkCount > 0;
    const isOff = finalMasterMuted || finalMasterDb <= FINAL_MASTER_MIN_DB + 0.5;
    if (!hasSignal || isOff) {
      for (let i = 0; i < 24; i++) {
        if (topStrip.children[i]) topStrip.children[i].className = "logo-led-dot";
        if (botStrip.children[i]) botStrip.children[i].className = "logo-led-dot";
      }
      for (let i = 0; i < 12; i++) {
        if (leftVu.children[i]) leftVu.children[i].className = "logo-side-seg";
        if (rightVu.children[i]) rightVu.children[i].className = "logo-side-seg";
      }
      return;
    }

    const effectiveDb = clamp(outDb + finalMasterDb * 0.35, -60, 3);
    const masterNorm = clamp((effectiveDb + 54) / 54, 0, 1);
    const activeSide = Math.round(masterNorm * 12);
    for (let i = 0; i < 12; i++) {
      let cls = "logo-side-seg";
      if (i < activeSide) {
        if (i >= 10) cls += " lit-red";
        else if (i >= 7) cls += " lit-orange";
        else cls += " lit-green";
      }
      if (leftVu.children[i]) leftVu.children[i].className = cls;
      if (rightVu.children[i]) rightVu.children[i].className = cls;
    }

    for (let half = 0; half < 12; half++) {
      const bandIdx = Math.min(31, Math.floor((half / 12) * 32));
      let bNorm = clamp((smoothRtaBins[bandIdx] + 84) / 70, 0, 1) * (0.45 + masterNorm * 0.75);
      if (logoLedMode === 1) {
        bNorm = masterNorm;
      } else if (logoLedMode === 2) {
        bNorm = half < Math.round(masterNorm * 12) ? 0.85 : 0;
      }
      let cls = "logo-led-dot";
      if (bNorm > 0.22) {
        if (bNorm > 0.85) cls += " lit-red";
        else if (bNorm > 0.62) cls += " lit-amber";
        else cls += " lit-green";
      }
      const leftIdx = 11 - half;
      const rightIdx = 12 + half;
      if (topStrip.children[leftIdx]) topStrip.children[leftIdx].className = cls;
      if (topStrip.children[rightIdx]) topStrip.children[rightIdx].className = cls;
      if (botStrip.children[leftIdx]) botStrip.children[leftIdx].className = cls;
      if (botStrip.children[rightIdx]) botStrip.children[rightIdx].className = cls;
    }
  }

  function drawLogoRta() {
    const logoCanvas = el("logoRtaCanvas");
    if (!logoCanvas) return;
    const lctx = logoCanvas.getContext("2d");
    const w = logoCanvas.width;
    const h = logoCanvas.height;
    lctx.clearRect(0, 0, w, h);
    const hasSignal = engineRunning || nativeChunkCount > 0;
    if (!rtaEnabled || !hasSignal) return;
    const bars = 32;
    const gap = 2;
    const barW = (w - gap * (bars - 1)) / bars;
    for (let i = 0; i < bars; i++) {
      const norm = clamp((smoothRtaBins[i] + 86) / 74, 0, 1);
      const barH = Math.max(2, norm * (h - 4));
      const grad = lctx.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0, "#18e65a");
      grad.addColorStop(0.65, "#22c55e");
      grad.addColorStop(1, "#4ade80");
      lctx.fillStyle = grad;
      lctx.fillRect(i * (barW + gap), h - barH, barW, barH);
    }
  }

  function updateLedBar(containerId, dbVal) {
    const box = el(containerId);
    if (!box) return;
    const segs = box.children;
    const norm = clamp((dbVal + 60) / 60, 0, 1);
    const activeCount = Math.round(norm * segs.length);
    for (let i = 0; i < segs.length; i++) {
      segs[i].className = "led-seg";
      if (i < activeCount) {
        if (i >= 20) segs[i].classList.add("on-red");
        else if (i >= 15) segs[i].classList.add("on-yellow");
        else segs[i].classList.add("on-green");
      }
    }
  }

  function setBandFaderGain(idx, newGain) {
    const clamped = clamp(Number(newGain.toFixed(1)), -eqRange, eqRange);
    bands[idx].gain = clamped;
    selectBand(idx);
    applySingleBandDSP(idx);
    syncSingleFaderUI(idx);
    drawEqAndRta();
  }

  function setBandBandwidthQ(idx, newQ) {
    const clampedQ = clamp(Number(newQ.toFixed(2)), BAND_Q_MIN, BAND_Q_MAX);
    bands[idx].q = clampedQ;
    selectBand(idx);
    applySingleBandDSP(idx);
    syncSingleFaderUI(idx);
    drawEqAndRta();
  }

  function build32FaderUI() {
    const grid = el("eq32Grid");
    if (!grid) return;
    grid.innerHTML = "";
    bands.forEach((band, idx) => {
      const strip = document.createElement("div");
      strip.className = "fader-strip" + (idx === selectedBand ? " selected" : "");
      strip.id = `faderStrip_${idx}`;
      const readout = document.createElement("div");
      readout.className = "gain-readout-mini editable-val";
      readout.id = `gainVal_${idx}`;
      readout.textContent = "0.0";
      const trackBox = document.createElement("div");
      trackBox.className = "fader-track-box";
      const slider = document.createElement("input");
      slider.type = "range";
      slider.className = "hw-fader";
      slider.id = `faderInput_${idx}`;
      slider.min = String(-eqRange);
      slider.max = String(eqRange);
      slider.step = "0.1";
      slider.value = String(band.gain);
      slider.addEventListener("input", (e) => setBandFaderGain(idx, parseFloat(e.target.value)));
      slider.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        setBandFaderGain(idx, 0);
      });
      const handleFaderWheel = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const step = e.shiftKey ? 0.5 : 0.1;
        const dir = e.deltaY < 0 ? 1 : -1;
        setBandFaderGain(idx, bands[idx].gain + dir * step);
      };
      slider.addEventListener("wheel", handleFaderWheel, { passive: false });
      trackBox.addEventListener("wheel", handleFaderWheel, { passive: false });
      strip.addEventListener("click", () => selectBand(idx));
      const plate = document.createElement("div");
      plate.className = "freq-plate";
      plate.textContent = FREQ_LABELS[idx];
      const gainWrap = document.createElement("div");
      gainWrap.className = "band-gain-wrap";
      const gainKnob = document.createElement("div");
      gainKnob.className = "band-gain-knob";
      gainKnob.id = `bandGainKnob_${idx}`;
      const gainVal = document.createElement("span");
      gainVal.className = "band-gain-val editable-val";
      gainVal.id = `bandGainVal_${idx}`;
      gainVal.textContent = BAND_Q_DEFAULT.toFixed(2);
      const muteBtn = document.createElement("button");
      muteBtn.type = "button";
      muteBtn.className = "band-mute-btn";
      muteBtn.id = `bandMuteBtn_${idx}`;
      muteBtn.textContent = "MUTE";
      muteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        bands[idx].muted = !bands[idx].muted;
        selectBand(idx);
        syncSingleFaderUI(idx);
        applySingleBandDSP(idx);
        drawEqAndRta();
      });
      gainWrap.appendChild(gainKnob);
      gainWrap.appendChild(gainVal);
      gainWrap.appendChild(muteBtn);
      trackBox.appendChild(slider);
      strip.appendChild(readout);
      strip.appendChild(trackBox);
      strip.appendChild(plate);
      strip.appendChild(gainWrap);
      grid.appendChild(strip);
      bindRotaryKnob(`bandGainKnob_${idx}`, () => bands[idx].q ?? BAND_Q_DEFAULT, (v) => setBandBandwidthQ(idx, v), BAND_Q_MIN, BAND_Q_MAX, 0.05, BAND_Q_DEFAULT);
      makeValueEditable(`gainVal_${idx}`, () => bands[idx].gain, (v) => setBandFaderGain(idx, v), { mini: true });
      makeValueEditable(`bandGainVal_${idx}`, () => bands[idx].q ?? BAND_Q_DEFAULT, (v) => setBandBandwidthQ(idx, v), { mini: true });
      syncSingleFaderUI(idx);
    });
  }

  function syncSingleFaderUI(idx) {
    const g = bands[idx].gain;
    const qVal = clamp(bands[idx].q ?? BAND_Q_DEFAULT, BAND_Q_MIN, BAND_Q_MAX);
    const isMuted = Boolean(bands[idx].muted);
    const strip = el(`faderStrip_${idx}`);
    const readout = el(`gainVal_${idx}`);
    const input = el(`faderInput_${idx}`);
    const gainKnob = el(`bandGainKnob_${idx}`);
    const gainVal = el(`bandGainVal_${idx}`);
    const muteBtn = el(`bandMuteBtn_${idx}`);
    if (strip) strip.classList.toggle("band-muted", isMuted);
    if (readout && !readout.querySelector("input.inline-val-editor")) {
      readout.textContent = (g > 0 ? "+" : "") + g.toFixed(1);
      readout.classList.toggle("is-muted", isMuted);
      readout.style.color = isMuted ? "#ef4444" : "";
    }
    if (input) {
      input.min = String(-eqRange);
      input.max = String(eqRange);
      input.value = String(clamp(g, -eqRange, eqRange));
    }
    if (gainKnob) updateKnobAngle(`bandGainKnob_${idx}`, qVal, BAND_Q_MIN, BAND_Q_MAX);
    if (gainVal && !gainVal.querySelector("input.inline-val-editor")) {
      gainVal.textContent = `Q ${qVal.toFixed(2)}`;
      gainVal.style.color = Math.abs(qVal - BAND_Q_DEFAULT) > 0.02 ? "#f59e0b" : "#9ca3af";
    }
    if (muteBtn) muteBtn.classList.toggle("active", isMuted);
  }

  function selectBand(idx) {
    selectedBand = idx;
    document.querySelectorAll(".fader-strip").forEach((s, i) => s.classList.toggle("selected", i === idx));
    const band = bands[idx];
    const freqText = band.freq >= 1000 ? `${(band.freq / 1000).toFixed(2).replace(/\.00$/, "")} kHz` : `${band.freq} Hz`;
    if (el("selBandInfo")) el("selBandInfo").textContent = freqText;
    if (el("selBandIdx")) el("selBandIdx").textContent = String(idx + 1);
    if (el("qVal") && !el("qVal").querySelector("input.inline-val-editor")) {
      el("qVal").textContent = band.q.toFixed(2);
    }
    updateKnobAngle("qCap", band.q, BAND_Q_MIN, BAND_Q_MAX);
  }

  function updateKnobAngle(capId, val, min, max) {
    const cap = el(capId);
    if (!cap) return;
    const norm = clamp((val - min) / (max - min), 0, 1);
    const deg = -135 + norm * 270;
    cap.style.transform = `rotate(${deg}deg)`;
  }

  function bindRotaryKnob(dialId, getVal, setVal, min, max, step = 0.1, defaultVal = null) {
    const dial = el(dialId);
    if (!dial || dial.dataset.knobBound === "1") return;
    dial.dataset.knobBound = "1";
    let dragging = false;
    let startY = 0;
    let startVal = 0;
    const onMove = (e) => {
      if (!dragging) return;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const dy = startY - clientY;
      const raw = startVal + (dy / 120) * (max - min);
      const stepped = Math.round(raw / step) * step;
      setVal(clamp(Number(stepped.toFixed(4)), min, max));
    };
    const onEnd = () => {
      if (!dragging) return;
      dragging = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onEnd);
    };
    const onStart = (e) => {
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      startY = e.touches ? e.touches[0].clientY : e.clientY;
      startVal = getVal();
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onEnd);
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onEnd);
    };
    dial.addEventListener("pointerdown", onStart);
    dial.addEventListener("mousedown", onStart);
    dial.addEventListener("wheel", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const dir = e.deltaY < 0 ? 1 : -1;
      setVal(clamp(Number((getVal() + dir * step).toFixed(4)), min, max));
    }, { passive: false });
    if (defaultVal !== null) {
      dial.addEventListener("dblclick", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setVal(defaultVal);
      });
    }
  }

  function syncSubAndMasterPeqUI() {
    if (el("subFreqVal") && !el("subFreqVal").querySelector("input.inline-val-editor")) el("subFreqVal").textContent = `${subFreq} Hz`;
    updateKnobAngle("subFreqCap", subFreq, 35, 110);
    if (el("subBoostVal") && !el("subBoostVal").querySelector("input.inline-val-editor")) el("subBoostVal").textContent = `+${subBoostDb.toFixed(1)} dB`;
    updateKnobAngle("subBoostCap", subBoostDb, 0, 15);
    if (el("subLpfVal") && !el("subLpfVal").querySelector("input.inline-val-editor")) el("subLpfVal").textContent = `${subLpfFreq} Hz`;
    updateKnobAngle("subLpfCap", subLpfFreq, 50, 160);
    if (el("subPunchVal") && !el("subPunchVal").querySelector("input.inline-val-editor")) el("subPunchVal").textContent = `${subPunchDb >= 0 ? "+" : ""}${subPunchDb.toFixed(1)} dB`;
    updateKnobAngle("subPunchCap", subPunchDb, -12, 12);

    const mpeqRanges = [
      { minF: 25, maxF: 250 },
      { minF: 120, maxF: 1200 },
      { minF: 800, maxF: 7500 },
      { minF: 4000, maxF: 18000 },
    ];
    masterPeqBands.forEach((b, idx) => {
      const n = idx + 1;
      const cfg = mpeqRanges[idx];
      if (el(`mpeq${n}GainVal`) && !el(`mpeq${n}GainVal`).querySelector("input.inline-val-editor")) el(`mpeq${n}GainVal`).textContent = `${b.gain >= 0 ? "+" : ""}${b.gain.toFixed(1)} dB`;
      updateKnobAngle(`mpeq${n}GainCap`, b.gain, -15, 15);
      if (el(`mpeq${n}FreqVal`) && !el(`mpeq${n}FreqVal`).querySelector("input.inline-val-editor")) el(`mpeq${n}FreqVal`).textContent = b.freq >= 1000 ? `${(b.freq / 1000).toFixed(1)}k` : `${b.freq} Hz`;
      updateKnobAngle(`mpeq${n}FreqCap`, b.freq, cfg.minF, cfg.maxF);
      if (el(`mpeq${n}QVal`) && !el(`mpeq${n}QVal`).querySelector("input.inline-val-editor")) el(`mpeq${n}QVal`).textContent = b.q.toFixed(1);
      updateKnobAngle(`mpeq${n}QCap`, b.q, 0.3, 8.0);
    });
  }

  function initAllKnobs() {
    const bindSimple = (id, valId, get, set, min, max, step, def, fmt) => {
      const apply = (v) => {
        set(clamp(Number(v), min, max));
        if (el(valId)) el(valId).textContent = fmt(get());
        updateKnobAngle(`${id.replace(/Knob$/, "")}Cap`, get(), min, max);
        applyAllFiltersToDSP();
      };
      bindRotaryKnob(id, get, apply, min, max, step, def);
      makeValueEditable(valId, get, apply);
      updateKnobAngle(`${id.replace(/Knob$/, "")}Cap`, get(), min, max);
    };

    bindSimple("gateThreshKnob", "gateThreshVal", () => gateThreshDb, (v) => (gateThreshDb = Math.round(v)), -80, 0, 1, -50, (v) => `${v} dB`);
    bindSimple("gateAttackKnob", "gateAttackVal", () => gateAttackMs, (v) => (gateAttackMs = Math.round(v)), 1, 100, 1, 5, (v) => `${v} ms`);
    bindSimple("gateReleaseKnob", "gateReleaseVal", () => gateReleaseMs, (v) => (gateReleaseMs = Math.round(v)), 20, 1000, 5, 120, (v) => `${v} ms`);
    bindSimple("preGainKnob", "preGainVal", () => preGainDb, (v) => (preGainDb = Number(v.toFixed(1))), -18, 18, 0.5, 0, (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)} dB`);
    bindSimple("compThreshKnob", "compThreshVal", () => compThreshDb, (v) => (compThreshDb = Math.round(v)), -50, 0, 1, -18, (v) => `${v} dB`);
    bindSimple("compRatioKnob", "compRatioVal", () => compRatioVal, (v) => (compRatioVal = Number(v.toFixed(1))), 1, 20, 0.5, 4.0, (v) => `${v.toFixed(1)} : 1`);
    bindSimple("compAttackKnob", "compAttackVal", () => compAttackMs, (v) => (compAttackMs = Math.round(v)), 1, 100, 1, 10, (v) => `${v} ms`);
    bindSimple("compMakeupKnob", "compMakeupVal", () => compMakeupDb, (v) => (compMakeupDb = Number(v.toFixed(1))), -18, 18, 0.5, 0, (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)} dB`);
    bindSimple("masterGainKnob", "masterGainVal", () => masterGainDb, (v) => (masterGainDb = Number(v.toFixed(1))), -18, 18, 0.5, 0, (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)} dB`);
    bindSimple("hpfKnob", "hpfVal", () => hpfFreq, (v) => (hpfFreq = Math.round(v)), 20, 400, 1, 20, (v) => `${v} Hz`);
    bindSimple("lpfKnob", "lpfVal", () => lpfFreq, (v) => (lpfFreq = Math.round(v)), 2000, 20000, 100, 20000, (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)} kHz` : `${v} Hz`));
    bindSimple("fineKnob", "fineVal", () => fineTrimPct, (v) => (fineTrimPct = Number(v.toFixed(1))), -10, 10, 0.2, 0, (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`);

    const setFinalMaster = (v) => {
      finalMasterDb = clamp(Number(v.toFixed(1)), FINAL_MASTER_MIN_DB, FINAL_MASTER_MAX_DB);
      syncFinalMasterLabel();
      updateFinalMasterKnobAngle();
      updateFinalMasterDsp();
    };
    bindRotaryKnob("finalMasterKnob", () => finalMasterDb, setFinalMaster, FINAL_MASTER_MIN_DB, FINAL_MASTER_MAX_DB, 0.5, 0);
    makeValueEditable("finalMasterVal", () => finalMasterDb, setFinalMaster);
    updateFinalMasterKnobAngle();
    syncFinalMasterLabel();

    const setSelectedQ = (v) => setBandBandwidthQ(selectedBand, v);
    bindRotaryKnob("qKnob", () => bands[selectedBand].q, setSelectedQ, BAND_Q_MIN, BAND_Q_MAX, 0.05, BAND_Q_DEFAULT);
    makeValueEditable("qVal", () => bands[selectedBand].q, setSelectedQ);

    bindRotaryKnob("subFreqKnob", () => subFreq, (v) => { subFreq = Math.round(v); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); drawEqAndRta(); }, 35, 110, 1, 65);
    makeValueEditable("subFreqVal", () => subFreq, (v) => { subFreq = clamp(Math.round(v), 35, 110); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); drawEqAndRta(); });
    bindRotaryKnob("subBoostKnob", () => subBoostDb, (v) => { subBoostDb = Number(v.toFixed(1)); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); drawEqAndRta(); }, 0, 15, 0.5, 4.0);
    makeValueEditable("subBoostVal", () => subBoostDb, (v) => { subBoostDb = clamp(Number(v.toFixed(1)), 0, 15); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); drawEqAndRta(); });
    bindRotaryKnob("subLpfKnob", () => subLpfFreq, (v) => { subLpfFreq = Math.round(v); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); drawEqAndRta(); }, 50, 160, 1, 95);
    makeValueEditable("subLpfVal", () => subLpfFreq, (v) => { subLpfFreq = clamp(Math.round(v), 50, 160); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); drawEqAndRta(); });
    bindRotaryKnob("subPunchKnob", () => subPunchDb, (v) => { subPunchDb = Number(v.toFixed(1)); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); drawEqAndRta(); }, -12, 12, 0.5, 2.0);
    makeValueEditable("subPunchVal", () => subPunchDb, (v) => { subPunchDb = clamp(Number(v.toFixed(1)), -12, 12); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); drawEqAndRta(); });

    const mpeqRanges = [
      { minF: 25, maxF: 250, defF: 75, defG: 1.5, defQ: 0.8 },
      { minF: 120, maxF: 1200, defF: 260, defG: -1.0, defQ: 1.4 },
      { minF: 800, maxF: 7500, defF: 3200, defG: 1.5, defQ: 1.2 },
      { minF: 4000, maxF: 18000, defF: 11500, defG: 2.0, defQ: 0.9 },
    ];
    mpeqRanges.forEach((cfg, idx) => {
      const n = idx + 1;
      const setG = (v) => { masterPeqBands[idx].gain = clamp(Number(v.toFixed(1)), -15, 15); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); drawEqAndRta(); };
      const setF = (v) => { masterPeqBands[idx].freq = clamp(Math.round(v), cfg.minF, cfg.maxF); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); drawEqAndRta(); };
      const setQ = (v) => { masterPeqBands[idx].q = clamp(Number(v.toFixed(2)), 0.3, 8.0); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); drawEqAndRta(); };
      bindRotaryKnob(`mpeq${n}GainKnob`, () => masterPeqBands[idx].gain, setG, -15, 15, 0.5, cfg.defG);
      makeValueEditable(`mpeq${n}GainVal`, () => masterPeqBands[idx].gain, setG);
      bindRotaryKnob(`mpeq${n}FreqKnob`, () => masterPeqBands[idx].freq, setF, cfg.minF, cfg.maxF, 5, cfg.defF);
      makeValueEditable(`mpeq${n}FreqVal`, () => masterPeqBands[idx].freq, setF, { mini: true });
      bindRotaryKnob(`mpeq${n}QKnob`, () => masterPeqBands[idx].q, setQ, 0.3, 8.0, 0.05, cfg.defQ);
      makeValueEditable(`mpeq${n}QVal`, () => masterPeqBands[idx].q, setQ, { mini: true });
    });

    syncSubAndMasterPeqUI();
  }

  function setEnginePowerState(on) {
    engineRunning = Boolean(on);
    const btn = el("engineBtn");
    if (btn) {
      btn.disabled = false;
      btn.style.pointerEvents = "auto";
      btn.dataset.active = engineRunning ? "1" : "0";
      btn.setAttribute("aria-pressed", engineRunning ? "true" : "false");

      btn.classList.toggle("on", engineRunning);
      btn.classList.toggle("active", engineRunning);
      btn.classList.toggle("is-on", engineRunning);
      btn.classList.toggle("active-green", engineRunning);
      btn.classList.toggle("off", !engineRunning);
      btn.classList.toggle("is-off", !engineRunning);

      if (engineRunning) {
        btn.style.removeProperty("background-color");
        btn.style.removeProperty("box-shadow");
        btn.style.removeProperty("color");
        btn.style.removeProperty("border-color");
      } else {
        btn.style.setProperty("background-color", "#1f2937", "important");
        btn.style.setProperty("box-shadow", "none", "important");
        btn.style.setProperty("color", "#9ca3af", "important");
        btn.style.setProperty("border-color", "#374151", "important");
      }
    }
    updateAutoPhoneStatus(engineRunning ? "DSP Aktif" : "Standby (OFF)");
  }

  function bindEnginePowerButton() {
    const btn = el("engineBtn");
    if (!btn) return;
    btn.disabled = false;
    btn.style.pointerEvents = "auto";
    setEnginePowerState(engineRunning);

    btn.onclick = async (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (engineRunning) {
        if (audioCtx && audioCtx.state === "running") {
          try {
            await audioCtx.suspend();
          } catch (_) {}
        }
        await stopNativeLoopbackSafe();
        setEnginePowerState(false);
        return;
      }

      try {
        await ensureNativeLoopbackBridge();
        await startAutoLoopbackSilent();
        setEnginePowerState(true);
        updateFinalMasterDsp();
      } catch (_) {
        try {
          await ensureAudioEngine();
          setEnginePowerState(true);
        } catch (_) {
          setEnginePowerState(false);
        }
      }
    };
  }

  async function ensureAudioEngine() {
    installAndroidNoMicGuard();
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass({ sampleRate: 48000, latencyHint: 0.005 });
      if (el("srBadge")) {
        const latMs = audioCtx.baseLatency ? ` | ${(audioCtx.baseLatency * 1000).toFixed(1)}ms` : "";
        el("srBadge").textContent = `${(audioCtx.sampleRate / 1000).toFixed(1)} kHz${latMs}`;
      }
      buildDspGraph();
    }
    if (audioCtx.state === "suspended") await audioCtx.resume();
    window.dispatchEvent(
      new CustomEvent("bintoro:sr-updated", { detail: { sampleRate: audioCtx.sampleRate } })
    );
    setEnginePowerState(true);
    await bindAutoPhoneAudio(false);
  }

  function buildDspGraph() {
    preGainNode = audioCtx.createGain();
    micSumNode = audioCtx.createGain();
    gateGainNode = audioCtx.createGain();
    hpfNode = audioCtx.createBiquadFilter();
    hpfNode.type = "highpass";
    hpfNode.Q.value = 0.707;
    lpfNode = audioCtx.createBiquadFilter();
    lpfNode.type = "lowpass";
    lpfNode.Q.value = 0.707;
    eqFilters = bands.map((b) => {
      const f = audioCtx.createBiquadFilter();
      f.type = "peaking";
      f.frequency.value = b.freq;
      f.Q.value = b.q;
      f.gain.value = 0;
      return f;
    });
    subLowShelfNode = audioCtx.createBiquadFilter();
    subLowShelfNode.type = "lowshelf";
    subLpfNode = audioCtx.createBiquadFilter();
    subLpfNode.type = "lowpass";
    subLpfNode.Q.value = 0.85;
    subSubGainNode = audioCtx.createGain();
    subSumNode = audioCtx.createGain();
    masterPeqNodes = masterPeqBands.map((b) => {
      const f = audioCtx.createBiquadFilter();
      f.type = b.type;
      f.frequency.value = b.freq;
      f.Q.value = b.q;
      return f;
    });
    autoTrimNode = audioCtx.createGain();
    compNode = audioCtx.createDynamicsCompressor();
    compNode.knee.value = 6;
    compNode.release.value = 0.15;
    makeupGainNode = audioCtx.createGain();
    satShaperNode = audioCtx.createWaveShaper();
    satShaperNode.oversample = "2x";
    satTrimNode = audioCtx.createGain();
    limiterNode = audioCtx.createDynamicsCompressor();
    limiterNode.threshold.value = -1.0;
    limiterNode.knee.value = 0;
    limiterNode.ratio.value = 20;
    limiterNode.attack.value = 0.001;
    limiterNode.release.value = 0.05;
    phaseNode = audioCtx.createGain();
    masterGainNode = audioCtx.createGain();
    finalMasterGainNode = audioCtx.createGain();
    channelSplitter = audioCtx.createChannelSplitter(2);
    channelMerger = audioCtx.createChannelMerger(2);
    inAnalyser = audioCtx.createAnalyser();
    inAnalyser.fftSize = 2048;
    outAnalyser = audioCtx.createAnalyser();
    outAnalyser.fftSize = 2048;
    rtaAnalyser = audioCtx.createAnalyser();
    rtaAnalyser.fftSize = 8192;
    rtaAnalyser.smoothingTimeConstant = 0.72;
    rtaAnalyser.minDecibels = -95;
    rtaAnalyser.maxDecibels = -5;

    preGainNode.connect(inAnalyser);
    micSumNode.connect(inAnalyser);
    preGainNode.connect(gateGainNode);
    micSumNode.connect(gateGainNode);
    gateGainNode.connect(hpfNode);
    hpfNode.connect(lpfNode);

    let prev = lpfNode;
    eqFilters.forEach((f) => { prev.connect(f); prev = f; });
    prev.connect(subLowShelfNode);
    subLowShelfNode.connect(subSumNode);
    prev.connect(subLpfNode);
    subLpfNode.connect(subSubGainNode);
    subSubGainNode.connect(subSumNode);

    let peqChain = subSumNode;
    masterPeqNodes.forEach((node) => { peqChain.connect(node); peqChain = node; });
    peqChain.connect(autoTrimNode);
    autoTrimNode.connect(compNode);
    compNode.connect(makeupGainNode);
    makeupGainNode.connect(satShaperNode);
    satShaperNode.connect(satTrimNode);
    satTrimNode.connect(limiterNode);
    limiterNode.connect(phaseNode);
    phaseNode.connect(masterGainNode);
    masterGainNode.connect(finalMasterGainNode);
    finalMasterGainNode.connect(rtaAnalyser);
    finalMasterGainNode.connect(outAnalyser);
    finalMasterGainNode.connect(channelSplitter);
    channelSplitter.connect(channelMerger, 0, 0);
    channelSplitter.connect(channelMerger, 1, 1);
    channelMerger.connect(audioCtx.destination);

    applyAllFiltersToDSP();
    applyOutputChannelMode();
  }

  function applySingleBandDSP(idx) {
    if (!audioCtx || !eqFilters[idx]) return;
    const now = audioCtx.currentTime;
    const band = bands[idx];
    const fineFactor = 1 + fineTrimPct / 100;
    const baseQ = clamp(band.q ?? BAND_Q_DEFAULT, BAND_Q_MIN, BAND_Q_MAX);
    const gainMag = Math.abs(band.gain);
    const propFactor = gainMag < 2.0 ? 0.72 : gainMag < 5.0 ? 0.9 : 1.0;
    const effectiveQ = clamp(baseQ * propFactor, BAND_Q_MIN, BAND_Q_MAX);
    const isZeroGain = !band.muted && gainMag < 0.05;
    const dynOffset = fbqEnabled ? dynamicFbqOffsets[idx] : 0;
    const active = !eqBypassed && !band.muted && !isZeroGain;
    const targetGain = active ? clamp(band.gain + dynOffset, -eqRange, eqRange) : 0;
    eqFilters[idx].frequency.setTargetAtTime(clamp(band.freq * fineFactor, 12, 22000), now, 0.015);
    eqFilters[idx].Q.setTargetAtTime(effectiveQ, now, 0.015);
    eqFilters[idx].gain.setTargetAtTime(targetGain, now, 0.012);
  }

  function applyAllFiltersToDSP() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    preGainNode?.gain.setTargetAtTime(dbToLinear(preGainDb), now, 0.015);
    hpfNode?.frequency.setTargetAtTime(hpfFreq, now, 0.015);
    lpfNode?.frequency.setTargetAtTime(lpfFreq, now, 0.015);
    bands.forEach((_, idx) => applySingleBandDSP(idx));
    if (subLowShelfNode && subLpfNode && subSubGainNode) {
      subLowShelfNode.frequency.setTargetAtTime(subFreq, now, 0.015);
      subLowShelfNode.gain.setTargetAtTime(subBoostOn ? subBoostDb : 0, now, 0.015);
      subLpfNode.frequency.setTargetAtTime(subLpfFreq, now, 0.015);
      const subPol = subPhaseInverted ? -1 : 1;
      subSubGainNode.gain.setTargetAtTime(subBoostOn ? dbToLinear(subPunchDb) * subPol : 0, now, 0.015);
    }
    if (masterPeqNodes.length === 4) {
      masterPeqNodes.forEach((node, idx) => {
        const b = masterPeqBands[idx];
        node.frequency.setTargetAtTime(b.freq, now, 0.015);
        node.Q.setTargetAtTime(b.q, now, 0.015);
        node.gain.setTargetAtTime(masterPeqOn ? b.gain : 0, now, 0.015);
      });
    }
    autoTrimNode?.gain.setTargetAtTime(dbToLinear(computeAutoTrimDb()), now, 0.025);
    if (compNode) {
      compNode.threshold.setTargetAtTime(compEnabled ? compThreshDb : 0, now, 0.015);
      compNode.ratio.setTargetAtTime(compEnabled ? compRatioVal : 1, now, 0.015);
      compNode.attack.setTargetAtTime(compAttackMs / 1000, now, 0.015);
    }
    makeupGainNode?.gain.setTargetAtTime(compEnabled ? dbToLinear(compMakeupDb) : 1, now, 0.015);
    if (satShaperNode && satTrimNode) {
      satShaperNode.curve = satEnabled ? makeSoftSatCurve(satDriveDb) : null;
      satTrimNode.gain.setTargetAtTime(satEnabled ? 1 / dbToLinear(satDriveDb * 0.45) : 1, now, 0.02);
    }
    if (limiterNode) {
      limiterNode.threshold.setTargetAtTime(limiterEnabled ? -1.0 : 0, now, 0.015);
      limiterNode.ratio.setTargetAtTime(limiterEnabled ? 20 : 1, now, 0.015);
    }
    phaseNode?.gain.setTargetAtTime(phaseInverted ? -1 : 1, now, 0.015);
    masterGainNode?.gain.setTargetAtTime(dbToLinear(masterGainDb), now, 0.015);
    updateFinalMasterDsp();
  }

  function applyOutputChannelMode() {
    if (!audioCtx || !channelSplitter || !channelMerger) return;
    const mode = el("outChannelMode")?.value || "stereo";
    channelSplitter.disconnect();
    if (mode === "mono") {
      channelSplitter.connect(channelMerger, 0, 0);
      channelSplitter.connect(channelMerger, 1, 0);
      channelSplitter.connect(channelMerger, 0, 1);
      channelSplitter.connect(channelMerger, 1, 1);
    } else if (mode === "left") {
      channelSplitter.connect(channelMerger, 0, 0);
      channelSplitter.connect(channelMerger, 0, 1);
    } else if (mode === "right") {
      channelSplitter.connect(channelMerger, 1, 0);
      channelSplitter.connect(channelMerger, 1, 1);
    } else {
      channelSplitter.connect(channelMerger, 0, 0);
      channelSplitter.connect(channelMerger, 1, 1);
    }
  }

  const inTimeData = new Float32Array(2048);
  const outTimeData = new Float32Array(2048);
  let rtaFreqData = null;
  let lastOutDb = -100;

  function computeRmsDb(buf) {
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    return linearToDb(Math.sqrt(sum / buf.length));
  }

  function processMeterAndGate() {
    const hasSignal = engineRunning || nativeChunkCount > 0;
    if (audioCtx && hasSignal && inAnalyser && outAnalyser) {
      inAnalyser.getFloatTimeDomainData(inTimeData);
      outAnalyser.getFloatTimeDomainData(outTimeData);
      const inDb = computeRmsDb(inTimeData);
      const outDb = computeRmsDb(outTimeData);
      lastOutDb = outDb;
      updateLedBar("inLedSegments", inDb);
      updateLedBar("outLedSegments", outDb);
      if (el("dbReadout")) {
        el("dbReadout").textContent = `IN: ${inDb <= -95 ? "-inf" : inDb.toFixed(1)} dB | OUT: ${outDb <= -95 ? "-inf" : outDb.toFixed(1)} dB`;
      }
      const now = audioCtx.currentTime;
      const badge = el("gateStateBadge");
      if (!gateEnabled) {
        gateGainNode.gain.setTargetAtTime(1, now, 0.01);
        if (badge) { badge.textContent = "GATE BYPASS"; badge.className = "dyn-status-pill"; }
      } else if (inDb >= gateThreshDb) {
        gateGainNode.gain.setTargetAtTime(1, now, Math.max(0.001, gateAttackMs / 1000));
        if (badge) { badge.textContent = "GATE OPEN"; badge.className = "dyn-status-pill gate-open"; }
      } else {
        gateGainNode.gain.setTargetAtTime(0, now, Math.max(0.01, gateReleaseMs / 1000));
        if (badge) { badge.textContent = "GATE CLOSED"; badge.className = "dyn-status-pill"; }
      }
      if (compNode && el("compGrBadge")) {
        const gr = compEnabled ? compNode.reduction : 0;
        el("compGrBadge").textContent = `GR: ${gr.toFixed(1)} dB`;
        el("compGrBadge").className = gr < -0.2 ? "dyn-status-pill comp-active" : "dyn-status-pill";
      }
    }
    drawEqAndRta();
    drawLogoRta();
    updateLogoRhythmLeds(lastOutDb);
    requestAnimationFrame(processMeterAndGate);
  }

  function drawEqAndRta() {
    const canvas = el("eqCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#1c222b";
    ctx.lineWidth = 1;
    for (let g = -12; g <= 12; g += 6) {
      const y = h / 2 - (g / eqRange) * (h * 0.4);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    const minLog = Math.log10(16);
    const maxLog = Math.log10(22000);
    const freqToX = (f) => ((Math.log10(clamp(f, 16, 22000)) - minLog) / (maxLog - minLog)) * w;
    const hasSignal = engineRunning || nativeChunkCount > 0;
    if (audioCtx && hasSignal && rtaAnalyser) {
      if (!rtaFreqData || rtaFreqData.length !== rtaAnalyser.frequencyBinCount) {
        rtaFreqData = new Float32Array(rtaAnalyser.frequencyBinCount);
      }
      rtaAnalyser.getFloatFrequencyData(rtaFreqData);
      const binSize = (audioCtx.sampleRate / 2) / rtaFreqData.length;
      let avgEnergy = 0;
      const bandEnergies = new Float32Array(32);
      ISO_FREQS.forEach((freq, idx) => {
        const startBin = clamp(Math.floor((freq / 1.122) / binSize), 1, rtaFreqData.length - 1);
        const endBin = clamp(Math.ceil((freq * 1.122) / binSize), startBin, rtaFreqData.length - 1);
        let maxDb = -100;
        for (let b = startBin; b <= endBin; b++) if (rtaFreqData[b] > maxDb) maxDb = rtaFreqData[b];
        smoothRtaBins[idx] = smoothRtaBins[idx] * 0.45 + maxDb * 0.55;
        bandEnergies[idx] = smoothRtaBins[idx];
        avgEnergy += bandEnergies[idx];
        if (peakHoldEnabled) peakHoldBins[idx] = Math.max(peakHoldBins[idx] - 0.18, bandEnergies[idx]);
        else peakHoldBins[idx] = bandEnergies[idx];
      });
      avgEnergy /= 32;
      const nowMs = performance.now();
      const shouldUpdateDyn = nowMs - lastFbqCheckMs > 60;
      if (shouldUpdateDyn) lastFbqCheckMs = nowMs;
      ISO_FREQS.forEach((_, idx) => {
        const strip = el(`faderStrip_${idx}`);
        const isHot = fbqEnabled && bandEnergies[idx] > avgEnergy + 9.0 && bandEnergies[idx] > -56;
        if (strip) strip.classList.toggle("fbq-hot", isHot);
        if (shouldUpdateDyn) {
          dynamicFbqOffsets[idx] = dynamicFbqOffsets[idx] * 0.75 + (isHot ? -2.2 : 0) * 0.25;
          if (audioCtx && engineRunning) applySingleBandDSP(idx);
        }
      });
      if (rtaEnabled) {
        const mode = RTA_MODES[rtaModeIndex];
        const barSlot = w / 32;
        const barWidth = barSlot * 0.68;
        const gapOffset = (barSlot - barWidth) / 2;
        if (mode === "curve") {
          const pts = ISO_FREQS.map((freq, idx) => ({
            x: freqToX(freq),
            y: h - 10 - clamp((bandEnergies[idx] + 86) / 76, 0, 1) * (h - 22),
          }));
          ctx.beginPath();
          pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
          ctx.strokeStyle = "#18e65a";
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else {
          for (let i = 0; i < 32; i++) {
            const norm = clamp((bandEnergies[i] + 86) / 76, 0, 1);
            const barH = norm * (h - 18);
            ctx.fillStyle = "#18e65a";
            ctx.fillRect(i * barSlot + gapOffset, h - 6 - barH, barWidth, barH);
          }
        }
      }
    }
  }

  function syncAllUI() {
    bands.forEach((_, idx) => syncSingleFaderUI(idx));
    selectBand(selectedBand);
    if (el("hpfVal")) el("hpfVal").textContent = `${Math.round(hpfFreq)} Hz`;
    if (el("lpfVal")) el("lpfVal").textContent = lpfFreq >= 1000 ? `${(lpfFreq / 1000).toFixed(1)} kHz` : `${Math.round(lpfFreq)} Hz`;
    updateKnobAngle("hpfCap", hpfFreq, 20, 400);
    updateKnobAngle("lpfCap", lpfFreq, 2000, 20000);
    syncSubAndMasterPeqUI();
    drawEqAndRta();
  }

  function loadCustomPresetsDropdown() {
    const sel = el("presetSelect");
    if (!sel) return;
    [...sel.options].forEach((opt) => { if (opt.value.startsWith("custom:")) opt.remove(); });
    Object.keys(getAllSavedPresets()).forEach((name) => {
      const opt = document.createElement("option");
      opt.value = `custom:${name}`;
      opt.textContent = `User: ${name}`;
      sel.appendChild(opt);
    });
  }

  function applyPreset(val) {
    dynamicFbqOffsets.fill(0);
    if (val && val.startsWith("custom:")) {
      const name = val.slice("custom:".length);
      const saved = getAllSavedPresets();
      const preset = saved[name];
      if (preset && Array.isArray(preset.bands)) {
        bands = preset.bands.map((b, i) => ({
          freq: ISO_FREQS[i],
          gain: Number(b.gain ?? 0),
          trimGain: Number(b.trimGain ?? 0),
          muted: Boolean(b.muted),
          q: clamp(Number(b.q ?? BAND_Q_DEFAULT), BAND_Q_MIN, BAND_Q_MAX),
        }));
        if (typeof preset.hpf === "number") hpfFreq = preset.hpf;
        if (typeof preset.lpf === "number") lpfFreq = preset.lpf;
        if (preset.sub && typeof preset.sub === "object") {
          subBoostOn = Boolean(preset.sub.on);
          subPhaseInverted = Boolean(preset.sub.phaseInv);
          if (typeof preset.sub.freq === "number") subFreq = preset.sub.freq;
          if (typeof preset.sub.boost === "number") subBoostDb = preset.sub.boost;
          if (typeof preset.sub.lpf === "number") subLpfFreq = preset.sub.lpf;
          if (typeof preset.sub.punch === "number") subPunchDb = preset.sub.punch;
        }
        if (Array.isArray(preset.masterPeq) && preset.masterPeq.length === 4) {
          masterPeqBands = JSON.parse(JSON.stringify(preset.masterPeq));
        }
      }
    } else if (val === "flat") {
      bands = createDefaultBands(); hpfFreq = 20; lpfFreq = 20000; subBoostDb = 0; subPunchDb = 0;
      masterPeqBands = createDefaultMasterPeq().map((b) => ({ ...b, gain: 0 }));
    } else if (val === "vocal") {
      bands = createDefaultBands(); hpfFreq = 90; lpfFreq = 18000; bands[25].gain = 3.5;
    } else if (val === "foh") {
      bands = createDefaultBands(); hpfFreq = 35; lpfFreq = 19000; subBoostDb = 5.5;
    } else if (val === "bass") {
      bands = createDefaultBands(); hpfFreq = 25; lpfFreq = 16000; subBoostDb = 8.5;
    } else if (val === "feedback") {
      bands = createDefaultBands(); hpfFreq = 80; lpfFreq = 16000; [11, 16, 19, 23, 26].forEach((i) => { bands[i].gain = -5.5; bands[i].q = 8.5; });
    }
    syncAllUI();
    applyAllFiltersToDSP();
  }

  function bindControls() {
    if (el("logoLedModeBtn")) {
      el("logoLedModeBtn").onclick = (e) => {
        e.stopPropagation();
        logoLedMode = (logoLedMode + 1) % LOGO_LED_MODES.length;
        e.currentTarget.textContent = LOGO_LED_MODES[logoLedMode];
      };
    }
    if (el("rtaModeBtn")) {
      el("rtaModeBtn").onclick = (e) => {
        e.stopPropagation();
        rtaModeIndex = (rtaModeIndex + 1) % RTA_MODES.length;
        e.currentTarget.textContent = RTA_LABELS[rtaModeIndex];
        drawEqAndRta();
      };
    }
    bindEnginePowerButton();
    if (el("androidLoopbackBtn")) {
      const lbBtn = el("androidLoopbackBtn");
      lbBtn.style.display = "";
      lbBtn.disabled = false;
      lbBtn.onclick = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          await ensureAudioEngine();
          const bridged = await ensureNativeLoopbackBridge();
          if (!bridged) {
            updateAutoPhoneStatus("Plugin BintoroAudioCapture belum terdeteksi di WebView");
            return;
          }
          if (lbBtn.dataset.loopbackActive === "1") {
            await stopNativeLoopbackSafe();
            lbBtn.dataset.loopbackActive = "0";
            lbBtn.classList.remove("active-green");
            updateAutoPhoneStatus("Loopback dihentikan");
            return;
          }
          await bindAutoPhoneAudio(true);
          lbBtn.dataset.loopbackActive = "1";
          lbBtn.classList.add("active-green");
        } catch (err) {
          lbBtn.dataset.loopbackActive = "0";
          lbBtn.classList.remove("active-green");
          updateAutoPhoneStatus("Loopback gagal: " + (err?.message || err));
        }
      };
    }
    if (el("testToneBtn")) {
      el("testToneBtn").onclick = async (e) => {
        await ensureAudioEngine();
        if (!testRunning) {
          testOsc = audioCtx.createOscillator();
          testGain = audioCtx.createGain();
          testOsc.type = "sine";
          testOsc.frequency.value = 1000;
          testGain.gain.value = 0.08;
          testOsc.connect(testGain);
          testGain.connect(preGainNode);
          testOsc.start();
          testRunning = true;
          e.currentTarget.classList.add("active-amber");
        } else {
          try { testOsc?.stop(); testOsc?.disconnect(); testGain?.disconnect(); } catch (_) {}
          testOsc = null;
          testGain = null;
          testRunning = false;
          e.currentTarget.classList.remove("active-amber");
        }
      };
    }
    if (el("outChannelMode")) el("outChannelMode").onchange = () => applyOutputChannelMode();
    if (el("finalMasterMuteBtn")) el("finalMasterMuteBtn").onclick = (e) => { finalMasterMuted = !finalMasterMuted; e.currentTarget.classList.toggle("active-red", finalMasterMuted); syncFinalMasterLabel(); updateFinalMasterDsp(); };
    if (el("subBoostBypassBtn")) el("subBoostBypassBtn").onclick = (e) => { subBoostOn = !subBoostOn; e.currentTarget.classList.toggle("active-amber", subBoostOn); applyAllFiltersToDSP(); };
    if (el("subPhaseInvBtn")) el("subPhaseInvBtn").onclick = (e) => { subPhaseInverted = !subPhaseInverted; e.currentTarget.classList.toggle("active-red", subPhaseInverted); applyAllFiltersToDSP(); };
    if (el("masterPeqBypassBtn")) el("masterPeqBypassBtn").onclick = (e) => { masterPeqOn = !masterPeqOn; e.currentTarget.classList.toggle("active-amber", masterPeqOn); applyAllFiltersToDSP(); };
    if (el("masterPeqFlatBtn")) el("masterPeqFlatBtn").onclick = () => { masterPeqBands.forEach((b) => (b.gain = 0)); syncSubAndMasterPeqUI(); applyAllFiltersToDSP(); };
    if (el("gateBypassBtn")) el("gateBypassBtn").onclick = (e) => { gateEnabled = !gateEnabled; e.currentTarget.classList.toggle("active-green", gateEnabled); };
    if (el("compBypassBtn")) el("compBypassBtn").onclick = (e) => { compEnabled = !compEnabled; e.currentTarget.classList.toggle("active-amber", compEnabled); applyAllFiltersToDSP(); };
    if (el("limiterBtn")) el("limiterBtn").onclick = (e) => { limiterEnabled = !limiterEnabled; e.currentTarget.classList.toggle("active-amber", limiterEnabled); applyAllFiltersToDSP(); };
    if (el("phaseBtn")) el("phaseBtn").onclick = (e) => { phaseInverted = !phaseInverted; e.currentTarget.classList.toggle("active-amber", phaseInverted); applyAllFiltersToDSP(); };
    if (el("fbqBtn")) el("fbqBtn").onclick = (e) => { fbqEnabled = !fbqEnabled; e.currentTarget.classList.toggle("active-red", fbqEnabled); if (!fbqEnabled) dynamicFbqOffsets.fill(0); applyAllFiltersToDSP(); };
    if (el("rangeBtn")) el("rangeBtn").onclick = (e) => { eqRange = eqRange === 12 ? 6 : 12; e.currentTarget.classList.toggle("active-amber", eqRange === 6); bands.forEach((b) => (b.gain = clamp(b.gain, -eqRange, eqRange))); syncAllUI(); applyAllFiltersToDSP(); };
    if (el("rtaBtn")) el("rtaBtn").onclick = (e) => { rtaEnabled = !rtaEnabled; e.currentTarget.classList.toggle("active-green", rtaEnabled); };
    if (el("peakHoldBtn")) el("peakHoldBtn").onclick = (e) => { peakHoldEnabled = !peakHoldEnabled; e.currentTarget.classList.toggle("active-green", peakHoldEnabled); if (!peakHoldEnabled) peakHoldBins.fill(-100); };
    if (el("abBtn")) {
      el("abBtn").onclick = (e) => {
        dynamicFbqOffsets.fill(0);
        if (activeSlot === "A") { slotABands = JSON.parse(JSON.stringify(bands)); bands = JSON.parse(JSON.stringify(slotBBands)); activeSlot = "B"; }
        else { slotBBands = JSON.parse(JSON.stringify(bands)); bands = JSON.parse(JSON.stringify(slotABands)); activeSlot = "A"; }
        e.currentTarget.classList.toggle("active-amber", activeSlot === "B");
        syncAllUI();
        applyAllFiltersToDSP();
      };
    }
    if (el("globalBypassBtn")) el("globalBypassBtn").onclick = (e) => { eqBypassed = !eqBypassed; e.currentTarget.classList.toggle("active-amber", !eqBypassed); applyAllFiltersToDSP(); };
    if (el("resetEqBtn")) el("resetEqBtn").onclick = () => { dynamicFbqOffsets.fill(0); bands = createDefaultBands(); syncAllUI(); applyAllFiltersToDSP(); };
    if (el("presetSelect")) el("presetSelect").onchange = (e) => applyPreset(e.target.value);
    if (el("savePresetBtn")) {
      el("savePresetBtn").onclick = () => {
        const nameInput = el("customPresetName");
        const name = nameInput ? nameInput.value.trim() : "";
        if (!name) return;
        const saved = getAllSavedPresets();
        saved[name] = {
          bands: JSON.parse(JSON.stringify(bands)),
          hpf: hpfFreq,
          lpf: lpfFreq,
          sub: { on: subBoostOn, phaseInv: subPhaseInverted, freq: subFreq, boost: subBoostDb, lpf: subLpfFreq, punch: subPunchDb },
          masterPeq: JSON.parse(JSON.stringify(masterPeqBands)),
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
        if (nameInput) nameInput.value = "";
        loadCustomPresetsDropdown();
        if (el("presetSelect")) el("presetSelect").value = `custom:${name}`;
      };
    }
  }

  navigator.mediaDevices?.addEventListener("devicechange", () => {
    bindAutoPhoneAudio(false);
  });

  function initApp() {
    installAndroidNoMicGuard();
    buildLedMeters();
    build32FaderUI();
    initAllKnobs();
    loadCustomPresetsDropdown();
    bindControls();
    selectBand(15);
    drawEqAndRta();
    bindAutoPhoneAudio(false);
    if (!meterLoopStarted) {
      meterLoopStarted = true;
      requestAnimationFrame(processMeterAndGate);
    }

    let autoWakeArmed = true;
    const autoOnce = async () => {
      if (!autoWakeArmed) return;
      autoWakeArmed = false;
      window.removeEventListener("pointerdown", autoOnce);
      window.removeEventListener("touchstart", autoOnce);
      try {
        await ensureAudioEngine();
        await ensureNativeLoopbackBridge();
      } catch (_) {}
    };
    window.addEventListener("pointerdown", autoOnce, { passive: true });
    window.addEventListener("touchstart", autoOnce, { passive: true });
  }

  async function startAutoLoopbackSilent() {
    await ensureAudioEngine();
    const bridged = await ensureNativeLoopbackBridge();
    if (bridged) {
      await bindAutoPhoneAudio(true);
    } else {
      updateAutoPhoneStatus("Plugin BintoroAudioCapture belum terdeteksi");
    }
  }

  window.addEventListener("bintoro:racks-mounted", () => {
    buildLedMeters();
    build32FaderUI();
    initAllKnobs();
    loadCustomPresetsDropdown();
    bindControls();
    selectBand(selectedBand);
    syncAllUI();
  });

  window.addEventListener("bintoro:logo-led-mode", (ev) => {
    if (typeof ev?.detail?.modeIndex === "number") {
      logoLedMode = ev.detail.modeIndex % LOGO_LED_MODES.length;
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }

  const HARDWIRED_INPUT_MODE = "auto-phone";
  const HARDWIRED_CHANNEL_MODE = "stereo";

  function lockHardwiredRoutingState() {
    const setVal = (id, val) => {
      const node = el(id);
      if (!node) return;
      if (node.value !== val) node.value = val;
      if (node.tagName === "BUTTON" || node.tagName === "SELECT") {
        node.setAttribute("tabindex", "-1");
        node.setAttribute("aria-hidden", "true");
      }
    };
    setVal("inputSelect", HARDWIRED_INPUT_MODE);
    setVal("inputModeSelect", HARDWIRED_CHANNEL_MODE);
    setVal("outputSelect", "default");
    setVal("outChannelMode", "stereo");
  }

  function resetNativeLoopbackBuffer(reason = "") {
    nativeWriteIdx = 0;
    nativeReadIdx = 0;
    try { nativePcmWorkletNode?.port.postMessage({ type: "reset" }); } catch (_) {}
    if (reason) updateAutoPhoneStatus(reason);
  }

  // --- Native Loopback PCM Bridge & Background Keep-Alive ---
  function decodeBase64Pcm16Stereo(pcmBase64) {
    const bin = atob(pcmBase64);
    const byteLen = bin.length;
    if (byteLen < 4) return null;
    const frameCount = byteLen >> 2;
    const l = new Float32Array(frameCount);
    const r = new Float32Array(frameCount);
    const bytes = new Uint8Array(byteLen);
    for (let i = 0; i < byteLen; i++) bytes[i] = bin.charCodeAt(i);
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < frameCount; i++) {
      const off = i * 4;
      l[i] = view.getInt16(off, true) / 32768;
      r[i] = view.getInt16(off + 2, true) / 32768;
    }
    return { l, r };
  }

  function pushNativePcm16Base64(pcmBase64) {
    if (!pcmBase64) return;
    const decoded = decodeBase64Pcm16Stereo(pcmBase64);
    if (!decoded) return;
    const { l, r } = decoded;

    if (nativePcmWorkletNode) {
      nativePcmWorkletNode.port.postMessage({ type: "pcm", l, r }, [l.buffer, r.buffer]);
      return;
    }

    for (let i = 0; i < l.length; i++) {
      const next = (nativeWriteIdx + 1) % NATIVE_RING_CAP;
      if (next === nativeReadIdx) {
        nativeReadIdx = (nativeReadIdx + 1) % NATIVE_RING_CAP;
      }
      nativeRingL[nativeWriteIdx] = l[i];
      nativeRingR[nativeWriteIdx] = r[i];
      nativeWriteIdx = next;
    }
  }

  async function ensureNativeWorklet(targetInput) {
    if (nativePcmWorkletNode || !audioCtx?.audioWorklet) return false;
    if (!nativeWorkletReady) {
      const code = `
        class BintoroLoopbackProcessor extends AudioWorkletProcessor {
          constructor() {
            super();
            this.cap = 96000;
            this.l = new Float32Array(this.cap);
            this.r = new Float32Array(this.cap);
            this.w = 0;
            this.readPos = 0;
            this.avail = 0;
            this.primed = false;
            this.port.onmessage = (e) => {
              const d = e.data;
              if (!d) return;
              if (d.type === "reset") {
                this.w = 0; this.readPos = 0; this.avail = 0; this.primed = false;
                return;
              }
              if (d.type === "pcm" && d.l && d.r) {
                const len = Math.min(d.l.length, d.r.length);
                for (let i = 0; i < len; i++) {
                  this.l[this.w] = d.l[i];
                  this.r[this.w] = d.r[i];
                  this.w = (this.w + 1) % this.cap;
                  if (this.avail < this.cap) {
                    this.avail++;
                  } else {
                    this.readPos = (this.readPos + 1) % this.cap;
                  }
                }
              }
            };
          }
          process(inputs, outputs) {
            const out = outputs[0];
            if (!out || out.length < 2) return true;
            const outL = out[0];
            const outR = out[1];
            const prebuffer = 3600;
            if (!this.primed && this.avail < prebuffer) {
              outL.fill(0); outR.fill(0);
              return true;
            }
            this.primed = true;
            for (let i = 0; i < outL.length; i++) {
              if (this.avail > 0) {
                outL[i] = this.l[this.readPos];
                outR[i] = this.r[this.readPos];
                this.readPos = (this.readPos + 1) % this.cap;
                this.avail--;
              } else {
                outL[i] = 0; outR[i] = 0;
              }
            }
            return true;
          }
        }
        registerProcessor("bintoro-loopback-processor", BintoroLoopbackProcessor);
      `;
      const blob = new Blob([code], { type: "application/javascript" });
      const url = URL.createObjectURL(blob);
      try {
        await audioCtx.audioWorklet.addModule(url);
        nativeWorkletReady = true;
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    const node = new AudioWorkletNode(audioCtx, "bintoro-loopback-processor", {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [2],
    });
    node.connect(targetInput);
    nativePcmWorkletNode = node;
    return true;
  }

  async function ensureNativeLoopbackBridge() {
    const plugin = window.Capacitor?.Plugins?.BintoroAudioCapture;
    if (!plugin) return false;

    await ensureAudioEngine();
    const targetInput = preGainNode || micSumNode;
    if (!targetInput || !audioCtx) return false;

    if (!nativePcmWorkletNode && !nativePcmScriptNode) {
      let workletOk = false;
      try {
        workletOk = await ensureNativeWorklet(targetInput);
      } catch (_) {
        workletOk = false;
      }
      if (!workletOk) {
        const node = audioCtx.createScriptProcessor(2048, 0, 2);
        node.onaudioprocess = (ev) => {
          const outL = ev.outputBuffer.getChannelData(0);
          const outR = ev.outputBuffer.getChannelData(1);
          for (let i = 0; i < outL.length; i++) {
            if (nativeReadIdx !== nativeWriteIdx) {
              outL[i] = nativeRingL[nativeReadIdx];
              outR[i] = nativeRingR[nativeReadIdx];
              nativeReadIdx = (nativeReadIdx + 1) % NATIVE_RING_CAP;
            } else {
              outL[i] = 0;
              outR[i] = 0;
            }
          }
        };
        node.connect(targetInput);
        nativePcmScriptNode = node;
      }
    }

    if (nativeListeners.length === 0 && typeof plugin.addListener === "function") {
      nativeListeners.push(
        await plugin.addListener("pcmChunk", (payload) => {
          if (payload && payload.pcmBase64) {
            nativeChunkCount++;
            nativeByteCount += payload.pcmBase64.length;
            lastNativeChunkAt = performance.now();
            pushNativePcm16Base64(payload.pcmBase64);
            if (nativeChunkCount === 1 || nativeChunkCount % 50 === 0) {
              updateLoopbackDiagStatus("Native Loopback Aktif");
            }
          }
        })
      );
      nativeListeners.push(
        await plugin.addListener("captureStarted", () => {
          nativeChunkCount = 0;
          nativeByteCount = 0;
          lastNativeChunkAt = 0;
          updateAutoPhoneStatus("Native Loopback Aktif (Mic OFF • Auto Out)");
        })
      );
      nativeListeners.push(
        await plugin.addListener("captureStopped", (payload) => {
          nativeWriteIdx = 0;
          nativeReadIdx = 0;
          nativePcmWorkletNode?.port.postMessage({ type: "reset" });
          updateLoopbackDiagStatus(`Loopback berhenti (${payload?.reason || "stopped"})`);
        })
      );
      nativeListeners.push(
        await plugin.addListener("captureError", (payload) => {
          updateLoopbackDiagStatus(`Loopback error: ${payload?.reason || "unknown"}`);
        })
      );
    }
    nativeBridgeReady = true;
    return true;
  }

  let hardwiredWindowListenersBound = false;

  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState === "visible") {
      lockHardwiredRoutingState();
      if (audioCtx && engineRunning && audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch (_) {}
      }
      await ensureNativeLoopbackBridge().catch(() => {});
    }
  });

  if (!hardwiredWindowListenersBound) {
    hardwiredWindowListenersBound = true;

    window.addEventListener("bintoro:native-pcm", (ev) => {
      const base64 = ev?.detail?.pcmBase64 || ev?.detail?.data;
      if (!base64) return;
      if (audioCtx && audioCtx.state !== "running") {
        audioCtx.resume().catch(() => {});
      }
      pushNativePcm16Base64(base64);
    });

    window.addEventListener("bintoro:capture-stopped", (ev) => {
      resetNativeLoopbackBuffer(`Loopback berhenti (${ev?.detail?.reason || "stopped"})`);
    });

    window.addEventListener("bintoro:capture-error", (ev) => {
      resetNativeLoopbackBuffer(`Loopback error: ${ev?.detail?.reason || "unknown"}`);
    });
  }
})();
```[cite: 1, 4, 6, 8]
