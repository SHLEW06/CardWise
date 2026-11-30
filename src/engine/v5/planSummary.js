/* The part of a plan the "Try another spend" slider shows, as plain data
   (it crosses the worker boundary by structured clone). Same engine call as
   Home, without follow-ups. */
import { buildPlan } from "./plan.js";

export function planSummary(profile) {
  const p = buildPlan(profile, { followUps: false, summaryOnly: true });
  const m = p.nextMove;
  return {
    net: p.current.net,
    bestNet: p.best.value.net,
    score: p.score,
    wallet: [...p.wallet],
    nextMove: m ? { kind: m.kind, cardId: m.cardId || null, title: m.title, impact: m.impact || 0 } : null,
  };
}
