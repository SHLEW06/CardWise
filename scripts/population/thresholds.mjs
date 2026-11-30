#!/usr/bin/env node
/* The held-out population at each "cards to manage" bar ($0 / $25 / $75).
     node scripts/population/thresholds.mjs [--n 5000] [--seed 20261126] [--draws 10] [--oracle 600] [--restate 1000]
   Same 5,000 people as scripts/simulate-population.mjs, and the same random
   draws at every bar, so the three columns compare person by person:
     · rewards: stated net a year, rewards earned (E), and realized net when
       true spending differs from what they told us (lognormal, σ = 0.35);
     · cards per person (whole wallet, and new cards);
     · regret against an oracle that knows the true spending and uses the
       same bar (net $ a year it leaves on the table);
     · wallet changes when spending is re-entered: the plan again from a
       ±5% re-estimate of the same spending (wallet / first application);
     · how many plans change from the $25 default, and the safety checks.
   Writes docs/population-thresholds-results.json. */
import { writeFileSync } from "node:fs";
import { buildPlan } from "../../src/engine/v5/plan.js";
import { optimizeWallet } from "../../src/engine/v5/optimizer.js";
import { walletValue, eligibility } from "../../src/engine/v5/methodology.js";
import { cardFee } from "../../src/engine/v5/value.js";
import { BY_ID, CARDS } from "../../src/data/cards/index.js";
import { normalizeProfile } from "../../src/engine/profileDefaults.js";
import { generatePopulation, rng, lognormal } from "./generate.mjs";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? Number(process.argv[i + 1]) : d; };
const N = arg("n", 5000), SEED = arg("seed", 20261126), DRAWS = arg("draws", 10), ORACLE = arg("oracle", 600), RESTATE = arg("restate", 1000), SIGMA = 0.35;
const BARS = [0, 25, 75];
const noisy = (raw, r, sigma) => ({ ...raw, spend: Object.fromEntries(Object.entries(raw.spend || {}).map(([k, v]) => [k, k === "rent" ? v : Math.round(v * lognormal(r, sigma))])) });
const mean = (xs) => (xs.length ? xs.reduce((t, x) => t + x, 0) / xs.length : 0);
const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : 0);
const r2 = (x) => Math.round(x * 100) / 100;
const key = (w) => [...w].sort().join(",");
const firstApp = (p) => p.timeline.find((t) => t.how === "apply")?.cardId || null;

const population = generatePopulation(N, SEED);
const t0 = Date.now();
const plans = {};   // bar → [plan] (by person index), for the paired comparison
const out = {};
for (const bar of BARS) {
  const r = rng(SEED ^ 0x9e3779b9);   // the same draws at every bar
  const m = { net: [], E: [], cards: [], adds: [], fees: [], realized: [], promised: [], regret: [], oracleDraws: 0,
    restated: 0, walletFlips: 0, firstFlips: 0, sizes: {}, firstApps: {}, applying: 0,
    safety: { carrierApplications: 0, carrierFeeCards: 0, ineligibleAdds: 0, math: 0 } };
  plans[bar] = [];
  population.forEach((per, i) => {
    const raw = { ...per.profile, newCardThreshold: bar };
    const p = normalizeProfile(raw);
    const plan = buildPlan(raw, { followUps: false });
    plans[bar].push(plan);
    const v = plan.best.value;
    const adds = plan.wallet.filter((id) => !p.cardsHeld.includes(id));
    m.net.push(v.net); m.E.push(v.E); m.cards.push(plan.wallet.length); m.adds.push(adds.length);
    m.fees.push(plan.wallet.reduce((t, id) => t + cardFee(BY_ID[id], p), 0));
    m.sizes[plan.wallet.length] = (m.sizes[plan.wallet.length] || 0) + 1;
    const f = firstApp(plan) || "no new application";
    m.firstApps[f] = (m.firstApps[f] || 0) + 1;
    if (firstApp(plan)) m.applying++;
    /* safety */
    const carries = ["sometimes", "usually"].includes(p.paymentBehavior);
    if (carries && plan.timeline.some((t) => t.how === "apply")) m.safety.carrierApplications++;
    if (carries && plan.wallet.some((id) => cardFee(BY_ID[id], p) > 0)) m.safety.carrierFeeCards++;
    for (const id of adds) {
      const viaHeld = plan.timeline.some((t) => t.cardId === id && ["upgrade", "downgrade"].includes(t.how)) || plan.heldAdvice.some((h) => h.to === id && ["downgrade", "upgrade"].includes(h.action));
      if (!eligibility(BY_ID[id], p).ok && !viaHeld) m.safety.ineligibleAdds++;
    }
    const w = walletValue(plan.wallet, p);
    if (Math.abs(w.net - (w.E + w.U - w.F)) > 1 || Math.abs(v.net - w.net) > 1) m.safety.math++;
    /* true spending differs from what they told us */
    m.promised.push(v.net);
    for (let d = 0; d < DRAWS; d++) {
      const truth = normalizeProfile(noisy(raw, r, SIGMA));
      const a = walletValue(plan.wallet, truth).net;
      m.realized.push(a);
      if (i < ORACLE && d < 5) {
        const best = walletValue(optimizeWallet(truth, CARDS, { practical: false }).wallet, truth).net;
        m.regret.push(Math.max(0, best - a)); m.oracleDraws++;
      }
    }
    /* spending re-entered: a ±5% re-estimate of the same person */
    if (i < RESTATE) {
      const again = buildPlan(noisy(raw, r, 0.05), { followUps: false });
      m.restated++;
      if (key(again.wallet) !== key(plan.wallet)) m.walletFlips++;
      if (firstApp(again) !== firstApp(plan)) m.firstFlips++;
    }
    if ((i + 1) % 1000 === 0) console.log(`bar $${bar}: ${i + 1}/${population.length} (${Math.round((Date.now() - t0) / 1000)}s)`);
  });
  out[bar] = {
    bar, n: population.length,
    avgNet: Math.round(mean(m.net)), avgRewards: Math.round(mean(m.E)), avgFees: Math.round(mean(m.fees)),
    cardsPerPerson: r2(mean(m.cards)), newCardsPerPerson: r2(mean(m.adds)), applying: pct(m.applying, population.length),
    walletSize: m.sizes,
    realizedNet: Math.round(mean(m.realized)), promisedNet: Math.round(mean(m.promised)), overstatement: Math.round(mean(m.promised) - mean(m.realized)),
    regret: r2(mean(m.regret)), oracleDraws: m.oracleDraws,
    restate: { n: m.restated, walletFlips: pct(m.walletFlips, m.restated), firstAppFlips: pct(m.firstFlips, m.restated) },
    topFirstApplications: Object.entries(m.firstApps).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([cardId, count]) => ({ cardId, pct: pct(count, population.length) })),
    safety: m.safety,
  };
}
/* paired: how many plans differ from the $25 default, and the yearly net they move */
for (const bar of BARS) {
  if (bar === 25) continue;
  let changed = 0, dNet = 0, dCards = 0;
  plans[bar].forEach((pl, i) => {
    const base = plans[25][i];
    if (key(pl.wallet) !== key(base.wallet)) { changed++; dNet += pl.best.value.net - base.best.value.net; dCards += pl.wallet.length - base.wallet.length; }
  });
  out[bar].vsDefault = { plansChanged: changed, pct: pct(changed, population.length), avgNetChangeWhereChanged: changed ? Math.round(dNet / changed) : 0, avgCardChangeWhereChanged: changed ? r2(dCards / changed) : 0 };
}
const result = { generatedAt: new Date().toISOString().slice(0, 10), seed: SEED, n: N, draws: DRAWS, sigma: SIGMA, seconds: Math.round((Date.now() - t0) / 1000), bars: BARS.map((b) => out[b]) };
writeFileSync(new URL("../../docs/population-thresholds-results.json", import.meta.url), JSON.stringify(result, null, 1) + "\n");
console.log(JSON.stringify(result.bars.map(({ walletSize, topFirstApplications, ...rest }) => rest), null, 1));
