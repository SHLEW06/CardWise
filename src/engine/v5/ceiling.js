/* ============================================================================
   Multiplier ceiling: the most this person's spending could earn in rewards
   if they held EVERY eligible card at once, routed by the same exact
   allocator as real wallets, with each card's real rates, caps, one-category
   picks and point values for their goal. It is a reference line, not a plan:
   no one holds every card, and fees, benefits and sign-up bonuses are left out.

   Why one joint run instead of "best card per category": a capped category
   can be split across cards (6% on the first $6,000 of groceries, then 3% or
   4% on the rest), which a one-card-per-category sum misses, so real wallets
   could beat it. And a pick-one card (Custom Cash's 5% top category) earns
   its bonus on one category only, which a per-category sum counts again and
   again. Adding a card never lowers exact routing, points are valued at their
   best pooled value, and Bilt's housing points count as fully unlocked, so
   no real wallet can earn more than this.
   ========================================================================== */
import { CARDS } from "../../data/cards/index.js";
import { normalizeProfile } from "../profileDefaults.js";
import { allocateSpend, buckets, walletCpp } from "./value.js";
import { eligibility } from "./methodology.js";

/** @returns {{ total:number, biltCardId:string|null, rows:[{bucket, spend, cardId, value, pct, split:[{cardId, dollars, pct}]}] }} */
export function multiplierCeiling(rawProfile, catalog = CARDS) {
  const profile = normalizeProfile(rawProfile);
  const spend = buckets(profile);
  const held = new Set(profile.cardsHeld);
  /* Fee order first, so when two cards earn the same rate (Active Cash and
     Venture X at 2% for a cash goal), the routing — and the per-category list
     built from it — names the cheaper card. Totals are unaffected. */
  const pool = catalog.filter((c) => held.has(c.id) || eligibility(c, profile).ok)
    .sort((a, b) => (a.annualFee || 0) - (b.annualFee || 0));
  const cpp = walletCpp(pool, profile);
  /* optimistic: Bilt's housing points count as fully unlocked. Their unlock
     depends on everyday spending landing on the Bilt card, which a joint run
     would route elsewhere, so without this a Bilt wallet could beat the
     ceiling. It is the same upper bound the wallet search uses. */
  const all = allocateSpend(pool, profile, { cpp, optimistic: true });
  const rows = Object.entries(spend).filter(([, d]) => d > 0).map(([bucket, dollars]) => {
    const parts = (all.byBucket[bucket] || []).filter((r) => r.dollars > 0.5).sort((a, b) => b.pct - a.pct || b.dollars - a.dollars);   // best rate first: "6% on the first $6,000, then 3%"
    const value = parts.reduce((t, r) => t + r.value, 0);
    return { bucket, spend: Math.round(dollars), cardId: parts[0]?.cardId ?? null, value,
      split: parts.map((r) => ({ cardId: r.cardId, dollars: Math.round(r.dollars), pct: +r.pct.toFixed(2) })) };
  });
  /* Bilt extras the joint run can't see. Bilt Cash (4% back on everyday
     spending on a Bilt card, up to what the person says they'll use) is
     earned on spending the joint run sends to better cards, and under a cash
     goal Bilt points are worth 0, so the run never routes to Bilt at all.
     Any real wallet's Bilt Cash is at most the stated yearly use, and a
     small rent earns the 250-point monthly minimum, so add what the run
     hasn't counted of each. */
  const bilts = pool.filter((c) => c.pointCurrency === "bilt");
  const laneTotal = Object.values(all.byBucket).flat().reduce((t, r) => t + r.value, 0);
  let biltExtra = 0;
  if (bilts.length) {
    const cashCounted = Math.max(0, all.total - laneTotal);
    biltExtra += Math.max(0, (profile.biltCashAnnualUse || 0) - cashCounted);
    if (spend.rent > 0) {
      const rentCounted = (all.byBucket.rent || []).filter((r) => bilts.some((c) => c.id === r.cardId)).reduce((t, r) => t + r.value, 0);
      biltExtra += Math.max(0, Math.max(...bilts.map((c) => (250 * 12 * (cpp[c.id] || 0)) / 100)) - rentCounted);
    }
  }
  const total = all.total + biltExtra;
  const bilt = pool.some((c) => c.pointCurrency === "bilt" && (all.perCard[c.id]?.dollars || 0) > 0)
    ? pool.find((c) => c.pointCurrency === "bilt" && (all.perCard[c.id]?.dollars || 0) > 0).id : null;
  return {
    total: Math.round(total), biltCardId: bilt, biltExtra: Math.round(biltExtra),
    rows: rows.map((r) => ({ ...r, value: Math.round(r.value), pct: r.spend ? +(100 * r.value / r.spend).toFixed(2) : 0 })),
  };
}
