// @vitest-environment jsdom
/* Champagne Home and Hotels (2026-11-29): the Yearly / Monthly toggle, row
   expand, the save heart, and the rest of the interactions. */
import React from "react";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup, within, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import Home from "../components/champagne/Home.jsx";
import HotelStays, { SAVED_STAYS_KEY } from "../components/champagne/HotelStays.jsx";
import { readPeriod } from "../components/champagne/period.jsx";
import { buildPlan } from "../engine/v5/plan.js";
import { categoryRows, nextMoveBreakdown, stayCalc, PERIOD_STORAGE_KEY, displayAmount, money } from "../engine/v5/homeModel.js";
import { normalizeProfile } from "../engine/profileDefaults.js";
import { HOTEL_STAYS } from "../data/hotelStays.js";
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
    const stack = screen.getByTestId("card-stack");
    const [first, second] = within(stack).getAllByRole("button");
    expect(first).toHaveAttribute("aria-current", "true");
    expect(screen.getByTestId("card-stack-name")).toHaveTextContent(cardDisplayName(BY_ID["citi-double-cash"]));
    fireEvent.click(second);
    expect(screen.getByTestId("card-stack-name")).toHaveTextContent(cardDisplayName(BY_ID["amex-bce"]));
    expect(within(stack).getAllByRole("button").find((b) => b.getAttribute("aria-current") === "true")).toHaveAccessibleName(/^American Express Blue Cash Everyday: open its details$/);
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
    expect(within(list).getAllByRole("listitem")).toHaveLength(rows.length);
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

describe("Hotels", () => {
  it("the save heart: aria-pressed, kept in localStorage", () => {
    const { unmount } = render(<HotelStays profile={SPENDER} />);
    const first = screen.getByTestId(`stay-${HOTEL_STAYS[0].id}`);
    const heart = within(first).getByTestId("save-stay");
    expect(heart).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(heart);
    expect(heart).toHaveAttribute("aria-pressed", "true");
    expect(JSON.parse(localStorage.getItem(SAVED_STAYS_KEY))).toEqual([HOTEL_STAYS[0].id]);
    unmount();
    render(<HotelStays profile={SPENDER} />);
    expect(within(screen.getByTestId(`stay-${HOTEL_STAYS[0].id}`)).getByTestId("save-stay")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(screen.getByTestId(`stay-${HOTEL_STAYS[0].id}`)).getByTestId("save-stay"));
    expect(JSON.parse(localStorage.getItem(SAVED_STAYS_KEY))).toEqual([]);
  });
  it("filters, nights 1–14, prices and a custom amount; results are stayCalc's", () => {
    render(<HotelStays profile={SPENDER} />);
    fireEvent.click(screen.getByRole("button", { name: "City" }));
    expect(screen.getByRole("button", { name: "City" })).toHaveAttribute("aria-pressed", "true");
    expect(within(screen.getByRole("list", { name: "Stays" })).getAllByRole("listitem")).toHaveLength(HOTEL_STAYS.filter((s) => s.style === "city").length);
    const fewer = screen.getByRole("button", { name: "One night fewer" });
    for (let i = 0; i < 5; i++) fireEvent.click(fewer);
    expect(screen.getByTestId("stay-nights")).toHaveTextContent("1 night");
    expect(fewer).toBeDisabled();
    const more = screen.getByRole("button", { name: "One night more" });
    for (let i = 0; i < 20; i++) fireEvent.click(more);
    expect(screen.getByTestId("stay-nights")).toHaveTextContent("14 nights");
    expect(more).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "$500" }));
    expect(screen.getByRole("button", { name: "$500" })).toHaveAttribute("aria-pressed", "true");
    let r = stayCalc({ nights: 14, nightly: 500, profile: SPENDER });
    expect(screen.getByTestId("stay-total")).toHaveTextContent("$7,000");
    expect(screen.getByTestId("stay-market")).toHaveTextContent(`${cardDisplayName(BY_ID[r.market.cardId])}`);
    expect(screen.getByTestId("stay-market")).toHaveTextContent(`${money(r.market.back)} back`);
    expect(screen.getByTestId("stay-owned")).toHaveTextContent(`${money(r.owned.back)} back`);
    expect(screen.getByTestId("stay-diff")).toHaveTextContent(money(r.diff));
    fireEvent.change(screen.getByLabelText("Your own price a night, in dollars"), { target: { value: "275" } });
    expect(screen.getByRole("button", { name: "$500" })).toHaveAttribute("aria-pressed", "false");
    r = stayCalc({ nights: 14, nightly: 275, profile: SPENDER });
    expect(screen.getByTestId("stay-total")).toHaveTextContent("$3,850");
    expect(screen.getByTestId("stay-diff")).toHaveTextContent(money(r.diff));
    expect(screen.getByText("Rates for booking direct with the hotel.")).toBeInTheDocument();
  });
  it("stays are labelled by style only; every photo has a 600/1200 srcset and alt text", () => {
    const { container } = render(<HotelStays profile={normalizeProfile({})} />);
    for (const img of container.querySelectorAll(".ch-stays img")) {
      expect(img.getAttribute("srcset")).toMatch(/-600\.webp 600w, .+-1200\.webp 1200w$/);
      expect(img.getAttribute("alt")).toMatch(/\w/);
    }
    expect(screen.getAllByText(/^(Beach|Resort|City) stay$/).length).toBeGreaterThanOrEqual(HOTEL_STAYS.length);
    expect(screen.getByTestId("stay-owned")).toHaveTextContent("You don't hold a card yet");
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
