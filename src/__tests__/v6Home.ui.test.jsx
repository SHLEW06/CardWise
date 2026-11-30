// @vitest-environment jsdom
/* Home (v6 §24, Part L; Champagne design 2026-11-29). */
import React from "react";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import Home, { nextMove } from "../components/v6/Home.jsx";
import { normalizeOffer } from "../engine/offers/offerModel.js";

afterEach(cleanup);
beforeEach(() => { window.scrollTo = () => {}; });

const P = { cardsHeld: ["amex-plat", "citi-double-cash"], feeBudget: 300, travel: { trips: 0 } };

describe("Home", () => {
  it("hero: $X a year in words, the share of the best wallet, best wallet, their cards", () => {
    const { container } = render(<Home profile={P} offers={[]} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/^Your cards cost you \$[\d,]+ a year, after fees$/);   // this wallet nets below $0
    expect(screen.getByRole("progressbar", { name: "Share of your best wallet" })).toBeInTheDocument();
    expect(screen.getByTestId("home-best")).toHaveTextContent(/^Best wallet for you: −?\$[\d,]+ a year$/);   // signed (the old Home dropped the minus)
    expect(screen.queryByText(/fee budget/i)).toBeNull();
    expect(container.querySelectorAll("[data-testid='card-stack'] button")).toHaveLength(2);   // the person's own cards, front and back
  });
  it("one next move with its $ impact (a non-traveler with a Platinum: switch or cancel it)", () => {
    const m = nextMove(P);
    expect(m.kind).toMatch(/downgrade|cancel/);
    expect(m.impact).toBeGreaterThan(0);
    render(<Home profile={P} offers={[]} />);
    expect(screen.getByText("Your next move")).toBeInTheDocument();
    expect(screen.getByTestId("next-move-gain")).toHaveTextContent(/^\+\$[\d,]+ a year$/);
  });
  it("top offers to add, with a link to all offers (Wallet Lab and Explore are in the tabs)", () => {
    const onGo = vi.fn();
    const offers = [normalizeOffer({ id: "o", cardId: "amex-plat", source: "amex", merchant: "Nike", rawText: "Spend $100 or more, get $20 back", status: "available", expires: "2099-01-01" })];
    render(<Home profile={P} offers={offers} onGo={onGo} />);
    expect(screen.getByRole("region", { name: "Offers to add" })).toHaveTextContent("Nike: Spend $100, get $20");
    fireEvent.click(screen.getByRole("button", { name: "All offers" }));
    expect(onGo.mock.calls.map((c) => c[0])).toEqual(["offers"]);
  });
  it("never asks for location (the near-you strip only appears if permission was already granted)", () => {
    const get = vi.fn();
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: { getCurrentPosition: get } });
    Object.defineProperty(navigator, "permissions", { configurable: true, value: { query: async () => ({ state: "prompt" }) } });
    render(<Home profile={P} offers={[]} />);
    expect(get).not.toHaveBeenCalled();
  });
  it("no cards yet: one call to action", () => {
    const onSetup = vi.fn();
    render(<Home profile={{}} onSetup={onSetup} />);
    fireEvent.click(screen.getByRole("button", { name: /Add the cards you carry/ }));
    expect(onSetup).toHaveBeenCalled();
  });
});
