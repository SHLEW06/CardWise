/* The person's cards as a two-card stack: the back card sits about 45% across
   and 40% down so both show. Tapping the back card swaps it to the front
   (with three or more, the stack rotates); the caption names the front card,
   and tapping the front card opens its details. */
import React, { useEffect, useState } from "react";
import { CardArt } from "./Art.jsx";
import { cardDisplayName } from "../../data/cardNames.js";

export default function CardStack({ cards, caption, onOpenCard }) {
  const ids = cards.map((c) => c.id).join(",");
  const [order, setOrder] = useState(() => cards.map((c) => c.id));
  useEffect(() => setOrder(cards.map((c) => c.id)), [ids]);
  if (!cards.length) return null;
  const byId = Object.fromEntries(cards.map((c) => [c.id, c]));
  const valid = order.filter((id) => byId[id]);
  const [frontId, backId] = valid;
  const front = byId[frontId], back = backId ? byId[backId] : null;
  const rotate = () => setOrder((o) => [...o.slice(1), o[0]]);
  return (
    <div className="ch-stack" data-testid="card-stack">
      {caption && <p className="ch-label">{caption}</p>}
      <div className={`ch-stack-deck${back ? " has-back" : ""}`}>
        {back && (
          <button type="button" className="ch-stack-card is-back" onClick={rotate}
            aria-label={`Bring ${cardDisplayName(back)} to the front`} data-testid="card-stack-back">
            <CardArt card={back} eager />
          </button>
        )}
        <button type="button" className="ch-stack-card is-front" aria-current="true" onClick={() => onOpenCard?.(front.id)}
          aria-label={`${cardDisplayName(front)}: open its details`} data-testid="card-stack-front">
          <CardArt card={front} eager />
        </button>
      </div>
      <p className="ch-stack-name" aria-live="polite" data-testid="card-stack-name">{cardDisplayName(front)}</p>
      {valid.length > 2 && <p className="ch-faint">{valid.length} cards: tap the back card to see the next one.</p>}
    </div>
  );
}
