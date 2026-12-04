// Rezeptansicht – Reihenfolge wie die Buchseiten (links: Bild, Titel, Meta, Stempel, Zutaten;
// rechts: Zubereitung, Tipp, Einkaufsliste, Notizen).

import { grundPortionen, mengeUmrechnen, portionenText, MARCO_UND_JESSICA } from "../portionen.js";
import { istFavorit, favoritUmschalten, lesen, schreiben } from "../speicher.js";
import { esc, STEMPEL_KLASSE } from "../hilfen.js";

// Reihenfolge der Abteilungen in der Einkaufsliste wie im Buch
const ABTEILUNG_REIHENFOLGE = ["G", "F", "K", "V", "B", "W", "T", "X", "H"];

const HERZ = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.6 1.1 4.6 2.7h1c1-1.6 2.6-2.7 4.6-2.7 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

/** Kurzname für die Einkaufsliste: Zusätze in Klammern und Zubereitungshinweise nach dem Komma weglassen,
 *  Aufzählungen wie "Salz, Pfeffer, Oregano" aber behalten. */
function einkaufsNamen(zutat) {
  const ohneKlammern = zutat.replace(/\s*\([^)]*\)/g, "").trim();
  const teile = ohneKlammern.split(/,\s*/);
  const namen = [teile[0]];
  for (const teil of teile.slice(1)) {
    if (/^[A-ZÄÖÜ]/.test(teil)) namen.push(teil);
    else break;
  }
  return namen.filter(Boolean);
}

function einkaufsliste(rezept, abteilungen) {
  const gruppen = new Map();
  for (const z of rezept.zutaten) {
    if (!z.abteilung) continue;
    if (!gruppen.has(z.abteilung)) gruppen.set(z.abteilung, []);
    const liste = gruppen.get(z.abteilung);
    for (const name of einkaufsNamen(z.zutat)) if (!liste.includes(name)) liste.push(name);
  }
  const codes = [...gruppen.keys()].sort(
    (a, b) => ABTEILUNG_REIHENFOLGE.indexOf(a) - ABTEILUNG_REIHENFOLGE.indexOf(b)
  );
  return codes
    .map((c) => `<p><span class="abteilung">${esc(abteilungen[c] ?? c)}</span>${gruppen.get(c).map(esc).join(" · ")}</p>`)
    .join("");
}

function zutatenHtml(rezept, faktor) {
  // In Gruppen aufteilen: jede Gruppe beginnt bei einem Zwischentitel
  const gruppen = [[]];
  for (const z of rezept.zutaten) {
    if (z.zwischentitel) gruppen.push([z]);
    else gruppen[gruppen.length - 1].push(z);
  }
  return gruppen
    .filter((g) => g.length)
    .map((g) => {
      const zeilen = g
        .map((z) => {
          if (z.zwischentitel) return `<li class="zwischentitel">${esc(z.zwischentitel)}</li>`;
          const menge = mengeUmrechnen(z.menge, faktor);
          const geaendert = menge !== z.menge;
          const mengeHtml = menge
            ? `<span class="menge${geaendert ? " umgerechnet" : ""}">${esc(menge)}</span> `
            : "";
          return `<li>${mengeHtml}${esc(z.zutat)}</li>`;
        })
        .join("");
      return `<ul class="zutaten zutaten-gruppe">${zeilen}</ul>`;
    })
    .join("");
}

function portionenSteuerung(rezept, zustand) {
  const basis = grundPortionen(rezept);
  if (basis) {
    const mj = Math.abs(zustand.portionen - MARCO_UND_JESSICA) < 1e-9;
    const original = Math.abs(zustand.portionen - basis) < 1e-9;
    const hinweis = original
      ? ""
      : `<p class="hinweis-umgerechnet">Mengen umgerechnet von ${basis} auf ${portionenText(zustand.portionen)} Portionen.</p>`;
    return `
      <div class="portionen">
        <div class="stepper" role="group" aria-label="Portionen">
          <button type="button" data-aktion="weniger" aria-label="eine Portion weniger">−</button>
          <output>${portionenText(zustand.portionen)} ${zustand.portionen === 1 ? "Portion" : "Portionen"}</output>
          <button type="button" data-aktion="mehr" aria-label="eine Portion mehr">+</button>
        </div>
        <button type="button" class="chip" data-aktion="mj" aria-pressed="${mj}">Marco 1 + Jessica ⅓</button>
        ${original ? "" : `<button type="button" class="chip" data-aktion="original">wie im Buch (${basis})</button>`}
        ${hinweis}
      </div>`;
  }
  // Rezepte ohne Portionszahl (z. B. «12 Stück», «1 Springform 26 cm»): Faktor
  const faktoren = [[0.5, "× ½"], [1, "wie im Buch"], [2, "× 2"]];
  const hinweis =
    zustand.faktor === 1
      ? ""
      : `<p class="hinweis-umgerechnet">Mengen umgerechnet: ${zustand.faktor === 0.5 ? "halbe" : "doppelte"} Menge.</p>`;
  return `
    <div class="portionen">
      ${faktoren
        .map(([f, text]) => `<button type="button" class="chip" data-aktion="faktor" data-faktor="${f}" aria-pressed="${zustand.faktor === f}">${text}</button>`)
        .join("")}
      ${hinweis}
    </div>`;
}

export function rezeptAnsicht(ziel, rezept, daten, zurueck = { href: "#/", text: "Rezeptbuch" }) {
  const basis = grundPortionen(rezept);
  const gespeichert = lesen("portionen", {})[rezept.id];
  const zustand = basis
    ? { portionen: gespeichert ?? basis }
    : { faktor: gespeichert ?? 1 };

  function faktor() {
    return basis ? zustand.portionen / basis : zustand.faktor;
  }

  function merken() {
    const alle = lesen("portionen", {});
    const wert = basis ? zustand.portionen : zustand.faktor;
    if ((basis && wert === basis) || (!basis && wert === 1)) delete alle[rezept.id];
    else alle[rezept.id] = wert;
    schreiben("portionen", alle);
  }

  const portionenMeta = basis ? `${basis} Portionen` : rezept.portionen;
  const ecke = rezept.band === 2 ? "ecke_suess" : "ecke_herzhaft";

  ziel.innerHTML = `
    <header class="kopf">
      <a class="zurueck" href="${esc(zurueck.href)}">‹ ${esc(zurueck.text)}</a>
      <button type="button" class="herz" aria-pressed="${istFavorit(rezept.id)}" aria-label="Favorit">${HERZ}</button>
    </header>
    <article class="rezept">
      <div class="rezept-seiten">
        <section class="seite-links">
          ${rezept.bild ? `<img class="rezept-bild" src="${esc(rezept.bild)}" alt="${esc(rezept.titel)}">` : ""}
          <h1 class="rezept-titel">${esc(rezept.titel)}</h1>
          <div class="meta">
            <span>${esc(portionenMeta)} · ${esc(rezept.zeit)}</span>
            <span class="stempel ${STEMPEL_KLASSE[rezept.gf] ?? ""}">${esc(rezept.gf)}</span>
          </div>
          ${rezept.gf_tipp ? `<p class="gf-tipp">${esc(rezept.gf_tipp)}</p>` : ""}

          <h2 class="abschnitt-titel">Zutaten</h2>
          <div class="js-portionen"></div>
          <div class="zutaten-spalten js-zutaten"></div>
        </section>

        <section class="seite-rechts">
          <h2 class="abschnitt-titel">Zubereitung</h2>
          <ol class="schritte">${rezept.schritte.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
          ${rezept.tipp ? `<p class="tipp"><b>Tipp</b>${esc(rezept.tipp)}</p>` : ""}

          <div class="einkauf-box">
            <h3>Einkaufsliste</h3>
            ${einkaufsliste(rezept, daten.abteilungen)}
          </div>

          <h2 class="abschnitt-titel" style="border-bottom:0">Notizen</h2>
          <div class="notizlinien" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
        </section>
      </div>
      <img class="ecke" src="assets/deko/${ecke}.jpg" alt="">
    </article>`;

  const portionenZiel = ziel.querySelector(".js-portionen");
  const zutatenZiel = ziel.querySelector(".js-zutaten");

  function aktualisieren() {
    portionenZiel.innerHTML = portionenSteuerung(rezept, zustand);
    zutatenZiel.innerHTML = zutatenHtml(rezept, faktor());
  }

  portionenZiel.addEventListener("click", (e) => {
    const knopf = e.target.closest("button[data-aktion]");
    if (!knopf) return;
    const aktion = knopf.dataset.aktion;
    if (aktion === "mehr") zustand.portionen = Math.floor(zustand.portionen + 1);
    if (aktion === "weniger") zustand.portionen = Math.max(1, Math.ceil(zustand.portionen - 1));
    if (aktion === "mj") zustand.portionen = MARCO_UND_JESSICA;
    if (aktion === "original") zustand.portionen = basis;
    if (aktion === "faktor") zustand.faktor = Number(knopf.dataset.faktor);
    merken();
    aktualisieren();
  });

  ziel.querySelector(".herz").addEventListener("click", (e) => {
    e.currentTarget.setAttribute("aria-pressed", favoritUmschalten(rezept.id));
  });

  aktualisieren();
  document.title = `${rezept.titel} – Unsere Rezepte`;
  window.scrollTo(0, 0);
}
