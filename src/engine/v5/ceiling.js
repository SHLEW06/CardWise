/* ============================================================================
   Multiplier ceiling: what this person's spending would earn if every
   category went to the best card for that category, with each card's real
   rate, caps and point value for their goal. It is a reference line, not a
   plan: no real wallet holds a separate card for every category, and fees,
   benefits and sign-up bonuses are left out on purpose.

   Points are valued as if every card sat beside the rest of the eligible
   catalog, so pooled currencies (Chase Freedom points beside a Sapphire,
   Citi beside a Double Cash) count at their best reachable value. That
   keeps the ceiling at or above what any real wallet earns.
   ========================================================================== */
import { CARDS, BY_ID } from "../../data/cards/index.js";
import { normalizeProfile } from "../profileDefaults.js";
import { allocateSpend, buckets, walletCpp } from "./value.js";
import { eligibility } from "./methodology.js";

/** @returns {{ total:number, rows:[{bucket, spend, cardId, value, pct}] }} */
export function multiplierCeiling(rawProfile, catalog = CARDS) {
  const profile = normalizeProfile(rawProfile);
  const spend = buckets(profile);
  const held = new Set(profile.cardsHeld);
  const pool = catalog.filter((c) => held.has(c.id) || eligibility(c, profile).ok);
  const cpp = walletCpp(pool, profile);
  const zero = Object.fromEntries(Object.keys(spend).map((k) => [k, 0]));
  const rows = [];
  for (const [bucket, dollars] of Object.entries(spend)) {
    if (!(dollars > 0)) continue;
    const one = { ...zero, [bucket]: dollars };
    let best = { cardId: null, value: 0 };
    for (const c of pool) {
      const v = allocateSpend([c], profile, { spend: one, cpp }).total;
      if (v > best.value + 1e-9) best = { cardId: c.id, value: v };
    }
    rows.push({ bucket, spend: Math.round(dollars), cardId: best.cardId, value: best.value });
  }
  let total = rows.reduce((t, r) => t + r.value, 0);
  /* Bilt's rent points unlock only with everyday spending on the same card,
     so rent can't be judged alone. Also try each Bilt card with everyday
     spending on it, beside the category winners, routed by the real
     allocator; keep whichever earns more. */
  const winners = [...new Set(rows.map((r) => r.cardId).filter(Boolean))].map((id) => BY_ID[id]);
  let bilt = null;
  for (const b of pool.filter((c) => c.pointCurrency === "bilt")) {
    for (const w of [[b], [b, ...winners.filter((c) => c.id !== b.id)]]) {
      const v = allocateSpend(w, profile, { cpp }).total;
      if (v > total + 1e-9) { total = v; bilt = b.id; }
    }
  }
  return {
    total: Math.round(total), biltCardId: bilt,
    rows: rows.map((r) => ({ ...r, value: Math.round(r.value), pct: r.spend ? +(100 * r.value / r.spend).toFixed(2) : 0 })),
  };
}
