// Estimated text fitting for the slab. Widths are a little generous for the
// bold system font, so text shrinks slightly early instead of being cut off.
const CHAR = 0.57;
const MIN = 6.5;

export function lineWidth(text: string, size: number): number {
  return text.length * size * CHAR;
}

/** Largest size, up to `size`, that keeps the text on one line. */
export function fitLine(text: string, width: number, size: number): number {
  if (!text) return size;
  return Math.max(MIN, Math.min(size, width / (text.length * CHAR)));
}

export function lineCount(text: string, width: number, size: number): number {
  const perLine = Math.max(1, Math.floor(width / (size * CHAR)));
  let lines = 1;
  let used = 0;
  for (const word of text.split(/\s+/)) {
    if (used && used + 1 + word.length > perLine) {
      lines += 1;
      used = 0;
    }
    used += (used ? 1 : 0) + word.length;
    while (used > perLine) {
      lines += 1;
      used -= perLine;
    }
  }
  return lines;
}

/** Largest size, up to `size`, that keeps wrapped text inside the box. */
export function fitBox(
  text: string,
  width: number,
  height: number,
  size: number,
): number {
  let fitted = size;
  while (
    fitted > MIN &&
    lineCount(text, width, fitted) * fitted * 1.2 > height
  ) {
    fitted -= 0.5;
  }
  return Math.max(MIN, fitted);
}
