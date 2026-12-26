/**
 * Rauchtest über alle Seiten des fertigen Builds, vor dem Upload.
 *
 *     pnpm run build && pnpm run rauchtest
 *
 * `tsc`, die Tests und ein grüner Build sagen nichts darüber, ob eine Seite im
 * Browser steht. Dieser Lauf serviert `dist/` per `vite preview`, öffnet jede
 * Adresse im installierten Chrome und bricht ab, wenn eine davon
 *
 *   - einen Laufzeitfehler wirft oder einen in die Konsole schreibt,
 *   - keine Überschrift in #main bekommt (der Ladezustand hat keine),
 *   - „nicht gefunden“ oder „konnte nicht geladen werden“ als Überschrift trägt,
 *   - eine eigene Datei nicht bekommt (400 oder mehr, oder index.html an ihrer Stelle).
 *
 * Die Adressen sind Start, Über-Seite und je Datensatz eine, gelesen aus
 * `dist/data/manifest.json`. In den Workflows läuft der Test deshalb nach dem
 * Schritt, der das Manifest kürzt: Geprüft wird, was ausgeliefert wird, und
 * eine Seite, die eine zurückgehaltene Datei nachlädt, fällt hier auf.
 *
 * Nicht geprüft: Filter und Bedienung der Diagramme, die Adresse einer
 * unbekannten Seite, der Rückfall über 404.html auf GitHub Pages.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { chromium } from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(root, "dist");

// Der base-Pfad steht im gebauten index.html: /datahub/ für Pages, /data/ für
// moosburg.eu. /assets/zaehler.js gehört der Domain, der längste Präfix gewinnt.
const html = readFileSync(resolve(dist, "index.html"), "utf8");
const base = [...html.matchAll(/(?:src|href)="([^"]*?)assets\//g)]
  .map((m) => m[1])
  .sort((a, b) => b.length - a.length)[0];

const manifest = JSON.parse(readFileSync(resolve(dist, "data/manifest.json"), "utf8"));
const pfade = ["", "about", ...manifest.datasets.map((d) => "d/" + d.id)];

const port = await new Promise((ok, nein) => {
  const probe = net.createServer();
  probe.once("error", nein);
  probe.listen(0, "127.0.0.1", () => {
    const { port } = probe.address();
    probe.close(() => ok(port));
  });
});
const herkunft = `http://127.0.0.1:${port}`;

// base ausdrücklich, weil der Build ihn je Ziel per Schalter setzt.
const server = spawn(
  process.execPath,
  [resolve(root, "node_modules/vite/bin/vite.js"), "preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1", "--base", base],
  { cwd: root, stdio: "ignore" },
);

let auffaellig = 0;
let browser;
try {
  for (let start = Date.now(); ; ) {
    try {
      if ((await fetch(herkunft + base)).ok) break;
    } catch {
      /* Server startet noch */
    }
    if (Date.now() - start > 30000) throw new Error("vite preview antwortet nicht");
    await new Promise((r) => setTimeout(r, 200));
  }

  browser = await chromium.launch({ channel: "chrome" });
  const seite = await browser.newPage({ viewport: { width: 1280, height: 860 } });

  let fehler = [];
  seite.on("pageerror", (e) => fehler.push(`Laufzeitfehler: ${e.message.slice(0, 200)}`));
  // Ein 404 meldet der response-Handler mit Adresse, die Konsolenzeile dazu wäre doppelt.
  seite.on("console", (m) => {
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) fehler.push(`Konsole: ${m.text().slice(0, 200)}`);
  });
  // `vite preview` beantwortet eine fehlende Datei mit index.html und 200.
  // Eine eigene Datei, die als HTML kommt, obwohl sie nicht die Seite ist, fehlt also.
  seite.on("response", (r) => {
    if (!r.url().startsWith(herkunft + base)) return;
    const pfad = r.url().slice(herkunft.length);
    if (r.status() >= 400) fehler.push(`${r.status()} ${pfad}`);
    else if (r.request().resourceType() !== "document" && (r.headers()["content-type"] ?? "").includes("text/html")) fehler.push(`fehlt: ${pfad}`);
  });

  for (const pfad of pfade) {
    fehler = [];
    await seite.goto(herkunft + base + pfad, { waitUntil: "load", timeout: 30000 });
    const titel = await seite
      .waitForFunction(() => document.querySelector("#main h1")?.innerText.trim(), null, { timeout: 10000 })
      .then((h) => h.jsonValue(), () => null);
    // Diagramme zeichnen nach dem ersten Bild, ein Fehler darin käme sonst zu spät.
    await seite.waitForTimeout(500);

    if (!titel) fehler.push("keine Überschrift in #main");
    else if (/nicht gefunden|konnte nicht geladen werden/.test(titel)) fehler.push(`Fehlerseite: „${titel}“`);

    if (fehler.length) {
      auffaellig++;
      console.log("/" + pfad);
      for (const f of [...new Set(fehler)].slice(0, 6)) console.log(`    ${f}`);
    }
  }
} finally {
  await browser?.close();
  server.kill();
}

console.log(`${pfade.length} Seiten geprüft, ${auffaellig} auffällig`);
process.exit(auffaellig ? 1 : 0);
