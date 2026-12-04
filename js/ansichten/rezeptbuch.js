// Rezeptbuch: Kapitel wie im Buch, Suche, Filter, Favoriten.

import { esc, STEMPEL_KLASSE } from "../hilfen.js";
import { lesen } from "../speicher.js";

const KAPITEL_BILD = {
  "Apéro & Vorspeisen": "kap_apero",
  "Fleisch": "kap_fleisch",
  "Geflügel": "kap_gefluegel",
  "Fisch & Meeresfrüchte": "kap_fisch",
  "Pasta": "kap_pasta",
  "Vegetarisch & Beilagen": "kap_vegi",
  "Saucen & Grundrezepte": "kap_saucen",
  "Desserts": "kap_desserts",
  "Backwaren": "kap_backwaren",
};

const BAENDE = { 1: "Band I · Apéro & Hauptgerichte", 2: "Band II · Desserts & Backwaren" };

const GF_STUFEN = ["glutenfrei", "glutenfrei mit Anpassung", "enthält Weizen"];

const ZEIT_STUFEN = [
  ["30", "bis 30 Min.", (m) => m <= 30],
  ["60", "bis 1 Std.", (m) => m <= 60],
  ["mehr", "über 1 Std.", (m) => m > 60],
];

// Bleibt erhalten, solange die App offen ist (zurück aus einem Rezept → gleiche Filter, gleiche Stelle)
const zustand = {
  suche: "",
  gf: new Set(),
  kap: null,
  zeit: null,
  ohneWartezeit: false,
  favoriten: false,
  filterOffen: false,
  scrollY: 0,
};

/** Arbeitszeit in Minuten: nur der erste Teil vor «+» (Kühl-, Geh- und Backzeiten zählen nicht). */
function arbeitsMinuten(zeit) {
  const teil = zeit.split("+")[0];
  const std = teil.match(/(\d+)\s*Std\./);
  const min = teil.match(/(\d+)\s*Min\./);
  return (std ? Number(std[1]) * 60 : 0) + (min ? Number(min[1]) : 0);
}

function normal(text) {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function filterAktiv() {
  return Boolean(
    zustand.suche.trim() || zustand.gf.size || zustand.kap || zustand.zeit || zustand.ohneWartezeit || zustand.favoriten
  );
}

function anzahlFilter() {
  return zustand.gf.size + (zustand.kap ? 1 : 0) + (zustand.zeit ? 1 : 0) + (zustand.ohneWartezeit ? 1 : 0);
}

function passt(r, favoriten) {
  if (zustand.favoriten && !favoriten.includes(r.id)) return false;
  if (zustand.gf.size && !zustand.gf.has(r.gf)) return false;
  if (zustand.kap && r.kap !== zustand.kap) return false;
  if (zustand.ohneWartezeit && r.zeit.includes("+")) return false;
  if (zustand.zeit) {
    const stufe = ZEIT_STUFEN.find(([k]) => k === zustand.zeit);
    if (!stufe[2](arbeitsMinuten(r.zeit))) return false;
  }
  const s = normal(zustand.suche.trim());
  if (s) {
    const text = normal([r.titel, ...r.zutaten.map((z) => z.zutat ?? z.zwischentitel ?? "")].join(" "));
    if (!s.split(/\s+/).every((wort) => text.includes(wort))) return false;
  }
  return true;
}

function eintrag(r, favoriten) {
  const bild = r.bild ? r.bild.replace("assets/bilder/", "assets/vorschau/") : "";
  const fav = favoriten.includes(r.id)
    ? `<svg class="fav-zeichen" viewBox="0 0 24 24" aria-label="Favorit"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.6 1.1 4.6 2.7h1c1-1.6 2.6-2.7 4.6-2.7 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>`
    : "";
  return `
    <a class="eintrag" href="#/rezept/${r.id}">
      ${bild ? `<img src="${esc(bild)}" alt="" loading="lazy" decoding="async">` : `<span></span>`}
      <span class="eintrag-text">
        <span class="eintrag-titel">${esc(r.titel)}${fav}</span>
        <span class="eintrag-meta">${esc(r.zeit)}
          <span class="stempel klein ${STEMPEL_KLASSE[r.gf] ?? ""}">${esc(r.gf)}</span>
        </span>
      </span>
    </a>`;
}

function ergebnisHtml(daten) {
  const favoriten = lesen("favoriten", []);
  const treffer = daten.rezepte.filter((r) => passt(r, favoriten));
  const aktiv = filterAktiv();

  if (!treffer.length) {
    return `<p class="leer">${zustand.favoriten && !favoriten.length
      ? "Noch keine Favoriten. Im Rezept auf das Herz tippen."
      : "Kein Rezept passt zu dieser Suche."}</p>`;
  }

  let html = aktiv ? `<p class="treffer-zahl">${treffer.length} ${treffer.length === 1 ? "Rezept" : "Rezepte"}</p>` : "";
  let band = null;
  for (const kap of daten.kapitel) {
    const liste = treffer.filter((r) => r.kap === kap).sort((a, b) => a.titel.localeCompare(b.titel, "de-CH"));
    if (!liste.length) continue;
    const kapBand = liste[0].band;
    if (!aktiv && kapBand !== band) {
      band = kapBand;
      html += `<p class="band-titel">${esc(BAENDE[band] ?? "")}</p>`;
    }
    html += aktiv
      ? `<h2 class="kapitel-klein">${esc(kap)}</h2>`
      : `<header class="kapitel-kopf" id="kap-${daten.kapitel.indexOf(kap)}">
           <img src="assets/deko/${KAPITEL_BILD[kap]}.jpg" alt="" loading="lazy" decoding="async">
           <h2>${esc(kap)}</h2>
         </header>`;
    html += `<div class="eintraege">${liste.map((r) => eintrag(r, favoriten)).join("")}</div>`;
  }
  return html;
}

function chip(text, aktion, wert, gedrueckt, klasse = "") {
  return `<button type="button" class="chip ${klasse}" data-aktion="${aktion}" data-wert="${esc(wert)}" aria-pressed="${gedrueckt}">${esc(text)}</button>`;
}

function filterHtml(daten) {
  return `
    <div class="filter-gruppe">
      <p class="filter-titel">Glutenfrei</p>
      ${GF_STUFEN.map((g) => chip(g, "gf", g, zustand.gf.has(g), `stempel-chip ${STEMPEL_KLASSE[g]}`)).join("")}
    </div>
    <div class="filter-gruppe">
      <p class="filter-titel">Kapitel</p>
      ${daten.kapitel.map((k) => chip(k, "kap", k, zustand.kap === k)).join("")}
    </div>
    <div class="filter-gruppe">
      <p class="filter-titel">Zeit</p>
      ${ZEIT_STUFEN.map(([k, text]) => chip(text, "zeit", k, zustand.zeit === k)).join("")}
      ${chip("ohne Kühl- oder Gehzeit", "warte", "", zustand.ohneWartezeit)}
    </div>
    ${anzahlFilter() ? `<button type="button" class="zuruecksetzen" data-aktion="reset">Filter zurücksetzen</button>` : ""}`;
}

export function rezeptbuchAnsicht(ziel, daten) {
  ziel.innerHTML = `
    <section class="buch">
      <h1 class="buch-titel">Unsere Rezepte</h1>
      <div class="suchzeile">
        <input type="search" class="suche" placeholder="Rezept oder Zutat suchen" value="${esc(zustand.suche)}"
               autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Suchen">
      </div>
      <div class="filter-knoepfe">
        <button type="button" class="chip" data-aktion="filter-auf" aria-expanded="${zustand.filterOffen}"></button>
        <button type="button" class="chip" data-aktion="fav" aria-pressed="${zustand.favoriten}">Favoriten</button>
      </div>
      <div class="filter" ${zustand.filterOffen ? "" : "hidden"}></div>
      <div class="ergebnis"></div>
    </section>`;

  const filterZiel = ziel.querySelector(".filter");
  const ergebnisZiel = ziel.querySelector(".ergebnis");
  const filterKnopf = ziel.querySelector('[data-aktion="filter-auf"]');
  const favKnopf = ziel.querySelector('[data-aktion="fav"]');

  function aktualisieren() {
    const n = anzahlFilter();
    filterKnopf.textContent = n ? `Filter (${n})` : "Filter";
    filterKnopf.setAttribute("aria-pressed", String(n > 0));
    filterKnopf.setAttribute("aria-expanded", String(zustand.filterOffen));
    favKnopf.setAttribute("aria-pressed", String(zustand.favoriten));
    filterZiel.hidden = !zustand.filterOffen;
    filterZiel.innerHTML = filterHtml(daten);
    ergebnisZiel.innerHTML = ergebnisHtml(daten);
  }

  ziel.querySelector(".suche").addEventListener("input", (e) => {
    zustand.suche = e.target.value;
    ergebnisZiel.innerHTML = ergebnisHtml(daten);
  });

  ziel.addEventListener("click", (e) => {
    if (e.target.closest(".eintrag")) {
      zustand.scrollY = window.scrollY;
      return;
    }
    const knopf = e.target.closest("button[data-aktion]");
    if (!knopf) return;
    const { aktion, wert } = knopf.dataset;
    if (aktion === "filter-auf") zustand.filterOffen = !zustand.filterOffen;
    if (aktion === "fav") zustand.favoriten = !zustand.favoriten;
    if (aktion === "gf") zustand.gf.has(wert) ? zustand.gf.delete(wert) : zustand.gf.add(wert);
    if (aktion === "kap") zustand.kap = zustand.kap === wert ? null : wert;
    if (aktion === "zeit") zustand.zeit = zustand.zeit === wert ? null : wert;
    if (aktion === "warte") zustand.ohneWartezeit = !zustand.ohneWartezeit;
    if (aktion === "reset") {
      zustand.gf.clear();
      zustand.kap = zustand.zeit = null;
      zustand.ohneWartezeit = false;
    }
    aktualisieren();
  });

  aktualisieren();
  document.title = "Unsere Rezepte";
  requestAnimationFrame(() => window.scrollTo(0, zustand.scrollY));
}
