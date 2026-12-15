(() => {
  "use strict";

  const STORAGE_KEY = "bintoro_audio_cawet_proo_state_v1";

  const FREQ_32 = [
    20, 25, 31.5, 40, 50, 63, 80, 100,
    125, 160, 200, 250, 315, 400, 500, 630,
    800, 1000, 1250, 1600, 2000, 2500, 3150, 4000,
    5000, 6300, 8000, 10000, 12500, 16000, 18000, 20000
  ];

  const DEFAULT_PEQ = [
    { id: 1, name: "Band 1 — Sub/Low", type: "lowshelf", freq: 75, gain: 2.0, q: 0.8, enabled: true },
    { id: 2, name: "Band 2 — Low-Mid", type: "peaking", freq: 240, gain: -1.5, q: 1.4, enabled: true },
    { id: 3, name: "Band 3 — Presence", type: "peaking", freq: 3200, gain: 1.5, q: 1.2, enabled: true },
    { id: 4, name: "Band 4 — Air/High", type: "highshelf", freq: 11500, gain: 2.0, q: 0.9, enabled: true }
  ];

  const state = {
    geqBypass: false,
    geqGains: new Array(32).fill(0),
    subEnabled: true,
    bassFreq: 60,
    bassGain: 6.0,
    subDrive: 25,
    subCutoff: 95,
    subLevel: 2.0,
    subPhaseInverted: false,
    musicGain: 0.0,
    micGain: 0.0,
    masterGain: 0.0,
    limiterCeiling: -0.5,
    peqEnabled: true,
    peqBands: structuredClone(DEFAULT_PEQ)
  };

  let audioCtx = null;
  let isPowered = false;
  let loopbackStream = null;
  let micStream = null;

  // Audio Nodes
  let musicSourceNode = null;
  let musicInputGain = null;
  let geqFilters = [];
  let geqOutGain = null;

  // Subwoofer & Bass Booster Nodes
  let bassBoostFilter = null;
  let subCrossoverFilter = null;
  let subShaperNode = null;
  let subPolarityGain = null;
  let subLevelGain = null;
  let bassChainOutGain = null;

  // Master Parametric EQ (Prametrix) Nodes
  let peqNodes = [];
  let peqOutGain = null;

  // Direct Mic & Master Out Nodes
  let micSourceNode = null;
  let micDirectGain = null;
  let masterSumGain = null;
  let masterLimiter = null;
  let masterOutGain = null;
  let analyserNode = null;

  // UI Refs
  const el = {
    engineLed: document.getElementById("engineLed"),
    engineStatusText: document.getElementById("engineStatusText"),
    clipLed: document.getElementById("clipLed"),
    btnPower: document.getElementById("btnPower"),
    btnLoopback: document.getElementById("btnLoopback"),
    btnMic: document.getElementById("btnMic"),
    presetSelect: document.getElementById("presetSelect"),
    btnResetAll: document.getElementById("btnResetAll"),
    btnBypassGeq: document.getElementById("btnBypassGeq"),
    btnFlatGeq: document.getElementById("btnFlatGeq"),
    geqContainer: document.getElementById("geqContainer"),
    rtaCanvas: document.getElementById("rtaCanvas"),
    btnSubToggle: document.getElementById("btnSubToggle"),
    bassFreq: document.getElementById("bassFreq"),
    bassGain: document.getElementById("bassGain"),
    subDrive: document.getElementById("subDrive"),
    subCutoff: document.getElementById("subCutoff"),
    subLevel: document.getElementById("subLevel"),
    btnSubPhase: document.getElementById("btnSubPhase"),
    valBassFreq: document.getElementById("valBassFreq"),
    valBassGain: document.getElementById("valBassGain"),
    valSubDrive: document.getElementById("valSubDrive"),
    valSubCutoff: document.getElementById("valSubCutoff"),
    valSubLevel: document.getElementById("valSubLevel"),
    valSubPhase: document.getElementById("valSubPhase"),
    musicGain: document.getElementById("musicGain"),
    micGain: document.getElementById("micGain"),
    masterGain: document.getElementById("masterGain"),
    limiterCeiling: document.getElementById("limiterCeiling"),
    valMusicGain: document.getElementById("valMusicGain"),
    valMicGain: document.getElementById("valMicGain"),
    valMasterGain: document.getElementById("valMasterGain"),
    valLimiterCeiling: document.getElementById("valLimiterCeiling"),
    btnPeqToggle: document.getElementById("btnPeqToggle"),
    btnPeqReset: document.getElementById("btnPeqReset"),
    peqContainer: document.getElementById("peqContainer")
  };

  function dbToGain(db) {
    return Math.pow(10, db / 20);
  }

  function formatFreq(hz) {
    return hz >= 1000 ? `${(hz / 1000).toFixed(hz % 1000 === 0 ? 0 : 1)}k` : `${hz}`;
  }

  function makeSaturationCurve(drivePercent) {
    const amount = Math.max(0, Math.min(100, drivePercent)) / 100;
    const k = amount * 14;
    const samples = 44100;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      if (k === 0) {
        curve[i] = x;
      } else {
        curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
      }
    }
    return curve;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.geqGains) && parsed.geqGains.length === 32) {
        state.geqGains = parsed.geqGains.map(Number);
      }
      if (Array.isArray(parsed.peqBands) && parsed.peqBands.length === 4) {
        state.peqBands = parsed.peqBands;
      }
      const scalarKeys = [
        "geqBypass", "subEnabled", "bassFreq", "bassGain", "subDrive",
        "subCutoff", "subLevel", "subPhaseInverted", "musicGain", "micGain",
        "masterGain", "limiterCeiling", "peqEnabled"
      ];
      for (const key of scalarKeys) {
        if (key in parsed) {
          state[key] = parsed[key];
        }
      }
    } catch (_) {
      // Ignore corrupt saved state
    }
  }

  function buildGeqUI() {
    el.geqContainer.innerHTML = "";
    FREQ_32.forEach((freq, idx) => {
      const band = document.createElement("div");
      band.className = "geq-band";

      const valLabel = document.createElement("div");
      valLabel.className = "geq-gain-val";
      valLabel.id = `geqVal-${idx}`;
      valLabel.textContent = `${state.geqGains[idx] > 0 ? "+" : ""}${state.geqGains[idx].toFixed(1)}`;

      const slider = document.createElement("input");
      slider.type = "range";
      slider.className = "v-slider";
      slider.min = "-12";
      slider.max = "12";
      slider.step = "0.5";
      slider.value = state.geqGains[idx];
      slider.dataset.idx = idx;

      slider.addEventListener("input", (e) => {
        const i = Number(e.target.dataset.idx);
        const gainVal = Number(e.target.value);
        state.geqGains[i] = gainVal;
        valLabel.textContent = `${gainVal > 0 ? "+" : ""}${gainVal.toFixed(1)}`;
        syncAudioParams();
        saveState();
      });

      slider.addEventListener("dblclick", () => {
        state.geqGains[idx] = 0;
        slider.value = 0;
        valLabel.textContent = "0.0";
        syncAudioParams();
        saveState();
      });

      const freqLabel = document.createElement("div");
      freqLabel.className = "geq-freq-lbl";
      freqLabel.textContent = formatFreq(freq);

      band.append(valLabel, slider, freqLabel);
      el.geqContainer.appendChild(band);
    });
  }

  function buildPeqUI() {
    el.peqContainer.innerHTML = "";
    state.peqBands.forEach((band, index) => {
      const card = document.createElement("div");
      card.className = "peq-card";

      const head = document.createElement("div");
      head.className = "peq-card-head";

      const title = document.createElement("span");
      title.textContent = band.name;

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.textContent = band.enabled ? "ON" : "OFF";
      toggleBtn.className = band.enabled ? "active" : "";
      toggleBtn.style.padding = "3px 8px";
      toggleBtn.style.fontSize = "0.72rem";
      toggleBtn.addEventListener("click", () => {
        band.enabled = !band.enabled;
        toggleBtn.textContent = band.enabled ? "ON" : "OFF";
        toggleBtn.className = band.enabled ? "active" : "";
        syncAudioParams();
        saveState();
      });

      head.append(title, toggleBtn);

      // Filter Type
      const typeRow = document.createElement("div");
      typeRow.className = "peq-row";
      const typeSelect = document.createElement("select");
      typeSelect.style.width = "100%";
      [
        { value: "peaking", label: "Bell / Peaking" },
        { value: "lowshelf", label: "Low Shelf" },
        { value: "highshelf", label: "High Shelf" },
        { value: "notch", label: "Notch" }
      ].forEach((opt) => {
        const option = document.createElement("option");
        option.value = opt.value;
        option.textContent = `Filter: ${opt.label}`;
        if (band.type === opt.value) option.selected = true;
        typeSelect.appendChild(option);
      });
      typeSelect.addEventListener("change", (e) => {
        band.type = e.target.value;
        syncAudioParams();
        saveState();
      });
      typeRow.appendChild(typeSelect);

      // Frequency
      const freqRow = document.createElement("div");
      freqRow.className = "peq-row";
      freqRow.innerHTML = `
        <div class="ctrl-top">
          <span class="ctrl-label">Freq</span>
          <span class="ctrl-value" id="peqFreqVal-${index}">${band.freq} Hz</span>
        </div>
      `;
      const freqSlider = document.createElement("input");
      freqSlider.type = "range";
      freqSlider.className = "h-slider";
      freqSlider.min = "20";
      freqSlider.max = "18000";
      freqSlider.step = "1";
      freqSlider.value = band.freq;
      freqSlider.addEventListener("input", (e) => {
        band.freq = Number(e.target.value);
        document.getElementById(`peqFreqVal-${index}`).textContent = `${band.freq} Hz`;
        syncAudioParams();
        saveState();
      });
      freqRow.appendChild(freqSlider);

      // Gain
      const gainRow = document.createElement("div");
      gainRow.className = "peq-row";
      gainRow.innerHTML = `
        <div class="ctrl-top">
          <span class="ctrl-label">Gain</span>
          <span class="ctrl-value" id="peqGainVal-${index}">${band.gain > 0 ? "+" : ""}${band.gain.toFixed(1)} dB</span>
        </div>
      `;
      const gainSlider = document.createElement("input");
      gainSlider.type = "range";
      gainSlider.className = "h-slider";
      gainSlider.min = "-15";
      gainSlider.max = "15";
      gainSlider.step = "0.5";
      gainSlider.value = band.gain;
      gainSlider.addEventListener("input", (e) => {
        band.gain = Number(e.target.value);
        document.getElementById(`peqGainVal-${index}`).textContent = `${band.gain > 0 ? "+" : ""}${band.gain.toFixed(1)} dB`;
        syncAudioParams();
        saveState();
      });
      gainRow.appendChild(gainSlider);

      // Q Factor
      const qRow = document.createElement("div");
      qRow.className = "peq-row";
      qRow.innerHTML = `
        <div class="ctrl-top">
          <span class="ctrl-label">Q Factor</span>
          <span class="ctrl-value" id="peqQVal-${index}">${band.q.toFixed(2)}</span>
        </div>
      `;
      const qSlider = document.createElement("input");
      qSlider.type = "range";
      qSlider.className = "h-slider";
      qSlider.min = "0.3";
      qSlider.max = "10.0";
      qSlider.step = "0.05";
      qSlider.value = band.q;
      qSlider.addEventListener("input", (e) => {
        band.q = Number(e.target.value);
        document.getElementById(`peqQVal-${index}`).textContent = band.q.toFixed(2);
        syncAudioParams();
        saveState();
      });
      qRow.appendChild(qSlider);

      card.append(head, typeRow, freqRow, gainRow, qRow);
      el.peqContainer.appendChild(card);
    });
  }

  function syncUIFromState() {
    el.bassFreq.value = state.bassFreq;
    el.bassGain.value = state.bassGain;
    el.subDrive.value = state.subDrive;
    el.subCutoff.value = state.subCutoff;
    el.subLevel.value = state.subLevel;

    el.valBassFreq.textContent = `${state.bassFreq} Hz`;
    el.valBassGain.textContent = `${state.bassGain >= 0 ? "+" : ""}${state.bassGain.toFixed(1)} dB`;
    el.valSubDrive.textContent = `${state.subDrive}%`;
    el.valSubCutoff.textContent = `${state.subCutoff} Hz`;
    el.valSubLevel.textContent = `${state.subLevel >= 0 ? "+" : ""}${state.subLevel.toFixed(1)} dB`;
    el.valSubPhase.textContent = state.subPhaseInverted ? "180° Inverted" : "0° Normal";

    el.btnSubToggle.textContent = state.subEnabled ? "Sub / Bass ON" : "Sub / Bass BYPASS";
    el.btnSubToggle.classList.toggle("active", state.subEnabled);
    el.btnSubPhase.textContent = state.subPhaseInverted ? "Phase: 180°" : "Phase: 0°";
    el.btnSubPhase.classList.toggle("active", state.subPhaseInverted);

    el.musicGain.value = state.musicGain;
    el.micGain.value = state.micGain;
    el.masterGain.value = state.masterGain;
    el.limiterCeiling.value = state.limiterCeiling;

    el.valMusicGain.textContent = `${state.musicGain >= 0 ? "+" : ""}${state.musicGain.toFixed(1)} dB`;
    el.valMicGain.textContent = `${state.micGain >= 0 ? "+" : ""}${state.micGain.toFixed(1)} dB`;
    el.valMasterGain.textContent = `${state.masterGain >= 0 ? "+" : ""}${state.masterGain.toFixed(1)} dB`;
    el.valLimiterCeiling.textContent = `${state.limiterCeiling.toFixed(1)} dB`;

    el.btnBypassGeq.textContent = state.geqBypass ? "GEQ Bypassed" : "GEQ Active";
    el.btnBypassGeq.classList.toggle("bypass-on", state.geqBypass);

    el.btnPeqToggle.textContent = state.peqEnabled ? "Parametric EQ ON" : "Parametric EQ BYPASS";
    el.btnPeqToggle.classList.toggle("active", state.peqEnabled);

    buildGeqUI();
    buildPeqUI();
  }

  function initAudioEngine() {
    if (audioCtx) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass({ latencyHint: "interactive" });

    musicInputGain = audioCtx.createGain();
    geqOutGain = audioCtx.createGain();

    // 32-Band Graphic EQ Chain
    geqFilters = FREQ_32.map((freq) => {
      const filter = audioCtx.createBiquadFilter();
      filter.type = "peaking";
      filter.frequency.value = freq;
      filter.Q.value = 4.32;
      filter.gain.value = 0;
      return filter;
    });

    musicInputGain.connect(geqFilters[0]);
    for (let i = 0; i < geqFilters.length - 1; i++) {
      geqFilters[i].connect(geqFilters[i + 1]);
    }
    geqFilters[geqFilters.length - 1].connect(geqOutGain);

    // Subwoofer & Bass Booster Chain (parallel sub branch + main bass-boosted path)
    bassBoostFilter = audioCtx.createBiquadFilter();
    bassBoostFilter.type = "lowshelf";
    bassBoostFilter.frequency.value = state.bassFreq;
    bassBoostFilter.gain.value = state.bassGain;

    subCrossoverFilter = audioCtx.createBiquadFilter();
    subCrossoverFilter.type = "lowpass";
    subCrossoverFilter.frequency.value = state.subCutoff;
    subCrossoverFilter.Q.value = 0.707;

    subShaperNode = audioCtx.createWaveShaper();
    subShaperNode.curve = makeSaturationCurve(state.subDrive);
    subShaperNode.oversample = "2x";

    subPolarityGain = audioCtx.createGain();
    subPolarityGain.gain.value = state.subPhaseInverted ? -1 : 1;

    subLevelGain = audioCtx.createGain();
    subLevelGain.gain.value = dbToGain(state.subLevel);

    bassChainOutGain = audioCtx.createGain();

    // Main music path through Bass Booster
    geqOutGain.connect(bassBoostFilter);
    bassBoostFilter.connect(bassChainOutGain);

    // Dedicated Subwoofer path (LPF -> Harmonic Shaper -> Phase -> Sub Level -> Summing)
    geqOutGain.connect(subCrossoverFilter);
    subCrossoverFilter.connect(subShaperNode);
    subShaperNode.connect(subPolarityGain);
    subPolarityGain.connect(subLevelGain);
    subLevelGain.connect(bassChainOutGain);

    // Master Parametric EQ (Prametrix) Chain
    peqNodes = state.peqBands.map((band) => {
      const node = audioCtx.createBiquadFilter();
      node.type = band.type;
      node.frequency.value = band.freq;
      node.Q.value = band.q;
      node.gain.value = band.enabled ? band.gain : 0;
      return node;
    });

    peqOutGain = audioCtx.createGain();

    bassChainOutGain.connect(peqNodes[0]);
    for (let i = 0; i < peqNodes.length - 1; i++) {
      peqNodes[i].connect(peqNodes[i + 1]);
    }
    peqNodes[peqNodes.length - 1].connect(peqOutGain);

    // Master Summing + Direct Mic (bypassing GEQ/Sub/Prametrix for minimal latency)
    masterSumGain = audioCtx.createGain();
    micDirectGain = audioCtx.createGain();
    masterLimiter = audioCtx.createDynamicsCompressor();
    masterLimiter.threshold.value = state.limiterCeiling;
    masterLimiter.knee.value = 1.5;
    masterLimiter.ratio.value = 20;
    masterLimiter.attack.value = 0.002;
    masterLimiter.release.value = 0.08;

    masterOutGain = audioCtx.createGain();
    analyserNode = audioCtx.createAnalyser();
    analyserNode.fftSize = 2048;
    analyserNode.smoothingTimeConstant = 0.82;

    peqOutGain.connect(masterSumGain);
    micDirectGain.connect(masterSumGain);
    masterSumGain.connect(masterLimiter);
    masterLimiter.connect(masterOutGain);
    masterOutGain.connect(analyserNode);
    analyserNode.connect(audioCtx.destination);

    syncAudioParams();
  }

  function syncAudioParams() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    musicInputGain.gain.setTargetAtTime(dbToGain(state.musicGain), now, 0.015);
    micDirectGain.gain.setTargetAtTime(dbToGain(state.micGain), now, 0.01);
    masterOutGain.gain.setTargetAtTime(dbToGain(state.masterGain), now, 0.015);

    // 32-Band GEQ
    geqFilters.forEach((filter, i) => {
      const targetGain = state.geqBypass ? 0 : state.geqGains[i];
      filter.gain.setTargetAtTime(targetGain, now, 0.015);
    });

    // Subwoofer & Bass Booster
    if (state.subEnabled) {
      bassBoostFilter.frequency.setTargetAtTime(state.bassFreq, now, 0.015);
      bassBoostFilter.gain.setTargetAtTime(state.bassGain, now, 0.015);
      subCrossoverFilter.frequency.setTargetAtTime(state.subCutoff, now, 0.015);
      subShaperNode.curve = makeSaturationCurve(state.subDrive);
      subPolarityGain.gain.setTargetAtTime(state.subPhaseInverted ? -1 : 1, now, 0.01);
      subLevelGain.gain.setTargetAtTime(dbToGain(state.subLevel), now, 0.015);
    } else {
      bassBoostFilter.gain.setTargetAtTime(0, now, 0.015);
      subLevelGain.gain.setTargetAtTime(0, now, 0.015);
    }

    // Master Parametric EQ (Prametrix)
    peqNodes.forEach((node, idx) => {
      const band = state.peqBands[idx];
      if (!band) return;
      node.type = band.type;
      node.frequency.setTargetAtTime(band.freq, now, 0.015);
      node.Q.setTargetAtTime(band.q, now, 0.015);
      const effectiveGain = state.peqEnabled && band.enabled ? band.gain : 0;
      node.gain.setTargetAtTime(effectiveGain, now, 0.015);
    });

    // Limiter Ceiling
    masterLimiter.threshold.setTargetAtTime(state.limiterCeiling, now, 0.015);
  }

  async function togglePower() {
    initAudioEngine();
    if (!isPowered) {
      await audioCtx.resume();
      isPowered = true;
      el.btnPower.classList.add("active");
      el.engineLed.className = "led on";
      el.engineStatusText.textContent = `Audio Engine: Active (${audioCtx.sampleRate} Hz)`;
    } else {
      await audioCtx.suspend();
      isPowered = false;
      el.btnPower.classList.remove("active");
      el.engineLed.className = "led";
      el.engineStatusText.textContent = "Audio Engine: Standby";
    }
  }

  async function toggleLoopback() {
    initAudioEngine();
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
      isPowered = true;
      el.btnPower.classList.add("active");
      el.engineLed.className = "led on";
      el.engineStatusText.textContent = `Audio Engine: Active (${audioCtx.sampleRate} Hz)`;
    }

    if (loopbackStream) {
      loopbackStream.getTracks().forEach((t) => t.stop());
      loopbackStream = null;
      if (musicSourceNode) {
        musicSourceNode.disconnect();
        musicSourceNode = null;
      }
      el.btnLoopback.classList.remove("active");
      return;
    }

    try {
      loopbackStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });

      const audioTracks = loopbackStream.getAudioTracks();
      if (audioTracks.length === 0) {
        alert("Pastikan centang 'Share tab audio' / 'Share system audio' saat memilih sumber.");
        loopbackStream.getTracks().forEach((t) => t.stop());
        loopbackStream = null;
        return;
      }

      musicSourceNode = audioCtx.createMediaStreamSource(new MediaStream(audioTracks));
      musicSourceNode.connect(musicInputGain);
      el.btnLoopback.classList.add("active");

      audioTracks[0].onended = () => {
        loopbackStream = null;
        el.btnLoopback.classList.remove("active");
      };
    } catch (err) {
      console.error("Loopback capture error:", err);
    }
  }

  async function toggleMic() {
    initAudioEngine();
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
      isPowered = true;
      el.btnPower.classList.add("active");
      el.engineLed.className = "led on";
      el.engineStatusText.textContent = `Audio Engine: Active (${audioCtx.sampleRate} Hz)`;
    }

    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
      if (micSourceNode) {
        micSourceNode.disconnect();
        micSourceNode = null;
      }
      el.btnMic.classList.remove("active");
      return;
    }

    try {
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          latency: 0.01
        }
      });

      micSourceNode = audioCtx.createMediaStreamSource(micStream);
      micSourceNode.connect(micDirectGain);
      el.btnMic.classList.add("active");
    } catch (err) {
      console.error("Mic input error:", err);
    }
  }

  function applyPreset(presetName) {
    if (presetName === "flat") {
      state.geqGains.fill(0);
      state.bassFreq = 60;
      state.bassGain = 0;
      state.subDrive = 0;
      state.subCutoff = 90;
      state.subLevel = -6;
      state.peqBands = structuredClone(DEFAULT_PEQ).map((b) => ({ ...b, gain: 0 }));
    } else if (presetName === "sub_club") {
      state.geqGains = [
        7, 6.5, 5.5, 4.5, 3.5, 2.5, 1.5, 0.5,
        0, -1, -1.5, -1, 0, 0.5, 1, 1.5,
        2, 2.5, 3, 3.5, 4, 4.5, 4, 3.5,
        3, 3.5, 4, 4.5, 5, 4.5, 4, 3
      ];
      state.bassFreq = 55;
      state.bassGain = 9.5;
      state.subDrive = 45;
      state.subCutoff = 105;
      state.subLevel = 4.5;
      state.peqBands = [
        { id: 1, name: "Band 1 — Sub/Low", type: "lowshelf", freq: 65, gain: 4.0, q: 0.75, enabled: true },
        { id: 2, name: "Band 2 — Low-Mid", type: "peaking", freq: 260, gain: -2.5, q: 1.5, enabled: true },
        { id: 3, name: "Band 3 — Presence", type: "peaking", freq: 3600, gain: 2.0, q: 1.3, enabled: true },
        { id: 4, name: "Band 4 — Air/High", type: "highshelf", freq: 12000, gain: 3.0, q: 0.85, enabled: true }
      ];
    } else if (presetName === "live_pa") {
      state.geqGains = [
        -2, -1, 0, 1.5, 2.5, 2, 1, 0.5,
        0, -1, -1.5, 0, 1, 1.5, 2, 2.5,
        3, 3, 2.5, 2, 1.5, 2, 2.5, 2,
        1.5, 1, 1.5, 2, 2.5, 2, 1.5, 1
      ];
      state.bassFreq = 68;
      state.bassGain = 5.0;
      state.subDrive = 20;
      state.subCutoff = 88;
      state.subLevel = 1.5;
      state.peqBands = [
        { id: 1, name: "Band 1 — Sub/Low", type: "lowshelf", freq: 80, gain: 1.5, q: 0.9, enabled: true },
        { id: 2, name: "Band 2 — Low-Mid", type: "peaking", freq: 300, gain: -2.0, q: 1.6, enabled: true },
        { id: 3, name: "Band 3 — Presence", type: "peaking", freq: 2800, gain: 2.5, q: 1.4, enabled: true },
        { id: 4, name: "Band 4 — Air/High", type: "highshelf", freq: 10500, gain: 2.0, q: 0.9, enabled: true }
      ];
    } else if (presetName === "vocal_stage") {
      state.geqGains = [
        -3, -2, -1, 0, 0.5, 1, 0.5, 0,
        -0.5, -1, -1.5, -1, 0, 1, 2, 2.5,
        3, 3.5, 3, 2.5, 2, 2.5, 2, 1.5,
        1, 1.5, 2, 2.5, 2, 1.5, 1, 0.5
      ];
      state.bassFreq = 62;
      state.bassGain = 3.5;
      state.subDrive = 15;
      state.subCutoff = 85;
      state.subLevel = 0;
      state.peqBands = [
        { id: 1, name: "Band 1 — Sub/Low", type: "lowshelf", freq: 85, gain: -1.0, q: 0.8, enabled: true },
        { id: 2, name: "Band 2 — Low-Mid", type: "peaking", freq: 220, gain: -2.0, q: 1.5, enabled: true },
        { id: 3, name: "Band 3 — Presence", type: "peaking", freq: 3100, gain: 2.5, q: 1.2, enabled: true },
        { id: 4, name: "Band 4 — Air/High", type: "highshelf", freq: 11000, gain: 2.5, q: 0.85, enabled: true }
      ];
    }

    syncUIFromState();
    syncAudioParams();
    saveState();
  }

  function bindEvents() {
    el.btnPower.addEventListener("click", togglePower);
    el.btnLoopback.addEventListener("click", toggleLoopback);
    el.btnMic.addEventListener("click", toggleMic);

    el.presetSelect.addEventListener("change", (e) => {
      applyPreset(e.target.value);
    });

    el.btnResetAll.addEventListener("click", () => {
      el.presetSelect.value = "flat";
      applyPreset("flat");
    });

    el.btnBypassGeq.addEventListener("click", () => {
      state.geqBypass = !state.geqBypass;
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.btnFlatGeq.addEventListener("click", () => {
      state.geqGains.fill(0);
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.btnSubToggle.addEventListener("click", () => {
      state.subEnabled = !state.subEnabled;
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.bassFreq.addEventListener("input", (e) => {
      state.bassFreq = Number(e.target.value);
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.bassGain.addEventListener("input", (e) => {
      state.bassGain = Number(e.target.value);
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.subDrive.addEventListener("input", (e) => {
      state.subDrive = Number(e.target.value);
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.subCutoff.addEventListener("input", (e) => {
      state.subCutoff = Number(e.target.value);
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.subLevel.addEventListener("input", (e) => {
      state.subLevel = Number(e.target.value);
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.btnSubPhase.addEventListener("click", () => {
      state.subPhaseInverted = !state.subPhaseInverted;
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.musicGain.addEventListener("input", (e) => {
      state.musicGain = Number(e.target.value);
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.micGain.addEventListener("input", (e) => {
      state.micGain = Number(e.target.value);
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.masterGain.addEventListener("input", (e) => {
      state.masterGain = Number(e.target.value);
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.limiterCeiling.addEventListener("input", (e) => {
      state.limiterCeiling = Number(e.target.value);
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.btnPeqToggle.addEventListener("click", () => {
      state.peqEnabled = !state.peqEnabled;
      syncUIFromState();
      syncAudioParams();
      saveState();
    });

    el.btnPeqReset.addEventListener("click", () => {
      state.peqBands = structuredClone(DEFAULT_PEQ).map((b) => ({ ...b, gain: 0, enabled: true }));
      syncUIFromState();
      syncAudioParams();
      saveState();
    });
  }

  function startRtaLoop() {
    const ctx = el.rtaCanvas.getContext("2d");
    const bins = new Uint8Array(1024);

    function render() {
      const w = el.rtaCanvas.width;
      const h = el.rtaCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle dB grid
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const y = (h / 5) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      if (analyserNode && isPowered) {
        analyserNode.getByteFrequencyData(bins);
        let peakVal = 0;

        ctx.beginPath();
        for (let x = 0; x < w; x++) {
          const normX = x / w;
          // Logarithmic frequency mapping ~20 Hz to 20 kHz
          const freq = 20 * Math.pow(1000, normX);
          const nyquist = (audioCtx.sampleRate || 48000) / 2;
          const binIdx = Math.min(
            bins.length - 1,
            Math.max(0, Math.round((freq / nyquist) * bins.length))
          );
          const amp = bins[binIdx] / 255;
          if (amp > peakVal) peakVal = amp;

          const y = h - amp * (h - 14) - 6;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "rgba(56, 189, 248, 0.35)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0.0)");
        ctx.fillStyle = grad;
        ctx.fill();

        if (peakVal > 0.96) {
          el.clipLed.className = "led warn";
        } else if (peakVal > 0.02) {
          el.clipLed.className = "led on";
        } else {
          el.clipLed.className = "led";
        }
      } else {
        el.clipLed.className = "led";
      }

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  loadState();
  syncUIFromState();
  bindEvents();
  startRtaLoop();
})();
