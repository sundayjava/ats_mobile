/**
 * A name that fits `max`, as whole as it can be kept, using `measure` to know how
 * wide a piece of text is (a canvas's `measureText` for the exported picture, an
 * estimate on the board): the full name, else the first name as an initial
 * ("Gabriel Magalhães" becomes "G. Magalhães"), else the last name alone, else
 * that cut with "…".
 */
export function shortenName(
  measure: (text: string) => number,
  name: string,
  max: number,
): string {
  const full = name.trim().replace(/\s+/g, " ");
  if (measure(full) <= max) return full;

  const parts = full.split(" ");
  if (parts.length > 1) {
    const short = `${parts[0]!.charAt(0)}. ${parts.slice(1).join(" ")}`;
    if (measure(short) <= max) return short;
    const last = parts[parts.length - 1]!;
    if (measure(last) <= max) return last;
    return cut(measure, last, max);
  }
  return cut(measure, full, max);
}

/** `text` cut with "…" so it fits `max`. */
export function cut(
  measure: (text: string) => number,
  text: string,
  max: number,
): string {
  if (measure(text) <= max) return text;
  let end = text.length;
  while (end > 1 && measure(text.slice(0, end) + "…") > max) end--;
  return text.slice(0, end).trimEnd() + "…";
}
