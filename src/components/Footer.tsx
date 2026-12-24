import fusszeile from "moosburg-design/bausteine/fusszeile.html?raw";

export function Footer() {
  return (
    <footer className="border-t border-ink-line mt-16">
      <div
        className="mx-auto max-w-screen-xl px-4 sm:px-6 py-8 text-ink-soft"
        dangerouslySetInnerHTML={{ __html: fusszeile.replace("{{quellcode}}", "https://github.com/bagruber/datahub") }}
      />
    </footer>
  );
}
