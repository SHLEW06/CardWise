/* Multiplier ceiling: each category on its best card. Checked against
   hand-calculated values and against real wallets (a ceiling must never be
   below what an actual wallet earns), not against itself. */
import { describe, it, expect } from "vitest";
import { multiplierCeiling } from "../engine/v5/ceiling.js";
import { walletValue } from "../engine/v5/methodology.js";
import { CARDS } from "../data/cards/index.js";

const zero = { dining: 0, groceries: 0, warehouse: 0, gas: 0, ev: 0, transit: 0, flights: 0, hotels: 0, rentals: 0, streaming: 0, drugstores: 0, online: 0, rent: 0, phone: 0, other: 0, tickets: 0 };
const base = { wants: "cash", paymentBehavior: "always", groceryStore: "supermarket", credit: { score: 780, newCards24mo: 0 }, cardsHeld: [] };

describe("multiplier ceiling", () => {
  it("groceries alone: Blue Cash Preferred's 6% on the first $6,000 a year", () => {
    const c = multiplierCeiling({ ...base, spend: { ...zero, groceries: 500 } });
    expect(c.rows).toHaveLength(1);
    expect(c.rows[0]).toMatchObject({ bucket: "groceries", cardId: "bcp", value: 360 });
    expect(c.total).toBe(360);
  });

  it("is zero with no spending", () => {
    expect(multiplierCeiling({ ...base, spend: zero }).total).toBe(0);
  });

  it("never sits below what a real wallet earns (300 random wallets)", () => {
    let seed = 7;
    const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const pool = CARDS.filter((c) => !c.cardType || c.cardType === "consumer");
    for (let i = 0; i < 300; i++) {
      const spend = Object.fromEntries(Object.keys(zero).map((k) => [k, rnd() < 0.6 ? Math.round(rnd() * 900) : 0]));
      const wallet = Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => pool[Math.floor(rnd() * pool.length)].id);
      const profile = { ...base, spend, cardsHeld: [...new Set(wallet)] };
      const real = walletValue(profile.cardsHeld, profile).E;
      expect(multiplierCeiling(profile).total).toBeGreaterThanOrEqual(real - 1);
    }
  });

  it("more spending never lowers the ceiling", () => {
    const p = { ...base, spend: { ...zero, dining: 300, gas: 150, other: 400 } };
    const a = multiplierCeiling(p).total;
    const b = multiplierCeiling({ ...p, spend: { ...p.spend, dining: 400 } }).total;
    expect(b).toBeGreaterThanOrEqual(a);
  });
});

describe("multiplier ceiling, stacked and pick-one cards", () => {
  it("stays above a wallet that splits a capped category across two cards", () => {
    // $1,200/mo groceries: BCP 6% on the first $6,000, then BCE 3% on the next $6,000
    const p = { ...base, spend: { ...zero, groceries: 1200 }, cardsHeld: ["bcp", "amex-bce"] };
    const real = walletValue(p.cardsHeld, p).E;
    expect(real).toBeGreaterThan(560);
    expect(multiplierCeiling(p).total).toBeGreaterThanOrEqual(real - 1);
  });

  it("counts a pick-one 5% card on one category only", () => {
    const p = { ...base, spend: { ...zero, dining: 400, gas: 400, drugstores: 100 }, cardsHeld: ["citi-custom-cash"] };
    const c = multiplierCeiling(p);
    expect(c.rows.filter((r) => r.split.some((s) => s.cardId === "citi-custom-cash" && s.pct >= 5)).length).toBeLessThanOrEqual(1);
  });
});

describe("multiplier ceiling, display", () => {
  it("names the cheaper card when two cards tie on a category", () => {
    const c = multiplierCeiling({ ...base, spend: { ...zero, other: 800 }, cardsHeld: [] });
    const fee = (id) => CARDS.find((x) => x.id === id)?.annualFee || 0;
    expect(c.rows[0].split.length).toBeGreaterThan(0);
    expect(fee(c.rows[0].cardId)).toBe(0);
  });

  it("each row's split adds up to the row's value and the total", () => {
    const c = multiplierCeiling({ ...base, spend: { ...zero, dining: 400, groceries: 1200, gas: 200, other: 600 }, cardsHeld: ["bcp"] });
    for (const r of c.rows) expect(r.split.reduce((t, x) => t + x.dollars, 0)).toBeLessThanOrEqual(r.spend + 1);
    expect(Math.abs(c.rows.reduce((t, r) => t + r.value, 0) - c.total)).toBeLessThanOrEqual(c.rows.length);
  });
});

describe("multiplier ceiling, Bilt", () => {
  it("stays above Bilt Cash wallets, where cash-goal Bilt points are worth $0", () => {
    // $3,000 rent and $3,000 everything else a month, $1,200 a year of Bilt Cash used:
    // a Bilt card earns 4% Bilt Cash on everyday spending up to that use.
    for (const id of ["bilt-blue", "bilt-obsidian", "bilt-palladium"]) for (const use of [300, 1200]) {
      const p = { ...base, biltCashAnnualUse: use, spend: { ...zero, rent: 3000, other: 3000 }, cardsHeld: [id] };
      const real = walletValue(p.cardsHeld, p).E;
      expect(real).toBeGreaterThan(0);
      expect(multiplierCeiling(p).total).toBeGreaterThanOrEqual(real - 1);
    }
  });

  it("stays above a Bilt wallet whose rent points unlock with everyday spending", () => {
    // Persona P163: $2,000 rent, $500 everything else, all on Bilt Blue.
    const p = { ...base, wants: "travel", spend: { ...zero, rent: 2000, other: 500 }, cardsHeld: ["bilt-blue"] };
    const real = walletValue(p.cardsHeld, p).E;
    expect(real).toBeGreaterThan(0);
    expect(multiplierCeiling(p).total).toBeGreaterThanOrEqual(real - 1);
  });
});
