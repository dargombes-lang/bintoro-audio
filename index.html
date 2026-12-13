<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>BINTORO AUDIO</title>
  <style>
    :root {
      --bg: #0c0e12;
      --panel: #151922;
      --border: #252b38;
      --accent: #00e5ff;
      --accent-dim: rgba(0, 229, 255, 0.15);
      --warn: #ff9100;
      --danger: #ff3d57;
      --ok: #00e676;
      --text: #eef2f7;
      --muted: #8a94a6;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
    body { background: var(--bg); color: var(--text); padding: 14px; padding-bottom: 40px; }

    header {
      display: flex; justify-content: space-between; align-items: center;
      background: var(--panel); border: 1px solid var(--border);
      padding: 12px 16px; border-radius: 12px; margin-bottom: 14px;
    }
    .brand h1 { font-size: 18px; letter-spacing: 1px; color: var(--accent); }
    .brand span { font-size: 11px; color: var(--muted); }
    .power-btn {
      background: var(--danger); color: #fff; border: none; padding: 10px 16px;
      border-radius: 8px; font-weight: 700; font-size: 13px; cursor: pointer;
    }
    .power-btn.active { background: var(--ok); color: #051b0e; }

    .card {
      background: var(--panel); border: 1px solid var(--border);
      border-radius: 12px; padding: 14px; margin-bottom: 14px;
    }
    .card-title {
      font-size: 12px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.8px; color: var(--accent); margin-bottom: 12px;
      display: flex; justify-content: space-between; align-items: center;
    }

    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    @media (max-width: 600px) { .grid-2 { grid-template-columns: 1fr; } }

    label { display: block; font-size: 11px; color: var(--muted); margin-bottom: 5px; }
    select, button.action-btn {
      width: 100%; background: #0f1218; color: var(--text);
      border: 1px solid var(--border); padding: 10px; border-radius: 8px; font-size: 13px;
    }
    button.action-btn { background: var(--accent-dim); border-color: var(--accent); color: var(--accent); font-weight: 600; cursor: pointer; }

    .meter-wrap { margin-top: 12px; }
    .meter-bar {
      width: 100%; height: 10px; background: #090b0e; border-radius: 6px;
      overflow: hidden; border: 1px solid var(--border);
    }
    .meter-fill {
      height: 100%; width: 0%;
      background: linear-gradient(90deg, var(--ok) 0%, var(--warn) 78%, var(--danger) 95%);
      transition: width 0.06s linear;
    }
    .meter-info { display: flex; justify-content: space-between; font-size: 11px; color: var(--muted); margin-top: 4px; }

    canvas#eqCanvas {
      width: 100%; height: 180px; background: #090b0f;
      border: 1px solid var(--border); border-radius: 10px; display: block; margin-bottom: 12px;
    }

    .band-tabs {
      display: grid; grid-template-columns: repeat(8, 1fr); gap: 5px; margin-bottom: 14px;
    }
    .band-tab {
      background: #0f1218; border: 1px solid var(--border); color: var(--muted);
      padding: 8px 2px; border-radius: 7px; font-size: 11px; font-weight: 700; text-align: center; cursor: pointer;
    }
    .band-tab.active { background: var(--accent); color: #061318; border-color: var(--accent); }
    .band-tab.bypassed { opacity: 0.45; text-decoration: line-through; }

    .control-row { margin-bottom: 12px; }
    .control-head { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px; }
    .control-head span:last-child { color: var(--accent); font-weight: 600; font-variant-numeric: tabular-nums; }
    input[type="range"] { width: 100%; accent-color: var(--accent); height: 6px; }

    .toolbar { display: flex; gap: 8px; flex-wrap: wrap; }
    .toolbar button {
      flex: 1; min-width: 90px; padding: 8px; border-radius: 7px; border: 1px solid var(--border);
      background: #0f1218; color: var(--text); font-size: 12px; font-weight: 600; cursor: pointer;
    }
    .toolbar button.on { border-color: var(--ok); color: var(--ok); }
    .toolbar button.bypass-on { border-color: var(--warn); color: var(--warn); }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <h1>BINTORO AUDIO</h1>
      <span>Parametric EQ &amp; Device I/O Router</span>
    </div>
    <button id="engineBtn" class="power-btn">ENGINE OFF</button>
  </header>

  <!-- ROUTING INPUT & OUTPUT HP -->
  <section class="card">
    <div class="card-title">
      <span>Routing Perangkat Audio HP</span>
      <span id="sampleRateBadge" style="color: var(--muted); font-weight: 500;">-- Hz</span>
    </div>
    <div class="grid-2">
      <div>
        <label for="inputSelect">Input Device (Mic Internal / Headset / USB OTG)</label>
        <select id="inputSelect"><option value="">Klik Refresh Perangkat...</option></select>
      </div>
      <div>
        <label for="outputSelect">Output Device (Speaker / Jack / Bluetooth / USB)</label>
        <select id="outputSelect"><option value="default">Default Android Output</option></select>
      </div>
    </div>

    <div class="grid-2" style="margin-top: 10px;">
      <div>
        <label for="channelMode">Mode Input Channel</label>
        <select id="channelMode">
          <option value="mono">Mono Sum (Mic / Gitar / OTG Ch 1)</option>
          <option value="stereo">Stereo (L+R)</option>
        </select>
      </div>
      <div>
        <label>&nbsp;</label>
        <button id="refreshDevicesBtn" class="action-btn">Scan &amp; Refresh Perangkat</button>
      </div>
    </div>

    <div class="control-row" style="margin-top: 12px;">
      <div class="control-head"><span>Preamp Input Gain</span><span id="preGainVal">0.0 dB</span></div>
      <input type="range" id="preGain" min="-18" max="24" step="0.5" value="0" />
    </div>

    <div class="control-row">
      <div class="control-head"><span>Master Output Volume</span><span id="masterGainVal">0.0 dB</span></div>
      <input type="range" id="masterGain" min="-36" max="12" step="0.5" value="0" />
    </div>

    <div class="meter-wrap">
      <div class="meter-bar"><div id="meterFill" class="meter-fill"></div></div>
      <div class="meter-info">
        <span id="routingStatus">Status: Menunggu aktivasi engine</span>
        <span id="dbReadout">-inf dBFS</span>
      </div>
    </div>
  </section>

  <!-- 8-BAND PARAMETRIC EQUALIZER -->
  <section class="card">
    <div class="card-title">
      <span>8-Band Parametric Equalizer</span>
      <select id="presetSelect" style="width: auto; padding: 4px 8px; font-size: 11px;">
        <option value="flat">Preset: Flat</option>
        <option value="vocal">Preset: Vocal Clarity</option>
        <option value="bass">Preset: Deep Bass Boost</option>
        <option value="live">Preset: Live PA Anti-Feedback</option>
      </select>
    </div>

    <canvas id="eqCanvas" width="700" height="220"></canvas>

    <div class="band-tabs" id="bandTabs"></div>

    <div class="grid-2">
      <div>
        <label for="filterType">Tipe Filter Band <span id="activeBandLabel">1</span></label>
        <select id="filterType">
          <option value="highpass">High-Pass (HPF)</option>
          <option value="lowshelf">Low Shelf</option>
          <option value="peaking">Peaking (Bell)</option>
          <option value="highshelf">High Shelf</option>
          <option value="lowpass">Low-Pass (LPF)</option>
          <option value="notch">Notch (Cut Sempit)</option>
        </select>
      </div>
      <div>
        <label>&nbsp;</label>
        <div class="toolbar">
          <button id="bandToggleBtn" class="on">Band: ON</button>
          <button id="globalBypassBtn">Bypass Semua EQ</button>
          <button id="resetEqBtn">Reset Flat</button>
        </div>
      </div>
    </div>

    <div class="control-row" style="margin-top: 12px;">
      <div class="control-head"><span>Frequency (Hz)</span><span id="freqVal">60 Hz</span></div>
      <input type="range" id="freqSlider" min="0" max="1000" step="1" value="150" />
    </div>

    <div class="control-row">
      <div class="control-head"><span>Gain (dB)</span><span id="gainVal">0.0 dB</span></div>
      <input type="range" id="gainSlider" min="-18" max="18" step="0.1" value="0" />
    </div>

    <div class="control-row">
      <div class="control-head"><span>Q Factor (Bandwidth)</span><span id="qVal">1.00</span></div>
      <input type="range" id="qSlider" min="0.2" max="16" step="0.05" value="1.0" />
    </div>
  </section>

  <script src="app.js"></script>
</body>
</html>
