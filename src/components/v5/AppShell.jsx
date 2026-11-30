import React from "react";
import { flushSync } from "react-dom";
import { Home, ShoppingBag, FlaskConical, BedDouble, Layers } from "lucide-react";
import { VALUATIONS_AS_OF } from "../../data/valuations.js";
import Backdrop from "../v6/Backdrop.jsx";

/* Navigation: five tabs, plus an avatar button (top right) that opens
   Profile. Offers live inside Checkout and Explore inside Wallet Lab, each as
   a switch at the top of the page (SUBVIEWS); their ids still work as routes
   so every "All offers" / "Explore" link lands in the right place. */
export const DESTINATIONS = [
  { id: "home", label: "Home", icon: Home, backdrop: "home" },
  { id: "checkout", label: "Checkout", icon: ShoppingBag, backdrop: "checkout" },
  { id: "lab", label: "Wallet Lab", icon: FlaskConical, backdrop: "lab" },
  { id: "hotels", label: "Luxury hotels", short: "Hotels", title: "Luxury hotels where premium cards add perks: The Edit (Chase Sapphire Reserve), Fine Hotels + Resorts and The Hotel Collection (Amex Platinum)", icon: BedDouble, backdrop: "explore" },
  { id: "strategies", label: "Strategies", icon: Layers, backdrop: "lab" },
];
/* Pages that sit inside a tab: { id: { parent, backdrop } }. */
export const SUBVIEWS = {
  offers: { parent: "checkout", backdrop: "offers" },
  explore: { parent: "lab", backdrop: "explore" },
};
/* The switch shown at the top of a tab with two pages. */
export const SUBTABS = {
  checkout: [{ id: "checkout", label: "Best card to pay with" }, { id: "offers", label: "Offers" }],
  lab: [{ id: "lab", label: "Simulate your wallet" }, { id: "explore", label: "Explore cards" }],
};
export const parentTab = (id) => SUBVIEWS[id]?.parent || id;

/** "Best card to pay with | Offers" — the page switch inside a tab. */
export function SubTabs({ current, onNavigate }) {
  const tabs = SUBTABS[parentTab(current)];
  if (!tabs) return null;
  return (
    <div className="subtabs-wrap">
      <div className="subtabs" role="tablist" aria-label="Pages in this tab">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" className="subtab" aria-selected={current === t.id}
            onClick={() => current !== t.id && withViewTransition(() => onNavigate(t.id))}>{t.label}</button>
        ))}
      </div>
    </div>
  );
}

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Same-document View Transition where supported (§18); otherwise just swap. */
export function withViewTransition(update) {
  if (typeof document !== "undefined" && document.startViewTransition && !reducedMotion()) {
    document.startViewTransition(() => flushSync(update));
  } else {
    update();
  }
}

function initialsOf(user) {
  const n = user?.displayName || user?.email || "";
  const parts = n.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return (parts[0]?.[0] || "").concat(parts[1]?.[0] || "").toUpperCase();
}

/* Props: current (tab id or "profile"), onNavigate(id), onLogo(), user,
          backdrop ({ slot, card, cards } — overrides the tab's default) */
export default function AppShell({ current, onNavigate, onLogo, user, backdrop, children }) {
  const go = (id) => {
    if (id === current) return;
    withViewTransition(() => onNavigate(id));
    if (typeof window !== "undefined") window.scrollTo?.({ top: 0 });
  };
  const active = parentTab(current);
  const dest = DESTINATIONS.find((d) => d.id === current);
  const bd = { slot: SUBVIEWS[current]?.backdrop || dest?.backdrop || "home", ...(backdrop || {}) };
  const initials = initialsOf(user);

  return (
    <div className="v5 champagne shell">
      <Backdrop slot={bd.slot} card={bd.card} cards={bd.cards} />
      <header className="shell-top">
        <div className="shell-bar">
          <button className="shell-wordmark" onClick={onLogo} aria-label="CardWise home">CardWise</button>
          <nav className="shell-nav" aria-label="Main">
            {DESTINATIONS.map((d) => (
              <button key={d.id} className="shell-link" title={d.title} aria-current={active === d.id ? "page" : undefined} onClick={() => go(d.id)}>
                {d.label}
              </button>
            ))}
          </nav>
          <button className="shell-avatar" aria-label="Profile" aria-current={current === "profile" ? "page" : undefined} onClick={() => go("profile")}>
            {initials || <span className="shell-avatar-dot" aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main className="shell-main" id="main">{children}</main>

      <footer className="shell-foot">
        <p>
          Card terms come from issuers' own sites (checked November 2026) and change often — check before you apply.
          Point values as of {VALUATIONS_AS_OF}. CardWise is not financial advice; pay your balance in full every month.
        </p>
        <p className="shell-credits">Photos: <a href="/images/CREDITS.md">Pexels</a></p>
      </footer>

      <nav className="shell-tabs" aria-label="Main">
        {DESTINATIONS.map((d) => {
          const Icon = d.icon;
          return (
            <button key={d.id} className="shell-tab" title={d.title} aria-label={d.short ? d.label : undefined} aria-current={active === d.id ? "page" : undefined} onClick={() => go(d.id)}>
              <Icon size={21} strokeWidth={active === d.id ? 2 : 1.5} aria-hidden="true" />
              <span>{d.short || d.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
