const powerBtn = document.getElementById("btn-power");
const lcdStatus = document.getElementById("lcd-status");

let isEngineOn = false;

powerBtn.addEventListener("click", () => {
  isEngineOn = !isEngineOn;
  powerBtn.textContent = isEngineOn ? "POWER ENGINE: ON" : "POWER ENGINE: OFF";
  powerBtn.classList.toggle("is-on", isEngineOn);
  lcdStatus.textContent = isEngineOn
    ? "ENGINE: ON — Siap menerima sinyal audio"
    : "ENGINE: OFF — Klik tombol Power untuk memulai";
});
