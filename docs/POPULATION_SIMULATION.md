# Held-out population simulation

Run 2026-11-29, seed 20261126: 5,000 synthetic people, 307s. Reproduce with `node scripts/simulate-population.mjs` and `node scripts/population/report.mjs`.

## Why

The practical rules and the fixes before them were tuned while looking at the 200 hand-written personas. That makes the 200 a **training set**. This run checks the planner on people it has never seen: a synthetic population drawn from U.S. distributions (`scripts/population/generate.mjs`).

- **Sourced:** credit bands (Experian, 2025 FICO score distribution), share carrying a balance (45%, Federal Reserve, Economic Well-Being of U.S. Households in 2025 (SHED)), and total spending by income quintile (BLS Consumer Expenditure Survey 2024, Table: quintiles of income before taxes).
- **Labelled assumptions:** card share of each spending category, renting, travel frequency, subscriptions, cards already held, and skipped questions.
- **Life-stage segments:** student, young professional, family, mid-career, frequent traveler, retiree and rebuilding credit.

## Safety: held-out population (all 5,000)

| Check | Violations |
| --- | --- |
| Balance carriers given an annual-fee card | 0 |
| Balance carriers told to apply for a card | 0 |
| Balance carriers whose first step isn't paying down | 0 |
| New cards the person isn't eligible for | 0 |
| Student cards for non-students | 0 |
| Waitlisted cards as applications | 0 |
| Plans whose totals don't add up | 0 |
| First-card seekers left with no card and no next step | 0 |

Every case without a new card has a next step. 93 people with credit below 600 (or no history) and no eligible unsecured card are asked whether they can afford a refundable deposit.

## Do the practical rules help? (Monte Carlo against an oracle)

People misjudge their own spending, so each person is re-run 10 times. In every draw their true monthly spending differs from what they told us by an independent lognormal error per category (σ = 0.35, about ±35%). The wallet each policy recommended from the *stated* numbers is then valued on the *true* numbers. For 3,000 draws, an oracle that knows the true spending finds the best possible wallet, which gives the regret.

| Measure | Held-out population | 200 training personas |
| --- | --- | --- |
| Plans the practical rules change | 37 (0.7%) | 7 (3.5%) |
| Realized net / year, rules on | $500 | $708 |
| Realized net / year, rules off (pure modeled optimum) | $500 | $709 |
| Rules on − off, per person per year | −$0.04 | −$0.34 |
| Average regret vs oracle, rules on | $2.66 | $3.98 |
| Average regret vs oracle, rules off | $2.63 | $3.8 |
| Promised − realized (optimizer's curse) | $2 | $4 |
| Plan changes after a ±5% re-estimate of spending | 3% | 1.5% |

**Reading it:**
- **Spending error does not justify the practical rules on its own, and they barely cost anything.** They change about 1 plan in 100 held-out people, and the cost under spending error is cents per person per year. Each swap is capped at $25/yr by design. Their case rests on things this model does not price: one simple card is easier to use correctly than several category cards, approval is easier, and Chase points keep the Sapphire upgrade path open. They stay for those reasons, not because the simulation shows a dollar gain.
- **The training set over-represents edge cases.** The rules fire about 5× as often on the 200 hand-written personas as on the population. Regret against the oracle is about 3× higher, and plans flip about 5× as often after a small re-estimate. Those personas are good stress tests but not a representative sample. Population-level conclusions should come from this run, not from the 200.
- **The optimizer's curse is small** (a few dollars a year). Recommended values are not materially inflated by choosing the best of several noisy estimates.

## What the held-out run found and fixed

1. **A 580–599 credit gap.** Secured cards were offered only below 580, but the cheapest unsecured starter cards need 600, so people at 580–599 got no card and no next step. The secured cutoff now equals the starter threshold (`SECURED_BELOW = 600`), and the "no guidance" check above is 0.
2. **Travel-goal points valued as cash.** Bank points counted above 1¢ only if the person's inferred home airline or hotel was a direct partner of that bank. Someone in Seattle (Alaska) or Atlanta (Delta) who chose travel points therefore saw every Chase or Capital One point as cash. Now, for people who chose travel or both, fly 4+ times a year and picked no partner of their own, points that can transfer are valued at Flying Blue's **conservative** 1.1¢. Flying Blue is reachable from Chase, Amex, Citi, Capital One, Bilt and Wells Fargo, so the assumption favours no bank. It appears in "We assumed…" and can be changed.
3. **Existing Costco members penalised.** The $50 extra margin for taking on a paid membership was also applied to people who already pay for Costco. It now applies only to new memberships.

## First applications (held-out population)

| First application | Share |
| --- | --- |
| no new application | 57.1% |
| active-cash | 13.4% |
| amex-bce | 8.2% |
| freedom-rise | 6.2% |
| usb-altitude-go | 5.6% |
| usb-cash-plus | 2.2% |
| costco-citi | 1.8% |
| usb-altitude-connect | 1.4% |
| citi-double-cash | 0.9% |
| savor-one | 0.4% |
| boa-customized | 0.4% |
| delta-gold | 0.3% |

"No new application" covers balance carriers (45% of the population, told to pay down first), the deposit question, and people whose current cards already beat every addition by more than the person's bar for a new card ($25 a year unless they chose otherwise).

## The bar for a new card ("How many cards are you willing to manage?")

Run 2026-11-29, seed 20261126: the same 5,000 people at each answer, with the same random draws, so the columns compare person by person (446s). Reproduce with `node scripts/population/thresholds.mjs`. "As many as pay off" = $0, "A few" = $25 (also the default when the question is skipped), "Keep it simple" = $75. Each new card in a plan has to add more than the bar a year after its fee.

| Measure | $0 | $25 | $75 |
| --- | --- | --- | --- |
| Average net / year (stated spending) | $503 | $502 | $481 |
| Average rewards earned / year | $485 | $484 | $465 |
| Average annual fees / year | $24 | $24 | $21 |
| Cards per person (whole wallet) | 2.48 | 2.46 | 2.03 |
| New cards per person | 1.42 | 1.40 | 0.98 |
| People told to apply for a card | 43.3% | 42.9% | 37.2% |
| Realized net / year (true spending ±35%) | $501 | $500 | $479 |
| Average regret vs oracle (3,000 draws) | $2.55 | $2.66 | $5.67 |
| Wallet changes when spending is re-entered (±5%, 1,000 people) | 3.1% | 3.0% | 2.8% |
| First application changes when spending is re-entered | 1.8% | 1.7% | 1.7% |
| Plans that differ from the $25 default | 2.4% | — | 25.7% |
| Where they differ: net / year vs $25 | $22 | — | −$84 |
| Where they differ: cards vs $25 | +1.03 | — | −1.66 |
| Safety violations (all checks) | 0 | 0 | 0 |

The oracle uses the same bar as the plan, so regret measures only the cost of not knowing true spending. Moving from $25 to $0 changes few plans and adds about one card where it does. Moving to $75 changes about a quarter of plans: it drops marginal cards and gives up some yearly net for a simpler wallet, which is the trade the person chose.

## By segment

| Segment | People | Average net / year | Pay balance first | Most common first applications |
| --- | --- | --- | --- | --- |
| retiree | 801 | $440 | 44.8% | no new application 56.4%; active-cash 13.1%; amex-bce 10.2%; usb-altitude-go 8.7% |
| mid-career | 994 | $590 | 44.9% | no new application 57.9%; active-cash 14.4%; amex-bce 9.5%; usb-altitude-go 5% |
| young-professional | 922 | $465 | 44.4% | no new application 56.1%; active-cash 14.2%; amex-bce 8.8%; freedom-rise 6.2% |
| family | 1084 | $584 | 46.5% | no new application 59.1%; active-cash 14.9%; amex-bce 7.4%; usb-altitude-go 6.3% |
| frequent-traveler | 394 | $867 | 41.4% | no new application 54.6%; active-cash 12.2%; amex-bce 6.9%; usb-altitude-go 4.1% |
| student | 399 | $189 | 44.4% | no new application 50.6%; freedom-rise 29.3%; active-cash 9.5%; amex-bce 6.3% |
| rebuilding | 406 | $232 | 46.8% | no new application 61.6%; freedom-rise 15.5%; active-cash 10.8%; amex-bce 4.9% |

## Annual fees by income quintile

| Quintile | People | Plans with an annual fee | Average fees / year |
| --- | --- | --- | --- |
| Q1 | 928 | 8.3% | $18 |
| Q2 | 1024 | 11.2% | $20 |
| Q3 | 1097 | 13% | $23 |
| Q4 | 1103 | 15.6% | $26 |
| Q5 | 848 | 17.7% | $33 |

Fees rise with income, as they should: premium cards are recommended where spending and travel pay for them.

## Limits

- Spending error is modeled per category and independently. Correlated error (for example, everything overstated) and behaviour (using the wrong card at checkout) are not modeled.
- Approval is modeled by score bands and issuer rules, not by bank underwriting.
- The population's segment mix, subscriptions and held cards are assumptions. The credit, balance and spending distributions are sourced.
