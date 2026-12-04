// Budget pro Monat aus mealplan.json: Posten Dezember / ab Januar, Total und Vergleich mit dem Monatsbudget.

import { esc } from "../hilfen.js";

// Posten, die zu einer Einkaufsliste in der App gehören
function linkFuer(posten) {
  if (posten.startsWith("Grundeinkauf")) return "#/einkauf/grund";
  if (posten.startsWith("Drogerie")) return "#/einkauf/drogerie";
  return null;
}

function vergleich(titel, betrag, budget) {
  const anteil = Math.min(betrag / budget, 1.25);
  const diff = betrag - budget;
  const text =
    diff > 0 ? `CHF ${diff} über Budget` : diff < 0 ? `CHF ${-diff} unter Budget` : "genau im Budget";
  return `
    <div class="budget-vergleich ${diff > 0 ? "drueber" : "drunter"}">
      <div class="budget-vergleich-kopf">
        <span class="budget-monat">${esc(titel)}</span>
        <span class="budget-betrag">CHF ${betrag}</span>
      </div>
      <div class="budget-balken" aria-hidden="true">
        <span style="width:${(anteil / 1.25) * 100}%"></span>
        <i style="left:${(1 / 1.25) * 100}%"></i>
      </div>
      <p class="budget-diff">${text}</p>
    </div>`;
}

export function budgetAnsicht(ziel, daten) {
  const mp = daten.mealplan;
  const b = mp.budget;
  const budget = b.monatsbudget_chf;

  const wochen = Object.entries(mp.einkaufslisten).map(([w, artikel]) => {
    const summe = Math.round(artikel.reduce((s, a) => s + (a.chf || 0), 0));
    return `<a href="#/einkauf/${w}">Woche ${w} · ca. ${summe}</a>`;
  });

  const zeilen = b.posten
    .map((p, i) => {
      const link = linkFuer(p.posten);
      const name = link ? `<a href="${link}">${esc(p.posten)}</a>` : esc(p.posten);
      const zusatz = i === 0 ? `<span class="budget-wochen">${wochen.join("")}</span>` : "";
      return `
        <tr>
          <th scope="row">${name}${zusatz}</th>
          <td>${p.dezember}</td>
          <td>${p.ab_januar}</td>
        </tr>`;
    })
    .join("");

  ziel.innerHTML = `
    <section class="plan budget">
      <h1 class="seiten-titel">Budget</h1>
      <p class="unterzeile budget-unterzeile">pro Monat (geschätzt) · Budget CHF ${budget} inkl. Drogerie &amp; Getränke</p>

      <div class="budget-vergleiche">
        ${vergleich(mp.monat, b.total_dezember, budget)}
        ${vergleich("ab Januar", b.total_ab_januar, budget)}
      </div>

      <div class="laden-box budget-box">
        <table class="budget-tabelle">
          <thead>
            <tr><th scope="col">Posten</th><th scope="col">${esc(mp.monat)}<br><small>CHF</small></th><th scope="col">ab Januar<br><small>CHF</small></th></tr>
          </thead>
          <tbody>${zeilen}</tbody>
          <tfoot>
            <tr><th scope="row">Total</th><td>${b.total_dezember}</td><td>${b.total_ab_januar}</td></tr>
          </tfoot>
        </table>
      </div>

      <img class="ecke" src="assets/deko/ecke_herzhaft.jpg" alt="">
    </section>`;

  document.title = "Budget";
  window.scrollTo(0, 0);
}
