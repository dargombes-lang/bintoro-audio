// Rack 02 Controller: 32-Band EQ, RTA Visualizer & Crossover
export function initRack02(ctx = {}) {
  const root = document.getElementById("rack02");
  if (!root) return null;

  const inBar = root.querySelector("#inLedSegments");
  const outBar = root.querySelector("#outLedSegments");
  [inBar, outBar].forEach((bar) => {
    if (bar && bar.children.length === 0) {
      for (let i = 0; i < 24; i++) {
        const seg = document.createElement("span");
        seg.className = "led-seg";
        bar.appendChild(seg);
      }
    }
  });

  return { root, ctx };
}
```[cite: 4, 5]

### Kode Lengkap Blok RTA & Meter di `app.js`
```js
  function buildLedMeters() {
    ["inLedSegments", "outLedSegments"].forEach((containerId) => {
      const box = el(containerId);
      if (!box) return;
      if (box.children.length === 24) return;
      box.innerHTML = "";
      for (let i = 0; i < 24; i++) {
        const seg = document.createElement("span");
        seg.className = "led-seg";
        box.appendChild(seg);
      }
    });
    ["logoLedTop", "logoLedBottom"].forEach((id) => {
      const strip = el(id);
      if (!strip) return;
      if (strip.children.length === 24) return;
      strip.innerHTML = "";
      for (let i = 0; i < 24; i++) {
        const dot = document.createElement("span");
        dot.className = "logo-led-dot";
        strip.appendChild(dot);
      }
    });
    ["logoLedLeft", "logoLedRight"].forEach((id) => {
      const vu = el(id);
      if (!vu) return;
      if (vu.children.length === 12) return;
      vu.innerHTML = "";
      for (let i = 0; i < 12; i++) {
        const seg = document.createElement("span");
        seg.className = "logo-side-seg";
        vu.appendChild(seg);
      }
    });
  }

  function processMeterAndGate() {
    const hasSignal = engineRunning || nativeChunkCount > 0;
    if (audioCtx && hasSignal && inAnalyser && outAnalyser) {
      inAnalyser.getFloatTimeDomainData(inTimeData);
      outAnalyser.getFloatTimeDomainData(outTimeData);
      const inDb = computeRmsDb(inTimeData);
      const outDb = computeRmsDb(outTimeData);
      lastOutDb = outDb;
      updateLedBar("inLedSegments", inDb);
      updateLedBar("outLedSegments", outDb);
      if (el("dbReadout")) {
        el("dbReadout").textContent = `IN: ${inDb <= -95 ? "-inf" : inDb.toFixed(1)} dB | OUT: ${outDb <= -95 ? "-inf" : outDb.toFixed(1)} dB`;
      }
      const now = audioCtx.currentTime;
      const badge = el("gateStateBadge");
      if (!gateEnabled) {
        gateGainNode.gain.setTargetAtTime(1, now, 0.01);
        if (badge) { badge.textContent = "GATE BYPASS"; badge.className = "dyn-status-pill"; }
      } else if (inDb >= gateThreshDb) {
        gateGainNode.gain.setTargetAtTime(1, now, Math.max(0.001, gateAttackMs / 1000));
        if (badge) { badge.textContent = "GATE OPEN"; badge.className = "dyn-status-pill gate-open"; }
      } else {
        gateGainNode.gain.setTargetAtTime(0, now, Math.max(0.01, gateReleaseMs / 1000));
        if (badge) { badge.textContent = "GATE CLOSED"; badge.className = "dyn-status-pill"; }
      }
      if (compNode && el("compGrBadge")) {
        const gr = compEnabled ? compNode.reduction : 0;
        el("compGrBadge").textContent = `GR: ${gr.toFixed(1)} dB`;
        el("compGrBadge").className = gr < -0.2 ? "dyn-status-pill comp-active" : "dyn-status-pill";
      }
    }
    drawEqAndRta();
    drawLogoRta();
    updateLogoRhythmLeds(lastOutDb);
    requestAnimationFrame(processMeterAndGate);
  }
```[cite: 1, 4, 5, 8]
