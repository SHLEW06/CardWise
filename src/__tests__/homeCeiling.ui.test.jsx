// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import Home from "../components/v6/Home.jsx";

afterEach(cleanup);
beforeEach(() => { window.scrollTo = () => {}; });

const P = { cardsHeld: ["bcp", "amex-bce"], wants: "cash", groceryStore: "supermarket", spend: { groceries: 1200, dining: 300, other: 500 }, credit: { score: 780 } };

describe("Home ceiling", () => {
  it("shows the caveat as text, not a hover tooltip, so phones see it", () => {
    render(<Home profile={P} offers={[]} />);
    const box = screen.getByTestId("home-ceiling");
    expect(box.tagName).toBe("DETAILS");
    expect(box).not.toHaveAttribute("title");
    expect(screen.getByTestId("home-ceiling-note")).toHaveTextContent(/reference line/);
  });

  it("lists each category's best card, with the split when a cap is reached", () => {
    render(<Home profile={P} offers={[]} />);
    const list = screen.getByTestId("home-ceiling-list");
    expect(list).toHaveTextContent(/Groceries/);
    expect(list).toHaveTextContent(/then /);
  });

  it("never shows the wallet above 100% of the ceiling", () => {
    render(<Home profile={P} offers={[]} />);
    const m = screen.getByTestId("home-ceiling").querySelector("summary").textContent.match(/\((\d+)%\)/);
    expect(Number(m[1])).toBeLessThan(100);
  });
});
