/* Photos and card art for the Champagne screens. */
import React from "react";
import CardFace from "../v5/CardFace.jsx";
import { useCardArtMode } from "../../state/cardArtMode.js";
import { cardDisplayName } from "../../data/cardNames.js";
import { PROMO_BANNER_ART } from "../../data/cardArtIssues.js";

const photoSrcSet = (base) => `${base}-600.webp 600w, ${base}-1200.webp 1200w`;

/** A 3:2 webp photo with 600/1200 srcset. `base` has no size or extension. */
export function Photo({ base, alt = "", sizes = "(min-width: 768px) 400px, 80vw", className = "ch-photo", eager = false }) {
  return (
    <img className={className} src={`${base}-600.webp`} srcSet={photoSrcSet(base)} sizes={sizes}
      alt={alt} width="600" height="400" loading={eager ? "eager" : "lazy"} decoding="async" />
  );
}

/** Card art. An issuer photo is shown at most at its natural pixel width
 *  (`width: auto; max-width: …` never scales an image up); without one,
 *  the CardWise designed face (vector) is used. */
export function CardArt({ card, eager = false }) {
  const mode = useCardArtMode();
  if (!card) return null;
  /* promo-bannered issuer images ("No annual fee!") use the clean designed face */
  const src = mode === "issuer" && !PROMO_BANNER_ART.has(card.id) ? card.image?.localImage : null;
  if (src) {
    return (
      <span className="ch-art is-photo">
        <img src={src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />
      </span>
    );
  }
  return <span className="ch-art is-designed"><CardFace card={card} label={cardDisplayName(card)} mode="rendered" /></span>;
}
