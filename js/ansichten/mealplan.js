// Mealplan: Wochen 1–4 wie im Mealplan-PDF. Tippen auf ein Gericht öffnet Rezept oder Beutel.

import { esc } from "../hilfen.js";
import { lesen, schreiben } from "../speicher.js";

const ART = {
  rezeptbuch: { text: "Rezeptbuch", klasse: "pille-buch" },
  slowcooker: { text: "Slowcooker", klasse: "pille-slow" },
  tiefkuehler: { text: "Tiefkühler", klasse: "pille-tk" },
};

/** Ziel-Link für ein Gericht: Rezept, Beutel oder Beutel-Übersicht. */
function linkFuer(tag, daten) {
  if (tag.art === "rezeptbuch") {
    const id = daten.verknuepfungen.rezeptbuch[tag.gericht];
    return id ? `#/rezept/${id}` : null;
  }
  if (tag.art === "slowcooker") {
    const nr = tag.gericht.match(/\(Beutel (\d+)\)/);
    return nr ? `#/beutel/${nr[1]}` : "#/beutel";
  }
  return "#/beutel";
}

function zeile(tag, daten) {
  const art = ART[tag.art];
  const link = linkFuer(tag, daten);
  const inhalt = `
    <span class="tag">${esc(tag.tag)}</span>
    <span class="gericht">
      <span class="gericht-name">${esc(tag.gericht)}</span>
      ${art ? `<span class="pille ${art.klasse}">${art.text}</span>` : ""}
    </span>
    <span class="beilage">${esc(tag.beilage)}</span>
    <span class="zeit">${esc(tag.zeit)}</span>`;
  return link
    ? `<a class="plan-zeile" href="${link}">${inhalt}</a>`
    : `<div class="plan-zeile">${inhalt}</div>`;
}

export function mealplanAnsicht(ziel, daten, wochenWunsch) {
  const mp = daten.mealplan;
  const wochen = Object.keys(mp.wochen);
  const woche = wochen.includes(wochenWunsch) ? wochenWunsch : lesen("woche", wochen[0]);
  schreiben("woche", woche);

  const notizen = mp.wochen_notizen[woche] ?? [];

  ziel.innerHTML = `
    <section class="plan">
      <h1 class="seiten-titel">Mealplan ${esc(mp.monat)}</h1>

      <div class="wochen-wahl" role="tablist" aria-label="Woche">
        ${wochen
          .map((w) => `<a class="chip" role="tab" href="#/mealplan/${w}" aria-selected="${w === woche}" aria-pressed="${w === woche}">Woche ${w}</a>`)
          .join("")}
        <a class="chip chip-slow" href="#/beutel">Slowcooker-Beutel</a>
      </div>

      <h2 class="wochen-titel">Woche ${esc(woche)}</h2>
      <p class="unterzeile">Abendessen · das Mittagessen ist jeweils der Rest vom Vorabend</p>

      <div class="plan-tabelle">
        <div class="plan-kopf" aria-hidden="true">
          <span></span><span>Abendessen</span><span>Beilage</span><span>Zeit</span>
        </div>
        ${mp.wochen[woche].map((t) => zeile(t, daten)).join("")}
      </div>

      <div class="plan-boxen">
        <div class="box box-gruen">
          <h3>Diese Woche</h3>
          <ul>${notizen.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
        </div>
        <div class="box box-sand">
          <h3>Notizen</h3>
          <div class="notizlinien" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
        </div>
      </div>

      <details class="regeln">
        <summary>So funktioniert der Plan</summary>
        <ul>${mp.regeln.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
      </details>

      <img class="ecke" src="assets/deko/ecke_herzhaft.jpg" alt="">
    </section>`;

  document.title = `Mealplan Woche ${woche}`;
  window.scrollTo(0, 0);
}
