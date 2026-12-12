let audioCtx = null;
let mediaStream = null;
let sourceNode = null;
let preGainNode = null;
let masterGainNode = null;
let analyserNode = null;
let filterNodes = [];
let destAudioEl = null;

let isRunning = false;
let eqBypassed = false;
let selectedBand = 0;

// Konfigurasi default 8-Band Parametric EQ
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

const presets = {
  flat: defaultBands(),
  vocal: [
    { type: "highpass",  freq: 95,    gain: 0,   q: 0.8, enabled: true },
    { type: "lowshelf",  freq: 160,   gain: -2.5,q: 0.8, enabled: true },
    { type: "peaking",   freq: 320,   gain: -3.0,q: 2.2, enabled: true },
    { type: "peaking",   freq: 1200,  gain: 1.5, q: 1.4, enabled: true },
    { type: "peaking",   freq: 3500,  gain: 4.0, q: 1.6, enabled: true },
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
    { type: "notch",     freq: 2400,  gain: -6.0,q: 8.0, enabled: true },
    { type: "peaking",   freq: 3800,  gain: 2.5, q: 1.6, enabled: true },
    { type: "notch",     freq: 6200,  gain: -5.0,q: 8.0, enabled: true },
    { type: "highshelf", freq: 9500,  gain: 1.5, q: 0.8, enabled: true },
    { type: "lowpass",   freq: 16500, gain: 0,   q: 0.8, enabled: true }
  ]
};

// Konversi skala logaritmik 20Hz - 20kHz
const freqToSlider = (f) => Math.round((Math.log10(f / 20) / Math.log10(1000)) * 1000);
const sliderToFreq = (v) => Math.round(20 * Math.pow(1000, v / 1000));
const dbToGain = (db) => Math.pow(10, db / 20);

const el = (id) => document.getElementById(id);

// Scan daftar perangkat input & output HP
async function refreshAudioDevices() {
  try {
    // Minta izin mikrofon terlebih dahulu agar label perangkat terbaca
    const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    tempStream.getTracks().forEach((t) => t.stop());

    const devices = await navigator.mediaDevices.enumerateDevices();
    const inputSel = el("inputSelect");
    const outputSel = el("outputSelect");

    const prevIn = inputSel.value;
    const prevOut = outputSel.value;

    inputSel.innerHTML = "";
    outputSel.innerHTML = "";

    let inCount = 1;
    let outCount = 1;

    devices.forEach((dev) => {
      const opt = document.createElement("option");
      opt.value = dev.deviceId;
      if (dev.kind === "audioinput") {
        opt.textContent = dev.label || `Input Perangkat ${inCount++}`;
        inputSel.appendChild(opt);
      } else if (dev.kind === "audiooutput") {
        opt.textContent = dev.label || `Output Perangkat ${outCount++}`;
        outputSel.appendChild(opt);
      }
    });

    if (outputSel.options.length === 0) {
      const defOpt = document.createElement("option");
      defOpt.value = "default";
      defOpt.textContent = "Default Android Output (Speaker / Jack / BT)";
      outputSel.appendChild(defOpt);
    }

    if (prevIn) inputSel.value = prevIn;
    if (prevOut) outputSel.value = prevOut;

    el("routingStatus").textContent = `Status: ${inputSel.options.length} input terdeteksi`;
  } catch (err) {
    el("routingStatus").textContent = "Status: Izin mikrofon ditolak atau belum aktif";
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

  el("sampleRateBadge").textContent = `${audioCtx.sampleRate} Hz`;

  sourceNode = audioCtx.createMediaStreamSource(mediaStream);
  preGainNode = audioCtx.createGain();
  preGainNode.gain.value = dbToGain(parseFloat(el("preGain").value));

  filterNodes = bands.map(() => audioCtx.createBiquadFilter());
  masterGainNode = audioCtx.createGain();
  masterGainNode.gain.value = dbToGain(parseFloat(el("masterGain").value));

  analyserNode = audioCtx.createAnalyser();
  analyserNode.fftSize = 1024;

  // Hubungkan rantai DSP: Input -> PreGain -> 8-Band EQ -> MasterGain -> Analyser -> Output
  sourceNode.connect(preGainNode);
  let lastNode = preGainNode;
  filterNodes.forEach((fn) => {
    lastNode.connect(fn);
    lastNode = fn;
  });
  lastNode.connect(masterGainNode);
  masterGainNode.connect(analyserNode);

  // Routing ke output yang dipilih
  const outputId = el("outputSelect").value;
  if (typeof HTMLMediaElement.prototype.setSinkId === "function" && outputId && outputId !== "default") {
    const streamDest = audioCtx.createMediaStreamDestination();
    masterGainNode.connect(streamDest);
    destAudioEl = new Audio();
    destAudioEl.srcObject = streamDest.stream;
    await destAudioEl.setSinkId(outputId);
    await destAudioEl.play();
  } else {
    masterGainNode.connect(audioCtx.destination);
  }

  applyAllFiltersToDSP();
  isRunning = true;
  el("engineBtn").textContent = "ENGINE ON";
  el("engineBtn").classList.add("active");
  el("routingStatus").textContent = `Aktif: ${el("inputSelect").selectedOptions[0]?.text || "Mic"}`;
  renderMeterLoop();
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
  el("meterFill").style.width = "0%";
  el("dbReadout").textContent = "-inf dBFS";
  el("routingStatus").textContent = "Status: Engine dimatikan";
}

function applyAllFiltersToDSP() {
  if (!audioCtx || filterNodes.length === 0) return;
  const now = audioCtx.currentTime;

  bands.forEach((b, i) => {
    const node = filterNodes[i];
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

function renderMeterLoop() {
  if (!isRunning || !analyserNode) return;
  const data = new Float32Array(analyserNode.fftSize);
  analyserNode.getFloatTimeDomainData(data);

  let sumSq = 0;
  for (let i = 0; i < data.length; i++) sumSq += data[i] * data[i];
  const rms = Math.sqrt(sumSq / data.length);
  const db = rms > 0.00001 ? 20 * Math.log10(rms) : -100;

  const pct = Math.max(0, Math.min(100, ((db + 60) / 60) * 100));
  el("meterFill").style.width = `${pct}%`;
  el("dbReadout").textContent = db <= -90 ? "-inf dBFS" : `${db.toFixed(1)} dBFS`;

  requestAnimationFrame(renderMeterLoop);
}

// Render kurva respons frekuensi 8-Band EQ di Canvas
function drawEqCurve() {
  const canvas = el("eqCanvas");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  // Grid frekuensi & dB
  ctx.strokeStyle = "#1d2330";
  ctx.lineWidth = 1;
  const gridFreqs = [30, 60, 100, 250, 500, 1000, 2500, 5000, 10000, 16000];
  gridFreqs.forEach((f) => {
    const x = (Math.log10(f / 20) / Math.log10(1000)) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  });

  [-12, -6, 0, 6, 12].forEach((db) => {
    const y = h / 2 - (db / 20) * (h / 2);
    ctx.strokeStyle = db === 0 ? "#313b4f" : "#1d2330";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  });

  // Hitung respons frekuensi gabungan memakai OfflineAudioContext
  const offline = new OfflineAudioContext(1, 1, 48000);
  const numPts = 220;
  const freqs = new Float32Array(numPts);
  for (let i = 0; i < numPts; i++) {
    freqs[i] = 20 * Math.pow(1000, i / (numPts - 1));
  }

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

  // Gambar kurva utama
  ctx.beginPath();
  ctx.strokeStyle = eqBypassed ? "#667085" : "#00e5ff";
  ctx.lineWidth = 3;
  for (let i = 0; i < numPts; i++) {
    const x = (i / (numPts - 1)) * w;
    const db = 20 * Math.log10(Math.max(totalMag[i], 0.0001));
    const y = h / 2 - (db / 20) * (h / 2);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Gambar titik setiap band
  bands.forEach((b, idx) => {
    const x = (Math.log10(b.freq / 20) / Math.log10(1000)) * w;
    const displayDb = (b.type === "highpass" || b.type === "lowpass" || b.type === "notch") ? 0 : b.gain;
    const y = h / 2 - (displayDb / 20) * (h / 2);

    ctx.beginPath();
    ctx.arc(x, y, idx === selectedBand ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = !b.enabled ? "#475467" : (idx === selectedBand ? "#ff9100" : "#00e5ff");
    ctx.fill();
  });
}

function renderBandTabs() {
  const wrap = el("bandTabs");
  wrap.innerHTML = "";
  bands.forEach((b, idx) => {
    const btn = document.createElement("div");
    btn.className = `band-tab ${idx === selectedBand ? "active" : ""} ${!b.enabled ? "bypassed" : ""}`;
    btn.textContent = `B${idx + 1}`;
    btn.onclick = () => {
      selectedBand = idx;
      syncControlsFromBand();
    };
    wrap.appendChild(btn);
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

  const disableGain = b.type === "highpass" || b.type === "lowpass" || b.type === "notch";
  el("gainSlider").disabled = disableGain;

  const tBtn = el("bandToggleBtn");
  tBtn.textContent = b.enabled ? "Band: ON" : "Band: OFF";
  tBtn.className = b.enabled ? "on" : "";

  renderBandTabs();
  drawEqCurve();
}

// Event Listeners
el("engineBtn").onclick = async () => {
  if (isRunning) await stopAudioEngine();
  else await startAudioEngine();
};

el("refreshDevicesBtn").onclick = refreshAudioDevices;

el("inputSelect").onchange = async () => {
  if (isRunning) {
    await stopAudioEngine();
    await startAudioEngine();
  }
};

el("outputSelect").onchange = async () => {
  if (isRunning) {
    await stopAudioEngine();
    await startAudioEngine();
  }
};

el("channelMode").onchange = async () => {
  if (isRunning) {
    await stopAudioEngine();
    await startAudioEngine();
  }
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

el("globalBypassBtn").onclick = (e) => {
  eqBypassed = !eqBypassed;
  e.target.className = eqBypassed ? "bypass-on" : "";
  e.target.textContent = eqBypassed ? "EQ Bypassed" : "Bypass Semua EQ";
  drawEqCurve();
  applyAllFiltersToDSP();
};

el("resetEqBtn").onclick = () => {
  bands = defaultBands();
  el("presetSelect").value = "flat";
  syncControlsFromBand();
  applyAllFiltersToDSP();
};

el("presetSelect").onchange = (e) => {
  const key = e.target.value;
  bands = JSON.parse(JSON.stringify(presets[key]));
  syncControlsFromBand();
  applyAllFiltersToDSP();
};

navigator.mediaDevices?.addEventListener("devicechange", refreshAudioDevices);

// Inisialisasi tampilan awal
syncControlsFromBand();
refreshAudioDevices();
