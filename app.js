const powerBtn = document.getElementById("btn-power");
const lcdStatus = document.getElementById("lcd-status");
const mixerRoot = document.getElementById("mixer-root");

let isEngineOn = false;

const channelState = {
  id: 1,
  name: "CH 01 / VOCAL",
  fader: 75, // 75 = 0.0 dB (unity)
  mute: false
};

function faderToDb(val) {
  if (val <= 0) return "-∞ dB";
  const gain = Math.pow(val / 75, 2);
  const db = 20 * Math.log10(gain);
  return `${db >= 0 ? "+" : ""}${db.toFixed(1)} dB`;
}

function setLcd(text) {
  lcdStatus.textContent = text;
}

function renderSingleChannel() {
  mixerRoot.innerHTML = `
    <div class="channel-grid">
      <section class="channel-strip" id="ch-strip-1">
        <div class="ch-badge">CH 01</div>
        <div class="fader-box">
          <input
            type="range"
            class="ch-fader"
            id="ch-fader-1"
            min="0"
            max="100"
            value="${channelState.fader}"
          />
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

  faderEl.addEventListener("input", (e) => {
    channelState.fader = Number(e.target.value);
    const dbText = faderToDb(channelState.fader);
    dbEl.textContent = dbText;
    setLcd(`${channelState.name} LEVEL: ${dbText}`);
  });

  muteEl.addEventListener("click", () => {
    channelState.mute = !channelState.mute;
    muteEl.classList.toggle("is-muted", channelState.mute);
    muteEl.textContent = channelState.mute ? "MUTED" : "MUTE";
    setLcd(`${channelState.name} MUTE: ${channelState.mute ? "ON" : "OFF"}`);
  });

  nameEl.addEventListener("input", (e) => {
    channelState.name = e.target.value.trim() || "CH 01";
    setLcd(`RENAME: ${channelState.name}`);
  });
}

powerBtn.addEventListener("click", () => {
  isEngineOn = !isEngineOn;
  powerBtn.textContent = isEngineOn ? "POWER ENGINE: ON" : "POWER ENGINE: OFF";
  powerBtn.classList.toggle("is-on", isEngineOn);
  setLcd(
    isEngineOn
      ? "ENGINE: ON — Siap dihubungkan ke Web Audio API"
      : "ENGINE: OFF — Klik tombol Power untuk memulai"
  );
});

renderSingleChannel();
