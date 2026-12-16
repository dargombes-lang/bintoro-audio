import { initRack01 } from "./racks/rack-01-io-master/rack.js";
import { initRack02 } from "./racks/rack-02-eq32-rta/rack.js";
import { initRack03 } from "./racks/rack-03-sub-prametrix-dynamics/rack.js";
import { initRack04 } from "./racks/rack-04-dual-mic-preamp/rack.js";

const RACK_MANIFEST = [
  { id: "rack-01-io-master", target: "#mount-rack-01", init: initRack01 },
  { id: "rack-02-eq32-rta", target: "#mount-rack-02", init: initRack02 },
  { id: "rack-03-sub-prametrix-dynamics", target: "#mount-rack-03", init: initRack03 },
  { id: "rack-04-dual-mic-preamp", target: "#mount-rack-04", init: initRack04 },
];

async function mountAllRacks() {
  for (const rack of RACK_MANIFEST) {
    const basePath = `./racks/${rack.id}`;

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `${basePath}/rack.css`;
    document.head.appendChild(link);

    const response = await fetch(`${basePath}/rack.html`);
    if (!response.ok) {
      throw new Error(`Gagal memuat ${basePath}/rack.html (${response.status})`);
    }

    const mountEl = document.querySelector(rack.target);
    if (mountEl) {
      mountEl.innerHTML = await response.text();
    }
  }

  await import("./app.js");

  for (const rack of RACK_MANIFEST) {
    rack.init?.({ rackId: rack.id, target: rack.target });
  }
}

mountAllRacks();
