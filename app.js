let audioCtx = null;
let mediaStream = null;
let sourceNode = null;
let preGainNode = null;
let phaseGainNode = null;
let filterNodes = [];
let limiterNode = null;
let masterGainNode = null;
let inAnalyser = null;
let outAnalyser = null;
let destAudioEl = null;

let isRunning = false;
let eqBypassed = false;
let phaseInverted = false;
let limiterEnabled = true;
let rtaEnabled = true;
let peakHoldEnabled = false;
let soloBandIndex = -1;
let selectedBand = 0;
let isDraggingNode = false;

let activeSlot = "A";
let slotBData = null;
let peakBins = null;

const STORAGE_KEY = "bintoro_audio_custom_presets_v1";

const defaultBands = () => [
  { type: "highpass",  freq: 45,    gain: 0, q: 0.71, enabled: true },
  { type: "lowshelf",  freq: 110,   gain: 0, q: 0.80, enabled: true },
  { type: "peaking",   freq: 250,   gain: 0, q: 1.40, enabled: true },
  { type: "peaking",   freq: 650,   gain: 0, q: 1.40, enabled: true },
  { type: "peaking",   freq: 1600,  gain: 0, q: 1.40, enabled: true },
  { type: "peaking",   freq: 4000,  gain: 0, q: 1.40, enabled: true },
  { type: "highshelf", freq: 9000,  gain: 0, q: 0.80, enabled: true },
  { type: "lowpass",   freq: 18500, gain: 0, q: 0.71, enabled: true }
];

let bands = defaultBands();
slotBData = defaultBands();

const factoryPresets = {
  flat: defaultBands(),
  vocal: [
    { type: "highpass",  freq: 95,    gain: 0,   q: 0.8, enabled: true },
    { type: "lowshelf",  freq: 160,   gain: -2.5,q: 0.8, enabled: true },
    { type: "peaking",   freq: 320,   gain: -3.0,q: 2.2, enabled: true },
    { type: "peaking",   freq: 1200,  gain: 1.5, q: 1.4, enabled: true },
    { type: "peaking",   freq: 3500,  gain: 4.2, q: 1.6, enabled: true },
    { type: "peaking",   freq: 6500,  gain: 2.0, q: 1.8, enabled: true },
    { type: "highshelf", freq: 10500, gain: 3.0, q: 0.7, enabled: true },
    { type: "lowpass",   freq: 18000, gain: 0,   q: 0.7, enabled: true }
  ],
  bass: [
    { type: "highpass",  freq: 32,    gain: 0,   q: 0.9, enabled: true },
    { type: "lowshelf",  freq: 85,    gain: 6.5, q: 0.85,enabled: true },
    { type: "peaking",   freq: 180,   gain: -2.0,q: 2.0, enabled: true },
    { type: "peaking",   freq: 500,   gain: -1.5,q: 1.5, enabled: true },
    { type: "peaking",   freq: 2200,  gain: 1.5, q: 1.4, enabled: true },
    { type: "peaking",   freq: 5000,  gain: 2.5, q: 1.5, enabled: true },
    { type: "highshelf", freq: 11000, gain: 2.0, q: 0.8, enabled: true },
    { type: "lowpass",   freq: 19000, gain: 0,   q: 0.7, enabled: true }
  ],
  live: [
    { type: "highpass",  freq: 110,   gain: 0,   q: 1.0, enabled: true },
    { type: "lowshelf",  freq: 150,   gain: -2.0,q: 0.8, enabled: true },
    { type: "peaking",   freq: 400,   gain: -3.5,q: 2.5, enabled: true },
    { type: "notch",     freq: 2400,  gain: -6.0,q: 9.0, enabled: true },
    { type: "peaking",   freq: 3800,  gain: 2.5, q: 1.6, enabled: true },
    { type: "notch",     freq: 6200,  gain: -5.0,q: 9.0, enabled: true },
    { type: "highshelf", freq: 9500,  gain: 1.5, q: 0.8, enabled: true },
    { type: "lowpass",   freq: 16500, gain: 0,   q: 0.8, enabled: true }
  ],
  acoustic: [
    { type: "highpass",  freq: 75,    gain: 0,   q: 0.75,enabled: true },
    { type: "lowshelf",  freq: 140,   gain: 2.0, q: 0.8, enabled: true },
    { type: "peaking",   freq: 350,   gain: -2.2,q: 1.8, enabled: true },
    { type: "peaking",   freq: 1000,  gain: 0.8, q: 1.2, enabled: true },
    { type: "peaking",   freq: 2800,  gain: 2.5, q: 1.5, enabled: true },
    { type: "peaking",   freq: 5500,  gain: 1.8, q: 1.4, enabled: true },
    { type: "highshelf", freq: 11500, gain: 3.5, q: 0.75,enabled: true },
    { type: "lowpass",   freq: 19000, gain: 0,   q: 0.7, enabled: true }
  ]
};

const freqToSlider = (f) => Math.round((Math.log10(Math.max(20, Math.min(20000, f)) / 20) / Math.log10(1000)) * 1000);
const sliderToFreq = (v) => Math.round(20 * Math.pow(1000, v / 1000));
const dbToGain = (db) => Math.pow(10, db / 20);
const formatFreq = (f) => (f >= 1000 ? `${(f / 1000).toFixed(2)}k` : `${f}`);
const el = (id) => document.getElementById(id);

// Scan perangkat audio HP
async function refreshAudioDevices() {
  try {
    const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    tempStream.getTracks().forEach((t) => t.stop());

    const devices = await navigator.mediaDevices.enumerateDevices();
    const inputSel = el("inputSelect");
    const outputSel = el("outputSelect");

    const prevIn = inputSel.value;
    const prevOut = outputSel.value;

    inputSel.innerHTML = "";
    outputSel.innerHTML = "";

    let inIdx = 1;
    let outIdx = 1;

    devices.forEach((dev) => {
      const opt = document.createElement("option");
      opt.value = dev.deviceId;
      if (dev.kind === "audioinput") {
        opt.textContent = dev.label || `Audio Input ${inIdx++}`;
        inputSel.appendChild(opt);
      } else if (dev.kind === "audiooutput") {
        opt.textContent = dev.label || `Audio Output ${outIdx++}`;
        outputSel.appendChild(opt);
      }
    });

    if (outputSel.options.length === 0) {
      const def = document.createElement("option");
      def.value = "default";
      def.textContent = "Default Android Output (Speaker / Jack / BT)";
      outputSel.appendChild(def);
    }

    if (prevIn) inputSel.value = prevIn;
    if (prevOut) outputSel.value = prevOut;

    el("routingStatus").textContent = `Terdeteksi ${inputSel.options.length} perangkat input`;
  } catch (err) {
    el("routingStatus").textContent = "Izin mikrofon diperlukan untuk scan perangkat";
  }
}

async function startAudioEngine() {
  const deviceId = el("inputSelect").value;
  const isStereo = el("channelMode").value === "stereo";

  const constraints = {
    audio: {
      deviceId: deviceId ? { exact: deviceId } : undefined,
      channelCount: isStereo ? 2 : 1,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      latency: 0.01
    }
  };

  mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
  audioCtx = new (window.AudioContext || window.webkitAudioContext)({
    latencyHint: "interactive"
  });

  el("srBadge").textContent = `${(audioCtx.sampleRate / 1000).toFixed(1)} kHz`;

  sourceNode = audioCtx.createMediaStreamSource(mediaStream);

  preGainNode = audioCtx.createGain();
  preGainNode.gain.value = dbToGain(parseFloat(el("preGain").value));

  phaseGainNode = audioCtx.createGain();
  phaseGainNode.gain.value = phaseInverted ? -1 : 1;

  inAnalyser = audioCtx.createAnalyser();
  inAnalyser.fftSize = 2048;
  inAnalyser.smoothingTimeConstant = 0.8;
  peakBins = new Uint8Array(inAnalyser.frequencyBinCount);

  filterNodes = bands.map(() => audioCtx.createBiquadFilter());

  limiterNode = audioCtx.createDynamicsCompressor();
  limiterNode.threshold.value = limiterEnabled ? -1.5 : 0;
  limiterNode.knee.value = 0;
  limiterNode.ratio.value = limiterEnabled ? 20 : 1;
  limiterNode.attack.value = 0.002;
  limiterNode.release.value = 0.08;

  masterGainNode = audioCtx.createGain();
  masterGainNode.gain.value = dbToGain(parseFloat(el("masterGain").value));

  outAnalyser = audioCtx.createAnalyser();
  outAnalyser.fftSize = 2048;
  outAnalyser.smoothingTimeConstant = 0.82;

  // Rantai DSP: Input -> PreGain -> Phase -> InAnalyser -> 8-Band EQ -> Limiter -> MasterGain -> OutAnalyser
  sourceNode.connect(preGainNode);
  preGainNode.connect(phaseGainNode);
  phaseGainNode.connect(inAnalyser);

  let currentNode = inAnalyser;
  filterNodes.forEach((fn) => {
    currentNode.connect(fn);
    currentNode = fn;
  });

  currentNode.connect(limiterNode);
  limiterNode.connect(masterGainNode);
  masterGainNode.connect(outAnalyser);

  const outputId = el("outputSelect").value;
  if (typeof HTMLMediaElement.prototype.setSinkId === "function" && outputId && outputId !== "default") {
    const streamDest = audioCtx.createMediaStreamDestination();
    outAnalyser.connect(streamDest);
    destAudioEl = new Audio();
    destAudioEl.srcObject = streamDest.stream;
    await destAudioEl.setSinkId(outputId);
    await destAudioEl.play();
  } else {
    outAnalyser.connect(audioCtx.destination);
  }

  applyAllFiltersToDSP();
  isRunning = true;
  el("engineBtn").textContent = "ENGINE ON";
  el("engineBtn").classList.add("active");
  el("statusLed").classList.add("on");
  el("routingStatus").textContent = `Live: ${el("inputSelect").selectedOptions[0]?.text || "Mic"}`;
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
  el("engineBtn").textContent = "ENGINE OFF";
  el("engineBtn").classList.remove("active");
  el("statusLed").classList.remove("on");
  el("inMeterFill").style.width = "0%";
  el("outMeterFill").style.width = "0%";
  el("dbReadout").textContent = "IN: -inf dB | OUT: -inf dB";
  el("routingStatus").textContent = "Engine dimatikan";
  drawEqAndRta();
}

function applyAllFiltersToDSP() {
  if (!audioCtx || filterNodes.length === 0) return;
  const now = audioCtx.currentTime;

  bands.forEach((b, i) => {
    const node = filterNodes[i];
    if (soloBandIndex !== -1) {
      if (i === soloBandIndex) {
        node.type = "bandpass";
        node.frequency.setTargetAtTime(b.freq, now, 0.015);
        node.Q.setTargetAtTime(Math.max(1.5, b.q), now, 0.015);
      } else {
        node.type = "peaking";
        node.gain.setTargetAtTime(0, now, 0.015);
      }
      return;
    }

    if (eqBypassed || !b.enabled) {
      node.type = "peaking";
      node.gain.setTargetAtTime(0, now, 0.015);
    } else {
      node.type = b.type;
      node.frequency.setTargetAtTime(b.freq, now, 0.015);
      node.gain.setTargetAtTime(b.gain, now, 0.015);
      node.Q.setTargetAtTime(b.q, now, 0.015);
    }
  });
}

function getRmsDb(analyser) {
  const buf = new Float32Array(analyser.fftSize);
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

    const inPct = Math.max(0, Math.min(100, ((inDb + 60) / 60) * 100));
    const outPct = Math.max(0, Math.min(100, ((outDb + 60) / 60) * 100));

    el("inMeterFill").style.width = `${inPct}%`;
    el("outMeterFill").style.width = `${outPct}%`;

    const inStr = inDb <= -90 ? "-inf" : inDb.toFixed(1);
    const outStr = outDb <= -90 ? "-inf" : outDb.toFixed(1);
    el("dbReadout").textContent = `IN: ${inStr} dB | OUT: ${outStr} dB`;
  }

  drawEqAndRta();
  requestAnimationFrame(renderVisualLoop);
}

// Gambar RTA Spectrum + Kurva EQ + Node Interaktif
function drawEqAndRta() {
  const canvas = el("eqCanvas");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  // 1. Grid Logaritmik & dB
  const gridFreqs = [30, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 16000];
  ctx.font = "11px sans-serif";
  ctx.textAlign = "center";

  gridFreqs.forEach((f) => {
    const x = (Math.log10(f / 20) / Math.log10(1000)) * w;
    ctx.strokeStyle = "#1a202c";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();

    ctx.fillStyle = "#525e75";
    ctx.fillText(f >= 1000 ? `${f / 1000}k` : `${f}`, x, h - 6);
  });

  [-12, -6, 0, 6, 12].forEach((db) => {
    const y = h / 2 - (db / 20) * (h / 2);
    ctx.strokeStyle = db === 0 ? "#2e384d" : "#1a202c";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  });

  // 2. Real-Time Spectrum Analyzer (RTA)
  if (isRunning && rtaEnabled && outAnalyser) {
    const binCount = outAnalyser.frequencyBinCount;
    const freqData = new Uint8Array(binCount);
    outAnalyser.getByteFrequencyData(freqData);
    const nyquist = audioCtx.sampleRate / 2;

    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 1; i < binCount; i++) {
      const freq = (i / binCount) * nyquist;
      if (freq < 20 || freq > 20000) continue;
      const x = (Math.log10(freq / 20) / Math.log10(1000)) * w;
      const val = freqData[i];
      if (peakHoldEnabled) {
        peakBins[i] = Math.max(val, (peakBins[i] || 0) - 0.6);
      } else {
        peakBins[i] = val;
      }
      const y = h - (val / 255) * (h * 0.88);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(0, 229, 255, 0.32)");
    grad.addColorStop(1, "rgba(0, 229, 255, 0.02)");
    ctx.fillStyle = grad;
    ctx.fill();

    if (peakHoldEnabled) {
      ctx.beginPath();
      ctx.strokeStyle = "rgba(255, 171, 0, 0.65)";
      ctx.lineWidth = 1.5;
      for (let i = 1; i < binCount; i++) {
        const freq = (i / binCount) * nyquist;
        if (freq < 20 || freq > 20000) continue;
        const x = (Math.log10(freq / 20) / Math.log10(1000)) * w;
        const y = h - (peakBins[i] / 255) * (h * 0.88);
        if (i === 1) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // 3. Kurva Respons Frekuensi Gabungan
  const offline = new OfflineAudioContext(1, 1, 48000);
  const numPts = 260;
  const freqs = new Float32Array(numPts);
  for (let i = 0; i < numPts; i++) freqs[i] = 20 * Math.pow(1000, i / (numPts - 1));

  const totalMag = new Float32Array(numPts).fill(1);
  const magResp = new Float32Array(numPts);
  const phaseResp = new Float32Array(numPts);

  bands.forEach((b) => {
    if (eqBypassed || !b.enabled) return;
    const fNode = offline.createBiquadFilter();
    fNode.type = b.type;
    fNode.frequency.value = b.freq;
    fNode.gain.value = b.gain;
    fNode.Q.value = b.q;
    fNode.getFrequencyResponse(freqs, magResp, phaseResp);
    for (let i = 0; i < numPts; i++) totalMag[i] *= magResp[i];
  });

  ctx.beginPath();
  ctx.strokeStyle = eqBypassed ? "#64748b" : "#00e5ff";
  ctx.lineWidth = 3;
  ctx.shadowColor = eqBypassed ? "transparent" : "rgba(0, 229, 255, 0.5)";
  ctx.shadowBlur = 8;

  for (let i = 0; i < numPts; i++) {
    const x = (i / (numPts - 1)) * w;
    const db = 20 * Math.log10(Math.max(totalMag[i], 0.0001));
    const y = h / 2 - (db / 20) * (h / 2);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  // 4. Node Titik Kontrol 8-Band
  bands.forEach((b, idx) => {
    const x = (Math.log10(b.freq / 20) / Math.log10(1000)) * w;
    const noGain = b.type === "highpass" || b.type === "lowpass" || b.type === "notch";
    const y = h / 2 - ((noGain ? 0 : b.gain) / 20) * (h / 2);

    ctx.beginPath();
    ctx.arc(x, y, idx === selectedBand ? 11 : 8, 0, Math.PI * 2);
    ctx.fillStyle = !b.enabled ? "#334155" : (idx === selectedBand ? "#ffab00" : "#00e5ff");
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#08090c";
    ctx.stroke();

    ctx.fillStyle = "#08090c";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${idx + 1}`, x, y);
  });
}

// Sentuh & Geser Node di Grafik Canvas
function getCanvasCoords(evt) {
  const canvas = el("eqCanvas");
  const rect = canvas.getBoundingClientRect();
  const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
  const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
  return {
    x: ((clientX - rect.left) / rect.width) * canvas.width,
    y: ((clientY - rect.top) / rect.height) * canvas.height,
    w: canvas.width,
    h: canvas.height
  };
}

function handlePointerDown(evt) {
  const { x, y, w, h } = getCanvasCoords(evt);
  let closest = -1;
  let minDist = 36;

  bands.forEach((b, idx) => {
    const bx = (Math.log10(b.freq / 20) / Math.log10(1000)) * w;
    const noGain = b.type === "highpass" || b.type === "lowpass" || b.type === "notch";
    const by = h / 2 - ((noGain ? 0 : b.gain) / 20) * (h / 2);
    const dist = Math.hypot(x - bx, y - by);
    if (dist < minDist) {
      minDist = dist;
      closest = idx;
    }
  });

  if (closest !== -1) {
    selectedBand = closest;
    isDraggingNode = true;
    syncControlsFromBand();
  }
}

function handlePointerMove(evt) {
  if (!isDraggingNode) return;
  evt.preventDefault();
  const { x, y, w, h } = getCanvasCoords(evt);
  const normX = Math.max(0, Math.min(1, x / w));
  const newFreq = Math.round(20 * Math.pow(1000, normX));
  const rawDb = ((h / 2 - y) / (h / 2)) * 20;
  const newGain = Math.max(-18, Math.min(18, Math.round(rawDb * 10) / 10));

  bands[selectedBand].freq = newFreq;
  const bType = bands[selectedBand].type;
  if (bType !== "highpass" && bType !== "lowpass" && bType !== "notch") {
    bands[selectedBand].gain = newGain;
  }
  syncControlsFromBand();
  applyAllFiltersToDSP();
}

function handlePointerUp() {
  isDraggingNode = false;
}

function renderBandStrip() {
  const strip = el("bandStrip");
  strip.innerHTML = "";
  bands.forEach((b, idx) => {
    const div = document.createElement("div");
    div.className = `band-pill ${idx === selectedBand ? "selected" : ""} ${!b.enabled ? "off" : ""}`;
    div.innerHTML = `<span class="b-num">B${idx + 1}</span><span class="b-freq">${formatFreq(b.freq)}</span>`;
    div.onclick = () => {
      selectedBand = idx;
      syncControlsFromBand();
    };
    strip.appendChild(div);
  });
}

function syncControlsFromBand() {
  const b = bands[selectedBand];
  el("activeBandLabel").textContent = selectedBand + 1;
  el("filterType").value = b.type;
  el("freqSlider").value = freqToSlider(b.freq);
  el("freqVal").textContent = b.freq >= 1000 ? `${(b.freq / 1000).toFixed(2)} kHz` : `${b.freq} Hz`;
  el("gainSlider").value = b.gain;
  el("gainVal").textContent = `${b.gain > 0 ? "+" : ""}${b.gain.toFixed(1)} dB`;
  el("qSlider").value = b.q;
  el("qVal").textContent = b.q.toFixed(2);

  const noGain = b.type === "highpass" || b.type === "lowpass" || b.type === "notch";
  el("gainSlider").disabled = noGain;

  const tBtn = el("bandToggleBtn");
  tBtn.textContent = b.enabled ? "Band Enabled" : "Band Muted";
  tBtn.className = b.enabled ? "btn btn-active" : "btn";

  const sBtn = el("soloBandBtn");
  sBtn.className = soloBandIndex === selectedBand ? "btn btn-warn" : "btn";

  renderBandStrip();
  if (!isRunning) drawEqAndRta();
}

// Custom Preset Storage
function loadCustomPresetsDropdown() {
  const sel = el("presetSelect");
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

// Event Bindings
el("engineBtn").onclick = async () => (isRunning ? stopAudioEngine() : startAudioEngine());
el("refreshDevicesBtn").onclick = refreshAudioDevices;

["inputSelect", "outputSelect", "channelMode"].forEach((id) => {
  el(id).onchange = async () => {
    if (isRunning) {
      await stopAudioEngine();
      await startAudioEngine();
    }
  };
});

el("phaseBtn").onclick = (e) => {
  phaseInverted = !phaseInverted;
  e.target.textContent = phaseInverted ? "Ø Phase: 180°" : "Ø Phase: 0°";
  e.target.className = phaseInverted ? "btn btn-warn" : "btn";
  if (phaseGainNode && audioCtx) phaseGainNode.gain.setTargetAtTime(phaseInverted ? -1 : 1, audioCtx.currentTime, 0.01);
};

el("limiterBtn").onclick = (e) => {
  limiterEnabled = !limiterEnabled;
  e.target.textContent = limiterEnabled ? "Limiter: ON" : "Limiter: OFF";
  e.target.className = limiterEnabled ? "btn btn-active" : "btn";
  if (limiterNode && audioCtx) {
    limiterNode.threshold.setTargetAtTime(limiterEnabled ? -1.5 : 0, audioCtx.currentTime, 0.01);
    limiterNode.ratio.setTargetAtTime(limiterEnabled ? 20 : 1, audioCtx.currentTime, 0.01);
  }
};

el("rtaBtn").onclick = (e) => {
  rtaEnabled = !rtaEnabled;
  e.target.textContent = rtaEnabled ? "RTA: ON" : "RTA: OFF";
  e.target.className = rtaEnabled ? "btn btn-active" : "btn";
  if (!isRunning) drawEqAndRta();
};

el("peakHoldBtn").onclick = (e) => {
  peakHoldEnabled = !peakHoldEnabled;
  e.target.className = peakHoldEnabled ? "btn btn-warn" : "btn";
};

el("preGain").oninput = (e) => {
  const db = parseFloat(e.target.value);
  el("preGainVal").textContent = `${db > 0 ? "+" : ""}${db.toFixed(1)} dB`;
  if (preGainNode && audioCtx) preGainNode.gain.setTargetAtTime(dbToGain(db), audioCtx.currentTime, 0.015);
};

el("masterGain").oninput = (e) => {
  const db = parseFloat(e.target.value);
  el("masterGainVal").textContent = `${db > 0 ? "+" : ""}${db.toFixed(1)} dB`;
  if (masterGainNode && audioCtx) masterGainNode.gain.setTargetAtTime(dbToGain(db), audioCtx.currentTime, 0.015);
};

el("filterType").onchange = (e) => {
  bands[selectedBand].type = e.target.value;
  syncControlsFromBand();
  applyAllFiltersToDSP();
};

el("freqSlider").oninput = (e) => {
  bands[selectedBand].freq = sliderToFreq(parseInt(e.target.value, 10));
  syncControlsFromBand();
  applyAllFiltersToDSP();
};

el("gainSlider").oninput = (e) => {
  bands[selectedBand].gain = parseFloat(e.target.value);
  syncControlsFromBand();
  applyAllFiltersToDSP();
};

el("qSlider").oninput = (e) => {
  bands[selectedBand].q = parseFloat(e.target.value);
  syncControlsFromBand();
  applyAllFiltersToDSP();
};

el("bandToggleBtn").onclick = () => {
  bands[selectedBand].enabled = !bands[selectedBand].enabled;
  syncControlsFromBand();
  applyAllFiltersToDSP();
};

el("soloBandBtn").onclick = () => {
  soloBandIndex = soloBandIndex === selectedBand ? -1 : selectedBand;
  syncControlsFromBand();
  applyAllFiltersToDSP();
};

el("abBtn").onclick = (e) => {
  const temp = JSON.parse(JSON.stringify(bands));
  bands = JSON.parse(JSON.stringify(slotBData));
  slotBData = temp;
  activeSlot = activeSlot === "A" ? "B" : "A";
  e.target.textContent = `A / B: ${activeSlot}`;
  e.target.className = activeSlot === "B" ? "btn btn-warn" : "btn";
  syncControlsFromBand();
  applyAllFiltersToDSP();
};

el("globalBypassBtn").onclick = (e) => {
  eqBypassed = !eqBypassed;
  e.target.className = eqBypassed ? "btn btn-warn" : "btn";
  e.target.textContent = eqBypassed ? "EQ Bypassed" : "Bypass EQ";
  if (!isRunning) drawEqAndRta();
  applyAllFiltersToDSP();
};

el("resetEqBtn").onclick = () => {
  bands = defaultBands();
  soloBandIndex = -1;
  el("presetSelect").value = "flat";
  syncControlsFromBand();
  applyAllFiltersToDSP();
};

el("presetSelect").onchange = (e) => {
  const val = e.target.value;
  soloBandIndex = -1;
  if (val.startsWith("custom:")) {
    const name = val.replace("custom:", "");
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (saved[name]) bands = JSON.parse(JSON.stringify(saved[name]));
  } else if (factoryPresets[val]) {
    bands = JSON.parse(JSON.stringify(factoryPresets[val]));
  }
  syncControlsFromBand();
  applyAllFiltersToDSP();
};

el("savePresetBtn").onclick = () => {
  const name = el("customPresetName").value.trim();
  if (!name) return;
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  saved[name] = JSON.parse(JSON.stringify(bands));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  el("customPresetName").value = "";
  loadCustomPresetsDropdown();
  el("presetSelect").value = `custom:${name}`;
};

const eqCanvas = el("eqCanvas");
eqCanvas.addEventListener("mousedown", handlePointerDown);
eqCanvas.addEventListener("mousemove", handlePointerMove);
window.addEventListener("mouseup", handlePointerUp);
eqCanvas.addEventListener("touchstart", handlePointerDown, { passive: false });
eqCanvas.addEventListener("touchmove", handlePointerMove, { passive: false });
window.addEventListener("touchend", handlePointerUp);

navigator.mediaDevices?.addEventListener("devicechange", refreshAudioDevices);

loadCustomPresetsDropdown();
syncControlsFromBand();
refreshAudioDevices();
