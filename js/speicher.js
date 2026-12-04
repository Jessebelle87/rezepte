// Lokaler Speicher (nur auf diesem Gerät). Fehler (z. B. privater Modus) werden ignoriert.

const PREFIX = "rezepte.";

export function lesen(schluessel, standard) {
  try {
    const wert = localStorage.getItem(PREFIX + schluessel);
    return wert === null ? standard : JSON.parse(wert);
  } catch {
    return standard;
  }
}

export function schreiben(schluessel, wert) {
  try {
    localStorage.setItem(PREFIX + schluessel, JSON.stringify(wert));
  } catch {
    /* nicht speicherbar – App funktioniert trotzdem */
  }
}

export function istFavorit(id) {
  return lesen("favoriten", []).includes(id);
}

export function favoritUmschalten(id) {
  const liste = lesen("favoriten", []);
  const neu = liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id];
  schreiben("favoriten", neu);
  return neu.includes(id);
}
