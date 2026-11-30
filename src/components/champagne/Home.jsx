/* ============================================================================
   Home — Champagne (2026-11-29). Every number comes from the engine
   (buildPlan and the builders in engine/v5/homeModel.js).
     Row 1  what your cards pay you (net), "X% of your best wallet" with a 3px
            bar, Yearly / Monthly | your cards as a stack
     Row 2  your next move | best card for each category
     Row 3  Hotels (shared with the Hotels tab)
     Then   what we assumed, the most your spending could earn, offers to
            add and cards near you.
   Phone: one column in that order.
   ========================================================================== */
import React, { useMemo } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import CardStack from "./CardStack.jsx";
import NextMovePanel from "./NextMovePanel.jsx";
import CategoryList from "./CategoryList.jsx";
import HotelStays from "./HotelStays.jsx";
import { usePeriod, PeriodToggle } from "./period.jsx";
import PlanAdvice from "../v6/PlanAdvice.jsx";
import { useNearYou } from "./useNearYou.js";
import { buildPlan } from "../../engine/v5/plan.js";
import { multiplierCeiling } from "../../engine/v5/ceiling.js";
import { normalizeProfile } from "../../engine/profileDefaults.js";
import { formatAmount, money, PERIODS, CATEGORY_LABEL } from "../../engine/v5/homeModel.js";
import { formatPctBack } from "../../engine/v5/valuation.js";
import { describeOffer, isLive, offerValueFor } from "../../engine/offers/offerModel.js";
import { BY_ID } from "../../data/cards/index.js";
import { cardDisplayName } from "../../data/cardNames.js";

function Hero({ plan, held, period, setPeriod, onSetup, onFullSurvey }) {
  const per = PERIODS[period].per;
  const net = held ? plan.current.net : plan.best.value.net;
  const parts = held && plan.current ? { E: plan.current.net + plan.current.F - plan.current.U, U: plan.current.U, F: plan.current.F } : null;
  const lead = !held ? "The wallet we'd recommend would pay you" : net < 0 ? "Your cards cost you" : "Your cards pay you";
  return (
    <div className="ch-hero">
      <h1 className="ch-hero-title">
        <span className="ch-hero-lead">{lead}</span>{" "}
        <span className="ch-hero-amount" data-testid="hero-amount">{formatAmount(Math.abs(net), period)}</span>{" "}
        <span className="ch-hero-per">{per}, after fees</span>
      </h1>
      <PeriodToggle period={period} onChange={setPeriod} />
      {held && plan.score != null && (
        <div className="ch-progress">
          <p className="ch-progress-text" data-testid="best-share"><span className="num">{plan.score}%</span> of your best wallet</p>
          <div className="ch-bar" role="progressbar" aria-label="Share of your best wallet" aria-valuemin={0} aria-valuemax={100} aria-valuenow={plan.score}>
            <span style={{ transform: `scaleX(${plan.score / 100})` }} />
          </div>
          <p className="ch-faint" data-testid="home-best">Best wallet for you: <span className="num">{formatAmount(plan.best.value.net, period)}</span> {per}</p>
        </div>
      )}
      {parts && (
        <p className="ch-faint" data-testid="home-net-parts">
          <span className="num">{formatAmount(parts.E, period)}</span> in rewards + <span className="num">{formatAmount(parts.U, period)}</span> in benefits − <span className="num">{formatAmount(parts.F, period)}</span> in fees {per}.
        </p>
      )}
      {!held && <button type="button" className="ch-btn ch-btn-primary" onClick={() => onSetup?.()}>Add the cards you carry <ArrowRight size={18} aria-hidden="true" /></button>}
      {held && onFullSurvey && (
        <div className="ch-full-survey" data-testid="home-full-survey">
          <button type="button" className="ch-btn" onClick={onFullSurvey}>Take the full survey <ArrowRight size={16} aria-hidden="true" /></button>
          <p className="ch-faint">11 steps, about 6 minutes, starting from your answers. Watch your wallet change as you go.</p>
        </div>
      )}
    </div>
  );
}

function Ceiling({ profile, rewards, period }) {
  const ceiling = useMemo(() => { try { return multiplierCeiling(profile); } catch { return null; } }, [profile]);
  if (!(ceiling?.total > 0)) return null;
  const per = PERIODS[period].per;
  return (
    <details className="ch-panel" data-testid="home-ceiling">
      <summary className="ch-text">Most your spending could earn in rewards: <span className="num">{formatAmount(ceiling.total, period)}</span> {per}{rewards != null ? <>. Your cards earn <span className="num">{formatAmount(rewards, period)}</span> of it ({Math.min(100, Math.round((100 * rewards) / ceiling.total))}%).</> : "."}</summary>
      <p className="ch-faint" data-testid="home-ceiling-note">That's if you held every card you're eligible for, each category on its best card. Fees, benefits and sign-up bonuses are left out, so it's a reference line, not a target.</p>
      <ul className="ch-steps" data-testid="home-ceiling-list">
        {ceiling.rows.filter((r) => r.split?.length).map((r) => (
          <li key={r.bucket}>{CATEGORY_LABEL[r.bucket] || r.bucket}: {r.split.map((x, i) => `${i ? "then " : ""}${cardDisplayName(BY_ID[x.cardId])} at ${x.pct}%${r.split.length > 1 ? ` on ${i ? "the next" : "the first"} ${money(x.dollars)}` : ""}`).join(", ")}</li>
        ))}
        {ceiling.biltExtra > 0 && <li data-testid="home-ceiling-bilt">Bilt Cash and rent points: up to {money(ceiling.biltExtra)} a year</li>}
      </ul>
    </details>
  );
}

export default function ChampagneHome({ profile: raw, offers = [], onOpenCard, onGo, onSetup, onFullSurvey, onProfileChange }) {
  const profile = useMemo(() => normalizeProfile(raw), [raw]);
  const plan = useMemo(() => buildPlan(raw), [raw]);
  const [period, setPeriod] = usePeriod();
  const held = profile.cardsHeld.map((id) => BY_ID[id]).filter(Boolean);
  const bestCards = (plan.best?.wallet || []).map((id) => BY_ID[id]).filter(Boolean);
  const stackCards = held.length ? held : bestCards;
  const near = useNearYou(profile, offers);
  const top = useMemo(() => offers.filter((o) => isLive(o) && o.status === "available" && profile.cardsHeld.includes(o.cardId))
    .map((o) => ({ o, v: offerValueFor(o, o.minSpend || 50).potential || o.reward || 0 })).sort((a, b) => b.v - a.v).slice(0, 3), [offers, profile]);
  const rewards = held.length && plan.current ? plan.current.net + plan.current.F - plan.current.U : null;

  return (
    <section className="ch-home" data-testid="champagne-home">
      <div className="ch-container">
        <div className="ch-row ch-row-hero">
          <Hero plan={plan} held={held.length > 0} period={period} setPeriod={setPeriod} onSetup={onSetup} onFullSurvey={onFullSurvey} />
          <CardStack cards={stackCards} caption={held.length ? `Your ${held.length === 1 ? "card" : `${held.length} cards`}` : "The wallet we'd recommend"} onOpenCard={onOpenCard} />
        </div>
        <div className="ch-row ch-row-mid">
          <NextMovePanel plan={plan} rawProfile={raw} period={period} onOpenCard={onOpenCard} onProfileChange={onProfileChange} />
          <CategoryList plan={plan} period={period} />
        </div>
        <div className="ch-row ch-row-hotels">
          <HotelStays profile={raw} />
        </div>
        <div className="ch-more">
          <div className="ch-panel"><PlanAdvice plan={plan} onEdit={onSetup} hideFirstAction /></div>
          <Ceiling profile={profile} rewards={rewards} period={period} />
          {top.length > 0 && (
            <section className="ch-panel" aria-label="Offers to add">
              <div className="ch-hotels-head"><h2 className="ch-label">Offers to add</h2><button type="button" className="ch-link" onClick={() => onGo?.("offers")}>All offers</button></div>
              <ul className="ch-steps">
                {top.map(({ o }) => <li key={o.id}>{o.merchant}: {describeOffer(o)} · {cardDisplayName(BY_ID[o.cardId])}</li>)}
              </ul>
            </section>
          )}
          {near.length > 0 && (
            <section className="ch-panel" aria-label="Near you">
              <p className="ch-label"><MapPin size={14} aria-hidden="true" /> Near you</p>
              <ul className="ch-steps">
                {near.map((n) => <li key={n.store.key}>{n.store.name}{n.best ? `: ${cardDisplayName(BY_ID[n.best.cardId])} · ${formatPctBack(n.best.pct)}` : ""}{n.offer ? ` · ${n.offer}` : ""}</li>)}
              </ul>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
