/* The person's cards as a stack. Tapping a card brings it to the front and
   shows its name; the front card opens its detail. */
import React, { useState } from "react";
import { CardArt } from "./Art.jsx";
import { cardDisplayName } from "../../data/cardNames.js";

export default function CardStack({ cards, caption, onOpenCard }) {
  const [front, setFront] = useState(0);
  if (!cards.length) return null;
  const f = Math.min(front, cards.length - 1);
  /* depth 0 = front; the rest keep their order behind it */
  const order = [f, ...cards.map((_, i) => i).filter((i) => i !== f)];
  const depth = Object.fromEntries(order.map((i, d) => [i, d]));
  const frontCard = cards[f];
  return (
    <div className="ch-stack" data-testid="card-stack">
      {caption && <p className="ch-label">{caption}</p>}
      <ul className="ch-stack-deck" style={{ "--n": cards.length }} aria-label={caption || "Your cards"}>
        {cards.map((c, i) => {
          const isFront = i === f;
          const name = cardDisplayName(c);
          return (
            <li key={c.id} style={{ "--d": depth[i] }}>
              <button type="button" className="ch-stack-card" aria-current={isFront ? "true" : undefined}
                aria-label={isFront ? `${name}: open its details` : `Bring ${name} to the front`}
                onClick={() => (isFront ? onOpenCard?.(c.id) : setFront(i))}>
                <CardArt card={c} eager={depth[i] < 2} />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="ch-stack-name" aria-live="polite" data-testid="card-stack-name">{cardDisplayName(frontCard)}</p>
    </div>
  );
}
