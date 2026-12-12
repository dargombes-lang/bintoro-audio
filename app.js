<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>BINTORO AUDIO — Analog 32-Band Rack EQ</title>
  <style>
    :root {
      --chassis-bg: #181a1e;
      --faceplate-top: #25282e;
      --faceplate-bot: #16181c;
      --metal-border: #3a3f47;
      --bezel-dark: #0b0c0e;
      --silkscreen: #d4d8df;
      --silkscreen-dim: #8a919e;
      --behringer-amber: #ff9d00;
      --fbq-red: #ff2438;
      --led-green: #18e65a;
      --led-yellow: #ffd000;
      --led-red: #ff2438;
      --cyan-vfd: #1ce8ff;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', 'Roboto', Arial, sans-serif;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
    }

    body {
      background: #090a0c;
      background-image: radial-gradient(circle at 50% 0%, #1b1e24 0%, #07080a 80%);
      color: var(--silkscreen);
      padding: 10px;
      padding-bottom: 40px;
      max-width: 1260px;
      margin: 0 auto;
    }

    /* 19-INCH RACKMOUNT CHASSIS */
    .rack-unit {
      position: relative;
      background: linear-gradient(180deg, var(--faceplate-top) 0%, var(--faceplate-bot) 100%);
      border-top: 2px solid #484e58;
      border-bottom: 2px solid #0a0b0d;
      border-left: 1px solid #32363e;
      border-right: 1px solid #32363e;
      border-radius: 6px;
      padding: 14px 26px;
      margin-bottom: 14px;
      box-shadow:
        0 14px 28px rgba(0, 0, 0, 0.75),
        inset 0 1px 0 rgba(255, 255, 255, 0.12);
    }

    /* RACK EARS & MOUNTING SCREWS */
    .rack-unit::before,
    .rack-unit::after {
      content: "";
      position: absolute;
      top: 0;
      bottom: 0;
      width: 16px;
      background: linear-gradient(90deg, #111316 0%, #23272e 50%, #111316 100%);
      border-right: 1px solid #090a0c;
    }
    .rack-unit::before { left: 0; border-radius: 5px 0 0 5px; }
    .rack-unit::after { right: 0; border-radius: 0 5px 5px 0; border-left: 1px solid #090a0c; border-right: none; }

    .screw {
      position: absolute;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #6c7380 0%, #242830 75%, #0d0e11 100%);
      box-shadow: 0 1px 2px rgba(0,0,0,0.9), inset 0 1px 1px rgba(255,255,255,0.3);
      z-index: 3;
    }
    .screw::after {
      content: "";
      position: absolute;
      top: 4px;
      left: 2px;
      right: 2px;
      height: 1.5px;
      background: #111317;
      transform: rotate(35deg);
    }
    .screw.tl { top: 10px; left: 3px; }
    .screw.bl { bottom: 10px; left: 3px; }
    .screw.tr { top: 10px; right: 3px; }
    .screw.br { bottom: 10px; right: 3px; }

    /* SILKSCREEN HEADER & NAMEPLATE */
    .rack-topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      border-bottom: 1px solid #101215;
      box-shadow: 0 1px 0 rgba(255,255,255,0.06);
      padding-bottom: 10px;
      margin-bottom: 12px;
    }

    .brand-plate {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo-badge {
      background: linear-gradient(180deg, #ffae00 0%, #d97706 100%);
      color: #111;
      font-weight: 900;
      font-size: 13px;
      letter-spacing: 1px;
      padding: 4px 10px;
      border-radius: 3px;
      border: 1px solid #ffd166;
      box-shadow: 0 2px 6px rgba(0,0,0,0.6);
    }

    .model-title h1 {
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 1.5px;
      color: #f3f4f6;
      text-shadow: 0 -1px 0 #000;
    }

    .model-title span {
      display: block;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 1.2px;
      color: var(--behringer-amber);
      text-transform: uppercase;
    }

    /* ANALOG HARDWARE PUSH BUTTONS */
    .hw-btn {
      position: relative;
      background: linear-gradient(180deg, #323741 0%, #1e2128 100%);
      border: 1px solid #0d0f12;
      border-top-color: #505766;
      color: #cfd5df;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      padding: 7px 11px;
      border-radius: 4px;
      cursor: pointer;
      box-shadow: 0 3px 5px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.12);
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .hw-btn:active {
      transform: translateY(1px);
      box-shadow: 0 1px 2px rgba(0,0,0,0.8);
    }
    .hw-btn .btn-led {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #14161a;
      border: 1px solid #000;
    }
    .hw-btn.active-amber {
      background: linear-gradient(180deg, #272b33 0%, #17191f 100%);
      color: #fff;
      border-color: #090a0c;
      box-shadow: inset 0 2px 4px rgba(0,0,0,0.75);
    }
    .hw-btn.active-amber .btn-led {
      background: var(--behringer-amber);
      box-shadow: 0 0 8px var(--behringer-amber);
    }
    .hw-btn.active-red .btn-led {
      background: var(--fbq-red);
      box-shadow: 0 0 8px var(--fbq-red);
    }
    .hw-btn.active-green .btn-led {
      background: var(--led-green);
      box-shadow: 0 0 8px var(--led-green);
    }

    /* POWER SWITCH */
    .power-switch {
      background: linear-gradient(180deg, #2b1418 0%, #1a0c0e 100%);
      border: 1px solid #000;
      border-top-color: #5c2730;
      color: #ff8a98;
      font-size: 11px;
      font-weight: 900;
      padding: 8px 14px;
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 3px 6px rgba(0,0,0,0.7);
    }
    .power-switch .jewel {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #ff6b7a 0%, #6b0f1a 80%);
      border: 1px solid #000;
    }
    .power-switch.on {
      background: linear-gradient(180deg, #163020 0%, #0d1f14 100%);
      border-top-color: #2c6e46;
      color: #a7f3d0;
    }
    .power-switch.on .jewel {
      background: radial-gradient(circle at 35% 35%, #a7f3d0 0%, #00e676 55%, #047857 100%);
      box-shadow: 0 0 12px var(--led-green);
    }

    /* RECESSED HARDWARE PANEL SECTIONS */
    .panel-bay {
      background: linear-gradient(180deg, #131519 0%, #1a1d23 100%);
      border: 1px solid #0c0d10;
      border-bottom-color: #353a44;
      border-radius: 5px;
      padding: 10px 12px;
      box-shadow: inset 0 2px 6px rgba(0,0,0,0.65);
    }

    .bay-label {
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1px;
      color: var(--silkscreen-dim);
      text-transform: uppercase;
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .grid-io {
      display: grid;
      grid-template-columns: 1.3fr 1.3fr 1fr 1.2fr;
      gap: 10px;
      align-items: stretch;
    }
    @media (max-width: 900px) {
      .grid-io { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 560px) {
      .grid-io { grid-template-columns: 1fr; }
    }

    select, input[type="text"] {
      width: 100%;
      background: #0a0b0e;
      color: var(--cyan-vfd);
      border: 1px solid #2c313b;
      padding: 7px 9px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 700;
      outline: none;
      box-shadow: inset 0 2px 4px rgba(0,0,0,0.8);
    }

    /* ANALOG ROTARY KNOB STYLING */
    .knob-row {
      display: flex;
      justify-content: space-around;
      align-items: center;
      gap: 10px;
      padding: 4px 0;
    }
    .knob-unit {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }
    .knob-dial {
      position: relative;
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: conic-gradient(from 220deg, #3b404a 0deg, #1b1e24 90deg, #3b404a 180deg, #16181d 270deg, #3b404a 360deg);
      border: 2px solid #090a0c;
      box-shadow:
        0 5px 10px rgba(0,0,0,0.8),
        inset 0 1px 2px rgba(255,255,255,0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: ns-resize;
    }
    .knob-cap {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, #373c46 0%, #15171c 85%);
      border: 1px solid #0b0c0e;
      position: relative;
      transform: rotate(0deg);
    }
    .knob-cap::after {
      content: "";
      position: absolute;
      top: 3px;
      left: 50%;
      transform: translateX(-50%);
      width: 2.5px;
      height: 10px;
      background: var(--behringer-amber);
      border-radius: 2px;
      box-shadow: 0 0 4px var(--behringer-amber);
    }
    .knob-title {
      font-size: 9px;
      font-weight: 800;
      color: var(--silkscreen);
      margin-top: 5px;
      letter-spacing: 0.4px;
    }
    .knob-val {
      font-size: 9.5px;
      font-weight: 700;
      color: var(--cyan-vfd);
      font-variant-numeric: tabular-nums;
      margin-top: 1px;
    }

    /* HARDWARE 24-SEGMENT LED METER BRIDGE */
    .led-meter-bridge {
      background: #08090b;
      border: 1px solid #2b303a;
      border-radius: 4px;
      padding: 8px 10px;
      margin-top: 10px;
      box-shadow: inset 0 2px 6px rgba(0,0,0,0.9);
    }
    .led-strip-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 5px;
    }
    .led-strip-row:last-of-type { margin-bottom: 0; }
    .meter-ch-lbl {
      font-size: 9px;
      font-weight: 900;
      color: var(--silkscreen-dim);
      width: 28px;
    }
    .led-segments {
      flex: 1;
      display: grid;
      grid-template-columns: repeat(24, 1fr);
      gap: 3px;
    }
    .led-seg {
      height: 8px;
      border-radius: 1.5px;
      background: #181b20;
      border: 1px solid #0c0d10;
    }
    .led-seg.on-green { background: var(--led-green); box-shadow: 0 0 6px var(--led-green); }
    .led-seg.on-yellow { background: var(--led-yellow); box-shadow: 0 0 6px var(--led-yellow); }
    .led-seg.on-red { background: var(--led-red); box-shadow: 0 0 8px var(--led-red); }

    /* VFD GLASS DISPLAY FOR RTA & CURVE */
    .vfd-bezel {
      background: #050709;
      border: 2px solid #2d323c;
      border-top-color: #0b0c0f;
      border-radius: 5px;
      padding: 4px;
      margin-bottom: 12px;
      box-shadow: inset 0 4px 14px rgba(0,0,0,0.95), 0 1px 0 rgba(255,255,255,0.08);
      position: relative;
    }
    canvas#eqCanvas {
      width: 100%;
      height: 145px;
      display: block;
      border-radius: 3px;
    }

    /* 32-BAND PHYSICAL HARDWARE SLIDER BANK */
    .fader-bank-outer {
      overflow-x: auto;
      background: linear-gradient(180deg, #14161b 0%, #1c1f26 50%, #14161b 100%);
      border: 1px solid #0b0c0f;
      border-bottom-color: #383e49;
      border-radius: 5px;
      padding: 10px 6px;
      margin-bottom: 12px;
      box-shadow: inset 0 3px 10px rgba(0,0,0,0.8);
    }

    .eq-32-grid {
      display: grid;
      grid-template-columns: repeat(32, minmax(31px, 1fr));
      gap: 2px;
      min-width: 1020px;
    }

    .fader-strip {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 5px 1px;
      border-radius: 3px;
      border: 1px solid transparent;
      position: relative;
      cursor: pointer;
    }
    .fader-strip.selected {
      background: rgba(255, 157, 0, 0.08);
      border-color: rgba(255, 157, 0, 0.45);
    }

    /* SILKSCREEN SCALE TICKS BESIDE EACH FADER */
    .fader-track-box {
      position: relative;
      height: 158px;
      width: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      background-image: repeating-linear-gradient(
        to bottom,
        transparent 0px,
        transparent 11px,
        rgba(255, 255, 255, 0.22) 12px
      );
      background-size: 18px 156px;
      background-position: center;
      background-repeat: no-repeat;
    }

    /* CENTER 0dB DETENT LINE */
    .fader-track-box::before {
      content: "";
      position: absolute;
      left: 2px;
      right: 2px;
      top: 50%;
      height: 1.5px;
      background: var(--behringer-amber);
      opacity: 0.75;
      pointer-events: none;
    }

    /* RECESSED FADER SLOT */
    .fader-track-box::after {
      content: "";
      position: absolute;
      top: 6px;
      bottom: 6px;
      width: 4px;
      background: #060708;
      border-radius: 2px;
      box-shadow: inset 0 1px 3px #000, 0 0 0 1px #2e333d;
      pointer-events: none;
    }

    input[type="range"].hw-fader {
      -webkit-appearance: none;
      appearance: none;
      width: 148px;
      height: 24px;
      background: transparent;
      transform: rotate(-90deg);
      cursor: pointer;
      z-index: 2;
      outline: none;
    }

    /* REALISTIC BEHRINGER FADER CAP WITH EMBEDDED FBQ LED */
    input[type="range"].hw-fader::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 18px;
      height: 24px;
      border-radius: 2px;
      background:
        radial-gradient(circle at 50% 50%, #3a0d12 0%, #1c0709 65%, transparent 70%),
        linear-gradient(90deg, #1b1e24 0%, #3a404c 22%, #23272f 50%, #3a404c 78%, #15171c 100%);
      border: 1px solid #090a0c;
      box-shadow:
        0 3px 6px rgba(0, 0, 0, 0.9),
        inset 0 1px 0 rgba(255, 255, 255, 0.3);
    }

    /* WHEN FBQ DETECTS FEEDBACK: LED INSIDE FADER CAP GLOWS BRIGHT RED */
    .fader-strip.fbq-hot input[type="range"].hw-fader::-webkit-slider-thumb {
      background:
        radial-gradient(circle at 50% 50%, #ff9aa4 0%, #ff1e32 45%, #8f000d 75%, transparent 80%),
        linear-gradient(90deg, #2b1418 0%, #522229 50%, #2b1418 100%);
      box-shadow: 0 0 12px var(--fbq-red), 0 2px 5px #000;
    }

    .fader-strip.selected input[type="range"].hw-fader::-webkit-slider-thumb {
      border-color: var(--behringer-amber);
    }

    .freq-plate {
      margin-top: 5px;
      background: #0d0f12;
      border: 1px solid #262b34;
      border-radius: 2px;
      padding: 1px 3px;
      font-size: 8.5px;
      font-weight: 800;
      color: var(--silkscreen);
      letter-spacing: -0.2px;
    }
    .fader-strip.selected .freq-plate {
      background: var(--behringer-amber);
      color: #000;
      border-color: var(--behringer-amber);
    }

    .gain-readout-mini {
      font-size: 8.5px;
      font-weight: 700;
      color: var(--silkscreen-dim);
      margin-bottom: 3px;
      font-variant-numeric: tabular-nums;
    }
    .fader-strip.selected .gain-readout-mini {
      color: var(--behringer-amber);
    }

    .bottom-rack-controls {
      display: grid;
      grid-template-columns: 1.2fr 1.2fr 1.6fr;
      gap: 10px;
    }
    @media (max-width: 820px) {
      .bottom-rack-controls { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>

  <!-- UPPER 19-INCH RACK: I/O ROUTING, PREAMP, METER BRIDGE -->
  <div class="rack-unit">
    <div class="screw tl"></div><div class="screw tr"></div><div class="screw bl"></div><div class="screw br"></div>

    <div class="rack-topbar">
      <div class="brand-plate">
        <div class="logo-badge">BINTORO AUDIO</div>
      </div>

      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
        <span id="srBadge" style="background:#080a0c; border:1px solid #2e3440; color:var(--cyan-vfd); font-size:11px; font-weight:800; padding:6px 10px; border-radius:4px;">48.0 kHz</span>
        <button id="engineBtn" class="power-switch"><span class="jewel"></span>POWER / DSP</button>
      </div>
    </div>

    <div class="grid-io">
      <!-- INPUT & OUTPUT ROUTING -->
      <div class="panel-bay">
        <div class="bay-label">
          <span>Input Routing</span>
          <button id="refreshDevicesBtn" class="hw-btn" style="padding: 3px 7px; font-size: 9px;">Scan I/O</button>
        </div>
        <select id="inputSelect" style="margin-bottom: 6px;"><option value="">Klik Scan I/O...</option></select>
        <select id="channelMode">
          <option value="mono">CH Mode: Mono Sum (Mic / OTG)</option>
          <option value="stereo">CH Mode: True Stereo (L+R)</option>
        </select>
      </div>

      <div class="panel-bay">
        <div class="bay-label"><span>Output Destination</span></div>
        <select id="outputSelect" style="margin-bottom: 6px;"><option value="default">Default Android System Out</option></select>
        <div style="display: flex; gap: 6px;">
          <button id="phaseBtn" class="hw-btn" style="flex:1;"><span class="btn-led"></span>Ø Invert</button>
          <button id="limiterBtn" class="hw-btn active-amber" style="flex:1;"><span class="btn-led"></span>Limiter</button>
        </div>
      </div>

      <!-- ANALOG GAIN KNOBS -->
      <div class="panel-bay">
        <div class="bay-label"><span>Input / Output Trim</span></div>
        <div class="knob-row">
          <div class="knob-unit">
            <div class="knob-dial" id="preGainKnob" data-min="-18" data-max="24" data-val="0">
              <div class="knob-cap" id="preGainCap"></div>
            </div>
            <div class="knob-title">IN GAIN</div>
            <div class="knob-val" id="preGainVal">0.0 dB</div>
          </div>
          <div class="knob-unit">
            <div class="knob-dial" id="masterGainKnob" data-min="-36" data-max="12" data-val="0">
              <div class="knob-cap" id="masterGainCap"></div>
            </div>
            <div class="knob-title">OUT LEVEL</div>
            <div class="knob-val" id="masterGainVal">0.0 dB</div>
          </div>
        </div>
      </div>

      <!-- HARDWARE SWITCHES -->
      <div class="panel-bay">
        <div class="bay-label"><span>Processor Switches</span></div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
          <button id="fbqBtn" class="hw-btn active-red"><span class="btn-led"></span>FBQ Detect</button>
          <button id="rangeBtn" class="hw-btn"><span class="btn-led"></span>±6 / ±12dB</button>
          <button id="rtaBtn" class="hw-btn active-green"><span class="btn-led"></span>RTA Display</button>
          <button id="peakHoldBtn" class="hw-btn"><span class="btn-led"></span>Peak Hold</button>
        </div>
      </div>
    </div>

    <!-- 24-SEGMENT HARDWARE LED METER BRIDGE -->
    <div class="led-meter-bridge">
      <div class="led-strip-row">
        <span class="meter-ch-lbl">IN</span>
        <div class="led-segments" id="inLedSegments"></div>
      </div>
      <div class="led-strip-row">
        <span class="meter-ch-lbl">OUT</span>
        <div class="led-segments" id="outLedSegments"></div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:10px; color:var(--silkscreen-dim); margin-top:6px; font-variant-numeric:tabular-nums;">
        <span id="routingStatus">STANDBY — Tekan POWER / DSP untuk mengaktifkan sirkuit audio</span>
        <span id="dbReadout" style="color:var(--cyan-vfd);">IN: -inf dB | OUT: -inf dB</span>
      </div>
    </div>
  </div>

  <!-- LOWER 19-INCH RACK: 32-BAND GRAPHIC/PARAMETRIC EQUALIZER -->
  <div class="rack-unit">
    <div class="screw tl"></div><div class="screw tr"></div><div class="screw bl"></div><div class="screw br"></div>

    <div class="rack-topbar">
      <div class="model-title">
        <h1>32-BAND CONSTANT-Q &amp; PARAMETRIC EQUALIZER BANK</h1>
        <span>ISO 1/3-Octave 16 Hz – 20 kHz &bull; Illuminated FBQ Fader Caps</span>
      </div>
      <div style="display: flex; gap: 6px; flex-wrap: wrap;">
        <button id="abBtn" class="hw-btn"><span class="btn-led"></span>Compare A/B</button>
        <button id="globalBypassBtn" class="hw-btn active-amber"><span class="btn-led"></span>EQ Active</button>
        <button id="resetEqBtn" class="hw-btn">Zero Faders</button>
      </div>
    </div>

    <!-- VFD GLASS RTA & RESPONSE CURVE -->
    <div class="vfd-bezel">
      <canvas id="eqCanvas" width="1080" height="175"></canvas>
    </div>

    <!-- 32-BAND PHYSICAL FADER RACK -->
    <div class="fader-bank-outer">
      <div class="eq-32-grid" id="eq32Grid"></div>
    </div>

    <!-- ANALOG CROSSOVER FILTERS, PARAMETRIC FINE-TUNE & PRESET MEMORY -->
    <div class="bottom-rack-controls">
      <!-- SWEEPABLE LOW & HIGH CUT KNOBS -->
      <div class="panel-bay">
        <div class="bay-label"><span>Sweepable Crossover Filters</span></div>
        <div class="knob-row">
          <div class="knob-unit">
            <div class="knob-dial" id="hpfKnob" data-min="20" data-max="400" data-val="20">
              <div class="knob-cap" id="hpfCap"></div>
            </div>
            <div class="knob-title">LOW CUT (HPF)</div>
            <div class="knob-val" id="hpfVal">20 Hz</div>
          </div>
          <div class="knob-unit">
            <div class="knob-dial" id="lpfKnob" data-min="2500" data-max="20000" data-val="20000">
              <div class="knob-cap" id="lpfCap"></div>
            </div>
            <div class="knob-title">HIGH CUT (LPF)</div>
            <div class="knob-val" id="lpfVal">20.0 kHz</div>
          </div>
        </div>
      </div>

      <!-- PARAMETRIC Q & FINE FREQ KNOBS FOR SELECTED FADER -->
      <div class="panel-bay">
        <div class="bay-label">
          <span>Parametric Edit: Band <b id="selBandIdx" style="color:var(--behringer-amber);">16</b></span>
          <span id="selBandInfo" style="color:var(--cyan-vfd);">500 Hz</span>
        </div>
        <div class="knob-row">
          <div class="knob-unit">
            <div class="knob-dial" id="qKnob" data-min="0.5" data-max="18" data-val="4.32">
              <div class="knob-cap" id="qCap"></div>
            </div>
            <div class="knob-title">BANDWIDTH (Q)</div>
            <div class="knob-val" id="qVal">4.32</div>
          </div>
          <div class="knob-unit">
            <div class="knob-dial" id="fineKnob" data-min="-15" data-max="15" data-val="0">
              <div class="knob-cap" id="fineCap"></div>
            </div>
            <div class="knob-title">FREQ SHIFT</div>
            <div class="knob-val" id="fineVal">0.0%</div>
          </div>
        </div>
      </div>

      <!-- PRESET MEMORY BANK -->
      <div class="panel-bay">
        <div class="bay-label"><span>Preset Memory Bank</span></div>
        <select id="presetSelect" style="margin-bottom: 6px;">
          <option value="flat">01: Flat Reference (0.0 dB)</option>
          <option value="vocal">02: Live Vocal Clarity</option>
          <option value="foh">03: FOH Main PA Contour</option>
          <option value="bass">04: Sub &amp; Kick Reinforcement</option>
          <option value="feedback">05: Stage Monitor Anti-Feedback</option>
        </select>
        <div style="display: flex; gap: 6px;">
          <input type="text" id="customPresetName" placeholder="Simpan preset baru..." />
          <button id="savePresetBtn" class="hw-btn active-amber" style="white-space: nowrap;">Store</button>
        </div>
      </div>
    </div>
  </div>

  <script src="app.js"></script>
</body>
</html>
