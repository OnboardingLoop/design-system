/* ============================================================
   contrast — WCAG relative luminance, and the one question a host actually
   asks: "what ink is readable on this colour?"

   IT EXISTS SO THE FORMULA HAS ONE HOME. It was written once inside
   components/product/color-picker.tsx, where it gates which colours a brand
   picker will let you choose. The Fit Check's answer rail then needed the same
   maths for a different reason — its confirm button takes the sentiment ramp's
   colour, and white text on the yellow stop is a 1.8:1 label nobody can read —
   and a second copy of a luminance formula is exactly the drift this repo
   exists to kill. The picker delegates here now; its own `contrastOnWhite`
   keeps its HSV signature because it sits in a binary search and its callers
   speak HSV.
   ============================================================ */

/** sRGB channel (0..1) to its linear-light value */
const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

/** WCAG relative luminance of an sRGB triple given in 0..1 */
export function relativeLuminance([r, g, b]: [number, number, number]): number {
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** WCAG contrast ratio between two sRGB triples in 0..1. Always >= 1. */
export function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** contrast of WHITE text sitting on this colour. The picker's hot path. */
export function contrastWithWhite(rgb: [number, number, number]): number {
  return 1.05 / (relativeLuminance(rgb) + 0.05)
}

/** `#rgb` or `#rrggbb` to an sRGB triple in 0..1. Returns null on anything else,
 *  because a caller handed a `var(--x)` should fall back rather than paint. */
export function hexToRgb01(hex: string): [number, number, number] | null {
  const h = hex.trim().replace(/^#/, "")
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255) as [number, number, number]
}

const WHITE: [number, number, number] = [1, 1, 1]

/** ★ WHICH INK GOES ON THIS FILL — white unless the fill is too light to carry
 *  it at all.
 *
 *  THIS IS NOT "the best WCAG answer", and the difference is the point. Scoring
 *  white against black by contrast alone flips the ink on any mid-tone: on the
 *  sentiment ramp it picks black for the orange (4.3 vs 3.5) and the green (5.3
 *  vs 2.8), and Bal's read of that shipped state was that black on those two
 *  "doesn't read very well" — a dark label on a saturated mid-tone reads as
 *  disabled before it reads as text, whatever the ratio says.
 *
 *  So the rule is a LIGHTNESS GATE, not a contest: white ink, until the fill is
 *  light enough that white cannot sit on it at all. On the five-stop ramp the
 *  gap is wide and unambiguous — the yellow is at 0.498 and the next lightest is
 *  the green at 0.331 — so 0.40 sits in the middle of a real gap rather than on
 *  a hair trigger, and it selects exactly one stop.
 *
 *  ★ WHAT IT COSTS, STATED ONCE: white on the orange is 3.5:1 and on the green
 *  2.8:1, both under AA for body text. That is affordable HERE and would not be
 *  everywhere — this ink is only ever worn on hover, over a resting state that
 *  is the ordinary dark primary with white text, so the label is fully legible
 *  whenever nobody is pointing at it. A surface that wore these colours at rest
 *  should use `contrastRatio` and mean it. */
export function inkOn(
  fill: string,
  opts?: { flipAbove?: number },
): { ink: "#ffffff" | "#1a1a1a"; luminance: number; whiteContrast: number } {
  const rgb = hexToRgb01(fill)
  // not a hex (a token, a gradient): white, which is what the primary already is
  if (!rgb) return { ink: "#ffffff", luminance: NaN, whiteContrast: NaN }
  const luminance = relativeLuminance(rgb)
  return {
    ink: luminance > (opts?.flipAbove ?? 0.4) ? "#1a1a1a" : "#ffffff",
    luminance,
    whiteContrast: contrastRatio(rgb, WHITE),
  }
}
