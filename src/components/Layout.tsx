import { useEffect, useRef } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { RainbowStripe } from "./RainbowStripe";
import betreiberzeile from "moosburg-design/bausteine/betreiberzeile.html?raw";

declare global {
  interface Window {
    /** Aus /assets/zaehler.js von moosburg.eu; auf GitHub Pages nicht vorhanden. */
    zaehl?: (pfad: string) => void;
  }
}

/** Nur auf GitHub Pages. Dieselbe Seite steht unter moosburg.eu/data, und das
 *  ist die Adresse für die Öffentlichkeit. Ein Hinweis, keine Weiterleitung:
 *  Wer hier bleiben will, bleibt. Der Link führt auf dieselbe Unterseite mit
 *  denselben Filtern. */
function AdressHinweis() {
  const { pathname, search } = useLocation();
  if (!window.location.hostname.endsWith("github.io")) return null;
  return (
    <p className="border-b border-ink-line bg-cream-dark px-4 py-2 text-center text-sm text-ink-soft sm:px-6">
      Diese Seite steht auch auf{" "}
      <a href={`https://moosburg.eu/data${pathname}${search}`} className="font-medium text-red-700 underline underline-offset-2">
        moosburg.eu/data
      </a>
      . Das ist die Adresse zum Merken und Weitersagen.
    </p>
  );
}

export function Layout() {
  // Routenwechsel zählen. Den Einstieg zählt zaehler.js beim Laden selbst,
  // deshalb erst ab dem ersten Wechsel. Der Pfad aus window.location, nicht aus
  // dem Router: Nur er enthält den Basispfad, der /data/ von /datahub/ trennt.
  // Keine Sitzungs-ID im Browser, siehe PLATTFORM.md.
  const { pathname } = useLocation();
  const zuletzt = useRef(window.location.pathname);
  useEffect(() => {
    const pfad = window.location.pathname;
    if (pfad === zuletzt.current) return;
    zuletzt.current = pfad;
    window.zaehl?.(pfad);
  }, [pathname]);

  return (
    <div className="min-h-dvh flex flex-col bg-cream text-ink">
      {/* Erst bei Tastaturfokus sichtbar: an Kopf und Navigation vorbei. Über
          den Rand geschoben statt sr-only, weil das eigene .sr-only in index.css
          ohne Layer jede focus:-Utility überstimmt. */}
      <a
        href="#main"
        className="fixed left-4 top-4 z-50 -translate-y-20 rounded-md bg-white px-3 py-2 text-sm font-semibold text-red-700 shadow-lift focus:translate-y-0"
      >
        Zum Inhalt
      </a>
      <RainbowStripe />
      {/* Betreiberzeile aus moosburg-design: ein festes Teilstück aus dem Paket,
          keine Eingabe, deshalb als HTML eingesetzt. Hinter dem Sprunglink,
          vor dem klebenden Kopf. Breite und Rand auf dessen Flucht:
          max-w-screen-xl, px-4 sm:px-6. */}
      <div
        className="[--betreiber-breite:80rem] [--betreiber-rand:1rem] sm:[--betreiber-rand:1.5rem]"
        dangerouslySetInnerHTML={{ __html: betreiberzeile }}
      />
      <Header />
      <AdressHinweis />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  );
}
