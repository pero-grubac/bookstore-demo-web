// WCAG 2.2 AA contrast for every text and control colour on the dark
// surfaces, read from tokens.css itself, so a change to a token is checked.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COVER_TEXT, COVER_TONES } from "../lib/covers";

const css = readFileSync("src/styles/tokens.css", "utf8");
const token = (name: string): string => {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, "i"));
  if (!match?.[1]) throw new Error(`No colour token --${name}`);
  return match[1];
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map(channel) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
/** `fg` at `alpha` over `bg` (tinted backgrounds such as the demo banner). */
const over = (fg: string, alpha: number, bg: string) =>
  "#" +
  rgb(fg)
    .map((v, i) => Math.round(v * alpha + rgb(bg)[i]! * (1 - alpha)))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");

const SURFACES = ["bg", "surface", "surface-2"];
const TEXT = ["text", "muted", "placeholder", "amber", "teal", "danger", "blue", "banner-text"];

describe("colour contrast (WCAG AA)", () => {
  for (const text of TEXT) {
    for (const surface of SURFACES) {
      it(`--${text} on --${surface} is at least 4.5:1`, () => {
        expect(contrast(token(text), token(surface))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("button text on amber, and on its hover shade", () => {
    expect(contrast(token("on-amber"), token("amber"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("on-amber"), token("amber-2"))).toBeGreaterThanOrEqual(4.5);
  });

  it("the cart count (amber on dark brown)", () => {
    expect(contrast(token("amber"), token("on-amber"))).toBeGreaterThanOrEqual(4.5);
  });

  it("the tooltip (background colour on text colour)", () => {
    expect(contrast(token("bg"), token("text"))).toBeGreaterThanOrEqual(4.5);
  });

  for (const surface of SURFACES) {
    it(`field borders on --${surface} are at least 3:1 (non-text contrast)`, () => {
      expect(contrast(token("field-line"), token(surface))).toBeGreaterThanOrEqual(3);
    });
    it(`the focus ring (amber) on --${surface} is at least 3:1`, () => {
      expect(contrast(token("amber"), token(surface))).toBeGreaterThanOrEqual(3);
    });
  }

  it("the demo banner text on its amber tint", () => {
    const tint = over(token("amber"), 0.08, token("bg"));
    expect(contrast(token("banner-text"), tint)).toBeGreaterThanOrEqual(4.5);
  });

  it("status badges on their tints", () => {
    for (const colour of ["amber", "blue", "teal", "danger", "muted"]) {
      const tint = over(token(colour), 0.14, token("surface"));
      expect(contrast(token(colour), tint), colour).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("notice and danger-button text on their backgrounds", () => {
    expect(contrast("#ffd2cb", over(token("danger"), 0.08, token("bg")))).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(contrast("#cdeee6", over(token("teal"), 0.08, token("bg")))).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffd9d3", "#4a2228")).toBeGreaterThanOrEqual(4.5);
  });

  it("cover text on both tones of every cover", () => {
    for (const [dark, light] of COVER_TONES) {
      expect(contrast(COVER_TEXT, dark), dark).toBeGreaterThanOrEqual(4.5);
      expect(contrast(COVER_TEXT, light), light).toBeGreaterThanOrEqual(4.5);
    }
  });
});
