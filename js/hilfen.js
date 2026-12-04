// Kleine gemeinsame Helfer

export function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export const STEMPEL_KLASSE = {
  "glutenfrei": "gf",
  "glutenfrei mit Anpassung": "gf-anpassung",
  "enthält Weizen": "weizen",
};
