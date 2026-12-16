const EQ_FREQS = [
  "20", "25", "31.5", "40", "50", "63", "80", "100",
  "125", "160", "200", "250", "315", "400", "500", "630",
  "800", "1k", "1.25k", "1.6k", "2k", "2.5k", "3.15k", "4k",
  "5k", "6.3k", "8k", "10k", "12.5k", "16k", "20k", "25k"
];

function buildEq32Faders() {
  const grid = document.getElementById("eq32Grid");
  if (!grid || grid.children.length > 0) return;

  EQ_FREQS.forEach((freq, idx) => {
    const col = document.createElement("div");
    col.style.display = "flex";
    col.style.flexDirection = "column";
    col.style.alignItems = "center";
    col.style.gap = "4px";

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = "-12";
    slider.max = "12";
    slider.step = "0.5";
    slider.value = "0";
    slider.style.writingMode = "vertical-lr";
    slider.style.direction = "rtl";
    slider.style.height = "95px";
    slider.style.width = "18px";

    slider.addEventListener("input", () => {
      const bandIdxEl = document.getElementById("selBandIdx");
      const bandInfoEl = document.getElementById("selBandInfo");
      if (bandIdxEl) bandIdxEl.textContent = String(idx + 1);
      if (bandInfoEl) bandInfoEl.textContent = `${freq} HZ (${slider.value} dB)`;
      drawEqPreview();
    });

    const lbl = document.createElement("span");
    lbl.textContent = freq;
    lbl.style.fontSize = "8px";
    lbl.style.color = "#94a3b8";

    col.appendChild(slider);
    col.appendChild(lbl);
    grid.appendChild(col);
  });
}

function drawEqPreview() {
  const canvas = document.getElementById("eqCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = "#090d14";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const y = (h / 6) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
}

export async function initConsoleApp() {
  buildEq32Faders();
  drawEqPreview();
  return { ready: true };
}
