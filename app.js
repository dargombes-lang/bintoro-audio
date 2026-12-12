let audioCtx = null;
let mediaStream = null;
let sourceNode = null;
let preGainNode = null;
let phaseGainNode = null;
let hpfNode = null;
let lpfNode = null;
let eqFilterNodes = [];
let limiterNode = null;
let masterGainNode = null;
let inAnalyser = null;
let outAnalyser = null;
let destAudioEl = null;

let isRunning = false;
let eqBypassed = false;
let fbqEnabled = true;
let phaseInverted = false;
let limiterEnabled = true;
let rtaEnabled = true;
let peakHoldEnabled = false;
let faderRangeDb = 12; // ±12 dB atau ±6 dB (ala Behringer FBQ3102HD)
let selectedBand = 15; // Default band 500 Hz

let hpfFreq = 20;
let lpfFreq = 20000;

let activeSlot = "A";
let slotBState = null;
let peakBins = null;

const STORAGE_KEY = "bintoro_audio_32band_presets_v1";

// Standar ISO 32-Band 1/3 Octave Center Frequencies (16 Hz - 20 kHz)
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
    q: 4.32, // Standar Q 1/3 octave
    finePct: 0
  }));

let bands = createFlat32Bands();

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

slotBState = { bands: createFlat32Bands(), hpf: 20, lpf: 20000 };

const dbToGain = (db) => Math.pow(10, db / 20);
const el = (id) => document.getElementById(id);

// Bangun UI 32 Fader Vertikal ala Behringer
function build32FaderUI() {
  const grid = el("eq32Grid");
  grid.innerHTML = "";

  bands.forEach((b, idx) => {
    const col = document.createElement("div");
    col.className = `fader-col ${idx === selectedBand ? "selected" : ""}`;
    col.id = `fcol-${idx}`;

    const led = document.createElement("div");
    led.className = "fbq-led";
    led.id = `fbq-led-${idx}`;

    const dbLabel = document.createElement("div");
    dbLabel.className = "fader-db";
    dbLabel.id = `fdb-${idx}`;
    dbLabel.textContent = b.gain === 0 ? "0.0" : `${b.gain > 0 ? "+" : ""}${b.gain.toFixed(1)}`;

    const wrap = document.createElement("div");
    wrap.className = "v-slider-wrap";

    const slider = document.createElement("input");
    slider.type = "range";
    slider.className = "v-fader";
    slider.id = `fslider-${idx}`;
    slider.min = -faderRangeDb;
    slider.max = faderRangeDb;
    slider.step = 0.1;
    slider.value = Math.max(-faderRangeDb, Math.min(faderRangeDb, b.gain));

    slider.oninput = (e) => {
      e.stopPropagation();
      selectBand(idx);
      const val = parseFloat(e.target.value);
      bands[idx].gain = val;
      updateSingleFaderDisplay(idx);
      applyAllFiltersToDSP();
      if (!isRunning) drawEqAndRta();
    };

    wrap.appendChild(slider);

    const freqLbl = document.createElement("div");
    freqLbl.className = "fader-freq";
    freqLbl.textContent = formatFreqLabel(b.baseFreq);

    const idxLbl = document.createElement("div");
    idxLbl.className = "fader-band-idx";
    idxLbl.textContent = `${idx + 1}`;

    col.appendChild(led);
    col.appendChild(dbLabel);
    col.appendChild(wrap);
    col.appendChild(freqLbl);
    col.appendChild(idxLbl);

    col.onclick = () => selectBand(idx);
    grid.appendChild(col);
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

function selectBand(idx) {
  selectedBand = idx;
  document.querySelectorAll(".fader-col").forEach((c, i) => {
    c.classList.toggle("selected", i === idx);
  });
  const b = bands[idx];
  el("selBandIdx").textContent = idx + 1;
  el("bandQSlider").value = b.q;
  el("bandFineFreqSlider").value = b.finePct;
  el("selBandInfo").textContent = `${Math.round(b.freq)} Hz | Q: ${b.q.toFixed(2)}`;
}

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
  inAnalyser.fftSize = 4096;
  inAnalyser.smoothingTimeConstant = 0.78;
  peakBins = new Uint8Array(inAnalyser.frequencyBinCount);

  // Sweepable HPF & LPF
  hpfNode = audioCtx.createBiquadFilter();
  hpfNode.type = "highpass";
  hpfNode.frequency.value = hpfFreq;
  hpfNode.Q.value = 0.71;

  lpfNode = audioCtx.createBiquadFilter();
  lpfNode.type = "lowpass";
  lpfNode.frequency.value = lpfFreq;
  lpfNode.Q.value = 0.71;

  // 32 Peaking Filters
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
  masterGainNode.gain.value = dbToGain(parseFloat(el("masterGain").value));

  outAnalyser = audioCtx.createAnalyser();
  outAnalyser.fftSize = 4096;
  outAnalyser.smoothingTimeConstant = 0.8;

  // Rantai DSP: Input -> PreGain -> Phase -> InAnalyser -> HPF -> LPF -> 32-Band EQ -> Limiter -> Master -> OutAnalyser
  sourceNode.connect(preGainNode);
  preGainNode.connect(phaseGainNode);
  phaseGainNode.connect(inAnalyser);
  inAnalyser.connect(hpfNode);
  hpfNode.connect(lpfNode);

  let current = lpfNode;
  eqFilterNodes.forEach((fn) => {
    current.connect(fn);
    current = fn;
  });

  current.connect(limiterNode);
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
  clearFbqLeds();
  drawEqAndRta();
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
    el(`fbq-led-${i}`)?.classList.remove("lit");
    el(`fcol-${i}`)?.classList.remove("fbq-hot");
  }
}

// Behringer FBQ Feedback Detection System: menyalakan LED merah pada pita frekuensi dengan energi puncak berlebih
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
    el(`fbq-led-${idx}`)?.classList.toggle("lit", isHot);
    el(`fcol-${idx}`)?.classList.toggle("fbq-hot", isHot);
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

    el("inMeterFill").style.width = `${Math.max(0, Math.min(100, ((inDb + 60) / 60) * 100))}%`;
    el("outMeterFill").style.width = `${Math.max(0, Math.min(100, ((outDb + 60) / 60) * 100))}%`;

    const inStr = inDb <= -90 ? "-inf" : inDb.toFixed(1);
    const outStr = outDb <= -90 ? "-inf" : outDb.toFixed(1);
    el("dbReadout").textContent = `IN: ${inStr} dB | OUT: ${outStr} dB`;
  }

  drawEqAndRta();
  requestAnimationFrame(renderVisualLoop);
}

function drawEqAndRta() {
  const canvas = el("eqCanvas");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  // Grid Logaritmik 16 Hz - 20 kHz
  const minF = 16;
  const maxF = 20000;
  const logRange = Math.log10(maxF / minF);

  const gridFreqs = [20, 31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  ctx.font = "11px sans-serif";
  ctx.textAlign = "center";

  gridFreqs.forEach((f) => {
    const x = (Math.log10(f / minF) / logRange) * w;
    ctx.strokeStyle = "#1a202c";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();

    ctx.fillStyle = "#525e75";
    ctx.fillText(formatFreqLabel(f), x, h - 5);
  });

  [-12, -6, 0, 6, 12].forEach((db) => {
    const y = h / 2 - (db / 16) * (h / 2);
    ctx.strokeStyle = db === 0 ? "#2e384d" : "#1a202c";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  });

  // RTA Spectrum + FBQ Feed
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
      grad.addColorStop(0, "rgba(0, 229, 255, 0.30)");
      grad.addColorStop(1, "rgba(0, 229, 255, 0.02)");
      ctx.fillStyle = grad;
      ctx.fill();

      if (peakHoldEnabled) {
        ctx.beginPath();
        ctx.strokeStyle = "rgba(255, 171, 0, 0.7)";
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

  // Kurva Respons Gabungan HPF + LPF + 32-Band EQ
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
  ctx.strokeStyle = eqBypassed ? "#64748b" : "#00e5ff";
  ctx.lineWidth = 2.8;
  ctx.shadowColor = eqBypassed ? "transparent" : "rgba(0, 229, 255, 0.5)";
  ctx.shadowBlur = 7;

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

function syncAllUI() {
  bands.forEach((_, idx) => updateSingleFaderDisplay(idx));
  el("hpfSlider").value = hpfFreq;
  el("hpfVal").textContent = hpfFreq <= 20 ? "20 Hz (OFF)" : `${hpfFreq} Hz`;
  el("lpfSlider").value = lpfFreq;
  el("lpfVal").textContent = lpfFreq >= 20000 ? "20.0 kHz (OFF)" : `${(lpfFreq / 1000).toFixed(1)} kHz`;
  selectBand(selectedBand);
  if (!isRunning) drawEqAndRta();
}

// Event Listeners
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

el("fbqBtn").onclick = (e) => {
  fbqEnabled = !fbqEnabled;
  e.target.textContent = fbqEnabled ? "FBQ: ON" : "FBQ: OFF";
  e.target.className = fbqEnabled ? "btn btn-fbq" : "btn";
  if (!fbqEnabled) clearFbqLeds();
};

el("rangeBtn").onclick = (e) => {
  faderRangeDb = faderRangeDb === 12 ? 6 : 12;
  e.target.textContent = `Range: ±${faderRangeDb}dB`;
  e.target.className = faderRangeDb === 6 ? "btn btn-warn" : "btn";
  bands.forEach((b, idx) => {
    b.gain = Math.max(-faderRangeDb, Math.min(faderRangeDb, b.gain));
    updateSingleFaderDisplay(idx);
  });
  applyAllFiltersToDSP();
  if (!isRunning) drawEqAndRta();
};

el("phaseBtn").onclick = (e) => {
  phaseInverted = !phaseInverted;
  e.target.textContent = phaseInverted ? "Ø 180°" : "Ø 0°";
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

el("hpfSlider").oninput = (e) => {
  hpfFreq = parseInt(e.target.value, 10);
  el("hpfVal").textContent = hpfFreq <= 20 ? "20 Hz (OFF)" : `${hpfFreq} Hz`;
  applyAllFiltersToDSP();
  if (!isRunning) drawEqAndRta();
};

el("lpfSlider").oninput = (e) => {
  lpfFreq = parseInt(e.target.value, 10);
  el("lpfVal").textContent = lpfFreq >= 20000 ? "20.0 kHz (OFF)" : `${(lpfFreq / 1000).toFixed(1)} kHz`;
  applyAllFiltersToDSP();
  if (!isRunning) drawEqAndRta();
};

el("bandQSlider").oninput = (e) => {
  const b = bands[selectedBand];
  b.q = parseFloat(e.target.value);
  el("selBandInfo").textContent = `${Math.round(b.freq)} Hz | Q: ${b.q.toFixed(2)}`;
  applyAllFiltersToDSP();
  if (!isRunning) drawEqAndRta();
};

el("bandFineFreqSlider").oninput = (e) => {
  const b = bands[selectedBand];
  b.finePct = parseFloat(e.target.value);
  b.freq = b.baseFreq * (1 + b.finePct / 100);
  el("selBandInfo").textContent = `${Math.round(b.freq)} Hz | Q: ${b.q.toFixed(2)}`;
  applyAllFiltersToDSP();
  if (!isRunning) drawEqAndRta();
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
  e.target.textContent = `A / B: ${activeSlot}`;
  e.target.className = activeSlot === "B" ? "btn btn-warn" : "btn";
  syncAllUI();
  applyAllFiltersToDSP();
};

el("globalBypassBtn").onclick = (e) => {
  eqBypassed = !eqBypassed;
  e.target.textContent = eqBypassed ? "EQ In/Out: BYPASS" : "EQ In/Out: ON";
  e.target.className = eqBypassed ? "btn btn-warn" : "btn";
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
build32FaderUI();
loadCustomPresetsDropdown();
selectBand(15);
drawEqAndRta();
refreshAudioDevices();
