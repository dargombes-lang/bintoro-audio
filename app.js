let audioCtx = null;
let mediaStream = null;
let sourceNode = null;
let preGainNode = null;
let phaseGainNode = null;
let gateGainNode = null;
let compNode = null;
let compMakeupNode = null;
let hpfNode = null;
let lpfNode = null;
let eqFilterNodes = [];
let limiterNode = null;
let masterGainNode = null;
let outSplitterNode = null;
let outMergerNode = null;
let outLeftGain = null;
let outRightGain = null;
let inAnalyser = null;
let outAnalyser = null;
let destAudioEl = null;

let isRunning = false;
let eqBypassed = false;
let gateEnabled = true;
let compEnabled = true;
let fbqEnabled = true;
let phaseInverted = false;
let limiterEnabled = true;
let rtaEnabled = true;
let peakHoldEnabled = false;
let faderRangeDb = 12;
let selectedBand = 15;

let preGainDb = 0;
let masterGainDb = 0;
let hpfFreq = 20;
let lpfFreq = 20000;

// Parameter Noise Gate & Compressor
let gateThreshDb = -50;
let gateAttackMs = 5;
let gateReleaseMs = 120;
let gateOpenState = false;

let compThreshDb = -18;
let compRatio = 4.0;
let compAttackMs = 10;
let compMakeupDb = 0;

let activeSlot = "A";
let slotBState = null;
let peakBins = null;

const STORAGE_KEY = "bintoro_cawet_audio_32_presets_v1";

const ISO_32_FREQS = [
  16, 20, 25, 31.5, 40, 50, 63, 80,
  100, 125, 160, 200, 250, 315, 400, 500,
  630, 800, 1000, 1250, 1600, 2000, 2500, 3150,
  4000, 5000, 6300, 8000, 10000, 12500, 16000, 20000
];

const VIRTUAL_INPUT_PRESETS = [
  { id: "virtual-in-1-2", label: "VIRTUAL REC 1/2 (Studio 4 PRO OTG)", patterns: ["virtual rec 1/2", "virtual rec 1-2", "rec 1/2"] },
  { id: "virtual-in-3-4", label: "VIRTUAL REC 3/4 (Studio 4 PRO OTG)", patterns: ["virtual rec 3/4", "virtual rec 3-4", "rec 3/4"] },
  { id: "virtual-in-5-6", label: "VIRTUAL REC 5/6 (Studio 4 PRO OTG)", patterns: ["virtual rec 5/6", "virtual rec 5-6", "rec 5/6"] },
  { id: "virtual-in-7-8", label: "VIRTUAL REC 7/8 (Studio 4 PRO OTG)", patterns: ["virtual rec 7/8", "virtual rec 7-8", "rec 7/8"] },
  { id: "virtual-in-9-10", label: "VIRTUAL REC 9/10 (Studio 4 PRO OTG)", patterns: ["virtual rec 9/10", "virtual rec 9-10", "rec 9/10"] },
  { id: "virtual-in-11-12", label: "VIRTUAL REC 11/12 (Studio 4 PRO OTG)", patterns: ["virtual rec 11/12", "virtual rec 11-12", "rec 11/12"] },
  { id: "analog-in-1-2", label: "Analog In 1/2 (Studio 4 PRO OTG)", patterns: ["analog in 1/2", "analog in 1-2"] },
  { id: "analog-in-3-4", label: "Analog In 3/4 (Studio 4 PRO OTG)", patterns: ["analog in 3/4", "analog in 3-4"] }
];

const VIRTUAL_OUTPUT_PRESETS = [
  { id: "playback-1-2", label: "PLAYBACK 1/2 (Studio 4 PRO OTG)", patterns: ["playback 1/2", "playback 1-2"], pairStart: 0 },
  { id: "playback-3-4", label: "PLAYBACK 3/4 (Studio 4 PRO OTG)", patterns: ["playback 3/4", "playback 3-4"], pairStart: 2 },
  { id: "playback-5-6", label: "PLAYBACK 5/6 (Studio 4 PRO OTG)", patterns: ["playback 5/6", "playback 5-6"], pairStart: 4 },
  { id: "playback-7-8", label: "PLAYBACK 7/8 (Studio 4 PRO OTG)", patterns: ["playback 7/8", "playback 7-8"], pairStart: 6 },
  { id: "playback-9-10", label: "PLAYBACK 9/10 (Studio 4 PRO OTG)", patterns: ["playback 9/10", "playback 9-10"], pairStart: 8 },
  { id: "playback-11-12", label: "PLAYBACK 11/12 (Studio 4 PRO OTG)", patterns: ["playback 11/12", "playback 11-12"], pairStart: 10 },
  { id: "analog-out-1-2", label: "Analog Out 1/2 (Studio 4 PRO OTG)", patterns: ["analog out 1/2", "analog out 1-2"], pairStart: 0 },
  { id: "analog-out-3-4", label: "Analog Out 3/4 (Studio 4 PRO OTG)", patterns: ["analog out 3/4", "analog out 3-4"], pairStart: 2 }
];

let detectedAudioInputs = [];
let detectedAudioOutputs = [];
let activeOutChannelCount = 2;
let activeOutPairStart = 0;

const formatFreqLabel = (f) => {
  if (f >= 10000) return `${Math.round(f / 1000)}k`;
  if (f >= 1000) return `${(f / 1000).toFixed(f % 1000 === 0 ? 0 : 2).replace(/\.?0+$/, "")}k`;
  return `${f}`;
};

const createFlat32Bands = () =>
  ISO_32_FREQS.map((baseFreq) => ({
    baseFreq,
    freq: baseFreq,
    gain: 0,
    q: 4.32,
    finePct: 0
  }));

let bands = createFlat32Bands();
slotBState = { bands: createFlat32Bands(), hpf: 20, lpf: 20000 };

const factoryPresets = {
  flat: () => createFlat32Bands(),
  vocal: () => {
    const b = createFlat32Bands();
    const gains = [
      -12, -12, -10, -8, -6, -4, -2, -1,
      -1.5, -2, -2.5, -3, -2.5, -1.5, 0, 0.5,
      1, 1.5, 2, 2.5, 3, 3.5, 4, 3.5,
      3, 2.5, 2, 2.5, 3, 2, 1, 0
    ];
    b.forEach((item, i) => (item.gain = gains[i]));
    return b;
  },
  foh: () => {
    const b = createFlat32Bands();
    const gains = [
      -12, -6, 0, 2.5, 4, 4.5, 3.5, 2,
      0.5, -1, -2, -2.5, -2, -1, 0, 0.5,
      1, 1, 1.5, 2, 2.5, 2.5, 2, 1.5,
      2, 2.5, 3, 3.5, 4, 3, 1.5, 0
    ];
    b.forEach((item, i) => (item.gain = gains[i]));
    return b;
  },
  bass: () => {
    const b = createFlat32Bands();
    const gains = [
      -6, 1, 4, 6.5, 7, 6, 4.5, 3,
      1.5, 0, -1.5, -2.5, -2, -1, 0, 0,
      0.5, 0.5, 1, 1.5, 2, 2.5, 2, 1.5,
      1.5, 2, 2.5, 2, 1.5, 1, 0, 0
    ];
    b.forEach((item, i) => (item.gain = gains[i]));
    return b;
  },
  feedback: () => {
    const b = createFlat32Bands();
    const gains = [
      -12, -12, -12, -10, -8, -6, -4, -2,
      -1, -1.5, -2, -3, -4.5, -3, -1.5, 0,
      0, -2, -5.5, -2, 0, 1, -4, -6,
      -2, 1, -5, -2, 0, -1, -3, -6
    ];
    b.forEach((item, i) => (item.gain = gains[i]));
    return b;
  }
};

const dbToGain = (db) => Math.pow(10, db / 20);
const el = (id) => document.getElementById(id);

function buildLedMeters() {
  ["inLedSegments", "outLedSegments"].forEach((containerId) => {
    const box = el(containerId);
    if (!box) return;
    box.innerHTML = "";
    for (let i = 0; i < 24; i++) {
      const seg = document.createElement("div");
      seg.className = "led-seg";
      seg.id = `${containerId}-${i}`;
      box.appendChild(seg);
    }
  });
}

function updateLedMeterStrip(containerId, dbValue) {
  const activeCount = Math.max(0, Math.min(24, Math.round(((dbValue + 54) / 54) * 24)));
  for (let i = 0; i < 24; i++) {
    const seg = el(`${containerId}-${i}`);
    if (!seg) continue;
    seg.className = "led-seg";
    if (i < activeCount) {
      if (i >= 21) seg.classList.add("on-red");
      else if (i >= 16) seg.classList.add("on-yellow");
      else seg.classList.add("on-green");
    }
  }
}

function setupRotaryKnob({ dialId, capId, min, max, initial, step, onChange }) {
  const dial = el(dialId);
  const cap = el(capId);
  if (!dial || !cap) return { setValue: () => {} };

  let value = initial;
  let startY = 0;
  let startVal = initial;
  let dragging = false;

  const updateRotation = (v) => {
    value = Math.max(min, Math.min(max, v));
    const ratio = (value - min) / (max - min);
    const angle = -135 + ratio * 270;
    cap.style.transform = `rotate(${angle}deg)`;
  };

  updateRotation(initial);

  const onStart = (clientY) => {
    dragging = true;
    startY = clientY;
    startVal = value;
  };

  const onMove = (clientY) => {
    if (!dragging) return;
    const delta = startY - clientY;
    const range = max - min;
    const raw = startVal + (delta / 130) * range;
    const snapped = Math.round(raw / step) * step;
    updateRotation(snapped);
    onChange(value);
  };

  const onEnd = () => { dragging = false; };

  dial.addEventListener("mousedown", (e) => { e.preventDefault(); onStart(e.clientY); });
  window.addEventListener("mousemove", (e) => onMove(e.clientY));
  window.addEventListener("mouseup", onEnd);

  dial.addEventListener("touchstart", (e) => { e.preventDefault(); onStart(e.touches[0].clientY); }, { passive: false });
  dial.addEventListener("touchmove", (e) => { e.preventDefault(); onMove(e.touches[0].clientY); }, { passive: false });
  window.addEventListener("touchend", onEnd);

  dial.addEventListener("dblclick", () => {
    updateRotation(initial);
    onChange(value);
  });

  return { setValue: (v) => updateRotation(v) };
}

function build32FaderUI() {
  const grid = el("eq32Grid");
  if (!grid) return;
  grid.innerHTML = "";

  bands.forEach((b, idx) => {
    const strip = document.createElement("div");
    strip.className = `fader-strip ${idx === selectedBand ? "selected" : ""}`;
    strip.id = `fstrip-${idx}`;

    const gainLbl = document.createElement("div");
    gainLbl.className = "gain-readout-mini";
    gainLbl.id = `fdb-${idx}`;
    gainLbl.textContent = "0.0";

    const trackBox = document.createElement("div");
    trackBox.className = "fader-track-box";

    const slider = document.createElement("input");
    slider.type = "range";
    slider.className = "hw-fader";
    slider.id = `fslider-${idx}`;
    slider.min = -faderRangeDb;
    slider.max = faderRangeDb;
    slider.step = 0.1;
    slider.value = b.gain;

    slider.oninput = (e) => {
      e.stopPropagation();
      selectBand(idx);
      bands[idx].gain = parseFloat(e.target.value);
      updateSingleFaderDisplay(idx);
      applyAllFiltersToDSP();
      if (!isRunning) drawEqAndRta();
    };

    trackBox.appendChild(slider);

    const freqPlate = document.createElement("div");
    freqPlate.className = "freq-plate";
    freqPlate.textContent = formatFreqLabel(b.baseFreq);

    strip.appendChild(gainLbl);
    strip.appendChild(trackBox);
    strip.appendChild(freqPlate);

    strip.onclick = () => selectBand(idx);
    grid.appendChild(strip);
  });
}

function updateSingleFaderDisplay(idx) {
  const b = bands[idx];
  const dbEl = el(`fdb-${idx}`);
  const slEl = el(`fslider-${idx}`);
  if (dbEl) dbEl.textContent = b.gain === 0 ? "0.0" : `${b.gain > 0 ? "+" : ""}${b.gain.toFixed(1)}`;
  if (slEl) {
    slEl.min = -faderRangeDb;
    slEl.max = faderRangeDb;
    slEl.value = Math.max(-faderRangeDb, Math.min(faderRangeDb, b.gain));
  }
}

let qKnobCtrl = null;
let fineKnobCtrl = null;
let hpfKnobCtrl = null;
let lpfKnobCtrl = null;

function selectBand(idx) {
  selectedBand = idx;
  document.querySelectorAll(".fader-strip").forEach((s, i) => {
    s.classList.toggle("selected", i === idx);
  });
  const b = bands[idx];
  el("selBandIdx").textContent = idx + 1;
  el("selBandInfo").textContent = `${Math.round(b.freq)} Hz`;
  el("qVal").textContent = b.q.toFixed(2);
  el("fineVal").textContent = `${b.finePct > 0 ? "+" : ""}${b.finePct.toFixed(1)}%`;
  qKnobCtrl?.setValue(b.q);
  fineKnobCtrl?.setValue(b.finePct);
}

function matchPresetDevice(deviceList, patterns) {
  return deviceList.find((d) => {
    const lbl = d.label.toLowerCase();
    return !lbl.startsWith("default") && patterns.some((p) => lbl.includes(p));
  });
}

// Scan perangkat input & output fisik/virtual (jalur 1/2 s/d 11/12)
async function refreshAudioDevices() {
  const inputSel = el("inputSelect");
  const outputSel = el("outputSelect");
  const prevIn = inputSel.value;
  const prevOut = outputSel.value;

  try {
    const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    tempStream.getTracks().forEach((t) => t.stop());

    const devices = await navigator.mediaDevices.enumerateDevices();
    detectedAudioInputs = devices.filter((d) => d.kind === "audioinput");
    detectedAudioOutputs = devices.filter((d) => d.kind === "audiooutput");

    // Input Routing: Browser Tab + perangkat terdeteksi + jalur 1/2 s/d 11/12
    inputSel.innerHTML = `<option value="browser-audio">Browser Tab / System Audio (Loopback)</option>`;
    detectedAudioInputs.forEach((dev, idx) => {
      const opt = document.createElement("option");
      opt.value = dev.deviceId;
      opt.textContent = dev.label || `Audio Input ${idx + 1}`;
      inputSel.appendChild(opt);
    });
    VIRTUAL_INPUT_PRESETS.forEach((preset) => {
      if (!matchPresetDevice(detectedAudioInputs, preset.patterns)) {
        const opt = document.createElement("option");
        opt.value = preset.id;
        opt.textContent = preset.label;
        inputSel.appendChild(opt);
      }
    });

    // Output Routing: perangkat terdeteksi + PLAYBACK 1/2 s/d 11/12
    outputSel.innerHTML = "";
    detectedAudioOutputs.forEach((dev, idx) => {
      const opt = document.createElement("option");
      opt.value = dev.deviceId;
      opt.textContent = dev.label || `Audio Output ${idx + 1}`;
      outputSel.appendChild(opt);
    });
    VIRTUAL_OUTPUT_PRESETS.forEach((preset) => {
      if (!matchPresetDevice(detectedAudioOutputs, preset.patterns)) {
        const opt = document.createElement("option");
        opt.value = preset.id;
        opt.textContent = preset.label;
        outputSel.appendChild(opt);
      }
    });

    if (prevIn && Array.from(inputSel.options).some((o) => o.value === prevIn)) inputSel.value = prevIn;
    if (prevOut && Array.from(outputSel.options).some((o) => o.value === prevOut)) outputSel.value = prevOut;

    el("routingStatus").textContent = `I/O READY — ${detectedAudioInputs.length} Input & ${detectedAudioOutputs.length} Output (Jalur 1/2 – 11/12)`;
  } catch (err) {
    el("routingStatus").textContent = "MODE STANDAR — Jalur Input & Output 1/2 – 11/12 Siap";
  }
}

function resolveRealDeviceId(selectedVal, deviceList, presetList) {
  if (!selectedVal || selectedVal === "default" || selectedVal === "browser-audio") return "";
  const preset = presetList.find((p) => p.id === selectedVal);
  if (preset) {
    const matched = matchPresetDevice(deviceList, preset.patterns);
    return matched ? matched.deviceId : "";
  }
  return selectedVal;
}

// Resolusi target output routing (1/2 s/d 11/12) ke external device
function resolveOutputRoutingTarget(selectedVal) {
  if (!selectedVal || selectedVal === "default") {
    return { sinkId: "", pairStart: 0, isExplicitExternal: false };
  }

  const preset = VIRTUAL_OUTPUT_PRESETS.find((p) => p.id === selectedVal);
  if (preset) {
    const exactEndpoint = matchPresetDevice(detectedAudioOutputs, preset.patterns);
    if (exactEndpoint) {
      return { sinkId: exactEndpoint.deviceId, pairStart: 0, isExplicitExternal: true };
    }

    const externalParent = detectedAudioOutputs.find((d) => {
      const lbl = d.label.toLowerCase();
      return !lbl.startsWith("default") && (
        lbl.includes("studio 4 pro") ||
        lbl.includes("midiplus") ||
        lbl.includes("otg") ||
        lbl.includes("usb audio")
      );
    });

    return {
      sinkId: externalParent ? externalParent.deviceId : "",
      pairStart: preset.pairStart,
      isExplicitExternal: Boolean(externalParent)
    };
  }

  return { sinkId: selectedVal, pairStart: 0, isExplicitExternal: true };
}

// Ambil aliran audio dari Browser Tab atau perangkat Input (jalur 1/2 s/d 11/12)
async function getSelectedInputStream() {
  const rawDeviceId = el("inputSelect").value;
  const isStereo = el("channelMode").value === "stereo";

  if (rawDeviceId === "browser-audio") {
    if (!navigator.mediaDevices.getDisplayMedia) {
      throw new Error("Browser ini tidak mendukung penangkapan audio tab.");
    }
    const displayStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 2
      }
    });

    const audioTracks = displayStream.getAudioTracks();
    if (audioTracks.length === 0) {
      displayStream.getTracks().forEach((t) => t.stop());
      throw new Error("Centang 'Share tab audio' / 'Share system audio' saat memilih tab!");
    }

    displayStream.getVideoTracks().forEach((vt) => vt.stop());

    audioTracks[0].onended = () => {
      if (isRunning) stopAudioEngine();
    };

    return new MediaStream(audioTracks);
  }

  const realId = resolveRealDeviceId(rawDeviceId, detectedAudioInputs, VIRTUAL_INPUT_PRESETS);

  return await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: realId ? { exact: realId } : undefined,
      channelCount: isStereo ? 2 : 1,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      latency: 0.01
    }
  });
}

// Mapping Stereo L/R ke kanal fisik 1-2 sampai 11-12 pada external device
function applyOutputChannelRouting() {
  if (!outLeftGain || !outRightGain || !outSplitterNode || !outMergerNode || !audioCtx) return;
  const mode = el("outChannelMode")?.value || "stereo";
  const now = audioCtx.currentTime;

  const chL = activeOutPairStart < activeOutChannelCount ? activeOutPairStart : 0;
  const chR = activeOutPairStart + 1 < activeOutChannelCount ? activeOutPairStart + 1 : Math.min(1, activeOutChannelCount - 1);

  try {
    outSplitterNode.disconnect();
    outLeftGain.disconnect();
    outRightGain.disconnect();
  } catch (e) {}

  if (mode === "mono") {
    outSplitterNode.connect(outLeftGain, 0);
    outSplitterNode.connect(outRightGain, 1);
    outLeftGain.gain.setTargetAtTime(0.5, now, 0.01);
    outRightGain.gain.setTargetAtTime(0.5, now, 0.01);

    outLeftGain.connect(outMergerNode, 0, chL);
    outLeftGain.connect(outMergerNode, 0, chR);
    outRightGain.connect(outMergerNode, 0, chL);
    outRightGain.connect(outMergerNode, 0, chR);
  } else if (mode === "left") {
    outSplitterNode.connect(outLeftGain, 0);
    outLeftGain.gain.setTargetAtTime(1, now, 0.01);
    outLeftGain.connect(outMergerNode, 0, chL);
  } else if (mode === "right") {
    outSplitterNode.connect(outRightGain, 1);
    outRightGain.gain.setTargetAtTime(1, now, 0.01);
    outRightGain.connect(outMergerNode, 0, chR);
  } else {
    outSplitterNode.connect(outLeftGain, 0);
    outSplitterNode.connect(outRightGain, 1);
    outLeftGain.gain.setTargetAtTime(1, now, 0.01);
    outRightGain.gain.setTargetAtTime(1, now, 0.01);
    outLeftGain.connect(outMergerNode, 0, chL);
    outRightGain.connect(outMergerNode, 0, chR);
  }
}

// Kunci output keluar ke external device (PLAYBACK 1/2 s/d PLAYBACK 11/12)
async function applyOutputDevice() {
  if (!audioCtx || !outAnalyser) return;
  const outputId = el("outputSelect").value;
  const label = el("outputSelect").selectedOptions[0]?.text || outputId;
  const target = resolveOutputRoutingTarget(outputId);

  try {
    if (typeof audioCtx.setSinkId === "function") {
      await audioCtx.setSinkId(target.sinkId);
    }

    const maxCh = Math.max(2, audioCtx.destination.maxChannelCount || 2);
    activeOutChannelCount = maxCh;
    activeOutPairStart = target.pairStart;

    if (maxCh > 2) {
      audioCtx.destination.channelCount = maxCh;
      audioCtx.destination.channelCountMode = "explicit";
      audioCtx.destination.channelInterpretation = "discrete";
    }

    try {
      outAnalyser.disconnect();
      outSplitterNode?.disconnect();
      outMergerNode?.disconnect();
    } catch (e) {}

    outSplitterNode = audioCtx.createChannelSplitter(2);
    outMergerNode = audioCtx.createChannelMerger(maxCh);
    outLeftGain = audioCtx.createGain();
    outRightGain = audioCtx.createGain();

    outAnalyser.connect(outSplitterNode);
    applyOutputChannelRouting();

    if (typeof audioCtx.setSinkId === "function") {
      outMergerNode.connect(audioCtx.destination);
      const chInfo = target.pairStart >= 6 ? ` [HW Ch ${target.pairStart + 1}/${target.pairStart + 2}]` : "";
      el("routingStatus").textContent = `EXT OUT LOCKED — ${label}${chInfo}`;
      return;
    }

    if (typeof HTMLMediaElement.prototype.setSinkId === "function" && target.sinkId) {
      const streamDest = audioCtx.createMediaStreamDestination();
      streamDest.channelCount = maxCh;
      outMergerNode.connect(streamDest);
      if (!destAudioEl) {
        destAudioEl = new Audio();
        destAudioEl.autoplay = true;
      }
      destAudioEl.srcObject = streamDest.stream;
      await destAudioEl.setSinkId(target.sinkId);
      await destAudioEl.play();
      el("routingStatus").textContent = `EXT OUT LOCKED — ${label}`;
      return;
    }

    outMergerNode.connect(audioCtx.destination);
    el("routingStatus").textContent = `EXT OUT ACTIVE — ${label}`;
  } catch (err) {
    try { outMergerNode?.disconnect(); } catch (e) {}
    outMergerNode?.connect(audioCtx.destination);
    el("routingStatus").textContent = `EXT OUT FALLBACK (${err.name}) — ${label}`;
  }
}

async function startAudioEngine() {
  try {
    mediaStream = await getSelectedInputStream();
  } catch (err) {
    el("routingStatus").textContent = `GAGAL INPUT — ${err.message}`;
    return;
  }

  audioCtx = new (window.AudioContext || window.webkitAudioContext)({
    latencyHint: "interactive"
  });

  if (audioCtx.state === "suspended") {
    await audioCtx.resume();
  }

  el("srBadge").textContent = `${(audioCtx.sampleRate / 1000).toFixed(1)} kHz`;

  sourceNode = audioCtx.createMediaStreamSource(mediaStream);

  preGainNode = audioCtx.createGain();
  preGainNode.gain.value = dbToGain(preGainDb);

  phaseGainNode = audioCtx.createGain();
  phaseGainNode.gain.value = phaseInverted ? -1 : 1;

  inAnalyser = audioCtx.createAnalyser();
  inAnalyser.fftSize = 4096;
  inAnalyser.smoothingTimeConstant = 0.78;
  peakBins = new Uint8Array(inAnalyser.frequencyBinCount);

  gateGainNode = audioCtx.createGain();
  gateGainNode.gain.value = 1;

  compNode = audioCtx.createDynamicsCompressor();
  applyDynamicsParamsToDSP();

  compMakeupNode = audioCtx.createGain();
  compMakeupNode.gain.value = compEnabled ? dbToGain(compMakeupDb) : 1;

  hpfNode = audioCtx.createBiquadFilter();
  hpfNode.type = "highpass";
  hpfNode.frequency.value = hpfFreq;
  hpfNode.Q.value = 0.71;

  lpfNode = audioCtx.createBiquadFilter();
  lpfNode.type = "lowpass";
  lpfNode.frequency.value = lpfFreq;
  lpfNode.Q.value = 0.71;

  eqFilterNodes = bands.map(() => {
    const fn = audioCtx.createBiquadFilter();
    fn.type = "peaking";
    return fn;
  });

  limiterNode = audioCtx.createDynamicsCompressor();
  limiterNode.threshold.value = limiterEnabled ? -1.5 : 0;
  limiterNode.knee.value = 0;
  limiterNode.ratio.value = limiterEnabled ? 20 : 1;
  limiterNode.attack.value = 0.002;
  limiterNode.release.value = 0.08;

  masterGainNode = audioCtx.createGain();
  masterGainNode.gain.value = dbToGain(masterGainDb);

  outAnalyser = audioCtx.createAnalyser();
  outAnalyser.fftSize = 4096;
  outAnalyser.smoothingTimeConstant = 0.8;

  // Rantai DSP: Input -> PreGain -> Phase -> InAnalyser -> Gate -> Compressor -> Makeup -> HPF -> LPF -> 32-EQ -> Limiter -> Master -> OutAnalyser
  sourceNode.connect(preGainNode);
  preGainNode.connect(phaseGainNode);
  phaseGainNode.connect(inAnalyser);
  inAnalyser.connect(gateGainNode);
  gateGainNode.connect(compNode);
  compNode.connect(compMakeupNode);
  compMakeupNode.connect(hpfNode);
  hpfNode.connect(lpfNode);

  let current = lpfNode;
  eqFilterNodes.forEach((fn) => {
    current.connect(fn);
    current = fn;
  });

  current.connect(limiterNode);
  limiterNode.connect(masterGainNode);
  masterGainNode.connect(outAnalyser);

  await applyOutputDevice();

  applyAllFiltersToDSP();
  isRunning = true;
  el("engineBtn").classList.add("on");
  renderVisualLoop();
}

async function stopAudioEngine() {
  isRunning = false;
  if (destAudioEl) {
    destAudioEl.pause();
    destAudioEl.srcObject = null;
    destAudioEl = null;
  }
  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop());
    mediaStream = null;
  }
  if (audioCtx) {
    await audioCtx.close();
    audioCtx = null;
  }
  el("engineBtn").classList.remove("on");
  updateLedMeterStrip("inLedSegments", -100);
  updateLedMeterStrip("outLedSegments", -100);
  el("dbReadout").textContent = "IN: -inf dB | OUT: -inf dB";
  el("gateStateBadge").textContent = "GATE CLOSED";
  el("gateStateBadge").classList.remove("gate-open");
  el("compGrBadge").textContent = "GR: 0.0 dB";
  el("compGrBadge").classList.remove("comp-active");
  el("routingStatus").textContent = "STANDBY — Sirkuit audio dimatikan";
  clearFbqLeds();
  drawEqAndRta();
}

function applyDynamicsParamsToDSP() {
  if (!compNode || !audioCtx) return;
  const now = audioCtx.currentTime;
  if (compEnabled) {
    compNode.threshold.setTargetAtTime(compThreshDb, now, 0.015);
    compNode.ratio.setTargetAtTime(compRatio, now, 0.015);
    compNode.attack.setTargetAtTime(compAttackMs / 1000, now, 0.015);
    compNode.release.setTargetAtTime(0.14, now, 0.015);
    compNode.knee.setTargetAtTime(6, now, 0.015);
    compMakeupNode?.gain.setTargetAtTime(dbToGain(compMakeupDb), now, 0.015);
  } else {
    compNode.threshold.setTargetAtTime(0, now, 0.015);
    compNode.ratio.setTargetAtTime(1, now, 0.015);
    compMakeupNode?.gain.setTargetAtTime(1, now, 0.015);
  }
}

function updateGateEnvelope(inDb) {
  if (!gateGainNode || !audioCtx) return;
  const now = audioCtx.currentTime;
  if (!gateEnabled) {
    gateGainNode.gain.setTargetAtTime(1, now, 0.01);
    el("gateStateBadge").textContent = "GATE BYPASS";
    el("gateStateBadge").classList.remove("gate-open");
    return;
  }

  const isAbove = inDb >= gateThreshDb;
  if (isAbove !== gateOpenState) {
    gateOpenState = isAbove;
    const tc = isAbove ? Math.max(0.001, gateAttackMs / 1000) : Math.max(0.01, gateReleaseMs / 1000);
    gateGainNode.gain.setTargetAtTime(isAbove ? 1 : 0.0001, now, tc);
  }

  el("gateStateBadge").textContent = isAbove ? "GATE OPEN" : "GATE CLOSED";
  el("gateStateBadge").classList.toggle("gate-open", isAbove);
}

function updateCompressorMeter() {
  if (!compNode || !compEnabled) {
    el("compGrBadge").textContent = compEnabled ? "GR: 0.0 dB" : "COMP BYPASS";
    el("compGrBadge").classList.remove("comp-active");
    return;
  }
  const gr = compNode.reduction || 0;
  el("compGrBadge").textContent = `GR: ${gr.toFixed(1)} dB`;
  el("compGrBadge").classList.toggle("comp-active", gr < -0.5);
}

function applyAllFiltersToDSP() {
  if (!audioCtx || eqFilterNodes.length === 0) return;
  const now = audioCtx.currentTime;

  hpfNode.frequency.setTargetAtTime(eqBypassed ? 10 : hpfFreq, now, 0.015);
  lpfNode.frequency.setTargetAtTime(eqBypassed ? 22000 : lpfFreq, now, 0.015);

  bands.forEach((b, i) => {
    const node = eqFilterNodes[i];
    node.frequency.setTargetAtTime(b.freq, now, 0.015);
    node.Q.setTargetAtTime(b.q, now, 0.015);
    node.gain.setTargetAtTime(eqBypassed ? 0 : b.gain, now, 0.015);
  });
}

function clearFbqLeds() {
  for (let i = 0; i < 32; i++) {
    el(`fstrip-${i}`)?.classList.remove("fbq-hot");
  }
}

function updateFbqDetection(freqData, sampleRate) {
  if (!fbqEnabled) {
    clearFbqLeds();
    return;
  }
  const nyquist = sampleRate / 2;
  const binCount = freqData.length;

  let avgEnergy = 0;
  for (let i = 0; i < binCount; i++) avgEnergy += freqData[i];
  avgEnergy /= binCount;

  bands.forEach((b, idx) => {
    const bin = Math.min(binCount - 1, Math.max(0, Math.round((b.freq / nyquist) * binCount)));
    const level = freqData[bin];
    const isHot = level > 175 && level > avgEnergy + 58;
    el(`fstrip-${idx}`)?.classList.toggle("fbq-hot", isHot);
  });
}

function getRmsDb(analyser) {
  const buf = new Float32Array(2048);
  analyser.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  const rms = Math.sqrt(sum / buf.length);
  return rms > 0.00001 ? 20 * Math.log10(rms) : -100;
}

function renderVisualLoop() {
  if (!isRunning) return;

  if (inAnalyser && outAnalyser) {
    const inDb = getRmsDb(inAnalyser);
    const outDb = getRmsDb(outAnalyser);

    updateGateEnvelope(inDb);
    updateCompressorMeter();

    updateLedMeterStrip("inLedSegments", inDb);
    updateLedMeterStrip("outLedSegments", outDb);

    const inStr = inDb <= -90 ? "-inf" : inDb.toFixed(1);
    const outStr = outDb <= -90 ? "-inf" : outDb.toFixed(1);
    el("dbReadout").textContent = `IN: ${inStr} dB | OUT: ${outStr} dB`;
  }

  drawEqAndRta();
  requestAnimationFrame(renderVisualLoop);
}

function drawEqAndRta() {
  const canvas = el("eqCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  const minF = 16;
  const maxF = 20000;
  const logRange = Math.log10(maxF / minF);

  const gridFreqs = [20, 31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";

  gridFreqs.forEach((f) => {
    const x = (Math.log10(f / minF) / logRange) * w;
    ctx.strokeStyle = "rgba(28, 232, 255, 0.1)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();

    ctx.fillStyle = "rgba(28, 232, 255, 0.55)";
    ctx.fillText(formatFreqLabel(f), x, h - 5);
  });

  [-12, -6, 0, 6, 12].forEach((db) => {
    const y = h / 2 - (db / 16) * (h / 2);
    ctx.strokeStyle = db === 0 ? "rgba(255, 157, 0, 0.35)" : "rgba(28, 232, 255, 0.08)";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  });

  if (isRunning && outAnalyser) {
    const binCount = outAnalyser.frequencyBinCount;
    const freqData = new Uint8Array(binCount);
    outAnalyser.getByteFrequencyData(freqData);
    updateFbqDetection(freqData, audioCtx.sampleRate);

    if (rtaEnabled) {
      const nyquist = audioCtx.sampleRate / 2;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 1; i < binCount; i++) {
        const freq = (i / binCount) * nyquist;
        if (freq < minF || freq > maxF) continue;
        const x = (Math.log10(freq / minF) / logRange) * w;
        const val = freqData[i];
        peakBins[i] = peakHoldEnabled ? Math.max(val, (peakBins[i] || 0) - 0.6) : val;
        const y = h - (val / 255) * (h * 0.88);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(28, 232, 255, 0.32)");
      grad.addColorStop(1, "rgba(28, 232, 255, 0.02)");
      ctx.fillStyle = grad;
      ctx.fill();

      if (peakHoldEnabled) {
        ctx.beginPath();
        ctx.strokeStyle = "#ff2438";
        ctx.lineWidth = 1.5;
        for (let i = 1; i < binCount; i++) {
          const freq = (i / binCount) * nyquist;
          if (freq < minF || freq > maxF) continue;
          const x = (Math.log10(freq / minF) / logRange) * w;
          const y = h - (peakBins[i] / 255) * (h * 0.88);
          if (i === 1) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  }

  const offline = new OfflineAudioContext(1, 1, 48000);
  const numPts = 320;
  const freqs = new Float32Array(numPts);
  for (let i = 0; i < numPts; i++) freqs[i] = minF * Math.pow(maxF / minF, i / (numPts - 1));

  const totalMag = new Float32Array(numPts).fill(1);
  const magResp = new Float32Array(numPts);
  const phaseResp = new Float32Array(numPts);

  if (!eqBypassed) {
    if (hpfFreq > 20) {
      const hp = offline.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = hpfFreq;
      hp.Q.value = 0.71;
      hp.getFrequencyResponse(freqs, magResp, phaseResp);
      for (let i = 0; i < numPts; i++) totalMag[i] *= magResp[i];
    }
    if (lpfFreq < 20000) {
      const lp = offline.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = lpfFreq;
      lp.Q.value = 0.71;
      lp.getFrequencyResponse(freqs, magResp, phaseResp);
      for (let i = 0; i < numPts; i++) totalMag[i] *= magResp[i];
    }
    bands.forEach((b) => {
      if (Math.abs(b.gain) < 0.05) return;
      const fn = offline.createBiquadFilter();
      fn.type = "peaking";
      fn.frequency.value = b.freq;
      fn.gain.value = b.gain;
      fn.Q.value = b.q;
      fn.getFrequencyResponse(freqs, magResp, phaseResp);
      for (let i = 0; i < numPts; i++) totalMag[i] *= magResp[i];
    });
  }

  ctx.beginPath();
  ctx.strokeStyle = eqBypassed ? "#5a6372" : "#ff9d00";
  ctx.lineWidth = 2.8;
  ctx.shadowColor = eqBypassed ? "transparent" : "rgba(255, 157, 0, 0.65)";
  ctx.shadowBlur = 8;

  for (let i = 0; i < numPts; i++) {
    const x = (i / (numPts - 1)) * w;
    const db = 20 * Math.log10(Math.max(totalMag[i], 0.0001));
    const y = h / 2 - (db / 16) * (h / 2);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function loadCustomPresetsDropdown() {
  const sel = el("presetSelect");
  if (!sel) return;
  Array.from(sel.options).forEach((opt) => {
    if (opt.value.startsWith("custom:")) opt.remove();
  });
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  Object.keys(saved).forEach((name) => {
    const opt = document.createElement("option");
    opt.value = `custom:${name}`;
    opt.textContent = `User: ${name}`;
    sel.appendChild(opt);
  });
}

function syncAllUI() {
  bands.forEach((_, idx) => updateSingleFaderDisplay(idx));
  hpfKnobCtrl?.setValue(hpfFreq);
  lpfKnobCtrl?.setValue(lpfFreq);
  el("hpfVal").textContent = `${hpfFreq} Hz`;
  el("lpfVal").textContent = `${(lpfFreq / 1000).toFixed(1)} kHz`;
  selectBand(selectedBand);
  if (!isRunning) drawEqAndRta();
}

// Setup Rotary Knobs
setupRotaryKnob({
  dialId: "preGainKnob", capId: "preGainCap", min: -18, max: 24, initial: 0, step: 0.5,
  onChange: (val) => {
    preGainDb = val;
    el("preGainVal").textContent = `${val > 0 ? "+" : ""}${val.toFixed(1)} dB`;
    if (preGainNode && audioCtx) preGainNode.gain.setTargetAtTime(dbToGain(val), audioCtx.currentTime, 0.015);
  }
});

setupRotaryKnob({
  dialId: "masterGainKnob", capId: "masterGainCap", min: -36, max: 12, initial: 0, step: 0.5,
  onChange: (val) => {
    masterGainDb = val;
    el("masterGainVal").textContent = `${val > 0 ? "+" : ""}${val.toFixed(1)} dB`;
    if (masterGainNode && audioCtx) masterGainNode.gain.setTargetAtTime(dbToGain(val), audioCtx.currentTime, 0.015);
  }
});

// Gate Knobs
setupRotaryKnob({
  dialId: "gateThreshKnob", capId: "gateThreshCap", min: -80, max: -12, initial: -50, step: 1,
  onChange: (val) => {
    gateThreshDb = val;
    el("gateThreshVal").textContent = `${val} dB`;
  }
});

setupRotaryKnob({
  dialId: "gateAttackKnob", capId: "gateAttackCap", min: 1, max: 50, initial: 5, step: 1,
  onChange: (val) => {
    gateAttackMs = val;
    el("gateAttackVal").textContent = `${val} ms`;
  }
});

setupRotaryKnob({
  dialId: "gateReleaseKnob", capId: "gateReleaseCap", min: 20, max: 600, initial: 120, step: 10,
  onChange: (val) => {
    gateReleaseMs = val;
    el("gateReleaseVal").textContent = `${val} ms`;
  }
});

// Compressor Knobs
setupRotaryKnob({
  dialId: "compThreshKnob", capId: "compThreshCap", min: -48, max: 0, initial: -18, step: 1,
  onChange: (val) => {
    compThreshDb = val;
    el("compThreshVal").textContent = `${val} dB`;
    applyDynamicsParamsToDSP();
  }
});

setupRotaryKnob({
  dialId: "compRatioKnob", capId: "compRatioCap", min: 1, max: 20, initial: 4, step: 0.5,
  onChange: (val) => {
    compRatio = val;
    el("compRatioVal").textContent = `${val.toFixed(1)} : 1`;
    applyDynamicsParamsToDSP();
  }
});

setupRotaryKnob({
  dialId: "compAttackKnob", capId: "compAttackCap", min: 1, max: 100, initial: 10, step: 1,
  onChange: (val) => {
    compAttackMs = val;
    el("compAttackVal").textContent = `${val} ms`;
    applyDynamicsParamsToDSP();
  }
});

setupRotaryKnob({
  dialId: "compMakeupKnob", capId: "compMakeupCap", min: -6, max: 18, initial: 0, step: 0.5,
  onChange: (val) => {
    compMakeupDb = val;
    el("compMakeupVal").textContent = `${val > 0 ? "+" : ""}${val.toFixed(1)} dB`;
    applyDynamicsParamsToDSP();
  }
});

hpfKnobCtrl = setupRotaryKnob({
  dialId: "hpfKnob", capId: "hpfCap", min: 20, max: 400, initial: 20, step: 1,
  onChange: (val) => {
    hpfFreq = val;
    el("hpfVal").textContent = `${val} Hz`;
    applyAllFiltersToDSP();
    if (!isRunning) drawEqAndRta();
  }
});

lpfKnobCtrl = setupRotaryKnob({
  dialId: "lpfKnob", capId: "lpfCap", min: 2500, max: 20000, initial: 20000, step: 100,
  onChange: (val) => {
    lpfFreq = val;
    el("lpfVal").textContent = `${(val / 1000).toFixed(1)} kHz`;
    applyAllFiltersToDSP();
    if (!isRunning) drawEqAndRta();
  }
});

qKnobCtrl = setupRotaryKnob({
  dialId: "qKnob", capId: "qCap", min: 0.5, max: 18, initial: 4.32, step: 0.1,
  onChange: (val) => {
    const b = bands[selectedBand];
    b.q = val;
    el("qVal").textContent = val.toFixed(2);
    applyAllFiltersToDSP();
    if (!isRunning) drawEqAndRta();
  }
});

fineKnobCtrl = setupRotaryKnob({
  dialId: "fineKnob", capId: "fineCap", min: -15, max: 15, initial: 0, step: 0.5,
  onChange: (val) => {
    const b = bands[selectedBand];
    b.finePct = val;
    b.freq = b.baseFreq * (1 + val / 100);
    el("fineVal").textContent = `${val > 0 ? "+" : ""}${val.toFixed(1)}%`;
    el("selBandInfo").textContent = `${Math.round(b.freq)} Hz`;
    applyAllFiltersToDSP();
    if (!isRunning) drawEqAndRta();
  }
});

// Hardware Switch Events
el("engineBtn").onclick = async () => (isRunning ? stopAudioEngine() : startAudioEngine());
el("refreshDevicesBtn").onclick = refreshAudioDevices;
if (el("outChannelMode")) el("outChannelMode").onchange = applyOutputChannelRouting;

if (el("captureTabBtn")) {
  el("captureTabBtn").onclick = async () => {
    el("inputSelect").value = "browser-audio";
    el("channelMode").value = "stereo";
    if (isRunning) await stopAudioEngine();
    await startAudioEngine();
  };
}

// Pindah output device secara langsung tanpa memutus input
el("outputSelect").onchange = async () => {
  if (isRunning) {
    await applyOutputDevice();
  }
};

// Test Out mengirim nada 1 kHz langsung ke external device yang dipilih (1/2 s/d 11/12)
if (el("testToneBtn")) {
  el("testToneBtn").onclick = async () => {
    const ctx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const outputId = el("outputSelect").value;
    const target = resolveOutputRoutingTarget(outputId);

    if (!audioCtx && typeof ctx.setSinkId === "function" && target.sinkId) {
      try { await ctx.setSinkId(target.sinkId); } catch (e) {}
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 1000;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);

    osc.connect(gain);
    if (isRunning && outSplitterNode) {
      gain.connect(outSplitterNode);
    } else {
      gain.connect(ctx.destination);
    }

    osc.start();
    osc.stop(ctx.currentTime + 0.41);
    if (!audioCtx) setTimeout(() => ctx.close(), 500);
  };
}

["inputSelect", "channelMode"].forEach((id) => {
  const node = el(id);
  if (!node) return;
  node.onchange = async () => {
    if (isRunning) {
      await stopAudioEngine();
      await startAudioEngine();
    }
  };
});

el("gateBypassBtn").onclick = (e) => {
  gateEnabled = !gateEnabled;
  e.currentTarget.innerHTML = `<span class="btn-led"></span>${gateEnabled ? "Gate ON" : "Gate OFF"}`;
  e.currentTarget.classList.toggle("active-green", gateEnabled);
  if (!gateEnabled && gateGainNode && audioCtx) {
    gateGainNode.gain.setTargetAtTime(1, audioCtx.currentTime, 0.01);
  }
};

el("compBypassBtn").onclick = (e) => {
  compEnabled = !compEnabled;
  e.currentTarget.innerHTML = `<span class="btn-led"></span>${compEnabled ? "Comp ON" : "Comp OFF"}`;
  e.currentTarget.classList.toggle("active-amber", compEnabled);
  applyDynamicsParamsToDSP();
};

el("fbqBtn").onclick = (e) => {
  fbqEnabled = !fbqEnabled;
  e.currentTarget.classList.toggle("active-red", fbqEnabled);
  if (!fbqEnabled) clearFbqLeds();
};

el("rangeBtn").onclick = (e) => {
  faderRangeDb = faderRangeDb === 12 ? 6 : 12;
  e.currentTarget.classList.toggle("active-amber", faderRangeDb === 6);
  bands.forEach((b, idx) => {
    b.gain = Math.max(-faderRangeDb, Math.min(faderRangeDb, b.gain));
    updateSingleFaderDisplay(idx);
  });
  applyAllFiltersToDSP();
  if (!isRunning) drawEqAndRta();
};

el("phaseBtn").onclick = (e) => {
  phaseInverted = !phaseInverted;
  e.currentTarget.classList.toggle("active-amber", phaseInverted);
  if (phaseGainNode && audioCtx) phaseGainNode.gain.setTargetAtTime(phaseInverted ? -1 : 1, audioCtx.currentTime, 0.01);
};

el("limiterBtn").onclick = (e) => {
  limiterEnabled = !limiterEnabled;
  e.currentTarget.classList.toggle("active-amber", limiterEnabled);
  if (limiterNode && audioCtx) {
    limiterNode.threshold.setTargetAtTime(limiterEnabled ? -1.5 : 0, audioCtx.currentTime, 0.01);
    limiterNode.ratio.setTargetAtTime(limiterEnabled ? 20 : 1, audioCtx.currentTime, 0.01);
  }
};

el("rtaBtn").onclick = (e) => {
  rtaEnabled = !rtaEnabled;
  e.currentTarget.classList.toggle("active-green", rtaEnabled);
  if (!isRunning) drawEqAndRta();
};

el("peakHoldBtn").onclick = (e) => {
  peakHoldEnabled = !peakHoldEnabled;
  e.currentTarget.classList.toggle("active-red", peakHoldEnabled);
};

el("abBtn").onclick = (e) => {
  const currentSnapshot = {
    bands: JSON.parse(JSON.stringify(bands)),
    hpf: hpfFreq,
    lpf: lpfFreq
  };
  bands = JSON.parse(JSON.stringify(slotBState.bands));
  hpfFreq = slotBState.hpf;
  lpfFreq = slotBState.lpf;
  slotBState = currentSnapshot;

  activeSlot = activeSlot === "A" ? "B" : "A";
  e.currentTarget.classList.toggle("active-amber", activeSlot === "B");
  syncAllUI();
  applyAllFiltersToDSP();
};

el("globalBypassBtn").onclick = (e) => {
  eqBypassed = !eqBypassed;
  e.currentTarget.classList.toggle("active-amber", !eqBypassed);
  applyAllFiltersToDSP();
  if (!isRunning) drawEqAndRta();
};

el("resetEqBtn").onclick = () => {
  bands = createFlat32Bands();
  hpfFreq = 20;
  lpfFreq = 20000;
  el("presetSelect").value = "flat";
  syncAllUI();
  applyAllFiltersToDSP();
};

el("presetSelect").onchange = (e) => {
  const val = e.target.value;
  if (val.startsWith("custom:")) {
    const name = val.replace("custom:", "");
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (saved[name]) {
      bands = JSON.parse(JSON.stringify(saved[name].bands));
      hpfFreq = saved[name].hpf || 20;
      lpfFreq = saved[name].lpf || 20000;
    }
  } else if (factoryPresets[val]) {
    bands = factoryPresets[val]();
    hpfFreq = val === "vocal" || val === "feedback" ? 90 : 20;
    lpfFreq = 20000;
  }
  syncAllUI();
  applyAllFiltersToDSP();
};

el("savePresetBtn").onclick = () => {
  const name = el("customPresetName").value.trim();
  if (!name) return;
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  saved[name] = {
    bands: JSON.parse(JSON.stringify(bands)),
    hpf: hpfFreq,
    lpf: lpfFreq
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  el("customPresetName").value = "";
  loadCustomPresetsDropdown();
  el("presetSelect").value = `custom:${name}`;
};

navigator.mediaDevices?.addEventListener("devicechange", refreshAudioDevices);

// Inisialisasi
buildLedMeters();
build32FaderUI();
loadCustomPresetsDropdown();
selectBand(15);
drawEqAndRta();
refreshAudioDevices();
