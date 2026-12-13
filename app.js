<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BINTORO / CAWET AUDIO — Analog 32-Band Rack EQ</title>
  <style>
    :root {
      --bg-chassis: #131518;
      --bg-panel: #1b1e23;
      --bg-subpanel: #14171b;
      --border-metal: #2d323b;
      --border-highlight: #3d4450;
      --accent-amber: #f59e0b;
      --accent-amber-glow: rgba(245, 158, 11, 0.35);
      --accent-cyan: #22d3ee;
      --accent-green: #10b981;
      --accent-red: #ef4444;
      --text-main: #e5e7eb;
      --text-muted: #8b949e;
      --text-dim: #5c6470;
    }

    * {
      box-sizing: border-box;
      user-select: none;
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    }

    body {
      background: #0b0c0e;
      color: var(--text-main);
      padding: 12px;
      display: flex;
      justify-content: center;
    }

    .rack-chassis {
      width: 100%;
      max-width: 1480px;
      background: linear-gradient(180deg, #1d2026 0%, #121417 100%);
      border: 2px solid #2b303a;
      border-radius: 6px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    /* HEADER BAR */
    .rack-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: linear-gradient(90deg, #16191e, #20242c, #16191e);
      border: 1px solid var(--border-metal);
      border-radius: 4px;
      padding: 8px 14px;
    }

    .brand-badge {
      display: flex;
      flex-direction: column;
      background: linear-gradient(180deg, #f59e0b, #d97706);
      color: #111;
      padding: 5px 14px;
      border-radius: 3px;
      font-weight: 900;
      letter-spacing: 1px;
      box-shadow: 0 2px 8px rgba(245, 158, 11, 0.4);
    }

    .brand-badge span.main-title {
      font-size: 16px;
      line-height: 1.1;
    }

    .brand-badge span.sub-title {
      font-size: 9px;
      letter-spacing: 1.5px;
      opacity: 0.9;
    }

    .header-status {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .sample-rate-badge {
      background: #0f1216;
      border: 1px solid #283548;
      color: var(--accent-cyan);
      font-family: monospace;
      font-size: 12px;
      font-weight: 700;
      padding: 6px 10px;
      border-radius: 3px;
    }

    /* BUTTONS & LEDS */
    .hw-btn {
      background: linear-gradient(180deg, #2a2f38, #1c2026);
      border: 1px solid #3c4350;
      color: #cbd5e1;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.5px;
      padding: 6px 10px;
      border-radius: 3px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: all 0.12s ease;
    }

    .hw-btn:hover {
      border-color: #576275;
      color: #fff;
    }

    .hw-btn:active {
      transform: translateY(1px);
    }

    .led {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #374151;
      box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.8);
      display: inline-block;
    }

    .hw-btn.active-green {
      border-color: #059669;
      color: #ecfdf5;
      background: linear-gradient(180deg, #1b3830, #122620);
    }
    .hw-btn.active-green .led {
      background: var(--accent-green);
      box-shadow: 0 0 8px var(--accent-green);
    }

    .hw-btn.active-amber {
      border-color: #d97706;
      color: #fffbeb;
      background: linear-gradient(180deg, #3a2b16, #241a0d);
    }
    .hw-btn.active-amber .led {
      background: var(--accent-amber);
      box-shadow: 0 0 8px var(--accent-amber);
    }

    .hw-btn.active-cyan {
      border-color: #0891b2;
      color: #ecfeff;
      background: linear-gradient(180deg, #15323b, #0e2127);
    }
    .hw-btn.active-cyan .led {
      background: var(--accent-cyan);
      box-shadow: 0 0 8px var(--accent-cyan);
    }

    .hw-btn.active-red {
      border-color: #dc2626;
      color: #fef2f2;
      background: linear-gradient(180deg, #3b1818, #240e0e);
    }
    .hw-btn.active-red .led {
      background: var(--accent-red);
      box-shadow: 0 0 8px var(--accent-red);
    }

    /* GRID SECTIONS */
    .top-routing-grid {
      display: grid;
      grid-template-columns: 1.25fr 1.25fr 0.85fr 1.15fr;
      gap: 10px;
    }

    .mic-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .dynamics-grid {
      display: grid;
      grid-template-columns: 1fr 1.1fr 1.1fr;
      gap: 10px;
    }

    .panel-box {
      background: var(--bg-panel);
      border: 1px solid var(--border-metal);
      border-radius: 4px;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
    }

    .panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #262b33;
      padding-bottom: 6px;
    }

    .panel-title {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.7px;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    .panel-title.cyan { color: var(--accent-cyan); }
    .panel-title.amber { color: var(--accent-amber); }

    select.hw-select, input.hw-input {
      background: #0f1115;
      border: 1px solid #2f3540;
      color: var(--text-main);
      font-size: 11.5px;
      padding: 6px 8px;
      border-radius: 3px;
      width: 100%;
      outline: none;
    }

    select.hw-select:focus, input.hw-input:focus {
      border-color: var(--accent-cyan);
    }

    .row-flex {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* ROTARY KNOBS */
    .knob-group {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      min-width: 58px;
    }

    .knob-label {
      font-size: 9.5px;
      font-weight: 700;
      color: var(--text-muted);
      letter-spacing: 0.5px;
      text-transform: uppercase;
      text-align: center;
    }

    .rotary-knob {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, #3b414d, #15181d 75%);
      border: 2px solid #0c0e11;
      box-shadow: 0 3px 6px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.15);
      position: relative;
      cursor: ns-resize;
      --angle: 0deg;
    }

    .rotary-knob.small {
      width: 28px;
      height: 28px;
    }

    .rotary-knob::after {
      content: '';
      position: absolute;
      top: 3px;
      left: 50%;
      width: 2.5px;
      height: 11px;
      background: var(--accent-amber);
      border-radius: 2px;
      transform-origin: 50% 16px;
      transform: translateX(-50%) rotate(var(--angle));
      box-shadow: 0 0 4px var(--accent-amber-glow);
    }

    .rotary-knob.small::after {
      height: 8px;
      transform-origin: 50% 11px;
    }

    .rotary-knob.cyan::after {
      background: var(--accent-cyan);
      box-shadow: 0 0 5px rgba(34, 211, 238, 0.5);
    }

    .knob-value {
      font-family: monospace;
      font-size: 10.5px;
      font-weight: 700;
      color: var(--accent-cyan);
    }

    .knob-value.amber {
      color: var(--accent-amber);
    }

    /* SWITCH GRID */
    .switch-grid-2x2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
    }

    /* MIC EQ SECTION */
    .mic-preamp-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: var(--bg-subpanel);
      border: 1px solid #252a32;
      border-radius: 4px;
      padding: 8px 10px;
      gap: 10px;
    }

    .mic-eq-grid {
      display: grid;
      grid-template-columns: 0.9fr 1fr 1fr 1fr 0.9fr;
      gap: 8px;
      background: var(--bg-subpanel);
      border: 1px solid #252a32;
      border-radius: 4px;
      padding: 10px 8px;
    }

    .mic-eq-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      border-right: 1px solid #20242c;
      padding-right: 6px;
    }

    .mic-eq-col:last-child {
      border-right: none;
      padding-right: 0;
    }

    input[type="range"].v-fader-mic {
      writing-mode: bt-lr;
      -webkit-appearance: slider-vertical;
      width: 22px;
      height: 84px;
      background: transparent;
      cursor: pointer;
    }

    .mini-knobs-row {
      display: flex;
      gap: 8px;
      justify-content: center;
    }

    /* METER BAR */
    .meter-strip {
      background: #0e1013;
      border: 1px solid var(--border-metal);
      border-radius: 4px;
      padding: 8px 12px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .meter-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .meter-tag {
      width: 28px;
      font-size: 10px;
      font-weight: 800;
      color: var(--text-muted);
    }

    .meter-track {
      flex: 1;
      height: 8px;
      background: #181c22;
      border-radius: 2px;
      overflow: hidden;
      position: relative;
      display: flex;
      gap: 2px;
    }

    .meter-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #10b981 0%, #22c55e 65%, #f59e0b 85%, #ef4444 100%);
      transition: width 0.05s linear;
    }

    .status-footer-line {
      display: flex;
      justify-content: space-between;
      font-family: monospace;
      font-size: 11px;
      color: var(--text-muted);
      padding-top: 2px;
    }

    /* 32-BAND GRAPHIC EQ */
    .geq-panel {
      background: var(--bg-panel);
      border: 1px solid var(--border-metal);
      border-radius: 4px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .rta-canvas-wrap {
      width: 100%;
      height: 76px;
      background: #0b0d10;
      border: 1px solid #242933;
      border-radius: 3px;
      overflow: hidden;
    }

    #rtaCanvas {
      width: 100%;
      height: 100%;
      display: block;
    }

    .bands-container {
      display: grid;
      grid-template-columns: repeat(32, 1fr);
      gap: 3px;
      background: #101216;
      border: 1px solid #252a33;
      border-radius: 4px;
      padding: 10px 6px;
      overflow-x: auto;
    }

    .eq-band-strip {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      min-width: 34px;
      padding: 4px 1px;
      border-radius: 3px;
      transition: background 0.15s;
    }

    .eq-band-strip.selected {
      background: rgba(34, 211, 238, 0.08);
      outline: 1px solid rgba(34, 211, 238, 0.35);
    }

    .eq-band-strip.fbq-alert .band-freq {
      color: var(--accent-red);
      text-shadow: 0 0 6px var(--accent-red);
    }

    .band-db {
      font-family: monospace;
      font-size: 9.5px;
      color: var(--text-muted);
    }

    input[type="range"].geq-fader {
      writing-mode: bt-lr;
      -webkit-appearance: slider-vertical;
      width: 18px;
      height: 125px;
      accent-color: var(--accent-cyan);
      cursor: pointer;
    }

    .band-freq {
      font-size: 9.5px;
      font-weight: 700;
      color: #9ca3af;
    }

    /* BOTTOM CONTROLS */
    .bottom-rack-grid {
      display: grid;
      grid-template-columns: 1fr 1.3fr 1.2fr;
      gap: 10px;
    }

    .badge-pill {
      font-family: monospace;
      font-size: 10px;
      font-weight: 700;
      padding: 3px 7px;
      border-radius: 3px;
      background: #122620;
      color: var(--accent-green);
      border: 1px solid #059669;
    }

    .badge-pill.amber {
      background: #2b2110;
      color: var(--accent-amber);
      border-color: #b45309;
    }

    @media (max-width: 1100px) {
      .top-routing-grid, .mic-grid, .dynamics-grid, .bottom-rack-grid {
        grid-template-columns: 1fr;
      }
    }
  </style>
</head>
<body>
  <div class="rack-chassis">
    <!-- TOP HEADER -->
    <header class="rack-header">
      <div class="brand-badge">
        <span class="main-title">BINTORO</span>
        <span class="sub-title">CAWET AUDIO</span>
      </div>
      <div class="header-status">
        <div class="sample-rate-badge" id="sampleRateBadge">48.0 kHz</div>
        <button class="hw-btn" id="powerBtn"><span class="led"></span> POWER / DSP</button>
      </div>
    </header>

    <!-- ROUTING & MASTER TRIM -->
    <section class="top-routing-grid">
      <!-- INPUT ROUTING -->
      <div class="panel-box">
        <div class="panel-header">
          <span class="panel-title">INPUT ROUTING (AUDIO IN)</span>
          <div class="row-flex">
            <button class="hw-btn" id="captureTabBtn">CAPTURE TAB</button>
            <button class="hw-btn" id="scanIoBtn">SCAN I/O</button>
          </div>
        </div>
        <select class="hw-select" id="inputDeviceSelect">
          <option value="tab">Browser Tab / System Audio (Loopback)</option>
        </select>
        <select class="hw-select" id="inputModeSelect">
          <option value="stereo">Stereo (L + R)</option>
          <option value="mono">Mono Sum</option>
        </select>
      </div>

      <!-- OUTPUT ROUTING -->
      <div class="panel-box">
        <div class="panel-header">
          <span class="panel-title">OUTPUT ROUTING (AUDIO OUT)</span>
          <button class="hw-btn" id="testOutBtn">TEST OUT</button>
        </div>
        <select class="hw-select" id="outputDeviceSelect">
          <option value="default">Default - Audio Output</option>
        </select>
        <div class="row-flex">
          <select class="hw-select" id="outputModeSelect">
            <option value="stereo">Stereo Out (L + R)</option>
            <option value="mono">Mono Sum Out</option>
            <option value="left">Left Only (Ch 1)</option>
            <option value="right">Right Only (Ch 2)</option>
          </select>
          <button class="hw-btn" id="phaseInvertBtn" title="Phase Invert">Ø</button>
          <button class="hw-btn active-amber" id="limiterBtn"><span class="led"></span> LIM</button>
        </div>
      </div>

      <!-- INPUT / OUTPUT TRIM -->
      <div class="panel-box">
        <div class="panel-header">
          <span class="panel-title">INPUT / OUTPUT TRIM</span>
        </div>
        <div class="row-flex" style="justify-content: space-around; margin-top: 4px;">
          <div class="knob-group">
            <div class="rotary-knob" id="inGainKnob" data-min="-24" data-max="24" data-val="0" data-step="0.5"></div>
            <span class="knob-label">IN GAIN</span>
            <span class="knob-value" id="inGainVal">0.0 dB</span>
          </div>
          <div class="knob-group">
            <div class="rotary-knob" id="outGainKnob" data-min="-40" data-max="12" data-val="-8.5" data-step="0.5"></div>
            <span class="knob-label">OUT LEVEL</span>
            <span class="knob-value" id="outGainVal">-8.5 dB</span>
          </div>
        </div>
      </div>

      <!-- PROCESSOR SWITCHES -->
      <div class="panel-box">
        <div class="panel-header">
          <span class="panel-title">PROCESSOR SWITCHES</span>
        </div>
        <div class="switch-grid-2x2">
          <button class="hw-btn" id="fbqBtn"><span class="led"></span> FBQ DETECT</button>
          <button class="hw-btn" id="rangeBtn"><span class="led"></span> ±6 / ±12DB</button>
          <button class="hw-btn active-green" id="rtaBtn"><span class="led"></span> RTA DISPLAY</button>
          <button class="hw-btn" id="peakHoldBtn"><span class="led"></span> PEAK HOLD</button>
        </div>
      </div>
    </section>

    <!-- MIC PREAMPS & MIC EQUALIZERS (WITH REVERB SEND) -->
    <section class="mic-grid">
      <!-- MIC 1 -->
      <div class="panel-box">
        <div class="panel-header">
          <span class="panel-title">MIC PREAMP 1 (MONO → FADER EQ & REVERB → OUT LEVEL)</span>
          <button class="hw-btn" id="mic1PowerBtn"><span class="led"></span> MIC 1 OFF</button>
        </div>
        <div class="row-flex">
          <select class="hw-select" id="mic1DeviceSelect" style="flex: 2;">
            <option value="">-- Off / Pilih Mic 1 --</option>
          </select>
          <select class="hw-select" id="mic1ChannelSelect" style="flex: 1;">
            <option value="0">Mono Ch 1</option>
            <option value="1">Mono Ch 2</option>
            <option value="sum">L + R Sum</option>
          </select>
        </div>
        <div class="mic-preamp-bar">
          <div class="row-flex">
            <div class="rotary-knob" id="mic1GainKnob" data-min="-12" data-max="36" data-val="0" data-step="0.5"></div>
            <div>
              <div class="knob-label" style="text-align:left;">PREAMP GAIN</div>
              <div class="knob-value" id="mic1GainVal">+0.0 dB</div>
            </div>
          </div>
          <div class="row-flex">
            <button class="hw-btn" id="mic1PadBtn"><span class="led"></span> -20DB</button>
            <button class="hw-btn" id="mic1PhantomBtn"><span class="led"></span> +48V</button>
          </div>
        </div>

        <div class="panel-header" style="margin-top: 2px;">
          <span class="panel-title cyan">MIC 1 EQUALIZER & REVERB SEND</span>
          <div class="row-flex">
            <button class="hw-btn active-amber" id="mic1EqBtn"><span class="led"></span> EQ ON</button>
            <button class="hw-btn" id="mic1FlatBtn">FLAT</button>
          </div>
        </div>
        <div class="mic-eq-grid">
          <!-- HPF -->
          <div class="mic-eq-col">
            <span class="knob-label">HPF CUT</span>
            <div class="rotary-knob" id="mic1HpfKnob" data-min="20" data-max="300" data-val="80" data-step="5"></div>
            <span class="knob-value" id="mic1HpfVal">80 Hz</span>
            <span class="knob-label">FILTER<br>12dB/oct</span>
          </div>
          <!-- LOW -->
          <div class="mic-eq-col">
            <span class="knob-label amber">LOW</span>
            <input type="range" class="v-fader-mic" id="mic1LowGain" min="-15" max="15" step="0.5" value="0">
            <span class="knob-value" id="mic1LowVal">0.0 dB</span>
            <div class="mini-knobs-row">
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">FREQ</span>
                <div class="rotary-knob small" id="mic1LowFreq" data-min="40" data-max="400" data-val="120" data-step="5"></div>
                <span class="knob-value" id="mic1LowFreqVal">120Hz</span>
              </div>
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">Q</span>
                <div class="rotary-knob small" id="mic1LowQ" data-min="0.4" data-max="4.0" data-val="1.2" data-step="0.1"></div>
                <span class="knob-value" id="mic1LowQVal">1.2</span>
              </div>
            </div>
          </div>
          <!-- MID -->
          <div class="mic-eq-col">
            <span class="knob-label amber">MID</span>
            <input type="range" class="v-fader-mic" id="mic1MidGain" min="-15" max="15" step="0.5" value="0">
            <span class="knob-value" id="mic1MidVal">0.0 dB</span>
            <div class="mini-knobs-row">
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">FREQ</span>
                <div class="rotary-knob small" id="mic1MidFreq" data-min="300" data-max="5000" data-val="1200" data-step="25"></div>
                <span class="knob-value" id="mic1MidFreqVal">1.2k</span>
              </div>
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">Q</span>
                <div class="rotary-knob small" id="mic1MidQ" data-min="0.4" data-max="6.0" data-val="1.8" data-step="0.1"></div>
                <span class="knob-value" id="mic1MidQVal">1.8</span>
              </div>
            </div>
          </div>
          <!-- HIGH -->
          <div class="mic-eq-col">
            <span class="knob-label amber">HIGH</span>
            <input type="range" class="v-fader-mic" id="mic1HighGain" min="-15" max="15" step="0.5" value="0">
            <span class="knob-value" id="mic1HighVal">0.0 dB</span>
            <div class="mini-knobs-row">
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">FREQ</span>
                <div class="rotary-knob small" id="mic1HighFreq" data-min="2500" data-max="16000" data-val="6500" data-step="100"></div>
                <span class="knob-value" id="mic1HighFreqVal">6.5k</span>
              </div>
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">Q</span>
                <div class="rotary-knob small" id="mic1HighQ" data-min="0.4" data-max="4.0" data-val="1.0" data-step="0.1"></div>
                <span class="knob-value" id="mic1HighQVal">1.0</span>
              </div>
            </div>
          </div>
          <!-- REVERB SEND MIC 1 -->
          <div class="mic-eq-col">
            <span class="knob-label" style="color: var(--accent-cyan);">REV SEND</span>
            <div class="rotary-knob cyan" id="mic1RevSendKnob" data-min="0" data-max="100" data-val="25" data-step="1"></div>
            <span class="knob-value" id="mic1RevSendVal">25%</span>
            <span class="knob-label">AUX BUS<br>POST-EQ</span>
          </div>
        </div>
      </div>

      <!-- MIC 2 -->
      <div class="panel-box">
        <div class="panel-header">
          <span class="panel-title">MIC PREAMP 2 (MONO → FADER EQ & REVERB → OUT LEVEL)</span>
          <button class="hw-btn" id="mic2PowerBtn"><span class="led"></span> MIC 2 OFF</button>
        </div>
        <div class="row-flex">
          <select class="hw-select" id="mic2DeviceSelect" style="flex: 2;">
            <option value="">-- Off / Pilih Mic 2 --</option>
          </select>
          <select class="hw-select" id="mic2ChannelSelect" style="flex: 1;">
            <option value="1">Mono Ch 2</option>
            <option value="0">Mono Ch 1</option>
            <option value="sum">L + R Sum</option>
          </select>
        </div>
        <div class="mic-preamp-bar">
          <div class="row-flex">
            <div class="rotary-knob" id="mic2GainKnob" data-min="-12" data-max="36" data-val="0" data-step="0.5"></div>
            <div>
              <div class="knob-label" style="text-align:left;">PREAMP GAIN</div>
              <div class="knob-value" id="mic2GainVal">+0.0 dB</div>
            </div>
          </div>
          <div class="row-flex">
            <button class="hw-btn" id="mic2PadBtn"><span class="led"></span> -20DB</button>
            <button class="hw-btn" id="mic2PhantomBtn"><span class="led"></span> +48V</button>
          </div>
        </div>

        <div class="panel-header" style="margin-top: 2px;">
          <span class="panel-title cyan">MIC 2 EQUALIZER & REVERB SEND</span>
          <div class="row-flex">
            <button class="hw-btn active-amber" id="mic2EqBtn"><span class="led"></span> EQ ON</button>
            <button class="hw-btn" id="mic2FlatBtn">FLAT</button>
          </div>
        </div>
        <div class="mic-eq-grid">
          <!-- HPF -->
          <div class="mic-eq-col">
            <span class="knob-label">HPF CUT</span>
            <div class="rotary-knob" id="mic2HpfKnob" data-min="20" data-max="300" data-val="80" data-step="5"></div>
            <span class="knob-value" id="mic2HpfVal">80 Hz</span>
            <span class="knob-label">FILTER<br>12dB/oct</span>
          </div>
          <!-- LOW -->
          <div class="mic-eq-col">
            <span class="knob-label amber">LOW</span>
            <input type="range" class="v-fader-mic" id="mic2LowGain" min="-15" max="15" step="0.5" value="0">
            <span class="knob-value" id="mic2LowVal">0.0 dB</span>
            <div class="mini-knobs-row">
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">FREQ</span>
                <div class="rotary-knob small" id="mic2LowFreq" data-min="40" data-max="400" data-val="120" data-step="5"></div>
                <span class="knob-value" id="mic2LowFreqVal">120Hz</span>
              </div>
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">Q</span>
                <div class="rotary-knob small" id="mic2LowQ" data-min="0.4" data-max="4.0" data-val="1.2" data-step="0.1"></div>
                <span class="knob-value" id="mic2LowQVal">1.2</span>
              </div>
            </div>
          </div>
          <!-- MID -->
          <div class="mic-eq-col">
            <span class="knob-label amber">MID</span>
            <input type="range" class="v-fader-mic" id="mic2MidGain" min="-15" max="15" step="0.5" value="0">
            <span class="knob-value" id="mic2MidVal">0.0 dB</span>
            <div class="mini-knobs-row">
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">FREQ</span>
                <div class="rotary-knob small" id="mic2MidFreq" data-min="300" data-max="5000" data-val="1200" data-step="25"></div>
                <span class="knob-value" id="mic2MidFreqVal">1.2k</span>
              </div>
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">Q</span>
                <div class="rotary-knob small" id="mic2MidQ" data-min="0.4" data-max="6.0" data-val="1.8" data-step="0.1"></div>
                <span class="knob-value" id="mic2MidQVal">1.8</span>
              </div>
            </div>
          </div>
          <!-- HIGH -->
          <div class="mic-eq-col">
            <span class="knob-label amber">HIGH</span>
            <input type="range" class="v-fader-mic" id="mic2HighGain" min="-15" max="15" step="0.5" value="0">
            <span class="knob-value" id="mic2HighVal">0.0 dB</span>
            <div class="mini-knobs-row">
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">FREQ</span>
                <div class="rotary-knob small" id="mic2HighFreq" data-min="2500" data-max="16000" data-val="6500" data-step="100"></div>
                <span class="knob-value" id="mic2HighFreqVal">6.5k</span>
              </div>
              <div class="knob-group" style="min-width: 32px;">
                <span class="knob-label">Q</span>
                <div class="rotary-knob small" id="mic2HighQ" data-min="0.4" data-max="4.0" data-val="1.0" data-step="0.1"></div>
                <span class="knob-value" id="mic2HighQVal">1.0</span>
              </div>
            </div>
          </div>
          <!-- REVERB SEND MIC 2 -->
          <div class="mic-eq-col">
            <span class="knob-label" style="color: var(--accent-cyan);">REV SEND</span>
            <div class="rotary-knob cyan" id="mic2RevSendKnob" data-min="0" data-max="100" data-val="25" data-step="1"></div>
            <span class="knob-value" id="mic2RevSendVal">25%</span>
            <span class="knob-label">AUX BUS<br>POST-EQ</span>
          </div>
        </div>
      </div>
    </section>

    <!-- DYNAMICS & VOCAL REVERB PROCESSOR -->
    <section class="dynamics-grid">
      <!-- VOCAL REVERB MASTER -->
      <div class="panel-box">
        <div class="panel-header">
          <div class="row-flex">
            <button class="hw-btn active-cyan" id="reverbToggleBtn"><span class="led"></span> REV ON</button>
            <span class="panel-title cyan">MIC VOCAL REVERB</span>
          </div>
          <span class="badge-pill" id="reverbStatusBadge">HALL DSP</span>
        </div>
        <div class="row-flex" style="justify-content: space-around; margin-top: 4px;">
          <div class="knob-group">
            <div class="rotary-knob cyan" id="revDecayKnob" data-min="0.4" data-max="5.0" data-val="2.2" data-step="0.1"></div>
            <span class="knob-label">DECAY</span>
            <span class="knob-value" id="revDecayVal">2.2 s</span>
          </div>
          <div class="knob-group">
            <div class="rotary-knob cyan" id="revToneKnob" data-min="1500" data-max="12000" data-val="6500" data-step="100"></div>
            <span class="knob-label">TONE / DAMP</span>
            <span class="knob-value" id="revToneVal">6.5 kHz</span>
          </div>
          <div class="knob-group">
            <div class="rotary-knob cyan" id="revReturnKnob" data-min="0" data-max="100" data-val="75" data-step="1"></div>
            <span class="knob-label">MASTER WET</span>
            <span class="knob-value" id="revReturnVal">75%</span>
          </div>
        </div>
      </div>

      <!-- NOISE GATE -->
      <div class="panel-box">
        <div class="panel-header">
          <div class="row-flex">
            <button class="hw-btn active-green" id="gateToggleBtn"><span class="led"></span> GATE ON</button>
            <span class="panel-title">NOISE GATE</span>
          </div>
          <span class="badge-pill" id="gateStatusBadge">GATE OPEN</span>
        </div>
        <div class="row-flex" style="justify-content: space-around; margin-top: 4px;">
          <div class="knob-group">
            <div class="rotary-knob" id="gateThreshKnob" data-min="-80" data-max="-10" data-val="-50" data-step="1"></div>
            <span class="knob-label">THRESHOLD</span>
            <span class="knob-value" id="gateThreshVal">-50 dB</span>
          </div>
          <div class="knob-group">
            <div class="rotary-knob" id="gateAttackKnob" data-min="1" data-max="100" data-val="5" data-step="1"></div>
            <span class="knob-label">ATTACK</span>
            <span class="knob-value" id="gateAttackVal">5 ms</span>
          </div>
          <div class="knob-group">
            <div class="rotary-knob" id="gateReleaseKnob" data-min="20" data-max="1000" data-val="120" data-step="10"></div>
            <span class="knob-label">RELEASE</span>
            <span class="knob-value" id="gateReleaseVal">120 ms</span>
          </div>
        </div>
      </div>

      <!-- DYNAMICS COMPRESSOR -->
      <div class="panel-box">
        <div class="panel-header">
          <div class="row-flex">
            <button class="hw-btn active-amber" id="compToggleBtn"><span class="led"></span> COMP ON</button>
            <span class="panel-title">DYNAMICS COMPRESSOR</span>
          </div>
          <span class="badge-pill amber" id="compGrBadge">GR: 0.0 DB</span>
        </div>
        <div class="row-flex" style="justify-content: space-around; margin-top: 4px;">
          <div class="knob-group">
            <div class="rotary-knob" id="compThreshKnob" data-min="-40" data-max="0" data-val="-18" data-step="0.5"></div>
            <span class="knob-label">THRESHOLD</span>
            <span class="knob-value" id="compThreshVal">-18 dB</span>
          </div>
          <div class="knob-group">
            <div class="rotary-knob" id="compRatioKnob" data-min="1" data-max="20" data-val="4" data-step="0.5"></div>
            <span class="knob-label">RATIO</span>
            <span class="knob-value" id="compRatioVal">4.0 : 1</span>
          </div>
          <div class="knob-group">
            <div class="rotary-knob" id="compAttackKnob" data-min="1" data-max="100" data-val="10" data-step="1"></div>
            <span class="knob-label">ATTACK</span>
            <span class="knob-value" id="compAttackVal">10 ms</span>
          </div>
          <div class="knob-group">
            <div class="rotary-knob" id="compMakeupKnob" data-min="0" data-max="24" data-val="0" data-step="0.5"></div>
            <span class="knob-label">MAKEUP</span>
            <span class="knob-value" id="compMakeupVal">0.0 dB</span>
          </div>
        </div>
      </div>
    </section>

    <!-- LEVEL METERS -->
    <section class="meter-strip">
      <div class="meter-row">
        <span class="meter-tag">IN</span>
        <div class="meter-track"><div class="meter-fill" id="inMeterFill"></div></div>
      </div>
      <div class="meter-row">
        <span class="meter-tag">OUT</span>
        <div class="meter-track"><div class="meter-fill" id="outMeterFill"></div></div>
      </div>
      <div class="status-footer-line">
        <span id="routingStatusText">DSP STANDBY — KLIK POWER / DSP UNTUK MEMULAI</span>
        <span id="dbReadoutText">IN: -60.0 dB | OUT: -60.0 dB</span>
      </div>
    </section>

    <!-- 32-BAND GRAPHIC & PARAMETRIC EQ -->
    <section class="geq-panel">
      <div class="panel-header">
        <div>
          <span class="panel-title" style="font-size: 12px; color: #f3f4f6;">32-BAND CONSTANT-Q & PARAMETRIC EQUALIZER BANK</span>
          <div style="font-size: 10px; color: var(--text-muted); margin-top: 2px;">ISO 1/3-OCTAVE 16 HZ – 20 KHZ • ILLUMINATED FBQ FADER CAPS</div>
        </div>
        <div class="row-flex">
          <button class="hw-btn" id="compareAbBtn">COMPARE A/B</button>
          <button class="hw-btn active-green" id="eqActiveBtn"><span class="led"></span> EQ ACTIVE</button>
          <button class="hw-btn" id="zeroFadersBtn">ZERO FADERS</button>
        </div>
      </div>

      <div class="rta-canvas-wrap">
        <canvas id="rtaCanvas"></canvas>
      </div>

      <div class="bands-container" id="bandsContainer"></div>
    </section>

    <!-- CROSSOVER, PARAMETRIC EDIT & PRESETS -->
    <section class="bottom-rack-grid">
      <!-- SWEEPABLE CROSSOVER FILTERS -->
      <div class="panel-box">
        <div class="panel-header">
          <span class="panel-title">SWEEPABLE CROSSOVER FILTERS</span>
        </div>
        <div class="row-flex" style="justify-content: space-around; margin-top: 4px;">
          <div class="knob-group">
            <div class="rotary-knob" id="mainHpfKnob" data-min="16" data-max="250" data-val="20" data-step="1"></div>
            <span class="knob-label">LOW CUT (HPF)</span>
            <span class="knob-value" id="mainHpfVal">20 Hz</span>
          </div>
          <div class="knob-group">
            <div class="rotary-knob" id="mainLpfKnob" data-min="2000" data-max="20000" data-val="20000" data-step="100"></div>
            <span class="knob-label">HIGH CUT (LPF)</span>
            <span class="knob-value" id="mainLpfVal">20.0 kHz</span>
          </div>
        </div>
      </div>

      <!-- PARAMETRIC EDIT -->
      <div class="panel-box">
        <div class="panel-header">
          <span class="panel-title">PARAMETRIC EDIT: <span style="color:var(--accent-cyan)" id="paramBandTitle">BAND 16 (500 HZ)</span></span>
        </div>
        <div class="row-flex" style="justify-content: space-around; margin-top: 4px;">
          <div class="knob-group">
            <div class="rotary-knob cyan" id="paramQKnob" data-min="0.5" data-max="12.0" data-val="4.32" data-step="0.05"></div>
            <span class="knob-label">BANDWIDTH (Q)</span>
            <span class="knob-value" id="paramQVal">4.32</span>
          </div>
          <div class="knob-group">
            <div class="rotary-knob cyan" id="paramShiftKnob" data-min="-20" data-max="20" data-val="0" data-step="0.5"></div>
            <span class="knob-label">FREQ SHIFT</span>
            <span class="knob-value" id="paramShiftVal">0.0%</span>
          </div>
        </div>
      </div>

      <!-- PRESET MEMORY BANK -->
      <div class="panel-box">
        <div class="panel-header">
          <span class="panel-title">PRESET MEMORY BANK</span>
        </div>
        <select class="hw-select" id="presetSelect">
          <option value="flat">01: Flat Reference (0.0 dB)</option>
          <option value="vocal">02: Live Vocal Clarity</option>
          <option value="foh">03: FOH Main PA Contour</option>
          <option value="sub">04: Sub & Kick Reinforcement</option>
          <option value="monitor">05: Stage Monitor Anti-Feedback</option>
        </select>
        <div class="row-flex">
          <input type="text" class="hw-input" id="presetNameInput" placeholder="Simpan preset baru..." />
          <button class="hw-btn active-amber" id="storePresetBtn">STORE</button>
        </div>
      </div>
    </section>
  </div>

  <script src="app.js"></script>
</body>
</html>
