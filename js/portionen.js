// Mengen umrechnen. Nur Zahlen werden verändert, der Text bleibt 1:1 stehen.

const BRUECHE = { "½": 1 / 2, "¼": 1 / 4, "¾": 3 / 4, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 1 / 8 };
const BRUCH_ZEICHEN = Object.keys(BRUECHE).join("");

// Zahl wie "1", "1,5", "½", "1½"
const ZAHL = new RegExp(`(\\d+(?:,\\d+)?)?([${BRUCH_ZEICHEN}])?`, "g");

export const MARCO_UND_JESSICA = 1 + 1 / 3;

/** Grundportionen eines Rezepts als Zahl, oder null wenn keine reine Zahl ("12 Stück", "1 Springform 26 cm"). */
export function grundPortionen(rezept) {
  const p = rezept.portionen;
  if (typeof p === "number") return p;
  return /^\d+$/.test(String(p).trim()) ? Number(p) : null;
}

/** Zahl hübsch darstellen: Brüche für kleine Werte, gerundet für grosse. */
export function zahlText(wert, einheit = "") {
  const istGewicht = /^(g|ml)\b/.test(einheit);
  if (istGewicht && wert >= 100) return String(Math.round(wert / 5) * 5);
  if (wert >= 20) return String(Math.round(wert));
  if (istGewicht) return String(Math.max(1, Math.round(wert)));

  const ganz = Math.floor(wert);
  const rest = wert - ganz;
  const kandidaten = [[0, ""], [1 / 8, "⅛"], [1 / 4, "¼"], [1 / 3, "⅓"], [1 / 2, "½"], [2 / 3, "⅔"], [3 / 4, "¾"], [1, ""]];
  let bester = kandidaten[0];
  for (const k of kandidaten) if (Math.abs(rest - k[0]) < Math.abs(rest - bester[0])) bester = k;
  const g = bester[0] === 1 ? ganz + 1 : ganz;
  if (g === 0 && bester[1] === "") return "⅛"; // nie auf 0 runden
  return (g > 0 ? String(g) : "") + bester[1];
}

/** Menge mit Faktor umrechnen. Gibt den Originaltext zurück, wenn faktor 1 ist oder keine Zahl vorkommt. */
export function mengeUmrechnen(menge, faktor) {
  if (!menge || Math.abs(faktor - 1) < 1e-9) return menge;
  return menge.replace(ZAHL, (treffer, ziffern, bruch, offset, ganz) => {
    if (!treffer) return treffer;
    // "(je 2,5 cm)" beschreibt die Grösse, nicht die Menge
    if (/\bje\s*$/.test(ganz.slice(0, offset))) return treffer;
    const wert = (ziffern ? Number(ziffern.replace(",", ".")) : 0) + (bruch ? BRUECHE[bruch] : 0);
    const danach = ganz.slice(offset + treffer.length).trimStart();
    return zahlText(wert * faktor, danach);
  });
}

/** Portionen für die Anzeige, z. B. 1⅓ */
export function portionenText(wert) {
  return zahlText(wert);
}
