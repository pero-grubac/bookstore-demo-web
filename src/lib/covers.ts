/**
 * Book covers are drawn from the title and author (the API stores no images):
 * a two-tone gradient chosen by author, with light text. Every tone keeps the
 * cover text at WCAG AA contrast (see contrast.test.ts).
 */
export const COVER_TEXT = "#f6efe2";

/** [dark, light] pairs; the title sits on the light end, the author on the dark one. */
export const COVER_TONES: ReadonlyArray<readonly [string, string]> = [
  ["#6d2f3a", "#a4485a"],
  ["#21495a", "#2c6a7c"],
  ["#3e3a6e", "#6159a8"],
  ["#5a4320", "#80612a"],
  ["#264d3b", "#367252"],
  ["#5c2a20", "#94452f"],
  ["#3a3f4f", "#5c6478"],
];

export function coverTone(authorId: number): readonly [string, string] {
  return COVER_TONES[Math.abs(authorId) % COVER_TONES.length] ?? COVER_TONES[0]!;
}
