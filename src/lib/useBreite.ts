import { useLayoutEffect, useState } from "react";

/** Breite eines Elements in Pixeln, höchstens `hoechstens`. Ein SVG, dessen
 *  viewBox breiter ist als der Platz, verkleinert seine Schrift mit; wer mit
 *  dieser Breite zeichnet, rechnet in Bildschirmpixeln. Der erste Wert ist
 *  der Ref für das Element, das den Platz vorgibt. */
export function useBreite(hoechstens: number): [(el: HTMLElement | null) => void, number] {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [breite, setBreite] = useState(hoechstens);
  useLayoutEffect(() => {
    if (!el) return;
    const setzen = () => setBreite(Math.min(hoechstens, Math.floor(el.getBoundingClientRect().width)));
    setzen();
    const ro = new ResizeObserver(setzen);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el, hoechstens]);
  return [setEl, breite];
}
