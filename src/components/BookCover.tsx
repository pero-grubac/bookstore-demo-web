import type { CSSProperties } from "react";
import { COVER_TEXT, coverTone } from "../lib/covers";

type Props = {
  title: string;
  authorName: string;
  authorId: number;
  size?: "shelf" | "large" | "thumb";
};

/** A generated cover: a two-tone cloth with a spine. Decorative: the title is always in the text too. */
export function BookCover({ title, authorName, authorId, size = "shelf" }: Props) {
  const [dark, light] = coverTone(authorId);
  const style: CSSProperties = {
    background: `linear-gradient(160deg, ${light}, ${dark} 70%)`,
    color: COVER_TEXT,
  };
  return (
    <div className={`cover cover-${size}`} style={style} aria-hidden="true">
      <div className="cover-orn" />
      <div className="cover-title">{title}</div>
      <div className="cover-author">{authorName}</div>
    </div>
  );
}
