// Slowcooker-Beutel als Karten wie im Mealplan-PDF.

import { esc } from "../hilfen.js";
import { lesen } from "../speicher.js";

export function beutelAnsicht(ziel, daten, nr) {
  const woche = lesen("woche", "1");
  const karten = daten.mealplan.beutel
    .map(
      (b) => `
      <article class="beutel-karte" id="beutel-${esc(b.nr)}">
        <span class="beutel-nr" aria-hidden="true">${esc(b.nr)}</span>
        <h2>${esc(b.titel)}</h2>
        <p class="beutel-info">${esc(b.info)}</p>
        <ul>${b.zutaten.map((z) => `<li>${esc(z)}</li>`).join("")}</ul>
        ${b.hinweis ? `<p class="beutel-hinweis">${esc(b.hinweis)}</p>` : ""}
      </article>`
    )
    .join("");

  ziel.innerHTML = `
    <header class="kopf">
      <a class="zurueck" href="#/mealplan/${esc(woche)}">‹ Mealplan</a>
    </header>
    <section class="plan">
      <h1 class="seiten-titel">Slowcooker-Beutel</h1>
      <div class="beutel-raster">${karten}</div>
      <img class="ecke" src="assets/deko/ecke_herzhaft.jpg" alt="">
    </section>`;

  document.title = "Slowcooker-Beutel";
  const karte = nr && ziel.querySelector(`#beutel-${CSS.escape(nr)}`);
  if (karte) {
    karte.classList.add("hervorgehoben");
    requestAnimationFrame(() => karte.scrollIntoView({ block: "start" }));
  } else {
    window.scrollTo(0, 0);
  }
}
