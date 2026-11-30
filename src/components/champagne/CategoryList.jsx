/* "Best card for each category": each spend category, the card that takes it
   in the recommended wallet and its rate; a row opens to show what the
   person's cards earn there now, the split between cards, and a cap note
   when a card's cap limits the lane. All from categoryRows(plan). */
import React, { useId, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Photo } from "./Art.jsx";
import { categoryRows, categoryPhoto, pctText, rateText, formatAmount, money, PERIODS } from "../../engine/v5/homeModel.js";
import { BY_ID } from "../../data/cards/index.js";
import { cardDisplayName } from "../../data/cardNames.js";

/* The biggest categories first; the rest one tap away (keeps Home short). */
const TOP = 6;
const cardName = (id) => (id ? cardDisplayName(BY_ID[id]) : "Your bank");
/* One card: its rate (or "5% minus the 2.5% card fee"); a split: the blended rate. */
const bestRate = (r) => (r.best.splits.length === 1 ? rateText(r.best.splits[0], r.dollars) : `${pctText(r.best.pct, r.dollars)} blended`);

function Row({ r, period }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const per = PERIODS[period].per;
  return (
    <li data-testid={`category-${r.bucket}`}>
      <button type="button" className="ch-cat-row" aria-expanded={open} aria-controls={`${id}-d`} onClick={() => setOpen((o) => !o)}>
        <Photo base={categoryPhoto(r.bucket)} sizes="56px" className="" />
        <span className="ch-cat-name">{r.label}
          <small data-testid="category-math">{cardName(r.best.cardId)} · {bestRate(r)} of {formatAmount(r.dollars, period)}</small></span>
        <span className="ch-cat-amount num" data-testid="category-amount">{formatAmount(r.best.value, period)}<small>{per}</small></span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div id={`${id}-d`} className="ch-cat-detail" hidden={!open} data-testid={`category-${r.bucket}-detail`}>
        {open && <>
          <p className="ch-muted">Now: {cardName(r.now.cardId)} at {r.now.splits.length === 1 ? rateText(r.now.splits[0], r.dollars) : pctText(r.now.pct, r.dollars)}, {formatAmount(r.now.value, period)} {per}.</p>
          <p className="ch-muted">Best: {r.best.splits.length > 1
            ? r.best.splits.map((s) => `${cardName(s.cardId)} at ${rateText(s)} on ${money(s.dollars)} a year`).join(", then ")
            : `${cardName(r.best.cardId)} at ${bestRate(r)}`}, {formatAmount(r.best.value, period)} {per}{Math.round(r.gain) > 0 ? ` (${formatAmount(r.gain, period, { signed: true })})` : ""}.</p>
          {r.capNote && <p className="ch-faint" data-testid="cap-note">{r.capNote}</p>}
          {!r.now.cardId && r.bucket === "utilities" && <p className="ch-faint">Paid from your bank: a card fee would cost more than your cards earn there.</p>}
        </>}
      </div>
    </li>
  );
}

export default function CategoryList({ plan, period }) {
  const rows = useMemo(() => categoryRows(plan), [plan]);
  const [all, setAll] = useState(false);
  const hid = useId();
  const listId = `${hid}-list`;
  const shown = all ? rows : rows.slice(0, TOP);
  if (!rows.length) return null;
  return (
    <section className="ch-panel ch-cats" aria-labelledby={hid} data-testid="home-categories">
      <h2 className="ch-label" id={hid}>Best card for each category</h2>
      <ul id={listId}>{shown.map((r) => <Row key={r.bucket} r={r} period={period} />)}</ul>
      {rows.length > TOP && (
        <button type="button" className="ch-link ch-cats-more" aria-expanded={all} aria-controls={listId} onClick={() => setAll((x) => !x)} data-testid="categories-all">
          {all ? `Show the top ${TOP}` : `Show all ${rows.length} categories`}
        </button>
      )}
    </section>
  );
}
