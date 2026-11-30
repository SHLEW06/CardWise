/* "How many cards are you willing to manage?" — the person's bar for a card
   (profile.newCardThreshold: $0 / $25 / $75 a year; skipped = $25). The
   survey asks it; Home shows the same choice as a setting, with what each
   option would earn ("Simpler: 2 cards, $546 · Max: 3 cards, $597"). */
import React, { useEffect, useState } from "react";
import Choice from "../v5/Choice.jsx";
import { NEW_CARD_THRESHOLDS, normalizeProfile } from "../../engine/profileDefaults.js";
import { buildPlan } from "../../engine/v5/plan.js";

const money = (n) => `${n < 0 ? "−" : ""}$${Math.round(Math.abs(n)).toLocaleString("en-US")}`;

/** The three choices as a radio group. */
export function CardBarChoice({ value, onChange, id = "card-bar", subs = true }) {
  return (
    <div className="chip-wrap card-bar-choice" role="radiogroup" aria-labelledby={`${id}-q`} data-testid={id}>
      {NEW_CARD_THRESHOLDS.map((o) => (
        <Choice key={o.key} radio pill selected={value === o.value} onSelect={() => onChange(o.value)} sub={subs ? o.sub : undefined}>{o.label}</Choice>
      ))}
    </div>
  );
}

/** What each option earns: the recommended wallet's size and yearly net. */
export function barOutcomes(rawProfile) {
  const p = normalizeProfile(rawProfile);
  /* Simplest first, as the sentence reads: "Simpler … · A few … · Max …". */
  return [...NEW_CARD_THRESHOLDS].reverse().map((o) => {
    const plan = buildPlan({ ...p, newCardThreshold: o.value }, { followUps: false, summaryOnly: true });
    return { ...o, cards: plan.wallet.length, net: plan.best.value.net, wallet: [...plan.wallet].sort().join(",") };
  });
}

/** True when every option recommends the same wallet. */
export const sameForAll = (rows) => rows.length > 0 && rows.every((r) => r.wallet === rows[0].wallet);
export const BAR_NOTE = "Each option is a bar: a new card has to add more than this a year after its fee. It doesn't cap how many cards you hold.";

export const outcomesText = (rows) => rows.map((r) => `${r.short}: ${r.cards} card${r.cards === 1 ? "" : "s"}, ${money(r.net)}`).join(" · ");

/** Home's setting: the choice, with each option's wallet and yearly net. */
export default function CardBarSetting({ profile, onChange }) {
  const p = normalizeProfile(profile);
  const [rows, setRows] = useState(null);
  /* Three plans: worked out after the first paint so Home never waits on it. */
  useEffect(() => {
    let off = false;
    const t = setTimeout(() => { try { if (!off) setRows(barOutcomes(p)); } catch { /* leave the line out */ } }, 0);
    return () => { off = true; clearTimeout(t); };
  }, [profile]);
  if (rows && sameForAll(rows)) {
    return (
      <div className="card-bar" data-testid="home-card-bar">
        <p className="t-caption" data-testid="home-card-bar-same">How many cards to manage: all three give you the same {rows[0].cards} card{rows[0].cards === 1 ? "" : "s"}.</p>
      </div>
    );
  }
  return (
    <div className="card-bar" data-testid="home-card-bar">
      <p className="t-eyebrow" id="home-card-bar-q">How many cards are you willing to manage?</p>
      <p className="t-caption">{BAR_NOTE}</p>
      <CardBarChoice id="home-card-bar-choice" value={p.newCardThreshold} onChange={(v) => onChange?.({ ...profile, newCardThreshold: v, assumedFields: (p.assumedFields || []).filter((k) => k !== "newCardThreshold") })} subs={false} />
      {rows && <p className="t-caption card-bar-outcomes" data-testid="home-card-bar-outcomes">{outcomesText(rows)} a year after fees.</p>}
    </div>
  );
}
