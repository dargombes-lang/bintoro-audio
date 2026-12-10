const powerBtn = document.getElementById("btn-power");
const toneBtn = document.getElementById("btn-tone");
const lcdStatus = document.getElementById("lcd-status");
const mixerRoot = document.getElementById("mixer-root");

let isEngineOn = false;
let isToneOn = false;

let audioCtx = null;
let gainNode = null;
let analyserNode = null;
let oscNode = null;
let audioEl = null;
let mediaSourceNode = null;

const channelState = {
  id: 1,
  name: "CH 01 / VOCAL",
  fader: 75,
  mute: false
};

function faderToGain(val) {
  if (val <= 0) return 0;
  return Math.pow(val / 75, 2);
}

function faderToDb(val) {
  if (val <= 0) return "-∞ dB";
  const gain = faderToGain(val);
  const db = 20 * Math.log10(gain);
  return `${db >= 0 ? "+" : ""}${db.toFixed(1)} dB`;
}

function setLcd(text) {
  lcdStatus.textContent = text;
}

function ensureAudioGraph() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();

    gainNode = audioCtx.createGain();
    analyserNode = audioCtx.createAnalyser();
    analyserNode.fftSize = 128;

    gainNode.connect(analyserNode);
    analyserNode.connect(audioCtx.destination);
    syncGain();
  }

  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function syncGain() {
  if (!gainNode || !audioCtx) return;
  const targetGain = channelState.mute ? 0 : faderToGain(channelState.fader);
  gainNode.gain.setTargetAtTime(targetGain, audioCtx.currentTime, 0.015);
}

function setEngineState(turnOn) {
  isEngineOn = turnOn;
  powerBtn.textContent = isEngineOn ? "POWER ENGINE: ON" : "POWER ENGINE: OFF";
  powerBtn.classList.toggle("is-on", isEngineOn);

  if (isEngineOn) {
    ensureAudioGraph();
    setLcd("ENGINE: ON — Aktifkan Test Tone atau Load Audio");
  } else {
    if (audioCtx && audioCtx.state === "running") {
      audioCtx.suspend();
    }
    setLcd("ENGINE: OFF — Audio dijeda");
  }
}

function toggleTestTone() {
  ensureAudioGraph();
  if (!isEngineOn) {
    setEngineState(true);
  }

  isToneOn = !isToneOn;
  toneBtn.classList.toggle("is-active", isToneOn);
  toneBtn.textContent = isToneOn ? "TEST TONE: ON" : "TEST TONE: OFF";

  if (isToneOn) {
    if (audioEl) {
      audioEl.pause();
    }
    oscNode = audioCtx.createOscillator();
    oscNode.type = "sine";
    oscNode.frequency.setValueAtTime(220, audioCtx.currentTime);

    const toneTrim = audioCtx.createGain();
    toneTrim.gain.setValueAtTime(0.2, audioCtx.currentTime);

    oscNode.connect(toneTrim);
    toneTrim.connect(gainNode);
    oscNode.start();
    setLcd("TEST TONE (220Hz) AKTIF — Geser fader atau tekan MUTE");
  } else if (oscNode) {
    oscNode.stop();
    oscNode.disconnect();
    oscNode = null;
    setLcd("TEST TONE DIMATIKAN");
  }
}

function handleAudioFile(file, labelEl) {
  if (!file) return;
  ensureAudioGraph();
  if (!isEngineOn) {
    setEngineState(true);
  }

  if (isToneOn) {
    toggleTestTone();
  }

  if (audioEl) {
    audioEl.pause();
  }

  const fileUrl = URL.createObjectURL(file);
  audioEl = new Audio(fileUrl);
  audioEl.loop = true;

  if (!mediaSourceNode) {
    mediaSourceNode = audioCtx.createMediaElementSource(audioEl);
    mediaSourceNode.connect(gainNode);
  } else {
    mediaSourceNode.mediaElement.src = fileUrl;
  }

  audioEl.play();
  labelEl.textContent = `▶ ${file.name}`;
  setLcd(`MEMUTAR: ${file.name}`);
}

function renderSingleChannel() {
  mixerRoot.innerHTML = `
    <div class="channel-grid">
      <section class="channel-strip" id="ch-strip-1">
        <div class="ch-badge">CH 01</div>

        <label class="load-label" id="ch-file-label-1" title="Pilih file MP3 / WAV">
          + LOAD AUDIO
          <input type="file" accept="audio/*" id="ch-file-1" style="display: none;" />
        </label>

        <div class="fader-meter-row">
          <input
            type="range"
            class="ch-fader"
            id="ch-fader-1"
            min="0"
            max="100"
            value="${channelState.fader}"
          />
          <div class="vu-bar-bg">
            <div class="vu-bar-fill" id="ch-vu-1"></div>
          </div>
        </div>

        <div class="db-label" id="ch-db-1">${faderToDb(channelState.fader)}</div>
        <button class="btn-mute" id="ch-mute-1" type="button">MUTE</button>
        <input
          type="text"
          class="ch-name-input"
          id="ch-name-1"
          value="${channelState.name}"
        />
      </section>
    </div>
  `;

  const faderEl = document.getElementById("ch-fader-1");
  const dbEl = document.getElementById("ch-db-1");
  const muteEl = document.getElementById("ch-mute-1");
  const nameEl = document.getElementById("ch-name-1");
  const fileInputEl = document.getElementById("ch-file-1");
  const fileLabelEl = document.getElementById("ch-file-label-1");

  faderEl.addEventListener("input", (e) => {
    channelState.fader = Number(e.target.value);
    const dbText = faderToDb(channelState.fader);
    dbEl.textContent = dbText;
    syncGain();
    setLcd(`${channelState.name} LEVEL: ${dbText}`);
  });

  muteEl.addEventListener("click", () => {
    channelState.mute = !channelState.mute;
    muteEl.classList.toggle("is-muted", channelState.mute);
    muteEl.textContent = channelState.mute ? "MUTED" : "MUTE";
    syncGain();
    setLcd(`${channelState.name} MUTE: ${channelState.mute ? "ON" : "OFF"}`);
  });

  nameEl.addEventListener("input", (e) => {
    channelState.name = e.target.value.trim() || "CH 01";
    setLcd(`RENAME: ${channelState.name}`);
  });

  fileInputEl.addEventListener("change", (e) => {
    const selected = e.target.files && e.target.files[0];
    handleAudioFile(selected, fileLabelEl);
  });
}

function updateMeterLoop() {
  const vuEl = document.getElementById("ch-vu-1");
  if (vuEl) {
    if (analyserNode && isEngineOn && audioCtx && audioCtx.state === "running") {
      const buffer = new Uint8Array(analyserNode.frequencyBinCount);
      analyserNode.getByteTimeDomainData(buffer);

      let sumSquares = 0;
      for (let i = 0; i < buffer.length; i++) {
        const normalized = (buffer[i] - 128) / 128;
        sumSquares += normalized * normalized;
      }

      const rms = Math.sqrt(sumSquares / buffer.length);
      const percent = Math.min(100, Math.round(rms * 280));
      vuEl.style.height = `${percent}%`;
    } else {
      vuEl.style.height = "0%";
    }
  }
  requestAnimationFrame(updateMeterLoop);
}

powerBtn.addEventListener("click", () => {
  setEngineState(!isEngineOn);
});

toneBtn.addEventListener("click", () => {
  toggleTestTone();
});

renderSingleChannel();
updateMeterLoop();
