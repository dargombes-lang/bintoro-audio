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

// Scan perangkat input & output fisik sambil mempertahankan opsi Browser Tab Audio
async function refreshAudioDevices() {
  const inputSel = el("inputSelect");
  const outputSel = el("outputSelect");
  const prevIn = inputSel.value;
  const prevOut = outputSel.value;

  try {
    const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    tempStream.getTracks().forEach((t) => t.stop());

    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioInputs = devices.filter((d) => d.kind === "audioinput");
    const audioOutputs = devices.filter((d) => d.kind === "audiooutput");

    inputSel.innerHTML = `<option value="browser-audio">Browser Tab / System Audio (Loopback)</option>`;
    audioInputs.forEach((dev, idx) => {
      const opt = document.createElement("option");
      opt.value = dev.deviceId;
      opt.textContent = dev.label || `Audio Input ${idx + 1} (Mic / OTG)`;
      inputSel.appendChild(opt);
    });

    if (audioOutputs.length > 0) {
      outputSel.innerHTML = "";
      audioOutputs.forEach((dev, idx) => {
        const opt = document.createElement("option");
        opt.value = dev.deviceId;
        opt.textContent = dev.label || `Audio Output ${idx + 1} (Speaker / OTG)`;
        outputSel.appendChild(opt);
      });
    }

    if (prevIn && Array.from(inputSel.options).some((o) => o.value === prevIn)) {
      inputSel.value = prevIn;
    }
    if (prevOut && Array.from(outputSel.options).some((o) => o.value === prevOut)) {
      outputSel.value = prevOut;
    }

    el("routingStatus").textContent = `I/O READY — Browser Tab Audio + ${audioInputs.length} Input & ${audioOutputs.length} Output Terdeteksi`;
  } catch (err) {
    el("routingStatus").textContent = "MODE STANDAR — Gunakan 'Capture Tab' atau izinkan Mikrofon untuk perangkat fisik";
  }
}

// Ambil aliran audio dari Browser Tab / System Audio atau Perangkat Hardware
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

  const isVirtualId = !rawDeviceId || ["default", "usb-otg", "headset-mic", "bt-mic"].includes(rawDeviceId);
  return await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: isVirtualId ? undefined : { exact: rawDeviceId },
      channelCount: isStereo ? 2 : 1,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      latency: 0.01
    }
  });
}

// Routing kanal keluaran: Stereo, Mono Sum (L+R), Left Only, Right Only
function applyOutputChannelRouting() {
  if (!outLeftGain || !outRightGain || !outSplitterNode || !outMergerNode || !audioCtx) return;
  const mode = el("outChannelMode")?.value || "stereo";
  const now = audioCtx.currentTime;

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

    outLeftGain.connect(outMergerNode, 0, 0);
    outLeftGain.connect(outMergerNode, 0, 1);
    outRightGain.connect(outMergerNode, 0, 0);
    outRightGain.connect(outMergerNode, 0, 1);
  } else if (mode === "left") {
    outSplitterNode.connect(outLeftGain, 0);
    outLeftGain.gain.setTargetAtTime(1, now, 0.01);
    outLeftGain.connect(outMergerNode, 0, 0);
  } else if (mode === "right") {
    outSplitterNode.connect(outRightGain, 1);
    outRightGain.gain.setTargetAtTime(1, now, 0.01);
    outRightGain.connect(outMergerNode, 0, 1);
  } else {
    outSplitterNode.connect(outLeftGain, 0);
    outSplitterNode.connect(outRightGain, 1);
    outLeftGain.gain.setTargetAtTime(1, now, 0.01);
    outRightGain.gain.setTargetAtTime(1, now, 0.01);
    outLeftGain.connect(outMergerNode, 0, 0);
    outRightGain.connect(outMergerNode, 0, 1);
  }
}

// Kunci audio keluar ke perangkat eksternal (misal Studio 4 PRO OTG)
async function applyOutputDevice() {
  if (!audioCtx || !outMergerNode) return;
  const outputId = el("outputSelect").value;
  const label = el("outputSelect").selectedOptions[0]?.text || outputId;
  const isFallbackDummy = ["usb-out", "bt-out"].includes(outputId);

  try {
    if (typeof audioCtx.setSinkId === "function" && !isFallbackDummy) {
      await audioCtx.setSinkId(outputId === "default" ? "" : outputId);
      try { outMergerNode.disconnect(); } catch (e) {}
      outMergerNode.connect(audioCtx.destination);
      el("routingStatus").textContent = `OUT LOCKED — ${label}`;
      return;
    }

    if (typeof HTMLMediaElement.prototype.setSinkId === "function" && !isFallbackDummy && outputId !== "default") {
      try { outMergerNode.disconnect(); } catch (e) {}
      const streamDest = audioCtx.createMediaStreamDestination();
      outMergerNode.connect(streamDest);
      if (!destAudioEl) {
        destAudioEl = new Audio();
        destAudioEl.autoplay = true;
      }
      destAudioEl.srcObject = streamDest.stream;
      await destAudioEl.setSinkId(outputId);
      await destAudioEl.play();
      el("routingStatus").textContent = `OUT LOCKED — ${label}`;
      return;
    }

    try { outMergerNode.disconnect(); } catch (e) {}
    outMergerNode.connect(audioCtx.destination);
    el("routingStatus").textContent = `OUT SYSTEM — ${label}`;
  } catch (err) {
    try { outMergerNode.disconnect(); } catch (e) {}
    outMergerNode.connect(audioCtx.destination);
    el("routingStatus").textContent = `GAGAL SET OUT (${err.name}) — Dialihkan ke System Default`;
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
  inAnalyser.fft
