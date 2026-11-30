/* Champagne Home and Hotels (2026-11-29): the pure builders over the engine.
   Monthly rounding, the category now/best builder, the next-move breakdown
   adding up to the gain, and the stay calculator. */
import { describe, it, expect } from "vitest";
import { displayAmount, formatAmount, money, categoryRows, nextMoveBreakdown, reasonSentence, stayCalc, clampNights, NIGHTS_MAX, pctText } from "../engine/v5/homeModel.js";
import { buildPlan } from "../engine/v5/plan.js";
import { allocateSpend, buckets } from "../engine/v5/value.js";
import { walletValue } from "../engine/v5/methodology.js";
import { normalizeProfile } from "../engine/profileDefaults.js";
import { CARDS, BY_ID } from "../data/cards/index.js";
import { readFileSync } from "node:fs";

const SPENDER = { wants: "cash", cardsHeld: ["citi-double-cash"], spendYear: { groceries: 9000, dining: 4800, gas: 2400, other: 12000, phone: 3000, online: 3000 }, paymentBehavior: "always", credit: { score: 760, newCards24mo: 1 } };
const CAPPED = { wants: "cash", cardsHeld: ["amex-bce", "freedom-flex"], spendYear: { groceries: 12000, dining: 2400, gas: 4000, other: 6000, online: 9000 }, paymentBehavior: "always", credit: { score: 760, newCards24mo: 1 } };
const TRAVELER = { wants: "both", cardsHeld: ["freedom-unlimited"], spendYear: { dining: 6000, groceries: 6000, flights: 4000, hotels: 3000, other: 15000 }, travel: { trips: 6, homeAirport: "ATL", lounges: "sometimes" }, paymentBehavior: "always", credit: { score: 780, newCards24mo: 0 } };

describe("Yearly / Monthly: divide by 12 and round only when shown", () => {
  it("rounds the divided amount, not the parts", () => {
    expect(displayAmount(1000, "year")).toBe(1000);
    expect(displayAmount(1000, "month")).toBe(83);     // 83.33
    expect(displayAmount(1006, "month")).toBe(84);     // 83.83
    expect(displayAmount(999.6, "year")).toBe(1000);
    expect(displayAmount(-5, "month")).toBe(0);        // never "−$0"
    expect(Object.is(displayAmount(-5, "month"), -0)).toBe(false);
    /* three $20-a-year parts are $5 a month in total (60 / 12): rounding
       each part first would say $2 + $2 + $2 = $6 */
    expect(displayAmount(20 + 20 + 20, "month")).toBe(5);
    expect(3 * displayAmount(20, "month")).toBe(6);
  });
  it("formats with the sign and thousands", () => {
    expect(formatAmount(12345, "year")).toBe("$12,345");
    expect(formatAmount(12345, "month")).toBe("$1,029");
    expect(formatAmount(96, "year", { signed: true })).toBe("+$96");
    expect(formatAmount(96, "month", { signed: true })).toBe("+$8");
    expect(money(-150)).toBe("−$150");
    expect(formatAmount(undefined, "month")).toBe("$0");
  });
});

describe("Best card for each category: now vs best", () => {
  it("one row per category with spending, biggest first, each lane the engine's own", () => {
    for (const P of [SPENDER, CAPPED, TRAVELER]) {
      const plan = buildPlan(P);
      const rows = categoryRows(plan);
      const spend = Object.entries(buckets(plan.profile)).filter(([, d]) => d > 0);
      expect(rows.map((r) => r.bucket).sort()).toEqual(spend.map(([k]) => k).sort());
      for (let i = 1; i < rows.length; i++) expect(rows[i - 1].dollars).toBeGreaterThanOrEqual(rows[i].dollars);
      for (const r of rows) {
        const nowRows = plan.current.earning.byBucket[r.bucket] || [];
        const bestRows = plan.best.value.earning.byBucket[r.bucket] || [];
        expect(r.now.value).toBeCloseTo(nowRows.reduce((t, x) => t + x.value, 0), 6);
        expect(r.best.value).toBeCloseTo(bestRows.reduce((t, x) => t + x.value, 0), 6);
        expect(r.now.pct).toBeCloseTo((100 * r.now.value) / r.dollars, 6);
        expect(r.best.pct).toBeCloseTo((100 * r.best.value) / r.dollars, 6);
        expect(r.gain).toBeCloseTo(r.best.value - r.now.value, 6);
        if (bestRows.length) expect(r.best.cardId).toBe([...bestRows].sort((a, b) => b.dollars - a.dollars)[0].cardId);
      }
      /* the rows add up to what the engine says each wallet earns */
      expect(rows.reduce((t, r) => t + r.best.value, 0)).toBeCloseTo(plan.best.value.earning.total, 4);
      expect(rows.reduce((t, r) => t + r.now.value, 0)).toBeCloseTo(plan.current.earning.total, 4);
    }
  });
  it("a cap note only where a cap stops a card short of the whole category", () => {
    const rows = categoryRows(buildPlan(CAPPED));
    const online = rows.find((r) => r.bucket === "online");
    expect(online.best.splits.length).toBeGreaterThan(1);
    expect(online.capNote).toMatch(/^.+ earns 3% on the first \$6,000 a year here; its cap stops it there\. The rest goes to the .+ at 3%\.$/);
    for (const r of rows) {
      const binding = r.best.splits.some((s) => s.capped && s.dollars < r.dollars - 0.5);
      expect(!!r.capNote, r.bucket).toBe(binding);
    }
    /* a capped lane with room left (it took the whole category) gets no note */
    const spender = categoryRows(buildPlan(SPENDER));
    expect(spender.find((r) => r.bucket === "gas").capNote).toBeNull();
  });
});

describe("Next move: the math adds up to the gain", () => {
  const personas = JSON.parse(readFileSync(new URL("../../cardwise_personas_200.json", import.meta.url), "utf8")).personas;
  it("every line is a real delta, the fee is negative, and the lines sum to 'You gain'", () => {
    let checked = 0;
    for (const P of [SPENDER, CAPPED, TRAVELER, ...personas.slice(0, 15).map((p) => p.profile)]) {
      const plan = buildPlan(P, { followUps: false });
      const bd = nextMoveBreakdown(plan);
      if (!bd) { expect(["apply", "upgrade"]).not.toContain(plan.nextMove?.kind); continue; }
      checked++;
      expect(bd.total).toBe(plan.nextMove.impact);
      expect(bd.lines.reduce((t, l) => t + l.amount, 0)).toBe(bd.total);
      for (const l of bd.lines) expect(Number.isInteger(l.amount)).toBe(true);
      const withV = walletValue(plan.wallet, plan.profile), without = walletValue(plan.nextMove.context, plan.profile);
      const fee = bd.lines.find((l) => l.kind === "fee");
      if (withV.F - without.F) expect(fee.exact).toBe(-(withV.F - without.F));
      else expect(fee).toBeUndefined();
      for (const l of bd.lines.filter((x) => x.kind === "category")) {
        const a = (without.earning.byBucket[l.key] || []).reduce((t, r) => t + r.value, 0);
        const b = (withV.earning.byBucket[l.key] || []).reduce((t, r) => t + r.value, 0);
        expect(l.exact).toBeCloseTo(b - a, 6);
        expect(l.from.pct).toBeCloseTo((100 * a) / l.dollars, 6);
        expect(l.to.pct).toBeCloseTo((100 * b) / l.dollars, 6);
      }
    }
    expect(checked).toBeGreaterThan(5);
  });
  it("the reason comes from the biggest category", () => {
    const plan = buildPlan(SPENDER);
    const bd = nextMoveBreakdown(plan);
    expect(bd.biggest.key).toBe("dining");
    expect(reasonSentence(bd)).toBe(`It earns ${pctText(bd.biggest.to.pct)} on dining instead of ${pctText(bd.biggest.from.pct)}: about $${bd.lines[0].amount} more a year on the $4,800 you spend there.`);
    expect(reasonSentence(null, "fallback")).toBe("fallback");
  });
});

describe("Hotel stay calculator", () => {
  const open = CARDS.filter((c) => c.availabilityStatus === "openToNewApplicants");
  it("nights × price; the best open card and the best card held, from the engine; the difference", () => {
    const r = stayCalc({ nights: 3, nightly: 350, profile: SPENDER });
    expect(r.total).toBe(1050);
    const p = normalizeProfile(SPENDER);
    const backs = open.map((c) => allocateSpend([c], p, { spend: { hotels: 1050 } }).total);
    expect(r.market.back).toBeCloseTo(Math.max(...backs), 9);
    expect(r.market.pct).toBeCloseTo((100 * r.market.back) / 1050, 9);
    expect(BY_ID[r.market.cardId].availabilityStatus).toBe("openToNewApplicants");
    expect(r.owned.cardId).toBe("citi-double-cash");
    expect(r.owned.back).toBeCloseTo(allocateSpend([BY_ID["citi-double-cash"]], p, { spend: { hotels: 1050 } }).total, 9);
    expect(r.diff).toBeCloseTo(r.market.back - r.owned.back, 9);
    expect(r.diff).toBeGreaterThanOrEqual(0);
  });
  it("the best of several held cards; nothing held → no owned card", () => {
    const r = stayCalc({ nights: 2, nightly: 500, profile: { ...SPENDER, cardsHeld: ["citi-double-cash", "csp"] } });
    const p = normalizeProfile({ ...SPENDER, cardsHeld: ["citi-double-cash", "csp"] });
    const each = ["citi-double-cash", "csp"].map((id) => allocateSpend([BY_ID[id]], p, { spend: { hotels: 1000 } }).total);
    expect(r.owned.back).toBeCloseTo(Math.max(...each), 9);
    const none = stayCalc({ nights: 2, nightly: 500, profile: { cardsHeld: [] } });
    expect(none.owned).toBeNull();
    expect(none.diff).toBeCloseTo(none.market.back, 9);
  });
  it("nights stay within 1–14", () => {
    expect(clampNights(0)).toBe(1);
    expect(clampNights(20)).toBe(NIGHTS_MAX);
    expect(stayCalc({ nights: 30, nightly: 200, profile: SPENDER }).total).toBe(14 * 200);
    expect(stayCalc({ nights: 2, nightly: 0, profile: SPENDER }).market.back).toBe(0);
  });
});

describe("2026-11-30 fix pass", () => {
  it("rates show as many decimals as the $ beside them needs", async () => {
    const { pctText, rateText } = await import("../engine/v5/homeModel.js");
    expect(pctText(2.45, 10800)).toBe("2.45%");       // 2.5% would be $5 off
    expect(pctText(2, 10800)).toBe("2%");
    expect(pctText(2.4999, 100)).toBe("2.5%");        // close enough on $100
    expect(pctText(2.456)).toBe("2.46%");             // no $: up to 2 decimals
    expect(rateText({ pct: 2.5, cardFeePct: 2.5, dollars: 3000 })).toBe("5% minus the 2.5% card fee");
  });
  it("a hotel price is a dated snapshot or nothing, never an estimate", async () => {
    const { datedNightly } = await import("../engine/v5/homeModel.js");
    const { HOTEL_PROPERTIES, realisticRate } = await import("../engine/v5/hotelDb.js");
    let dated = 0, none = 0;
    for (const h of HOTEL_PROPERTIES) {
      const d = datedNightly(h, {});
      const any = h.programs.some((p) => ["saved", "qtg", "seen"].includes(realisticRate(h, p).basis));
      expect(!!d, h.name).toBe(any);
      if (d) { dated++; expect(d.label).not.toMatch(/estimate|× 1\.25/i); } else none++;
    }
    expect(dated).toBeGreaterThan(0);
    expect(datedNightly({ name: "A", city: "B", programs: ["fhr"], averageNightly: 412.4 }, {})).toEqual({ nightly: 412, label: "Average before taxes · Nov 24" });
  });
  it("a stay: cost after rewards and the held card's program credit", async () => {
    const { hotelStay } = await import("../engine/v5/homeModel.js");
    const hotel = { name: "Test", city: "Paris", programs: ["edit"] };
    const no = hotelStay({ hotel, nights: 2, nightly: 400, profile: { cardsHeld: ["citi-double-cash"] } });
    expect(no.credit).toBeNull();
    expect(no.after).toBeCloseTo(800 - no.owned.back, 9);
    const csr = hotelStay({ hotel, nights: 2, nightly: 400, profile: { cardsHeld: ["citi-double-cash", "csr"] } });
    expect(csr.credit.cardId).toBe("csr");
    expect(csr.credit.amount).toBe(Math.min(800, csr.credit.credit));
    expect(csr.after).toBeCloseTo(800 - Math.max(csr.owned.back, csr.credit.amount + csr.credit.back), 9);
    expect(hotelStay({ hotel, nights: 1, nightly: 400, profile: { cardsHeld: ["csr"] } }).credit).toBeNull();   // The Edit needs 2+ nights
  });
});
