// Einkaufslisten wie im Mealplan-PDF: pro Woche nach Laden und Abteilung, dazu Grundeinkauf und Drogerie.
// Häkchen bleiben auf diesem Gerät gespeichert.

import { esc } from "../hilfen.js";
import { lesen, schreiben } from "../speicher.js";

// Reihenfolge der Abteilungen wie im Mealplan-PDF; Unbekanntes kommt hinten dran.
const ABTEILUNGEN = [
  "Gemüse & Obst", "Fleisch & Fisch", "Kühlregal", "Vorrat", "Gewürze",
  "Tiefkühl", "Getränke/Kochen", "Haushalt", "Basis",
];
const LAEDEN = ["Lidl", "Migros"];

function chf(betrag) {
  return betrag ? betrag.toFixed(2) : "";
}
function summe(artikel) {
  return artikel.reduce((s, a) => s + (a.chf || 0), 0);
}

/** Welche Liste ist gemeint? Wochen "1"–"4", "grund" oder "drogerie". */
function listeFuer(mp, id) {
  if (mp.einkaufslisten[id]) {
    const artikel = mp.einkaufslisten[id];
    const montag = (mp.wochen_notizen[id] ?? []).find((n) => n.startsWith(`${mp.einkaufstag}:`));
    return {
      titel: `Einkaufsliste Woche ${id}`,
      unterzeile: `ca. CHF ${Math.round(summe(artikel))} plus <a href="#/einkauf/grund">Grundeinkauf</a>`,
      einkaufstag: montag,
      artikel,
    };
  }
  if (id === "grund") {
    return {
      titel: "Grundeinkauf",
      unterzeile: `jede Woche · ca. CHF ${Math.round(summe(mp.grundeinkauf))}`,
      artikel: mp.grundeinkauf,
    };
  }
  return {
    titel: "Drogerie & Haushalt",
    unterzeile: `pro Monat · ca. CHF ${Math.round(summe(mp.drogerie))}`,
    artikel: mp.drogerie,
  };
}

function zeile(a, nr, haken) {
  const an = haken.includes(nr);
  return `
    <li class="artikel${an ? " erledigt" : ""}">
      <label>
        <input type="checkbox" data-nr="${nr}"${an ? " checked" : ""}>
        <span class="artikel-name">${esc(a.artikel)}${a.fuer ? `<small class="artikel-fuer">für ${esc(a.fuer)}</small>` : ""}</span>
        <span class="artikel-menge">${esc(a.menge)}</span>
        <span class="artikel-preis">${chf(a.chf)}</span>
      </label>
    </li>`;
}

function ladenBox(laden, eintraege, haken) {
  // eintraege: [{a, nr}] – nr ist die Position in der JSON-Liste (für die Häkchen)
  const gruppen = new Map();
  for (const e of eintraege) {
    const abt = e.a.abteilung ?? "";
    if (!gruppen.has(abt)) gruppen.set(abt, []);
    gruppen.get(abt).push(e);
  }
  const rang = (abt) => (ABTEILUNGEN.indexOf(abt) + 1 || 99);
  const abteilungen = [...gruppen.keys()].sort((x, y) => rang(x) - rang(y));
  const inhalt = abteilungen
    .map(
      (abt) => `
      ${abt ? `<h3 class="abteilung-titel">${esc(abt)}</h3>` : ""}
      <ul class="artikel-liste">${gruppen.get(abt).map((e) => zeile(e.a, e.nr, haken)).join("")}</ul>`
    )
    .join("");
  const betrag = Math.round(summe(eintraege.map((e) => e.a)));
  const kopf = laden
    ? `<div class="laden-kopf"><h2>${esc(laden)}</h2>${betrag ? `<span>ca. CHF ${betrag}</span>` : ""}</div>`
    : "";
  return `<section class="laden-box">${kopf}<div class="laden-spalten">${inhalt}</div></section>`;
}

export function einkaufAnsicht(ziel, daten, wunsch) {
  const mp = daten.mealplan;
  const wochen = Object.keys(mp.einkaufslisten);
  const gueltig = [...wochen, "grund", "drogerie"];
  const id = gueltig.includes(wunsch) ? wunsch : lesen("einkauf", lesen("woche", wochen[0]));
  schreiben("einkauf", id);

  const liste = listeFuer(mp, id);
  const alleHaken = lesen("haken", {});
  const haken = alleHaken[id] ?? [];

  // Nach Laden gruppieren: Lidl, Migros, dann alles andere (z. B. «–» = nichts zu kaufen)
  const eintraege = liste.artikel.map((a, nr) => ({ a, nr }));
  const laeden = [...new Set(eintraege.map((e) => e.a.laden ?? ""))].sort(
    (x, y) => (LAEDEN.indexOf(x) + 1 || 99) - (LAEDEN.indexOf(y) + 1 || 99)
  );
  const boxen = laeden
    .map((l) => {
      const name = LAEDEN.includes(l) ? l : "";
      return ladenBox(name, eintraege.filter((e) => (e.a.laden ?? "") === l), haken);
    })
    .join("");

  const knopf = (wert, text) =>
    `<a class="chip" href="#/einkauf/${wert}" aria-pressed="${wert === id}">${text}</a>`;

  ziel.innerHTML = `
    <section class="plan einkauf">
      <div class="wochen-wahl" aria-label="Liste">
        ${wochen.map((w) => knopf(w, `Woche ${w}`)).join("")}
        ${knopf("grund", "Grundeinkauf")}
        ${knopf("drogerie", "Drogerie")}
      </div>

      <h1 class="wochen-titel">${esc(liste.titel)}</h1>
      <p class="unterzeile">${liste.unterzeile}</p>
      ${liste.einkaufstag ? `<p class="einkaufstag">${esc(liste.einkaufstag).replace(/^(\S+):/, "<b>$1</b>:")}</p>` : ""}

      <div class="haken-leiste">
        <span class="js-stand"></span>
        <button type="button" class="chip js-leeren">Häkchen entfernen</button>
      </div>

      ${boxen}

      <img class="ecke" src="assets/deko/ecke_herzhaft.jpg" alt="">
    </section>`;

  const stand = ziel.querySelector(".js-stand");
  const leeren = ziel.querySelector(".js-leeren");

  function standZeigen() {
    const n = ziel.querySelectorAll(".artikel input:checked").length;
    stand.textContent = `${n} von ${liste.artikel.length} abgehakt`;
    leeren.hidden = n === 0;
  }

  function speichern() {
    const nrn = [...ziel.querySelectorAll(".artikel input:checked")].map((i) => Number(i.dataset.nr));
    const alle = lesen("haken", {});
    if (nrn.length) alle[id] = nrn;
    else delete alle[id];
    schreiben("haken", alle);
  }

  ziel.querySelector(".einkauf").addEventListener("change", (e) => {
    const box = e.target.closest(".artikel input");
    if (!box) return;
    box.closest(".artikel").classList.toggle("erledigt", box.checked);
    speichern();
    standZeigen();
  });

  leeren.addEventListener("click", () => {
    if (!confirm(`Alle Häkchen in «${liste.titel}» entfernen?`)) return;
    for (const box of ziel.querySelectorAll(".artikel input")) {
      box.checked = false;
      box.closest(".artikel").classList.remove("erledigt");
    }
    speichern();
    standZeigen();
  });

  standZeigen();
  document.title = liste.titel;
  window.scrollTo(0, 0);
}
