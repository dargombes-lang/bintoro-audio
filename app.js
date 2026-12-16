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

async function bootstrap4Racks() {
  for (const rack of RACK_MANIFEST) {
    const basePath = `./racks/${rack.id}`;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `${basePath}/rack.css`;
    document.head.appendChild(link);

    const html = await fetch(`${basePath}/rack.html`).then((r) => r.text());
    const host = document.querySelector(rack.target);
    if (host) host.innerHTML = html;
  }

  await import("./app.js");

  RACK_MANIFEST.forEach((rack) => rack.init?.({ rackId: rack.id }));
}

bootstrap4Racks();
