// @vitest-environment jsdom
/* Champagne Home and Hotels (2026-11-29): the Yearly / Monthly toggle, row
   expand, the save heart, and the rest of the interactions. */
import React from "react";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, within, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import Home from "../components/champagne/Home.jsx";
import { FEATURED_HOTELS } from "../data/hotels/featuredHotels.generated.js";
import { readPeriod } from "../components/champagne/period.jsx";
import { buildPlan } from "../engine/v5/plan.js";
import { categoryRows, nextMoveBreakdown, hotelStay, datedNightly, PERIOD_STORAGE_KEY, displayAmount, money } from "../engine/v5/homeModel.js";
import { normalizeProfile } from "../engine/profileDefaults.js";
import { cardDisplayName } from "../data/cardNames.js";
import { BY_ID } from "../data/cards/index.js";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
beforeEach(() => { localStorage.clear(); window.scrollTo = () => {}; });

const SPENDER = { wants: "cash", cardsHeld: ["citi-double-cash", "amex-bce"], spendYear: { groceries: 9000, dining: 4800, gas: 2400, other: 12000, phone: 3000, online: 9000 }, paymentBehavior: "always", credit: { score: 760, newCards24mo: 1 } };
const plan = buildPlan(SPENDER);

describe("Yearly / Monthly toggle", () => {
  it("switches every amount to a month (÷ 12, rounded when shown) and remembers it", () => {
    const { unmount } = render(<Home profile={SPENDER} />);
    const toggle = screen.getByTestId("period-toggle");
    expect(within(toggle).getByRole("button", { name: "Yearly" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("hero-amount")).toHaveTextContent(money(plan.current.net));
    fireEvent.click(within(toggle).getByRole("button", { name: "Monthly" }));
    expect(within(toggle).getByRole("button", { name: "Monthly" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("hero-amount")).toHaveTextContent(money(displayAmount(plan.current.net, "month")));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/a month, after fees$/);
    expect(screen.getByTestId("next-move-gain")).toHaveTextContent(`+${money(displayAmount(plan.nextMove.impact, "month"))} a month`);
    expect(localStorage.getItem(PERIOD_STORAGE_KEY)).toBe("month");
    unmount();
    render(<Home profile={SPENDER} />);
    expect(screen.getByTestId("hero-amount")).toHaveTextContent(money(displayAmount(plan.current.net, "month")));
  });
  it("works when storage is blocked (try/catch): the choice just isn't remembered", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(readPeriod()).toBe("year");
    render(<Home profile={SPENDER} />);
    fireEvent.click(screen.getByRole("button", { name: "Monthly" }));
    expect(screen.getByTestId("hero-amount")).toHaveTextContent(money(displayAmount(plan.current.net, "month")));
  });
});

describe("hero, card stack and next move", () => {
  it("net, share of the best wallet with a 3px bar, and the stack brings a card to the front", () => {
    render(<Home profile={SPENDER} />);
    expect(screen.getByTestId("best-share")).toHaveTextContent(`${plan.score}% of your best wallet`);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", String(plan.score));
    /* two cards: the back one offset, tapping it swaps them, the caption names the front */
    expect(screen.getByTestId("card-stack-front")).toHaveAttribute("aria-current", "true");
    expect(screen.getByTestId("card-stack-name")).toHaveTextContent(cardDisplayName(BY_ID["citi-double-cash"]));
    fireEvent.click(screen.getByTestId("card-stack-back"));
    expect(screen.getByTestId("card-stack-name")).toHaveTextContent(cardDisplayName(BY_ID["amex-bce"]));
    expect(screen.getByTestId("card-stack-front")).toHaveAccessibleName(/^American Express Blue Cash Everyday: open its details$/);
    fireEvent.click(screen.getByTestId("card-stack-back"));
    expect(screen.getByTestId("card-stack-name")).toHaveTextContent(cardDisplayName(BY_ID["citi-double-cash"]));
  });
  it("See the math: aria-expanded, the yearly lines and 'You gain' = the gain", () => {
    render(<Home profile={SPENDER} />);
    const move = screen.getByTestId("next-move");
    const btn = within(move).getByRole("button", { name: /See the math/ });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(within(move).queryByTestId("next-move-math")).toBeNull();
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "true");
    const bd = nextMoveBreakdown(plan);
    expect(within(move).getByTestId("math-total")).toHaveTextContent(`+${money(plan.nextMove.impact)}`);
    for (const l of bd.lines) expect(within(move).getByTestId(`math-${l.key}`)).toHaveTextContent(money(l.amount, { signed: true }));
    expect(within(move).getAllByTestId("next-move-gain")).toHaveLength(1);
  });
  it("Try another spend reruns the engine and never saves", async () => {
    const onProfileChange = vi.fn();
    render(<Home profile={SPENDER} onProfileChange={onProfileChange} />);
    fireEvent.click(screen.getByRole("button", { name: /See the math/ }));   // the slider lives in "See the math"
    const slider = screen.getByRole("slider");
    fireEvent.change(slider, { target: { value: "1500" } });
    const out = screen.getByTestId("try-spend-result");
    await waitFor(() => expect(out).toHaveTextContent(/^At \$1,500 a month: your cards earn \$[\d,]+ a year/), { timeout: 8000 });
    expect(onProfileChange).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "Back to what you told us" }));
    expect(out).toHaveTextContent(/Nothing is saved/);
  });
});

describe("Best card for each category: rows expand", () => {
  it("a row opens (aria-expanded) to show now vs best and a cap note where a cap binds", () => {
    const rows = categoryRows(plan);
    render(<Home profile={SPENDER} />);
    const list = screen.getByTestId("home-categories");
    expect(within(list).getAllByRole("listitem")).toHaveLength(Math.min(6, rows.length));
    if (rows.length > 6) { fireEvent.click(within(list).getByTestId("categories-all")); expect(within(list).getAllByRole("listitem")).toHaveLength(rows.length); }
    const capped = rows.find((r) => r.capNote);
    expect(capped).toBeTruthy();
    const li = within(list).getByTestId(`category-${capped.bucket}`);
    const btn = within(li).getByRole("button");
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(within(li).getByTestId(`category-${capped.bucket}-detail`)).not.toBeVisible();
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "true");
    const detail = within(li).getByTestId(`category-${capped.bucket}-detail`);
    expect(detail).toBeVisible();
    expect(within(detail).getByTestId("cap-note")).toHaveTextContent(capped.capNote);
    expect(detail).toHaveTextContent(/^Now: .+ at [\d.]+%, \$[\d,]+ a year\./);
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "false");
  });
});

describe("Hotels: real program hotels", () => {
  const CASTILLE = FEATURED_HOTELS.find((h) => /Castille/.test(h.name)) || FEATURED_HOTELS[0];
  it("Home row 3: three real hotels with photos, and a link to the Hotels tab", () => {
    const onGo = vi.fn();
    render(<Home profile={SPENDER} onGo={onGo} />);
    const row = screen.getByTestId("featured-hotels");
    expect(FEATURED_HOTELS).toHaveLength(3);
    for (const h of FEATURED_HOTELS) {
      expect(h.photo?.src).toMatch(/^https:\/\//);
      expect(within(row).getByTestId(`featured-${h.id}`)).toHaveTextContent(h.name);
    }
    expect(row.querySelector("img[src*='/images/']")).toBeNull();   // no stock photos as hotels
    fireEvent.click(within(row).getByTestId("featured-all"));
    expect(onGo).toHaveBeenCalledWith("hotels");
  });
  it("opening one: photo, name, program, the dated price, nights, rewards, the credit and the cost after", () => {
    const P = { ...SPENDER, cardsHeld: [...SPENDER.cardsHeld, "csr"] };
    render(<Home profile={P} />);
    fireEvent.click(screen.getByTestId(`featured-${CASTILLE.id}`));
    const d = screen.getByTestId("hotel-dialog");
    expect(within(d).getByRole("heading", { name: CASTILLE.name })).toBeInTheDocument();
    expect(within(d).getByTestId("hotel-programs")).toHaveTextContent("The Edit");
    const snap = datedNightly(CASTILLE, P);
    expect(snap).not.toBeNull();
    expect(within(d).getByTestId("hotel-price")).toHaveValue(snap.nightly);
    expect(within(d).getByTestId("hotel-price-note")).toHaveTextContent(snap.label);
    const r = hotelStay({ hotel: CASTILLE, nights: 2, nightly: snap.nightly, profile: P });
    expect(within(d).getByTestId("stay-total")).toHaveTextContent(money(r.total));
    expect(within(d).getByTestId("stay-market")).toHaveTextContent(`${money(r.market.back)} back`);
    expect(within(d).getByTestId("stay-owned")).toHaveTextContent(`${money(r.owned.back)} back`);
    expect(r.credit?.cardId).toBe("csr");
    expect(within(d).getByTestId("stay-credit")).toHaveTextContent(`${money(r.credit.amount)} credit`);
    expect(within(d).getByTestId("stay-after")).toHaveTextContent(money(r.after));
    fireEvent.click(within(d).getByRole("button", { name: "One night more" }));
    expect(within(d).getByTestId("stay-total")).toHaveTextContent(money(3 * snap.nightly));
    fireEvent.click(within(d).getByRole("button", { name: "Close" }));
    expect(screen.queryByTestId("hotel-dialog")).toBeNull();
  });
  it("never invents a price: no dated snapshot, an empty field", async () => {
    const { HotelStayPanel } = await import("../components/champagne/HotelStay.jsx");
    const hotel = { id: "x", name: "Nowhere Palace", city: "Atlantis", country: "", programs: ["fhr"], photo: null };
    expect(datedNightly(hotel, SPENDER)).toBeNull();
    render(<HotelStayPanel hotel={hotel} profile={SPENDER} />);
    expect(screen.getByTestId("hotel-price")).toHaveValue(null);
    expect(screen.getByTestId("hotel-price")).toHaveAttribute("placeholder", "");
    expect(screen.getByTestId("hotel-price-note")).toHaveTextContent("No dated price for this hotel yet");
    expect(screen.queryByTestId("stay-results")).toBeNull();
    expect(screen.getByRole("img", { name: "No photo of Nowhere Palace" })).toBeInTheDocument();
  });
});

describe("numbers add up on screen", () => {
  it("every category row: rate × spend matches the $ shown within $1", () => {
    for (const P of [SPENDER, { ...SPENDER, cardsHeld: ["usb-cash-plus", "citi-double-cash"], spendYear: { ...SPENDER.spendYear, phone: 3000, groceries: 10800, other: 10800 } }]) {
      cleanup();
      render(<Home profile={P} />);
      const more = screen.queryByTestId("categories-all");
      if (more) fireEvent.click(more);   // the top 6 show first
      const rows = within(screen.getByTestId("home-categories")).getAllByRole("listitem");
      expect(rows.length).toBeGreaterThan(3);
      for (const li of rows) {
        const math = within(li).getByTestId("category-math").textContent;
        const shown = Number(within(li).getByTestId("category-amount").textContent.replace(/[^0-9.]/g, "").replace(/\.$/, ""));
        const m = math.match(/· ([\d.]+)%(?: minus the ([\d.]+)% card fee)?(?: blended)? of \$([\d,]+)/);
        expect(m, math).not.toBeNull();
        const rate = Number(m[1]) - Number(m[2] || 0);
        const spend = Number(m[3].replace(/,/g, ""));
        expect(Math.abs((rate * spend) / 100 - shown), math).toBeLessThanOrEqual(1);
      }
    }
  });
  it("a Cash+ utilities row says 5% minus the 2.5% card fee", () => {
    render(<Home profile={{ ...SPENDER, cardsHeld: ["usb-cash-plus"], spendYear: { phone: 3000, other: 6000 } }} />);
    expect(within(screen.getByTestId("category-utilities")).getByTestId("category-math")).toHaveTextContent("US Bank Cash+ Visa Signature · 5% minus the 2.5% card fee of $3,000");
  });
});

describe("how many cards to manage", () => {
  it("one line when every option gives the same plan", async () => {
    const { default: CardBarSetting, barOutcomes, sameForAll } = await import("../components/v7/CardBar.jsx");
    const P = { cardsHeld: ["citi-double-cash"], spendYear: { other: 6000 }, paymentBehavior: "always", credit: { score: 760 } };
    const rows = barOutcomes(P);
    expect(sameForAll(rows)).toBe(true);
    render(<CardBarSetting profile={P} onChange={() => {}} />);
    expect(await screen.findByTestId("home-card-bar-same")).toHaveTextContent(`all three give you the same ${rows[0].cards} card${rows[0].cards === 1 ? "" : "s"}.`);
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });
});

describe("the full survey: your wallet being built", () => {
  it("shows the wallet so far and logs how a spending change moved it", async () => {
    const { default: Survey } = await import("../components/v5/survey/Survey.jsx");
    render(<Survey initialMode="thorough" initialProfile={{ cardsHeld: ["citi-double-cash"], paymentBehavior: "always", credit: { score: 760, newCards24mo: 0 } }} onDone={() => {}} />);
    expect(screen.getByText("Step 1 of 11")).toBeInTheDocument();
    const live = screen.getByTestId("live-wallet");
    await waitFor(() => expect(within(live).getByTestId("live-wallet-net")).toHaveTextContent(/^−?\$[\d,]+$/), { timeout: 15000 });
    expect(within(live).getByTestId("live-wallet-log")).toHaveTextContent(/^Starting point/);
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByText("Step 2 of 11")).toBeInTheDocument();
    const before = within(screen.getByTestId("live-wallet")).getByTestId("live-wallet-net").textContent;
    fireEvent.change(screen.getByRole("slider", { name: /Dining out/ }), { target: { value: "2500" } });
    await waitFor(() => expect(within(screen.getByTestId("live-wallet")).getByTestId("live-wallet-net").textContent).not.toBe(before), { timeout: 15000 });
    expect(within(screen.getByTestId("live-wallet")).getByTestId("live-wallet-log")).toHaveTextContent(/^Spending [+−]\$[\d,]+ a year/);
    expect(screen.getByTestId("live-wallet-line")).toHaveTextContent(/^Your wallet so far: \$[\d,]+ a year · \d+ cards?/);
  }, 60000);
});

describe("a clear way to the full survey", () => {
  it("the front page offers the quick survey here or the full survey (11 steps)", async () => {
    const { default: Welcome } = await import("../components/v7/Welcome.jsx");
    const onStart = vi.fn();
    render(<Welcome onStart={onStart} onGo={() => {}} onOpenCard={() => {}} />);
    const paths = screen.getByTestId("welcome-paths");
    expect(within(paths).getByRole("heading", { name: "Quick survey: 8 questions, about a minute" })).toBeInTheDocument();
    expect(within(paths).getByRole("heading", { name: "Full survey: 11 steps, about 6 minutes" })).toBeInTheDocument();
    fireEvent.click(within(paths).getByRole("button", { name: /Take the full survey/ }));
    expect(onStart).toHaveBeenCalled();
  });
  it("Home has a Take the full survey button", () => {
    const onFullSurvey = vi.fn();
    render(<Home profile={SPENDER} onFullSurvey={onFullSurvey} />);
    fireEvent.click(within(screen.getByTestId("home-full-survey")).getByRole("button", { name: /Take the full survey/ }));
    expect(onFullSurvey).toHaveBeenCalled();
  });
});
