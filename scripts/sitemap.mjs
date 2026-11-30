// Schreibt dist/sitemap.xml für moosburg.eu/data/: Start, Über-Seite und je
// Datensatz eine Adresse. Läuft im Deploy nach dem Schritt, der das Manifest
// auf die öffentlichen Datensätze kürzt, und liest genau dieses Manifest: was
// zurückgehalten wird, steht damit auch nicht in der Sitemap. Ebenso fehlt,
// was im Manifest "indexieren": false trägt.
//
// Die Sitemap des Portals (bagruber/moosburg-eu, public/sitemap.xml) verweist
// hierher. Ein neuer Datensatz steht so in der Suche, ohne dass dort jemand
// eine Liste nachzieht.
//
// Ohne <lastmod>: ein Datum je Datensatz gibt das Manifest nicht her, und ein
// geratenes schadet mehr als ein fehlendes.
import { readFileSync, writeFileSync } from "node:fs";

const BASIS = "https://moosburg.eu/data/";
const manifest = JSON.parse(readFileSync("dist/data/manifest.json", "utf8"));
const adressen = [BASIS, BASIS + "about", ...manifest.datasets.filter((d) => d.indexieren !== false).map((d) => BASIS + "d/" + d.id)];

writeFileSync(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    adressen.map((a) => `  <url><loc>${a}</loc></url>\n`).join("") +
    "</urlset>\n",
);
console.log(`sitemap.xml: ${adressen.length} Adressen`);
