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
