import { useEffect } from 'react';
import { useLab } from '../../store/labStore';

/**
 * Invisible Sinhala glyph self-test.  Measures the advance width of Sinhala
 * text against a deliberately-missing fallback; if the loaded webfont cannot
 * render the glyphs (tofu boxes) the widths become identical and the check
 * fails -> the app shows a visible warning banner instead of silently
 * rendering broken Sinhala.
 */
export function FontFixture() {
  const setFontFixture = useLab((s) => s.setFontFixture);
  const passed = useLab((s) => s.fontFixturePassed);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        await (document as any).fonts?.ready;
        const probe = 'පරීක්ෂණය සත්‍යාපනය කරන ලදී ඕම් නියමය';
        const c = document.createElement('canvas').getContext('2d')!;
        const measure = (font: string) => {
          c.font = `600 32px ${font}`;
          return c.measureText(probe).width;
        };
        const w1 = measure('"Noto Sans Sinhala"');
        const w2 = measure('"NoSuchFontZz"');
        const ok = Math.abs(w1 - w2) > 4;
        if (!cancelled) setFontFixture(ok);
      } catch {
        if (!cancelled) setFontFixture(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [setFontFixture]);

  return (
    <div
      data-testid="font-fixture"
      data-passed={passed ? 'true' : 'false'}
      aria-hidden="true"
      className="font-si pointer-events-none fixed -left-[9999px] top-0 text-[32px] font-semibold"
    >
      පරීක්ෂණය සත්‍යාපනය කරන ලදී
    </div>
  );
}
