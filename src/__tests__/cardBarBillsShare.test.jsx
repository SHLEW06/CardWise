// @vitest-environment jsdom
/* 2026-11-29: the person's bar for a card ("How many cards are you willing
   to manage?"), utility card fees, private share links, five tabs. */
import React from "react";
import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup, within, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import Home from "../components/v6/Home.jsx";
import Profile from "../components/v6/Profile.jsx";
import Survey from "../components/v5/survey/Survey.jsx";
import { barOutcomes, outcomesText } from "../components/v7/CardBar.jsx";
import { buildPlan } from "../engine/v5/plan.js";
import { walletValue, baseline, optimalWallet } from "../engine/v5/methodology.js";
import { cardFeePct, UTILITY_CARD_FEE_PCT, buckets } from "../engine/v5/value.js";
import { applicationHurdle, barWords } from "../engine/v5/apply.js";
import { normalizeProfile, NEW_CARD_THRESHOLDS, DEFAULT_NEW_CARD_THRESHOLD } from "../engine/profileDefaults.js";
import { shareHash, profileFromShareHash, isOwnShareHash } from "../state/shareLink.js";
import { loadV5Profile, saveV5Profile } from "../state/v5Profile.js";
import { assumptionsFor } from "../engine/v5/assumptions.js";
import { BY_ID, CARDS } from "../data/cards/index.js";

afterEach(cleanup);
beforeEach(() => localStorage.clear());

const SPENDER = { wants: "cash", cardsHeld: ["citi-double-cash"], spendYear: { groceries: 9000, dining: 4800, gas: 2400, other: 12000, phone: 3000, online: 3000 }, paymentBehavior: "always", credit: { score: 760, newCards24mo: 1 } };

describe("the bar for a card", () => {
  it("$0 / $25 / $75; a skipped answer (or anything else) is $25", () => {
    expect(NEW_CARD_THRESHOLDS.map((o) => [o.name, o.value])).toEqual([["As many as pay off", 0], ["A few", 25], ["Keep it simple", 75]]);
    /* "Keep it simple" doesn't cap the count: each option is labelled with its bar */
    expect(NEW_CARD_THRESHOLDS.map((o) => o.label)).toEqual(["As many as pay off ($0 bar)", "A few ($25 bar)", "Keep it simple ($75 bar)"]);
    expect(normalizeProfile({}).newCardThreshold).toBe(25);
    expect(DEFAULT_NEW_CARD_THRESHOLD).toBe(25);
    expect(normalizeProfile({ newCardThreshold: 75 }).newCardThreshold).toBe(75);
    expect(normalizeProfile({}).assumedFields).toContain("newCardThreshold");
  });
  it("a higher bar never adds cards, and every new card in the plan clears it", () => {
    const n = [0, 25, 75].map((t) => {
      const p = buildPlan({ ...SPENDER, newCardThreshold: t }, { followUps: false });
      for (const id of p.wallet.filter((x) => !p.profile.cardsHeld.includes(x))) {
        const gain = p.best.value.N - walletValue(p.wallet.filter((x) => x !== id), p.profile).N;
        expect(gain, `${t} ${id}`).toBeGreaterThanOrEqual(applicationHurdle(BY_ID[id], p.profile, p.wallet).total - 1);
      }
      return p.wallet.length;
    });
    expect(n[0]).toBeGreaterThanOrEqual(n[1]);
    expect(n[1]).toBeGreaterThanOrEqual(n[2]);
    expect(n[0]).toBeGreaterThan(n[2]);
  });
  it("in plain words", () => {
    expect(barWords(normalizeProfile({}))).toBe("you said a card has to add more than $25 a year to be worth managing");
    expect(barWords(normalizeProfile({ newCardThreshold: 0 }))).toBe("you said you'll take any card that pays off");
  });
  it("what each option earns: 'Simpler: 2 cards, $… · A few: … · Max: …'", () => {
    const rows = barOutcomes(SPENDER);
    expect(rows.map((r) => r.short)).toEqual(["Simpler", "A few", "Max"]);
    for (const r of rows) expect(r.net).toBe(buildPlan({ ...SPENDER, newCardThreshold: r.value }, { followUps: false }).best.value.net);
    expect(outcomesText(rows)).toMatch(/^Simpler: \d+ cards?, \$[\d,]+ · A few: \d+ cards?, \$[\d,]+ · Max: \d+ cards?, \$[\d,]+$/);
  });
});

describe("Home: the next move right after the hero", () => {
  it("one gain number, the bar in words, the plan in order, the setting", async () => {
    const profile = normalizeProfile(SPENDER);
    const plan = buildPlan(profile);
    expect(plan.timeline.length).toBeGreaterThan(1);
    let saved = null;
    const { container } = render(<Home profile={profile} onProfileChange={(p) => { saved = p; }} />);
    const move = screen.getByTestId("next-move");
    /* Champagne: row 1 is the hero (and the card stack); the next move opens row 2 */
    const h1 = container.querySelector("h1");
    expect(h1.compareDocumentPosition(move) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelector(".ch-row-mid").firstElementChild).toBe(move);
    expect(container.querySelector(".ch-row-hero").nextElementSibling.contains(move)).toBe(true);
    expect(within(move).getAllByTestId("next-move-gain")).toHaveLength(1);
    /* 2026-11-30: the bar, the plan in order and the setting sit in "See the math" */
    expect(within(move).queryByTestId("next-move-steps")).toBeNull();
    fireEvent.click(within(move).getByRole("button", { name: /See the math/ }));
    expect(within(move).getByTestId("next-move-gain")).toHaveTextContent(`+$${plan.nextMove.impact.toLocaleString("en-US")} a year`);
    expect(within(move).getByTestId("next-move-bar")).toHaveTextContent("You said a card has to add more than $25 a year to be worth managing, and this card clears it.");
    expect(move).not.toHaveTextContent(/application cost/);
    const steps = within(move).getByTestId("next-move-steps");
    expect(steps).toHaveTextContent(/Card 1 · Now:/);
    expect(steps).toHaveTextContent(/Card 2 · In 6 months:/);
    /* the setting, with what each option earns once it's worked out */
    expect(await within(move).findByTestId("home-card-bar-outcomes")).toHaveTextContent(/^Simpler: .* · A few: .* · Max: .* a year after fees\.$/);
    fireEvent.click(within(move).getByRole("radio", { name: /Keep it simple/ }));
    expect(saved.newCardThreshold).toBe(75);
    expect(saved.assumedFields || []).not.toContain("newCardThreshold");
  });
});

describe("survey: Cards to manage", () => {
  it("asks the question and saves the answer", () => {
    render(<Survey initialStepId="manage" editOnly onDone={() => {}} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("How many cards are you willing to manage?");
    fireEvent.click(screen.getByRole("radio", { name: /Keep it simple/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(loadV5Profile().newCardThreshold).toBe(75);
  });
});

describe("utility card fees", () => {
  it("2.5% on utilities for every card unless the switch is on; phone plans pay none", () => {
    expect(UTILITY_CARD_FEE_PCT).toBe(2.5);
    expect(cardFeePct("utilities", normalizeProfile({}))).toBe(2.5);
    expect(cardFeePct("utilities", normalizeProfile({ utilityNoCardFee: true }))).toBe(0);
    expect(cardFeePct("phone", normalizeProfile({}))).toBe(0);
  });
  it("no card is routed utilities at a loss: every lane there nets more than 0, else the bank pays", () => {
    const p = normalizeProfile({ spendYear: { phone: 3000 } });
    for (const c of CARDS.filter((x) => x.availabilityStatus === "openToNewApplicants").slice(0, 80)) {
      const rows = walletValue([c.id], p).earning.byBucket.utilities || [];
      for (const r of rows) expect(r.pct, c.id).toBeGreaterThan(0);
    }
    /* a 2% card on a $3,000 utility bill: paid by bank, $0 earned */
    expect(walletValue(["citi-double-cash"], p).earning.byBucket.utilities).toBeUndefined();
    /* Cash+ at 5% (utilities pick) earns 5% − 2.5% */
    const cashPlus = walletValue(["usb-cash-plus"], p).earning.byBucket.utilities?.[0];
    expect(cashPlus.pct).toBeCloseTo(2.5, 6);
    expect(walletValue(["usb-cash-plus"], { ...p, utilityNoCardFee: true }).earning.byBucket.utilities[0].pct).toBeCloseTo(5, 6);
  });
  it("the 2% baseline pays by bank too", () => {
    const p = normalizeProfile({ spendYear: { phone: 3000, other: 10000 } });
    expect(buckets(p).utilities).toBe(3000);
    expect(baseline(p)).toBe(200);
    expect(baseline({ ...p, utilityNoCardFee: true })).toBe(260);
  });
  it("is listed in 'We assumed…' while it applies", () => {
    expect(assumptionsFor(normalizeProfile({ spendYear: { phone: 1200 } })).map((a) => a.key)).toContain("utilityNoCardFee");
    expect(assumptionsFor(normalizeProfile({ spendYear: { phone: 1200 }, utilityNoCardFee: true })).map((a) => a.key)).not.toContain("utilityNoCardFee");
    expect(assumptionsFor(normalizeProfile({ spendYear: { phone: 1200 }, phonePlanShare: 1 })).map((a) => a.key)).not.toContain("utilityNoCardFee");
  });
  it("Profile switch: My utility doesn't charge a card fee", () => {
    saveV5Profile({ cardsHeld: ["csp"] });
    render(<Profile />);
    const sw = within(screen.getByTestId("utility-fee-switch")).getByRole("switch");
    expect(sw).not.toBeChecked();
    fireEvent.click(sw);
    expect(loadV5Profile().utilityNoCardFee).toBe(true);
  });
});

describe("share links leave out private credit answers", () => {
  const PRIVATE = { ...SPENDER, paymentBehavior: "sometimes", averageBalance: 2417, apr: 0.2499, credit: { score: 812, newCards24mo: 2 } };
  it("no score, balance, APR or payment behavior in the link", () => {
    const hash = shareHash(PRIVATE);
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(hash.slice(3)), (c) => c.charCodeAt(0))));
    expect(raw.p.paymentBehavior).toBeUndefined();
    expect(raw.p.averageBalance).toBeUndefined();
    expect(raw.p.apr).toBeUndefined();
    expect(raw.p.credit?.score).toBeUndefined();
    expect(raw.p.credit?.noHistory).toBeUndefined();
    expect(JSON.stringify(raw)).not.toMatch(/812|2417|0\.2499/);
    const back = profileFromShareHash(hash);
    expect(back.credit.score).toBeNull();
    expect(back.paymentBehavior).toBeNull();
    expect(back.credit.newCards24mo).toBe(2);
    expect(back.cardsHeld).toEqual(["citi-double-cash"]);
    expect(assumptionsFor(back).map((a) => a.key)).toEqual(expect.arrayContaining(["credit.score", "paymentBehavior"]));
  });
  it("your own link is recognised (a reload keeps your private answers)", () => {
    const p = normalizeProfile(PRIVATE);
    expect(isOwnShareHash(shareHash(p), p)).toBe(true);
    expect(isOwnShareHash(shareHash({ ...PRIVATE, cardsHeld: [] }), p)).toBe(false);
  });
});
