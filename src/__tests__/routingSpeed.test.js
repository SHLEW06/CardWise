import { describe, it, expect } from "vitest";
import { buildPlan } from "../engine/v5/plan.js";
import { exactAllocate } from "../engine/v5/exactAllocate.js";

/* Holding several pick-your-category cards used to make the plan route each
   wallet with one LP per combination of picks: a Custom Cash + Cash+ holder's
   Home plan took over two minutes on the main thread. */
describe("routing speed with pick-your-category cards", () => {
  it("plans a Custom Cash + Cash+ holder in well under 15 seconds", () => {
    const spend = { dining: 400, groceries: 500, warehouse: 60, gas: 150, transit: 60, flights: 100, hotels: 80, streaming: 60, drugstores: 30, online: 250, phone: 160, other: 400 };
    const t = performance.now();
    const plan = buildPlan({ spend, cardsHeld: ["citi-custom-cash", "usb-cash-plus"], groceryStore: "supermarket", credit: { score: 760 } });
    expect(plan.wallet).toContain("usb-cash-plus");
    expect(performance.now() - t).toBeLessThan(15000);
  }, 60000);

  it("branches only where picks conflict, and still finds the best pick", () => {
    // Two "pick one" groups that would like the same bucket; distinct picks.
    const cap = [{ id: "c", cap: 1000 }];
    const lanes = [
      { cardId: "x", bucket: "a", pct: 5, pools: cap, exclusive: "x#1", option: "a", distinct: "x" },
      { cardId: "x", bucket: "b", pct: 5, pools: cap, exclusive: "x#1", option: "b", distinct: "x" },
      { cardId: "x", bucket: "a", pct: 5, pools: cap, exclusive: "x#2", option: "a", distinct: "x" },
      { cardId: "x", bucket: "b", pct: 5, pools: cap, exclusive: "x#2", option: "b", distinct: "x" },
      { cardId: "y", bucket: "a", pct: 1, pools: [], exclusive: null },
      { cardId: "y", bucket: "b", pct: 1, pools: [], exclusive: null },
    ];
    // $1,000 shared 5% cap across two different picks: 5% on 1,000 + 1% on the other 1,000.
    expect(exactAllocate(lanes, { a: 800, b: 1200 }).total).toBeCloseTo(60, 9);
  });
});
