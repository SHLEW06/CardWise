/* ============================================================================
   Home and Hotels (Champagne design): pure builders over the engine's own
   results. Nothing here has its own numbers: every amount comes from
   buildPlan / walletValue / allocateSpend.

     displayAmount(yearly, period)   yearly $ → the shown whole dollars
     categoryRows(plan)              each spend category: now vs best card
     nextMoveBreakdown(plan)         the next card's gain, category by category
     stayCalc({ nights, nightly, profile })
                                     a hotel stay on the best card on the
                                     market vs the person's best card
   ========================================================================== */
import { walletValue } from "./methodology.js";
import { allocateSpend, buckets } from "./value.js";
import { normalizeProfile } from "../profileDefaults.js";
import { CARDS, BY_ID } from "../../data/cards/index.js";
import { heldHotelCredits, creditHotel, PROGRAM_LABELS } from "./hotelDiscovery.js";
import { realisticRate } from "./hotelDb.js";
import { cardDisplayName } from "../../data/cardNames.js";

/* ── Yearly / Monthly ───────────────────────────────────────────────────── */
export const PERIODS = Object.freeze({
  year: { key: "year", label: "Yearly", per: "a year", short: "/yr", div: 1 },
  month: { key: "month", label: "Monthly", per: "a month", short: "/mo", div: 12 },
});
export const PERIOD_STORAGE_KEY = "cw.champagne.period";

/** The amount shown for a yearly figure: divided by 12 for Monthly, and
 *  rounded only here, at display time. */
export function displayAmount(yearly, period = "year") {
  const div = PERIODS[period]?.div || 1;
  const v = Math.round((Number(yearly) || 0) / div);
  return Object.is(v, -0) ? 0 : v;
}
/** "$1,234" / "−$56" / "+$56" (signed: true). */
export function money(n, { signed = false } = {}) {
  const v = Math.round(Number(n) || 0);
  const abs = `$${Math.abs(v).toLocaleString("en-US")}`;
  if (v < 0) return `−${abs}`;
  return signed ? `+${abs}` : abs;
}
export const formatAmount = (yearly, period = "year", opts) => money(displayAmount(yearly, period), opts);

/* ── Category labels (the engine's buckets) and their photos ─────────────── */
export const CATEGORY_LABEL = {
  dining: "Dining", groceries: "Groceries", warehouse: "Costco / wholesale", gas: "Gas", gasCostco: "Costco gas", ev: "EV charging",
  transit: "Rides & transit", flights: "Flights", hotels: "Hotels", rentals: "Vacation rentals", streaming: "Streaming",
  drugstores: "Drugstores", online: "Online shopping", rent: "Rent", phone: "Phone plan", utilities: "Utilities & internet",
  other: "Everything else", tickets: "Tickets & events",
};
/* bucket → photo in public/images/categories/ (one Pexels photo per survey
   spend row; CREDITS.md lists them). */
const PHOTO_KEY = { gasCostco: "gas", utilities: "phone" };
export const categoryPhoto = (bucket) => `/images/categories/${PHOTO_KEY[bucket] || bucket}`;
/* bucket → the survey spend row that feeds it (for "Try another spend"). */
export const SPEND_ROW_FOR = { gasCostco: "gas", utilities: "phone" };
export const spendRowFor = (bucket) => SPEND_ROW_FOR[bucket] || bucket;

const sum = (xs, f) => xs.reduce((t, x) => t + f(x), 0);

/* One category in one wallet: the card that takes most of it, the blended
   rate, $ earned, and the split when more than one card shares it. */
function lane(rows = [], dollars) {
  const sorted = [...rows].sort((a, b) => b.dollars - a.dollars);
  const value = sum(sorted, (r) => r.value);
  const top = sorted[0] || null;
  return {
    cardId: top?.cardId || null,
    pct: dollars > 0 ? (100 * value) / dollars : 0,
    value,
    splits: sorted.map((r) => ({ cardId: r.cardId, dollars: r.dollars, pct: r.pct, value: r.value, capped: !!r.capped, rate: r.rate, cpp: r.cpp, cardFeePct: r.cardFeePct || 0 })),
  };
}

/* "Cash+ earns 5% on the first $2,000 a year here (its cap); the rest goes to
   Double Cash at 2%." — only when a pool (a cap) limits the lane: a capped
   bonus lane that got less than the whole category. (`capped` on a routed
   row only says the lane HAS a cap; with room left it would take it all.) */
function capNote(l, dollars) {
  const capped = l.splits.find((s) => s.capped && s.dollars < dollars - 0.5);
  if (!capped) return null;
  const name = cardDisplayName(BY_ID[capped.cardId]);
  const rest = l.splits.find((s) => s !== capped);
  const head = `${name} earns ${pctText(capped.pct)} on the first ${money(capped.dollars)} a year here; its cap stops it there`;
  if (rest) return `${head}. The rest goes to the ${cardDisplayName(BY_ID[rest.cardId])} at ${pctText(rest.pct)}.`;
  const left = dollars - capped.dollars;
  return left > 0.5 ? `${head}. The other ${money(left)} is paid another way.` : `${head}.`;
}
/** A rate as shown. With the $ it applies to: the fewest decimals (0–3) that
 *  keep rate × spend within 50¢ of the $ shown beside it, and the rate within
 *  0.05 points ("2.45%", not
 *  "2.5%"). Without: up to 2 decimals. */
export function pctText(p, dollars = 0) {
  const v = Number(p) || 0;
  if (!(dollars > 0)) return `${Number(v.toFixed(2))}%`;
  for (let d = 0; d <= 3; d++) {
    const r = Number(v.toFixed(d));
    if (Math.abs(r - v) < 0.05 && Math.abs(((r - v) * dollars) / 100) <= 0.5) return `${r}%`;
  }
  return `${Number(v.toFixed(3))}%`;
}

/** Best card for each category: { bucket, label, dollars, now, best, gain, capNote }
 *  now = the person's cards today (plan.current), best = the recommended
 *  wallet (plan.best.value), each as routed by the engine. Biggest first. */
export function categoryRows(plan) {
  const profile = plan.profile;
  const spend = buckets(profile);
  const nowBy = plan.current?.earning?.byBucket || {};
  const bestBy = plan.best?.value?.earning?.byBucket || {};
  return Object.entries(spend)
    .filter(([, d]) => d > 0)
    .map(([bucket, dollars]) => {
      const now = lane(nowBy[bucket], dollars);
      const best = lane(bestBy[bucket], dollars);
      return {
        bucket, label: CATEGORY_LABEL[bucket] || bucket, dollars,
        now, best, gain: best.value - now.value,
        capNote: capNote(best, dollars) || null,
      };
    })
    .sort((a, b) => b.dollars - a.dollars || a.bucket.localeCompare(b.bucket));
}

/* Integers that add up to `total` exactly: round each part, then give the
   remainder to the largest one (so the shown lines always sum to the gain). */
function roundToTotal(parts, total) {
  const out = parts.map((p) => ({ ...p, amount: Math.round(p.exact) }));
  const diff = total - sum(out, (p) => p.amount);
  if (diff && out.length) {
    const big = out.reduce((a, b) => (Math.abs(b.exact) > Math.abs(a.exact) ? b : a));
    big.amount += diff;
  }
  return out;
}

/** The next card, line by line: each category it changes (old → new rate and
 *  $), the benefits it adds, its fee as a negative, and "You gain" — which
 *  is plan.nextMove.impact, and the lines sum to it exactly.
 *  → null when the next move isn't a card to get. */
export function nextMoveBreakdown(plan) {
  const move = plan?.nextMove;
  if (!move?.cardId || !["apply", "upgrade"].includes(move.kind) || !Array.isArray(move.context)) return null;
  const profile = plan.profile;
  const withV = walletValue(plan.wallet, profile, { normalized: true });
  const without = walletValue(move.context, profile, { normalized: true });
  const spend = buckets(profile);
  const categories = [];
  for (const [bucket, dollars] of Object.entries(spend)) {
    if (!(dollars > 0)) continue;
    const a = lane(without.earning.byBucket[bucket], dollars);
    const b = lane(withV.earning.byBucket[bucket], dollars);
    const exact = b.value - a.value;
    if (Math.abs(exact) < 0.005) continue;
    categories.push({ key: bucket, kind: "category", label: CATEGORY_LABEL[bucket] || bucket, dollars, from: { cardId: a.cardId, pct: a.pct }, to: { cardId: b.cardId, pct: b.pct }, exact });
  }
  categories.sort((x, y) => y.exact - x.exact);
  const parts = [...categories];
  /* Anything earned outside the category lanes (none today; kept so the sum holds). */
  const other = (withV.earning.total - without.earning.total) - sum(categories, (c) => c.exact);
  if (Math.abs(other) >= 0.5) parts.push({ key: "other-earning", kind: "earning", label: "Other earning", exact: other });
  const benefits = withV.U - without.U;
  if (benefits) parts.push({ key: "benefits", kind: "benefits", label: "Benefits you'd use", exact: benefits });
  const fee = withV.F - without.F;
  if (fee) parts.push({ key: "fee", kind: "fee", label: "Yearly fee", exact: -fee });
  if (profile.includeBonus) {
    const bonus = withV.bonus - without.bonus;
    if (bonus) parts.push({ key: "bonus", kind: "bonus", label: "Sign-up bonus", exact: bonus });
  }
  const total = move.impact;
  const lines = roundToTotal(parts, total);
  return { cardId: move.cardId, lines, total, biggest: categories[0] || null };
}

/** One sentence from the next card's biggest category, from the breakdown. */
export function reasonSentence(bd, fallback = "") {
  const c = bd?.biggest;
  if (!c || !(c.exact > 0)) return fallback;
  const line = bd.lines.find((l) => l.key === c.key);
  return `It earns ${pctText(c.to.pct)} on ${c.label.toLowerCase()} instead of ${pctText(c.from.pct)}: about ${money(line?.amount ?? c.exact)} more a year on the ${money(c.dollars)} you spend there.`;
}

/* ── Hotel stays ────────────────────────────────────────────────────────── */
export const STAY_PRICES = Object.freeze([200, 350, 500]);
export const NIGHTS_MIN = 1, NIGHTS_MAX = 14;
export const clampNights = (n) => Math.min(NIGHTS_MAX, Math.max(NIGHTS_MIN, Math.round(Number(n) || NIGHTS_MIN)));

/* What one card gives back on `total` dollars of hotel spending booked
   direct: the engine's own lanes, caps and point values (allocateSpend with
   only a hotels bucket). */
function hotelBack(card, profile, total) {
  const a = allocateSpend([card], profile, { spend: { hotels: total } });
  return a.total;
}

/** A stay of `nights` at `nightly` a night: the best hotel card on the
 *  market and the person's best card they hold, each with its rate and $
 *  back, and the difference. Rates are for booking direct with the hotel.
 *  → { total, market: { cardId, pct, back }, owned: { … } | null, diff } */
export function stayCalc({ nights, nightly, profile: raw, catalog = CARDS }) {
  const profile = normalizeProfile(raw || {});
  const total = clampNights(nights) * Math.max(0, Number(nightly) || 0);
  const pick = (cards) => {
    let best = null;
    for (const c of cards) {
      const back = total > 0 ? hotelBack(c, profile, total) : 0;
      if (!best || back > best.back + 1e-9) best = { cardId: c.id, back };
    }
    return best && { ...best, pct: total > 0 ? (100 * best.back) / total : 0 };
  };
  const market = pick(catalog.filter((c) => c.availabilityStatus === "openToNewApplicants"));
  const owned = pick(profile.cardsHeld.map((id) => BY_ID[id]).filter(Boolean));
  return { total, nights: clampNights(nights), nightly: Number(nightly) || 0, market, owned, diff: (market?.back || 0) - (owned?.back || 0) };
}

/** "5% minus the 2.5% card fee" for a utilities lane that pays a card fee;
 *  otherwise the plain rate. */
export function rateText(split, dollars = split?.dollars || 0) {
  if (!split) return "0%";
  if (split.cardFeePct > 0) return `${pctText(split.pct + split.cardFeePct, dollars)} minus the ${pctText(split.cardFeePct)} card fee`;
  return pctText(split.pct, dollars);
}

/* ── A stay at a real program hotel ─────────────────────────────────────── */
export const PROGRAM_NAME = PROGRAM_LABELS;

/** The nightly price we can show for a hotel: a dated snapshot only, never an
 *  estimate or an uplift ("lowest × 1.25"). An observed average, a QTG
 *  price or your saved quote from the research set first; else
 *  the hotel's own snapshot average (`averageNightly`, the dev-only workbook).
 *  → { nightly, label } | null */
/* realisticRate bases that are observed prices (not "estimate" or "lowest × 1.25"). */
export const OBSERVED = new Set(["saved", "qtg", "seen"]);
export function datedNightly(hotel, profile) {
  const p = normalizeProfile(profile || {});
  const canonical = creditHotel(hotel);
  if (canonical) {
    const rates = canonical.programs.map((pr) => realisticRate(canonical, pr, p)).filter((r) => OBSERVED.has(r.basis));
    if (rates.length) {
      const r = rates.sort((a, b) => a.rate - b.rate)[0];
      return { nightly: r.rate, label: r.label };
    }
  }
  if (hotel.averageNightly > 0) return { nightly: Math.round(hotel.averageNightly), label: "Average before taxes · Nov 24" };
  return null;
}

/** A stay at a program hotel: rewards on the best card on the market and on
 *  your best card (booked direct, stayCalc), the program credit when you hold
 *  the card that earns it (booked through the program on that card, which
 *  then earns its own hotel rate), and the cost after the better of the two.
 *  → { total, nights, nightly, market, owned, credit | null, after, path } */
export function hotelStay({ hotel, nights, nightly, profile: raw }) {
  const profile = normalizeProfile(raw || {});
  const r = stayCalc({ nights, nightly, profile });
  const c = r.total > 0 ? heldHotelCredits(hotel, profile, { nights: r.nights })[0] : null;
  let credit = null;
  if (c) {
    const back = allocateSpend([BY_ID[c.cardId]], profile, { spend: { hotels: r.total } }).total;
    credit = { ...c, amount: Math.min(r.total, c.credit), back, pct: (100 * back) / r.total, programName: PROGRAM_LABELS[c.program] };
  }
  const direct = r.owned?.back || 0;
  const viaCredit = credit ? credit.amount + credit.back : -1;
  const path = viaCredit > direct ? "credit" : "direct";
  const saved = Math.max(direct, viaCredit, 0);
  return { ...r, credit, path, saved, after: Math.max(0, r.total - saved) };
}
