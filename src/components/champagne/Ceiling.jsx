/* "Most your spending could earn in rewards": every eligible card, each
   category on its best card (a reference line, not a target). Lives in
   Wallet Lab; Home keeps one reference, the share of your best wallet. */
import React, { useMemo } from "react";
import { multiplierCeiling } from "../../engine/v5/ceiling.js";
import { formatAmount, money, PERIODS, CATEGORY_LABEL } from "../../engine/v5/homeModel.js";
import { BY_ID } from "../../data/cards/index.js";
import { cardDisplayName } from "../../data/cardNames.js";

export default function Ceiling({ profile, rewards, period = "year" }) {
  const ceiling = useMemo(() => { try { return multiplierCeiling(profile); } catch { return null; } }, [profile]);
  if (!(ceiling?.total > 0)) return null;
  const per = PERIODS[period].per;
  return (
    <details className="ch-panel" data-testid="home-ceiling">
      <summary className="ch-text">Most your spending could earn in rewards: <span className="num">{formatAmount(ceiling.total, period)}</span> {per}{rewards != null ? <>. Your cards earn <span className="num">{formatAmount(rewards, period)}</span> of it ({Math.min(100, Math.round((100 * rewards) / ceiling.total))}%).</> : "."}</summary>
      <p className="ch-faint" data-testid="home-ceiling-note">That's if you held every card you're eligible for, each category on its best card. Fees, benefits and sign-up bonuses are left out, so it's a reference line, not a target.</p>
      <ul className="ch-steps" data-testid="home-ceiling-list">
        {ceiling.rows.filter((r) => r.split?.length).map((r) => (
          <li key={r.bucket}>{CATEGORY_LABEL[r.bucket] || r.bucket}: {r.split.map((x, i) => `${i ? "then " : ""}${cardDisplayName(BY_ID[x.cardId])} at ${x.pct}%${r.split.length > 1 ? ` on ${i ? "the next" : "the first"} ${money(x.dollars)}` : ""}`).join(", ")}</li>
        ))}
        {ceiling.biltExtra > 0 && <li data-testid="home-ceiling-bilt">Bilt Cash and rent points: up to {money(ceiling.biltExtra)} a year</li>}
      </ul>
    </details>
  );
}

