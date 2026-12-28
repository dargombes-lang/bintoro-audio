import { initRack01 } from "./racks/rack-01-io-master/rack.js";
import { initRack02 } from "./racks/rack-02-eq32-rta/rack.js";
import { initRack03 } from "./racks/rack-03-sub-prametrix-dynamics/rack.js";

const RACK_MANIFEST = [
  { id: "rack-01-io-master", target: "#mount-rack-01", init: initRack01 },
  { id: "rack-02-eq32-rta", target: "#mount-rack-02", init: initRack02 },
  { id: "rack-03-sub-prametrix-dynamics", target: "#mount-rack-03", init: initRack03 },
];

function hideRoutingUI() {
  const selectors = [
    "#inputSelect",
    "#inputModeSelect",
    "#outputSelect",
    "#outChannelMode",
    "#captureTabBtn",
    "#scanIoBtn",
    "#refreshDevicesBtn",
    "#androidLoopbackBtn",
    "#routingStatus",
    ".routing-hidden-compat",
    ".routing-bay",
    ".io-routing-panel",
    "[data-routing]",
    ".audio-routing",
    ".routing-panel",
    ".android-routing",
    ".input-routing",
    ".output-routing",
  ];

  document.querySelectorAll(selectors.join(",")).forEach((el) => {
    el.style.setProperty("display", "none", "important");
  });
}

async function mountAllRacks() {
  for (const rack of RACK_MANIFEST) {
    const basePath = `./racks/${rack.id}`;

    if (!document.querySelector(`link[data-rack-css="${rack.id}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `${basePath}/rack.css`;
      link.dataset.rackCss = rack.id;
      document.head.appendChild(link);
    }

    const response = await fetch(`${basePath}/rack.html`);
    if (!response.ok) {
      throw new Error(`Gagal memuat ${basePath}/rack.html (${response.status})`);
    }

    const mountEl = document.querySelector(rack.target);
    if (mountEl) {
      mountEl.innerHTML = await response.text();
    }
  }

  const appModule = await import("./app.js");

  for (const rack of RACK_MANIFEST) {
    rack.init?.({ rackId: rack.id, target: rack.target });
  }

  hideRoutingUI();

  if (typeof window.initAutoPhoneAudioInput === "function") {
    window.initAutoPhoneAudioInput().catch(() => {});
  } else if (typeof appModule.initAutoPhoneAudioInput === "function") {
    appModule.initAutoPhoneAudioInput().catch(() => {});
  }
}

mountAllRacks();
