/* Home's next move: the card, ONE gain number, one sentence from its biggest
   category, its thumbnail; "See the math" (the yearly breakdown, which adds
   up to the gain); the plan in order; "Try another spend" (a what-if run in
   a Web Worker, never saved); and the person's bar for a new card. */
import React, { useId, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { CardArt } from "./Art.jsx";
import { Amount } from "./period.jsx";
import CardBarSetting from "../v7/CardBar.jsx";
import { nextMoveBreakdown, reasonSentence, money, pctText, spendRowFor, CATEGORY_LABEL, formatAmount, PERIODS } from "../../engine/v5/homeModel.js";
import { barWords } from "../../engine/v5/apply.js";
import { LOAN_WAIT_MONTHS } from "../../engine/v5/lab.js";
import { withSpendYear } from "../../engine/profileDefaults.js";
import { buckets } from "../../engine/v5/value.js";
import { useTrySpend } from "../../state/useTrySpend.js";
import { BY_ID } from "../../data/cards/index.js";
import { SPEND_ROWS } from "../../data/surveyOptions.js";
import { cardDisplayName } from "../../data/cardNames.js";

const capFirst = (x) => x.charAt(0).toUpperCase() + x.slice(1);
const whenWords = (t) => (!t.month ? "Now" : t.afterLoan && t.month === LOAN_WAIT_MONTHS ? `In ${t.month} months, after your loan` : `In ${t.month} months`);
const HOW_VERB = { apply: "Get", upgrade: "Upgrade to", downgrade: "Switch to" };
const nameOf = (id) => (id ? cardDisplayName(BY_ID[id]) : "your bank (no card)");

export function MathTable({ bd }) {
  return (
    <table className="ch-math" data-testid="next-move-math">
      <caption>A year, with this card vs without it</caption>
      <tbody>
        {bd.lines.map((l) => (
          <tr key={l.key} data-testid={`math-${l.key}`}>
            <th scope="row">
              {l.label}
              {l.kind === "category" && <small>{pctText(l.from.pct)} → {pctText(l.to.pct)} · {nameOf(l.from.cardId)} → {nameOf(l.to.cardId)} · on {money(l.dollars)}</small>}
            </th>
            <td className="num">{money(l.amount, { signed: true })}</td>
          </tr>
        ))}
        <tr className="is-total">
          <th scope="row">You gain</th>
          <td className="num" data-testid="math-total">{money(bd.total, { signed: true })}</td>
        </tr>
      </tbody>
    </table>
  );
}

/* What-if: one spend row on a slider. The profile is a copy; nothing saves. */
const ROW_LABEL = Object.fromEntries(SPEND_ROWS.map((r) => [r.key, r.label]));
function TrySpend({ rawProfile, profile, bucket, period }) {
  const id = useId();
  const row = spendRowFor(bucket);
  const startYearly = useMemo(() => {
    const b = buckets(profile);
    return row === "phone" ? (b.phone || 0) + (b.utilities || 0) : row === "gas" ? (b.gas || 0) + (b.gasCostco || 0) : b[row] || 0;
  }, [profile, row]);
  const startMonthly = Math.round(startYearly / 12 / 25) * 25;
  const max = Math.max(3000, Math.ceil((startMonthly * 3) / 100) * 100);
  const [monthly, setMonthly] = useState(null);
  const what = useMemo(() => (monthly == null ? null : withSpendYear(rawProfile, row, monthly * 12)), [rawProfile, row, monthly]);
  const { result, pending } = useTrySpend(what);
  const shown = monthly ?? startMonthly;
  const label = (ROW_LABEL[row] || CATEGORY_LABEL[row] || row).toLowerCase();
  return (
    <div className="ch-try" data-testid="try-spend">
      <label htmlFor={id}>Try another spend: {label}, <span className="num">{money(shown)}</span> a month</label>
      <input id={id} type="range" min="0" max={max} step="25" value={shown}
        aria-valuetext={`${money(shown)} a month on ${label}`}
        onChange={(e) => setMonthly(Number(e.target.value))} />
      <p className="ch-muted ch-try-out" aria-live="polite" data-testid="try-spend-result">
        {monthly == null ? "Move the slider to see your plan at another amount. Nothing is saved."
          : pending && !result ? "Working it out…"
          : result ? <>At {money(monthly)} a month: your cards earn {formatAmount(result.net, period)} {PERIODS[period].per}{result.nextMove?.cardId && result.nextMove.impact > 0 ? <>; the next move would be {result.nextMove.title.replace(/^./, (c) => c.toLowerCase())}, {formatAmount(result.nextMove.impact, period, { signed: true })} {PERIODS[period].per}</> : "; no new card would add more than your bar"}. Nothing is saved.</>
          : null}
      </p>
      {monthly != null && <button type="button" className="ch-link" onClick={() => setMonthly(null)}>Back to what you told us</button>}
    </div>
  );
}

export default function NextMovePanel({ plan, rawProfile, period, onOpenCard, onProfileChange }) {
  const move = plan.nextMove;
  const [open, setOpen] = useState(false);
  const mathId = useId();
  const bd = useMemo(() => nextMoveBreakdown(plan), [plan]);
  if (!move) {
    return (
      <section className="ch-panel ch-next" data-testid="next-move" aria-labelledby={`${mathId}-h`}>
        <p className="ch-label">Your next move</p>
        <h2 className="ch-h2" id={`${mathId}-h`}>Keep the cards you have</h2>
        <p className="ch-text">No card we know of adds more than your bar for a new card.</p>
        {onProfileChange && <CardBarSetting profile={plan.profile} onChange={onProfileChange} />}
      </section>
    );
  }
  const card = move.cardId ? BY_ID[move.cardId] : null;
  const steps = plan.timeline || [];
  const sentence = reasonSentence(bd, move.sentence);
  const tryBucket = bd?.biggest?.key || Object.entries(buckets(plan.profile)).sort((a, b) => b[1] - a[1])[0]?.[0];
  const canTry = !!tryBucket && move.kind !== "pay-balance";
  const canBar = !!onProfileChange && move.kind !== "pay-balance";
  const hasMore = !!bd || steps.length > 1 || canTry || canBar || !!move.when || move.kind === "apply";
  return (
    <section className="ch-panel ch-next" data-testid="next-move" data-action={`${move.kind}:${move.cardId}`} aria-labelledby={`${mathId}-h`}>
      <p className="ch-label">Your next move</p>
      <div className="ch-next-head">
        {card && (
          <button type="button" className="ch-thumb" onClick={() => onOpenCard?.(card.id)} aria-label={`Open ${cardDisplayName(card)}`}>
            <CardArt card={card} />
          </button>
        )}
        <div>
          <h2 className="ch-h2" id={`${mathId}-h`}>{move.title}</h2>
          {move.impact > 0 && <p className="ch-gain"><Amount yearly={move.impact} period={period} signed testId="next-move-gain" /></p>}
        </div>
      </div>
      <p className="ch-text" data-testid="next-move-reason">{sentence}</p>
      <div className="ch-actions">
        {card && <button type="button" className="ch-btn ch-btn-primary" onClick={() => onOpenCard?.(card.id)}>See the {cardDisplayName(card)}</button>}
        {hasMore && (
          <button type="button" className="ch-btn" aria-expanded={open} aria-controls={`${mathId}-math`} onClick={() => setOpen((o) => !o)}>
            See the math <ChevronDown size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      {/* Everything else sits in "See the math": the breakdown, the bar, the
          plan in order, "Try another spend" and how many cards to manage. */}
      {hasMore && (
        <div id={`${mathId}-math`} className="ch-more-math" hidden={!open} data-testid="next-move-more">
          {open && <>
            {bd && <MathTable bd={bd} />}
            {move.kind === "apply" && <p className="ch-muted" data-testid="next-move-bar">{capFirst(barWords(plan.profile))}, and this card clears it.</p>}
            {move.when && <p className="ch-muted">{move.when}</p>}
            {steps.length > 1 && (
              <ol className="ch-steps" data-testid="next-move-steps" aria-label="Your plan, in order">
                {steps.map((t, i) => (
                  <li key={t.cardId}>
                    Card {i + 1} · {whenWords(t)}:{" "}
                    <button type="button" className="ch-link" onClick={() => onOpenCard?.(t.cardId)}>{HOW_VERB[t.how] || "Get"} the {cardDisplayName(BY_ID[t.cardId])}</button>
                  </li>
                ))}
              </ol>
            )}
            {canTry && <TrySpend rawProfile={rawProfile} profile={plan.profile} bucket={tryBucket} period={period} />}
            {canBar && <CardBarSetting profile={plan.profile} onChange={onProfileChange} />}
          </>}
        </div>
      )}
    </section>
  );
}
