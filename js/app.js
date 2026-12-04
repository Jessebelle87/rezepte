// Einstieg und einfache Navigation über die Adresse (#/rezept/R484, #/mealplan/2, #/beutel/3, #/einkauf/grund).

import { rezeptAnsicht } from "./ansichten/rezept.js";
import { rezeptbuchAnsicht } from "./ansichten/rezeptbuch.js";
import { mealplanAnsicht } from "./ansichten/mealplan.js";
import { beutelAnsicht } from "./ansichten/beutel.js";
import { einkaufAnsicht } from "./ansichten/einkauf.js";
import { budgetAnsicht } from "./ansichten/budget.js";

const ziel = document.getElementById("app");
const navi = document.getElementById("navi");
let daten;

// Woher kam man ins Rezept? Für den Zurück-Link.
let herkunft = { href: "#/", text: "Rezeptbuch" };

async function json(pfad) {
  const antwort = await fetch(pfad);
  if (!antwort.ok) throw new Error(`${pfad}: ${antwort.status}`);
  return antwort.json();
}

async function laden() {
  const [rezepte, mealplan, verknuepfungen] = await Promise.all([
    json("daten/rezepte.json"),
    json("daten/mealplan.json"),
    json("daten/verknuepfungen.json"),
  ]);
  daten = { ...rezepte, mealplan, verknuepfungen };
  daten.nachId = Object.fromEntries(daten.rezepte.map((r) => [r.id, r]));
}

function naviMarkieren(bereich) {
  for (const a of navi.querySelectorAll("a")) {
    if (a.dataset.bereich === bereich) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

function zeigen() {
  const teile = location.hash.replace(/^#\/?/, "").split("/");
  const [bereich, wert] = teile;

  if (bereich === "rezept" && daten.nachId[wert]) {
    rezeptAnsicht(ziel, daten.nachId[wert], daten, herkunft);
    naviMarkieren(herkunft.bereich ?? "rezeptbuch");
    return;
  }
  if (bereich === "mealplan") {
    mealplanAnsicht(ziel, daten, wert);
    herkunft = { href: location.hash, text: "Mealplan", bereich: "mealplan" };
    naviMarkieren("mealplan");
    return;
  }
  if (bereich === "beutel") {
    beutelAnsicht(ziel, daten, wert);
    herkunft = { href: "#/", text: "Rezeptbuch" };
    naviMarkieren("mealplan");
    return;
  }
  if (bereich === "einkauf") {
    einkaufAnsicht(ziel, daten, wert);
    naviMarkieren("einkauf");
    return;
  }
  if (bereich === "budget") {
    budgetAnsicht(ziel, daten);
    naviMarkieren("budget");
    return;
  }
  rezeptbuchAnsicht(ziel, daten);
  herkunft = { href: "#/", text: "Rezeptbuch", bereich: "rezeptbuch" };
  naviMarkieren("rezeptbuch");
}

await laden();
window.addEventListener("hashchange", zeigen);
zeigen();

// Offline-Modus. Auf «localhost» (Entwicklung) bewusst aus, damit Änderungen sofort sichtbar sind.
if ("serviceWorker" in navigator && location.hostname !== "localhost") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
