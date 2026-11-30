# CardWise value methodology (v6)

## Current rules — 2026-11-29

These supersede the matching lines below.

- **The person sets the bar for a card** (`profile.newCardThreshold`, `apply.js cardBar`). The survey's "Cards to manage" step asks *How many cards are you willing to manage?*, and Home shows the same choice as a setting:

  | Answer | Bar ($ a year, per card) |
  |---|---|
  | As many as pay off | 0 |
  | A few (also a skipped answer) | 25 |
  | Keep it simple | 75 |

  The bar replaces both the fixed **$75 application cost** ("hard inquiry + newer average account age") and the separate **$25 per card** (`MIN_GAIN`) the search used to charge. A card to apply for now has to add more than *bar + situational costs* (the $50 5/24 slot and the $250 loan-in-12–24-months costs are unchanged). Any other card in the set (held, upgrade) pays the bar alone. The search objective is `N(W) − Σ_apply hurdle(k) − bar × |W ∖ apply| − $50 × (2nd+ card of a program)`, and the branch-and-bound bound uses `bar (+ $250 with a loan soon)` as the smallest cost per added card, so it stays exact. A welcome bonus (when "count the bonus" is on) can offset the situational costs, never the person's own bar. **The default moves from $100 per new card ($25 + $75) to $25.** On Home, "Your next move" sits right under the headline with one gain number for the next card. It states the bar in plain words ("You said a card has to add more than $25 a year to be worth managing, and this card clears it"), lists the plan in order ("Card 1 Now · Card 2 In 6 months"), and shows what each choice would earn for this person (for example "Simpler: 2 cards, $546 · A few: 3 cards, $580 · Max: 3 cards, $597 a year after fees"). Every former "after the $75 application cost" line now reads "beyond your $25 bar for a new card". The 2026-11-29 population run at each bar is in [POPULATION_SIMULATION.md](POPULATION_SIMULATION.md).
- **Utility card fees.** Most electric, gas and water utilities that take cards do it through a third-party processor that charges the payer a convenience fee. Published fees range from flat per-payment amounts to a percentage of the bill: PG&E up to $1.35, Pinellas County Utilities $3.75, St. Charles IL $3.95 (all flat, through Paymentus), Newport Beach CA 2.85%, Long Lake MN 3.0%. A $3.75–$3.95 flat fee on a typical $150 bill is 2.5–2.6%. CardWise assumes **2.5% on the utilities bucket for every card** (`value.js UTILITY_CARD_FEE_PCT`; a modeling default, not one utility's rate). The bill can always be paid by bank transfer at 0%, so a lane's net rate on utilities is `rate × v − 2.5%`, and a lane that nets 0 or less is never used (the bill goes to the bank account). The 2% baseline card pays the same fee, so its utilities share is paid by bank too (`baseline` counts `max(0, 2% − 2.5%)` there). Phone plans (`phonePlanShare`) are not utilities and carry no fee. The Profile switch **"My utility doesn't charge a card fee"** (`profile.utilityNoCardFee`) removes the fee. While the fee applies and utilities spending is above $0, "We assumed…" says so. Sources (checked 2026-11-29): [PG&E via Experian](https://www.experian.com/blogs/ask-experian/can-you-pay-utilities-with-credit-card/), [Pinellas County Utilities](https://www.pinellascounty.org/utilities/PDF/convenience-fees.pdf), [City of St. Charles, IL](https://www.stcharlesil.gov/node/15896), [City of Newport Beach, CA](https://newportbeachca.gov/government/departments/finance/revenue-division/cashiering-payments/convenience-fee), [City of Long Lake, MN](https://www.longlakemn.gov/services/page/pay-utility-bill-online), [CreditCards.com on utility convenience fees](https://www.creditcards.com/education/utilities-payments-charge-credit-card-convenience-fees/).
- **Share links leave out private credit answers.** `#p=` links no longer carry the credit score (or "no credit history"), the carried balance, its APR, or payment behavior (`shareLink.js PRIVATE_FIELDS`). The person who opens a link sees those as unknown in "We assumed…". The address bar keeps the person's own link up to date, so reloading their own page opens their saved profile (`isOwnShareHash`), not the stripped copy.
- **Navigation: five tabs.** Home · Checkout · Wallet Lab · Luxury hotels (was "Edit/THC hotels") · Strategies. Offers is a page inside Checkout and Explore a page inside Wallet Lab, each reached by a switch at the top of the page.

## Rules — 2026-11-27 external review

These supersede the matching lines in the 2026-11-25 rules below. The full list is in [REVIEW_FIXES_2026-11-27.md](REVIEW_FIXES_2026-11-27.md).

- **Exact spend routing.** `allocateSpend` solves routing as a linear program (`exactAllocate.js`: every dollar once, every cap and shared pool respected), trying every one-category pick. It no longer sorts lanes by % and fills them greedily. The independent HiGHS oracle in `scripts/oracle/` agrees to the cent on 3,284 wallets.
- **Pick-your-category cards** (`card.choices`): BoA Customized Cash pays 3% on one chosen category (gas & EV, online incl. streaming and phone, dining, travel, drugstores) and 2% at grocery stores and wholesale clubs, sharing $2,500 a quarter. US Bank Cash+ pays 5% on two *different* picks (phone, TV/internet/streaming, home utilities, ground transportation) sharing $2,000 a quarter, plus 2% on one everyday pick (gas & EV, groceries, dining).
- **Cash-goal and skipped-goal point values are never $0 when a real redemption exists.** Capital One miles are worth 1¢ for the share the person's own flights, hotels and rentals can absorb ("cover travel purchases") and 0.5¢ beyond that. Citi ThankYou points are 0.75¢, or 1¢ beside a Double Cash or Custom Cash. The quick survey now asks the goal (step 8).
- **Checkout = the plan.** `purchaseRate` reads the same lanes as the plan. Custom Cash's top category and BoA / Cash+ picks come from the plan's routing of this wallet. A rate that depends on something unknown at the register (this quarter's rotating category, an unpicked category, a co-brand's own brand) is shown as a second outcome. Costco.com takes Visa and Mastercard; Costco warehouses and gas take Visa only.
- **Fee limits are strict.** A set limit replaces the no-fee first-card rule. Held cards whose own yearly fee goes over the limit switch to a product within it (or are left out), with a warning that states what the limit costs.
- **Held fee cards are re-judged beside the final plan.** A product change needs to be worth $25 a year more; a cancellation $50, because closing shortens credit history. A store membership is not a card fee for this check.
- **Built-in preferences are shown with their cost** (`plan.tilts`): the catch-all rule, the Chase rule for a skipped goal, the new-membership margin and the no-fee first card. The next card also shows the runner-up and the yearly difference.
- **Share links carry the v5 profile** (`#p=`, v3), so the person opening one sees the sender's wallet.
- **Caps are annual.** Profiles hold average monthly spending, so a monthly or quarterly cap is 12× or 4× its period amount. Routing month by month would only differ with month-by-month spending, which the survey doesn't collect.
- **Home shows the total net value and a multiplier ceiling** (2026-11-28, ceiling corrected 2026-11-29). The net line spells out rewards + benefits − fees. The ceiling (`ceiling.js`) routes the person's spending across every eligible card at once with the same exact allocator as real wallets: caps can split a category across cards, a pick-one bonus counts on one category only, and points use the best pooled value. Adding a card never lowers exact routing, so no real wallet can earn more. The first version summed the best single card per category, which a wallet splitting a capped category could beat ($1,200/mo groceries: $564 against $444) and which counted Custom Cash's 5% in several categories. Bilt Cash (up to the yearly use the person states) and Bilt's 250-point monthly rent minimum are added on top, since the joint run sends everyday spending to better cards and, under a cash goal, values Bilt points at $0, so it never counts them. Fees, benefits and sign-up bonuses are left out, so it is a reference line, shown with its caveat in plain text and a per-category list (cheaper card named on ties); the score still compares against the recommended wallet.

## Rules — 2026-11-25 trust audit

This section supersedes older defaults and score descriptions below. `buildPlan(profile)` is the recommendation contract for Survey, Home and Wallet Lab. It combines the constrained wallet, current and recommended annual net, first action, timeline, held-account advice, assumptions and warnings. Lab swaps are explicit what-if previews.

- Score is `clamp(round(100 × current.net / best.net), 0, 100)`; no held cards means no score. When best net is nonpositive, the shared score helper handles the zero denominator without NaN. Both annual dollar figures are shown. Marginal/actual losses remain signed.
- Card count is capped at `min(maxCards, kept + newCardComfort)`. Zero new-card comfort permits existing-account changes only. The exact branch-and-bound search is retained, with 50 shortlisted candidates.
- Missing spending rows are $0; bags and paid hotel nights default to zero; no hotel program or lounge usage is invented. Explicit paid nights can imply a $150/night spending estimate. Missing goals use cash. Every modeled survey default has saved assumption provenance and an edit link.
- Unknown credit admits only cards needing 670 or less. Student cards need affirmative student status; secured cards need deposit affordability. A first-card user choosing one card receives an eligible no-annual-fee option even if it does not clear application friction. If eligibility depends on a missing deposit answer, the next action asks for that answer instead of fabricating eligibility.
- Balance carriers see interest (`average balance × APR`) first, pause new rewards applications and use only no-fee plans. Waitlisted/invitation cards need an invitation before an application; waitlist links are separate. A new paid membership must improve recurring net by at least $50 beyond the best plan without that membership.
- Rotating 5% applies only with activation (unsure: half the eligible share). A supermarket bonus needs a compatible grocery-merchant answer. Legacy phone/utility spending is split using the confirmed phone-plan share; unknown bills receive no phone-plan bonus.
- Cash goals use verified cash-out values rather than partner-transfer values; missing cash-out routes count $0 and are tracked in `DATA_TODO.md`. Explicit willingness to pay for lounges uses retail value, with coverage and guest rules retained.
- Temporary/dated credits are displayed separately and excluded from recurring ranking. Spend conditions use card spending after routing, including category-specific conditions. User overrides cannot restore a temporary offer to recurring value.
- Bilt housing uses the card's actual routed everyday spending: 250 points/month below 25% of housing; 0.5X at 25%, 0.75X at 50%, 1X at 75%, 1.25X at 100%. The engine compares housing-only with 4% restricted Bilt Cash, valued only against user-confirmed credit uses or housing unlocks ($30 per 1,000 points). Annual projections assume even monthly spending. Existing hotel-credit price precedence and shared-night rules are retained.

Issuer checks: [2026-11-25 verification](data/verification-2026-11-25.md). Reproduce the results with `node scripts/simulate.mjs`; snapshots and real-screen rendering cover all 200 original profiles. The report separately shows the explicit new-answer replay so hidden facts are never silently treated as original survey inputs.

## Historical methodology details

How CardWise turns a survey into "≈ $X a year", the best wallet at a fee
budget, the Wallet Score, card fit scores and the portal breakeven.
Spec: `docs/REDESIGN_SPEC.md` §20 and §22. Code: `src/engine/v5/`
(`pointValues.js`, `value.js`, `methodology.js`, `breakeven.js`; plain-words
plan in `optimizer.js`). Every number below has a test in
`src/__tests__/v6Methodology.test.js` or `creditBrands.test.js`.

Consumer screens never show cpp, multipliers or this page's jargon; they show
"≈ 4.8% back" and "worth ≈ $192 a year to you". This page is what "See the
math" is built from.

---

## Inputs

| Symbol | What | Where it comes from |
|---|---|---|
| `s_c` | Spend per category per year — stored yearly (`spendYear`); each row is entered monthly or yearly (v7 A1; flights, hotels, vacation rentals default to yearly) | Survey step 2 (defaults: `SPEND_PRESETS.typical` × 12) |
| `H` | Cards held | Step 1 |
| `B` | ~~Fee budget~~ — **removed in v7c 5d-2.5**: no screen caps total fees; the survey no longer asks | — |
| `λ` | Lounges: most trips 1 · a few visits a year ½ · decide later ½ (until decided) · not at all 0 | Step 3 |
| — | Cabin (economy / premium / business-first / mixed), how they book (direct / portal / whichever pays more), airline perks they'd use, bags per trip × share of trips with bags (v7 A2) | Step 3 |
| — | Airlines + hotels picked; round trips/yr `T`; paid hotel nights/yr `n`; home airport | Step 3 (nights default `2T`; airport never defaulted) |
| — | Perk brands: already pay for / use (`brands.perks`), would use if a card paid (`brands.perksMaybe`) | Step 4 (`data/creditBrands.js`) |
| — | Credit score, cards opened in 24 months, big loan coming up (none / 12–24 months / within 12) | Step 6 |
| `v_x(W)` | Value of one point of currency `x` in wallet `W` | §1 below |

Categories: dining · groceries · warehouse clubs · gas (split by where they
buy it: regular / Costco) · EV charging · rides & transit · flights · hotels ·
vacation rentals · streaming · drugstores · online · rent · phone & utilities ·
everything else. Flights and hotels default to what trips imply
($350 a trip; $150 a night) when not typed.

## 1. Point values `v_x(W)` (Part E)

**Flexible bank currencies** (Chase, Amex, Capital One, Citi, Bilt, Wells
Fargo):

```
v_x(W) = max( floor_x , mean_{p ∈ picks_x ∩ reachable_x(W)}  partnerCpp_p × ratio_{x→p}(W) )
       = floor_x                         if no picked partner is reachable
```

- `partnerCpp_p`: one published source — The Points Guy, *November 2026
  monthly valuations*, published 2026-11-02, read 2026-11-18
  (`data/partnerValuations.js`). Partners TPG doesn't value (EVA, JAL,
  I Prefer, unmodeled ones) never enter the mean.
- `picks_x`: the person's toggles on the point-values step; by default, the
  airlines and hotels they picked in the survey.
- `ratio`: transfer ratio, card- and date-dependent (`transferValue.transferRatio`;
  e.g. Chase → Hyatt 1:1 only with a Sapphire Reserve, 4:3 otherwise since
  Oct 1 2026; Bilt → Hyatt 4:3 from Jan 1 2027).
- `floor_x`: the cash / portal baseline, 1¢.
- **Unlocks** (`programs.js TRANSFER_RULES`) — the wallet, not the card:
  - Chase: Freedom / Ink Cash points are 1¢ alone. A Sapphire Preferred,
    Reserve or Ink Business Preferred in `W` opens the partner list.
    Points Boost (up to 1.5¢ Preferred / Ink Preferred, 1.75¢ select premium
    cabins, 2¢ Reserve) is shown as "up to", never priced in. Legacy 1.25¢ /
    1.5¢ points (opened before June 23 2025, earned before Oct 26 2025, until
    Oct 26 2027) are a note.
  - Citi: Double Cash / Custom Cash alone reach JetBlue, Choice, Wyndham at
    0.7× (flagged to verify); a Strata Premier or Strata Elite opens all.
  - Capital One: Quicksilver / Savor cash back converts to miles only beside
    a Venture, Venture X, VentureOne or Spark Miles.
  - Wells Fargo: Autograph, Autograph Journey (and legacy Attune) transfer.
  - Amex MR, Bilt: every earning card transfers.

**Airline / hotel currencies**: the standardized value in `valuations.js`
if they picked that brand; otherwise the program's conservative floor (half
of it if they don't travel). **Cash**: 1¢. **Travel-site-only cash**
(OneKeyCash): 1¢ if they travel, else 0.

Example: Sapphire Reserve 3x dining with picks Virgin (1.5), Hyatt (1.65 at
1:1), Aeroplan (1.45) → `v = 1.533¢` → ≈ 4.6% back, which beats Robinhood
Gold's 3% cash. At `v = 1.0¢` (nothing picked) the two tie at 3%.

## 0. Where people fly (v7c Part 3 — trips; replaces the v7b airports below)

**Inputs.** Trip rows: *from* (an airport or metro; NYC = JFK/LGA/EWR) →
*to* (an airport, a metro, a city with several airports such as Tokyo =
HND/NRT, or "various US cities"), trips a year, cabin, "I fly for work", and
an optional airline edit. Checked bags per trip is asked once. Derived: home
airports (the rows' *from*s, most trips first; the first is the lounge
airport, a metro's main airport), `T` = Σ trips, the international share
(trips to a non-US airport ÷ `T`), the cabin with most trips.

**Route data.** US DOT BTS T-100 Segment (All Carriers), departures performed
per carrier per airport pair, latest 12 months (2025-09 … 2026-08), built by
`npm run routes` (docs/THIRD_PARTY.md). Regional flights count for the airline
they fly for.

**Airline per route** (`engine/v5/tripRoutes.js`):
1. A good nonstop exists (≥ 104 departures a year, two a week): carriers by
   departures, grouped by the program they credit to (Korean Air → Delta,
   EVA / ANA → United, JAL → American); the program with most flights wins.
2. Otherwise the best one-stop: leg 1 on one of the home airport's three
   biggest airlines to a connecting airport, leg 2 on it or an alliance
   partner; score = the weaker leg's departures.
3. Various US cities: the airline with the most departures from that home.
Close calls — another option ≥ 70% of the best — go to an airline the person
picked ("I'll choose"), else the program they already fly most on other
routes, else the most flights. A row's own airline edit always wins.
`tripsByAirline` = Σ trips per program; work rows mark their program.

### v7b (kept for reference)

**Inputs.** Home airports — a metro counts once (NYC = JFK/LGA/EWR; DC, Chicago,
Bay Area, LA, Dallas likewise) — each with round trips a year, an "I fly for
work" flag, and destinations with trips (data: `data/routes.js`, compiled
2026-11-20 from the owner's examples and airlines' published nonstop networks,
**not re-verified against live route maps**). `T` = Σ trips; the home airport
for lounges is the first airport (a metro's main one); the international share
comes from the destinations.

**Airline inference** (`engine/v5/routes.js`): domestic trips → the home
airport's hub airline (in a multi-hub metro or at a non-hub airport, the
program they already fly most — "Best value: let CardWise decide", the
default); international → carriers flying it nonstop from that home airport,
credited to a program (Korean Air → Delta, EVA / ANA → United, JAL →
American), else the hub airline connecting; long routes leave from the home
airport they choose, defaulting to the one with the most nonstop options.
Result per program: trips (`tripsByAirline`), carriers, reasons, work. With
"I'll choose", their own airline picks are used instead.

**Per-airline trips** drive everything airline-specific: free bags =
bags per trip × trips on that airline × $35 × 2; companion fares need 2+
trips on that airline; an airline's clubs count only its trips. Work: that
program's elite status × 1.5 and its clubs' visits × 1.25 (modeling
defaults).

**Hotels** (`engine/v5/hotelPick.js`): "Independent" / "Not sure" adds the
program with the best Σ nights × presence (`data/hotelFootprint.js`,
modeling default, unverified) × % back booking direct (base points × value),
and says why. Their own picks are kept as answered (`hotelsPicked`).

**Lounges** — "I'd pay extra" (visits on most trips, full value) / "I'd love
it if my card included it" (most trips × $35 × coverage × **0.6**, a bundle
factor) / "Don't care" (0); optional networks (default: whichever is best).

**Robinhood Gold** ($5/month, $60/yr): offset only by cash kept there ×
max(0, Gold APY − typical HYSA APY) — 3.6% (robinhood.com/us/en/gold, read
2026-11-20) vs 4.2% (median of Bankrate's best-HYSA list, Nov 20 2026) → $0
today. Both rates are profile settings.

**Flexible points ranked by where they fly** (`plans.js rankCurrencies`): Σ
over airline programs of trips × the best value one point gets there
(transfers unlocked). Hotels are shown separately.

## 1b. Valuation modes, co-brand discounts, direct base earn (v7 Part B)

**Modes** (`data/valueModes.js`, Profile → Point values): Conservative ·
Typical (default) · Optimistic pick the low / mid / high value of every
airline and hotel program, for co-brand miles and for transfers alike.
Bands: Hyatt 1.5 / 1.65 / 1.8, Delta 1.0 / 1.2 / 1.3 (v7d: typical was 1.15), Marriott 0.7 / 0.8 /
0.9 (owner, v7 brief); every other program TPG's value (partnerValuations.js)
× 0.9 / 1 / 1.1, rounded to 0.05¢ (modeling default). Profile lists the cards
that drop out or join at the other modes (`plans.js modeSensitivity`).

*Changed vs v6:* Marriott 0.8¢ (was 0.75¢), per the owner's bands. Delta
typical was 1.15¢ in v7 and is **1.2¢ again from v7d** (owner, 2026-11-23).

**TakeOff 15** (delta.com, read 2026-11-20): Delta Gold / Platinum /
Reserve (and Business) Card Members save 15% on the miles for Delta-operated
award flights booked at delta.com or the app; Blue isn't eligible; partner
flights, Pay with Miles and Miles + Cash are excluded. Modeled as
`v_delta = band ÷ 0.85` when an eligible card is in the wallet **and the
person's routes justify it (v7d 3.4): Delta flies ≥ 70% of their trips**
(`routeShare`, `DISCOUNT_ROUTE_SHARE`; the same share that makes a route
"theirs") — for Delta miles earned directly and for Amex points moved to
Delta. Otherwise Delta stays at 1.2¢. So: 1.2¢ for the owner (Delta 4 of 7
trips, 57%); 1.2 ÷ 0.85 ≈ 1.41¢ for a Delta-hub flyer with a Delta card.
Every screen reads this one value (`programCpp` with the profile). No other
co-brand discount was verified in this pass.

**Direct base earn** (`value.js directBase`, `data/programBaseEarn.js`):
booking direct with a picked program earns its member points on top of the
card (Hyatt 5/$, Marriott 10/$, Hilton 10/$, IHG 10/$, Delta / United /
American 5 miles/$; unverified modeling defaults). It comes with every card,
so it doesn't change which card wins a direct booking and isn't in `N`
(the 2% baseline would earn it too); it is shown beside the card's rate
("Hyatt card 4x + 5x Hyatt base") and is what a portal booking gives up.

**Portal lanes and the cabin markup** (B5): **on hold** (owner, 2026-11-20).
Portal multipliers stay on file (CARD_AUDIT lists them) but no portal lane
enters `E(W)` until portal data is entered; the portal calculator keeps the
prices people type.

## 2. Earning `E(W)`

Each card turns into **lanes** — one per (card, category) with a rate and
caps (`value.lanesFor`):

- the category's best earn key on that card (General otherwise);
- **v7c 5b.5: a hotel or airline card's big multiplier applies only at its
  own brand** — the brand's share of hotel spending (split evenly between
  the hotel programs picked or recommended) or of flights (trips on that
  airline ÷ all trips); the rest earns the card's travel / base rate. With
  no stays or flights at that brand, "Earning it adds" is $0 with a reason
  ("No Marriott stays in your trips, and your other cards beat 3x dining /
  3x flights / 2x everything else."). The full stacked return is shown —
  "≈13% back at Marriott (4.8% from this card)" = program base 10x × 0.8¢ +
  the card's 6x × 0.8¢ — but only the card's part is scored, since member
  points come with any card. Elite-status bonus points count $0;
- capped bonuses with their post-cap rate: Blue Cash Preferred 6%
  supermarkets to $6,000/yr; Blue Cash Everyday 3% groceries / online / gas,
  each to $6,000/yr; Amex Gold 4x dining to $50,000 and US supermarkets to
  $25,000; Costco Visa 5% Costco gas + 4% other gas and EV on a combined
  $7,000/yr; US Bank Altitude Go 4x dining on the first $2,000 a quarter;
  Altitude Connect 4x gas/EV on the first $1,000 a quarter (all read on the
  issuers' pages 2026-11-18). Custom Cash 5% on **one** top category to
  $500/mo (from the brief; Citi's page renders client-side);
- rotating 5% (Freedom Flex, Discover it): $1,500 a quarter, applied to 25%
  of each eligible category (modeling default — categories change each
  quarter) through one pool per category shared by every rotating card;
- a store's own key (Amazon, Target …) on 50% of online spend if they shop
  there (modeling default).

Merchant rules: warehouse clubs, Walmart and Target are not groceries;
Costco takes only Visa in store (non-Visa cards get no Costco lane);
Costco gas earns the Costco card's gas rate.

```
pct(lane, W) = rate × v_{currency(card)}(W) − cardFee%(category)
               (cardFee% = 2.5 on utilities unless "My utility doesn't charge a
               card fee"; else 0; lanes with pct ≤ 0 are dropped — pay by bank)
E(W) = Σ over dollars, filled greedily from the highest pct lane down,
       each lane limited by its remaining cap; overflow falls to the next lane
```

Ties go to the card whose bonus is for that spend, then the bigger
category, then card id (deterministic).

## 3. Benefits `U(W)`

`U(W) = Σ counted value`, then deduped across the wallet.

**v7c 5b — only count what they'd pay for.** A perk counts only for money it
saves on things the person would pay for anyway. These replace every older
perk factor below (cadence 0.9 / 0.75 / 0.6 / 0.5, "would use" ×0.5, trip-count
factors for portal / airline / hotel credits, free-night P(use) 0.85,
companion 0.6, lounge visits × $35, status $50–150, protections $15–25):

| Perk type | Counted value |
|---|---|
| Statement credits they'd use (dining, airline, Uber, DoorDash, streaming …), free checked bags on airlines they fly, PreCheck / Global Entry | **100% of face** — capped at the spending it can be used on (the pools below) |
| Credits limited to a kind of spending (airline *fee* credits: bags, seats, upgrades — not tickets) | **100%, capped at what they'd spend there**: bag fees = bags a trip × trips on that airline × 2 ways × $35, minus bags another card in the wallet already makes free. Shown as "You'd use $X of $200: bag fees on Delta — 1 bag × 3 trips × 2 ways × $35 = $210 a year". "One airline you pick" (Amex) uses only its best airline. |
| Free-night and companion certificates | **2/3 of the most it can be worth** (e.g. an 85k Marriott certificate, at most a $629 night, counts $419; "up to $629" shown in grey). $0 with no hotel stays (no flights on that airline, for companions). Spend-gated certificates count **$0** (owner, 2026-11-22) and are listed under "Unlocks with spending". × the stay-style factor below for free nights. |
| Lounge access (Priority Pass, Sky Club, Centurion …) | **1/8 of face**, face = $469 (Priority Pass Select retail) or, for a network with a visit / pass limit, that many × $35; × how practical it is where they fly (coverage, below); "I'd love it if my card included it" × 0.6. **One benefit per wallet**: the best single network, one line. |
| Elite status, of any kind | **$0** — listed under "Nice extras" with no dollar amount |
| Travel and purchase protections | **$0** — "Nice extras" |

Spending pools (`profilePools`, shared across the wallet so two cards never
pay back the same dollars twice): the habit answers (Part 4), flights
(yearly flight spend; months = trips), hotels (yearly hotel spend; months ≈
nights ÷ 2), dining, streaming, rides (spending step), and bag fees per
airline flown. A credit = min(face, its pools' spending, any cap, periods
with spending × the amount per period).

Every benefit row shows **Counted $X** with a grey **Face up to $Y**.

| Benefit | Usage |
|---|---|
| **Brand credits** (Uber, DoorDash, Dunkin', Resy, lululemon, Oura, Walmart+, streaming …) | **v7c Part 4 (revised): habits, not chips.** The perk step asks one question per service, by plain name: *Never / A few times a year / About monthly / Weekly+* (services) or *Already pay for it / Would start if free / No* (subscriptions). Look-alike services are one row with "Which app?" (Takeout / food delivery: Uber Eats, DoorDash, Grubhub; Rideshare: Uber, Lyft; or "Any, I'd switch to whichever my card covers"). Answers → yearly $ and months with spending: orders a year **0 / 3 / 12 / 52**, months **0 / 3 / 12 / 12**, × the typical order size below; a subscription = its yearly price, 12 months — only for *Already pay for it*: **"Would start if free" counts $0** (owner, 2026-11-23: only what they'd pay for anyway) and the card lists the credit under "Nice extras" as "*… : you'd try it if free*" (no dollar amounts). "Your average order" / "Your average ride" replaces the typical order size; "Adjust" replaces the yearly $. **v7d:** for a monthly, quarterly or half-yearly credit, "*I'd plan visits to use it every quarter / month*" counts every period (value = min(face, spending)); the survey's result line names the limit that binds — timing ("it's $100 a quarter, and a few visits a year usually fall in about 2–3 quarters"), spending ("limited by your ~$X a year there") or the face value — and says so inline when a spending change doesn't move it. Each credit counts **100% of the lesser of** (a) its face value, (b) the spending it can be used on (its pools), (c) periods used × the amount per period. **v7e Part 1 (owner rule):** N separate visits / purchases use N of the credit's periods, up to all of them (2 lululemon purchases use 2 of the 4 quarterly $75 credits → $150; "I'd plan around it" uses every period). The survey shows "About $___ a year" and "Over about ___ separate visits / purchases" on every answered row, pre-filled from the frequency (3 / 12 / 52; subscriptions 12 payments) and marked "estimate" until typed; typed numbers win, and changing the frequency afterwards asks "Reset to the estimate?". *(v7c–v7d spread the months at random: 3 visits ≈ 2.5 quarters.)* **Pools are shared across the wallet**: two cards that both pay for Uber can't together pay back more than is spent on Uber (biggest credit first; a cut-back credit is flagged **Overlap**). Named apps split their row's spending evenly; "Any" leaves one shared pool. `src/data/perkHabits.js`. *Replaces the cadence factors (0.9 / 0.75 / 0.6 / 0.5), the "would use" ×0.5 and the once-per-brand dedupe.* |
| **Event tickets (v7e Part 2)** | The row is amount-first: "How much do you spend on concert, sports and show tickets a year?" $___ (default $0), "Over about ___ purchases" (estimate $ ÷ $150), "Where do you usually buy?" — Ticketmaster / Live Nation (the same company), StubHub / viagogo, Other sites, Any — with a % split (default even), and "U.S. events?" Yes / Some abroad. Credit rules are card data (`draws`, `pick`, `usOnly`, `endsOn`, cadence): Sapphire Reserve StubHub = min($300, StubHub spend, $150 × half-years with a purchase), ends 2027-12-31; Citi Splurge (Strata Elite $200, AAdvantage Globe $100) = the best two of its brands (Live Nation for U.S. events — "Some abroad" counts half; Best Buy, 1stDibs, Future, American Airlines flights = flight spending × AA's share of the trips), and the line says which two; Platinum = presales, preferred seating and the Venue Collection offer under Nice extras, $0. Card detail: "Buy on Ticketmaster with the Strata Elite: $200 back. On StubHub with the Sapphire Reserve: $150 back." |
| **Event tickets (v7d Part 5, superseded by v7e)** | One row in "Going out": *Concert, sports and show tickets* — Never / A few times a year / About monthly / Weekly+, "Which site?" (StubHub / viagogo · Ticketmaster / Live Nation · Other sites · "Any, I'd buy where my card gives a credit"), average ticket order $150 (**estimate**). Replaces the v7c StubHub and Live Nation rows (old answers migrate). Credits by site, from the card data (issuer pages read 2026-11-23): **Sapphire Reserve** $300 StubHub / viagogo — $150 per half-year (Jan–Jun, Jul–Dec), activation required, through 12/31/2027; **Citi Strata Elite** $200 Splurge and **Citi / AAdvantage Globe** $100 Splurge — "your choice of up to 2" brands, Live Nation among them, calendar year (a Splurge credit counts the **best two** brands the person uses, shared with Best Buy / 1stDibs / Future answers); **Amex Platinum** — presales and event access only, $0, listed under Nice extras. Spending: the ticket spend gets its own bucket (`tickets`, taken out of "everything else"); credits pay back their share first (`ticketCreditCover`, pools shared), and only the rest is allocated to the best card's rate (`Entertainment` key, else the card's base). "Which card to use where" adds **Tickets & events** ("StubHub → Chase Sapphire Reserve ($300 credit covers your first $300)"). "Would start if free" doesn't apply — tickets are spending. |
| Typical order sizes and prices (**estimates** — modeling defaults, Nov 2026 list prices rounded, not checked against a source; shown as "(estimate)" in Show the math, e.g. "Takeout / food delivery: 12 orders a year × $35 an order (estimate) = $420 a year"; the person's own average shows as "(your average)", a yearly figure as "(your figure)") | Takeout $35 · rideshare $25 · Five Guys / BWW / Cheesecake Factory $30 · Dunkin' $8 · Resy dinner $100 · Exclusive Tables $120 · inKind $60 · Blacklane $100 · lululemon $100 · Oura Ring $350 · Best Buy $150 · StubHub $150 · Live Nation $120 · 1stDibs $500 · LoungeBuddy pass $50 · Avis / Budget rental $150 · Turo trip $150 · JSX flight $250. Yearly: DashPass $120 · Uber One $96 · Peloton $528 · Walmart+ $155 · Future $1,788 · Disney+ / Hulu / ESPN+ $132 · Peacock $132 · Paramount+ $96 · YouTube Premium $168 · NYT $300 · WSJ $468 · CLEAR+ $219. |
| Credits not asked about (v7c 4.4) | Worked out from other answers: broad travel credit — if they travel at all; airline incidental and airline ticket credits — from the trips step (their airlines); hotel-chain credits — only for a chain picked or recommended in the hotels question; **portal-tied hotel credits** (Chase Travel, The Edit, Fine Hotels + Resorts, Delta Stays, Renowned Hotels, Citi / Bilt / United Hotels, Capital One Travel) — one yes/no, "Would you book hotels or trips through a card's travel site to get money back?", **No (default) = $0 for all of them**. |
| **Credit classes (v7c)** | Every credit is **automatic** (posts on spend they already do), **easy** (a simple statement credit — counts where they said they'd use it), **niche or portal-tied** (Delta Stays, Renowned Hotels via Chase Travel, The Edit, Fine Hotels + Resorts, JSX, any "booked through the card's travel site" credit) or **spend-gated** (earned after a spending threshold, e.g. Delta Gold $200 flight credit after $10,000 a year). Spend-gated = **$0 in every value and score**, listed under "Unlocks with spending". Niche / portal-tied = **$0 unless picked** (the old trip-based portal factor is gone). `src/data/creditClass.js`; a credit's `cls` in the data wins. |
| General credits (restaurants-anywhere, lifestyle, travel/dining, any streaming, Bilt Cash) | 5b: 100%, capped at that spending (dining; streaming + dining + rides; travel + dining; streaming; dining) |
| Broad travel credit (Sapphire Reserve $300) | 5b: 100%, capped at flight + hotel spending; $0 if they don't travel |
| Airline ticket credits | 5b: 100% for an airline they fly, capped at the flight spending on that airline (its share of trips); periods = trips on it |
| Hotel-chain credits | 5b: 100% for a chain picked or recommended, capped at hotel spending (split between the chains picked) |
| **Split hotel-chain credits** (Hilton Aspire resort, IHG F&B …) | **$0 by default.** Count only with the brand picked AND ≥ 4 paid hotel nights AND "I'd plan around this" — then 100% for the periods with stays, capped at hotel spending. Portal-tied split credits (The Edit, Fine Hotels + Resorts) follow the travel-site yes/no instead. |
| Free night certificates | 5b: `2/3 × pointCap × v_program` (× stay style) if the brand was picked and `n > 0`, else 0. Caps: Marriott 35k, Ritz 85k, Hyatt Cat 1–4 = 18k, IHG 40k; uncapped Hilton nights valued at an 80k-point redemption. Spend-gated → $0, "Unlocks with spending". |
| Companion certificates | 5b: `2/3 × face` for a picked airline with ≥ 1 trip on it; $0 if they answered airline perks without "Companion fare"; spend-gated → $0 |
| **Lounges** | `visits = 2T × λ`, per network: `visits × $35 × coverage(network, home airport)`, capped at that network's own visit / pass limit (read only from its label — e.g. Altitude Connect Priority Pass 4 visits, Delta Reserve 15 and Platinum 10 Sky Club visits, Strata Elite / AA Globe 4 Admirals passes; a Priority Pass *membership* never inherits another network's pass count) and at $469 (Priority Pass Select retail). Chase Sapphire Lounges left Priority Pass on Aug 15 2026: only cards that list them (Sapphire Reserve, Ritz-Carlton) count them. Airline clubs only for a picked airline. Coverage: where we know a network's lounges at that airport (`LOUNGE_SITES`; ATL so far), coverage = practicality: 1 if one is in a concourse they fly from; if all are in the international concourses, `intlShare + (1 − intlShare) × 0.4` (airside detour; 0.1 if behind another checkpoint), with `intlShare` from the survey ("How many of those trips are international?" None 0 / Some 0.3 / Most 0.8; default 0). Otherwise: Centurion / Sapphire / Capital One lounges by airport list (to verify); Priority Pass by airport size, ½ at a fortress hub (one airline ≥ 60%); airline clubs 1 at a hub, 0.8 where dominant, else 0.3–0.6; unknown airport 0.5. **5b: value = 1/8 × face × coverage** (the visits formula on the left is shown for context only); wallet = the best single network (no second-network share). |
| Checked bags | picked airline: $35 × min(card's free bags, bags per trip) × 2 ways × T × share of trips with bags, once per airline. Not asked → 1 bag every trip (v6; v7c fixed the code, which had used the card's full bag count). $0 if they answered airline perks without "Free checked bags". |
| Elite status | **5b: $0** — "Nice extras" (was $50–150 by tier) |
| Anniversary points | points × `v` |
| Protections | **5b: $0** — "Nice extras" (was cell phone $20, trip delay $25, primary rental $15) |
| **Where they stay (v7c)** | "Where do you usually stay?" scales hotel loyalty: a hotel program's point value above its dependable floor, its elite status and its free-night P(use) × **1** (big chains, or not asked) · **0.75** (a mix) · **0.4** (independent or boutique). `STAY_STYLE_FACTOR`, a modeling default: boutique stayers rarely get to use chain points or status. |
| Global Entry / TSA PreCheck / NEXUS | **v7c:** **$24 a year** — the $120 Global Entry / NEXUS fee (CBP pages, read 2026-11-22; TSA PreCheck "$85 or less") is paid once per 5-year membership, so a card's "every 4–4.5 years" credit is used once in 5. Counted only if "Have it or would get it" (then "Already have PreCheck or Global Entry? No / Yes, renewing in …"); once per wallet (other cards' copies flagged **Overlap**); $0 on a new card when a held card already covers it. |
| CLEAR | a subscription row under "Travel services": up to $219 a year when they already pay for it or would start; shared across the wallet |

## 4. Fees `F(W)`

Steady-state annual fees (first-year waivers ignored) plus any membership
the card requires — Robinhood Gold $60, Costco $65 (Costco Visa), Amazon
Prime $139 (Prime Visa) — in F(W) and against the fee budget, unless they
already pay for it (survey, fee step: "Memberships you already pay for";
shopping at Costco implies the Costco membership).
Welcome bonuses are shown separately as **Year-one bonus** and are left out of
the score unless `includeBonus` is on.

## 5. Net value, the optimum, scores

```
Base(W)  = 2% × (total spend − rent)              "a simple 2% card"
N(W)     = E(W) + U(W) − F(W) − Base               extra over a 2% card
net(W)   = E(W) + U(W) − F(W)                      what the wallet is worth a year
W*       = argmax N(W) − hurdles(new cards) − bar × |other cards| − $50 × (2nd+ new card of a hotel / airline program)
           (bar = the person's $0 / $25 / $75; a new card's hurdle starts at the bar — 2026-11-29)
           s.t. ≤ 6 cards (adjustable), issuer rules, credit profile
```

**v7c 5d-2.5 — no fee budget.** The optimizer maximizes net value (counted
value − fees − application costs) with **no cap on total fees**. Fees are
already subtracted, so a card is in only if it pays for itself. A saved
`feeBudget` is ignored everywhere (optimal wallet, slot alternatives, card
fit, sample wallets, Wallet Score). The survey's fee step asks only for
memberships already paid for and Robinhood cash.

**v7d Part 4 — an optional fee limit.** No limit is the default (v7c): the
optimizer maximizes net value after fees. The Memberships step asks "Is
there a most you'd pay in yearly card fees, in total?" — *No limit, show me
the best value* / *Up to $___ a year* (`profile.feeLimit`; an old saved
`feeBudget` is ignored). With a limit, total fees (`cardFee`, memberships
included) ≤ the limit in `optimalWallet`, the Wallet Score's "best", sample
wallets and the plan. Slot sheets list cards that would break it under "Over
your fee limit" with the swap that makes them fit (drop the fee card whose
loss costs least). `feeLimitCost` always says what it costs: "Your $400 limit
keeps out the Chase Sapphire Reserve, which would add $X a year" (best N
without the limit − best N with it) with **Remove limit**. Wallet Lab has the
same control as a chip ("Fee limit: none ▾").

**v7c 5d-2.3 — one program, one card.** A second new card from a hotel or
airline program already in the wallet must add at least **$50 a year**
(`SAME_PROGRAM_MIN`) on top of the usual $25; its tile then says what it
adds beside the first ("Adds $183 a year beside the Marriott Bonvoy
Brilliant"). Cards they hold don't count.

**Search bound with a must-have list** (sample wallets, lounge options): any
feasible extension must add one of the must-have cards, so the bound is that
card's best gain plus the k − 1 best other gains (−∞ when none can still
join); the greedy pass also starts from each must-have card.

- **Eligibility** (`methodology.eligibility`): held cards always; otherwise
  open to new applicants, not business, store-locked only for that store's
  shoppers, product-change-only only as an upgrade from a held card in the
  family, Chase blocked at 5/24, approval score (secured: none; student:
  580+ "fair"; difficulty 1–4 any; 5–6 670+; 7–10 740+; the catalog's
  creditProfileFit.minScore when stricter; unknown score never blocks).
  Builder cards only for someone who needs one: secured below 580 or with
  no credit history ("No credit yet" in the survey), student below 670 or
  with no history; no history allows only those two types. Pairs that can't coexist: one Sapphire at a time; an upgrade
  replaces its source card. Capital One: ≤ 2 personal cards.
- **The person's bar per card** (2026-11-29; was a fixed $25, v5's
  MIN_GAIN): a card has to add more than $0 / $25 / $75 a year to be worth
  carrying ("Cards to manage") — in the search objective only; reported N
  has no friction.
- **Search**: prune to the top 30 cards by solo `N` plus every unlock card
  for a currency among them, held cards and required cards; drop cards that
  another cheaper card beats in every category even after its caps and on
  benefits. Greedy incumbent, then exact branch-and-bound over subsets with
  fee pruning and the bound

  ```
  UB(S) = N_opt(S) + Σ_{top k j ∈ R} max(0, N_opt(S ∪ {j}) − N_opt(S) − 25)
  ```

  where `N_opt` prices every point as if its unlock card were present (so it
  bounds `N`) and is submodular in the remaining cards. Deterministic;
  memoized by profile; typical 10–150 ms in Node.
- **Modes**: "From scratch" = any eligible cards (held ones cost nothing to
  keep). "From my wallet" = held cards stay (an upgradable one may be
  replaced by its upgrade); best adds within the budget; keep / downgrade /
  cancel from what each held card adds: `N(H) − N(H − k)`.
- **Wallet Score** = `round(100 × N(current) / N(W*))`, clamped to 0–100 — screens show it as "Score 23 = $377 of a possible $1,640 a year more than a simple 2% card", so it's computable from what's on screen; Home and Wallet Lab's "Your wallet now" use the same function;
  if `N(W*) ≤ 0`, 100 when the current wallet is at least as good, else 0.
- **Card fit** (Explore) = `100 × Δ_k / max Δ` over cards eligible at their
  budget, `Δ_k = N(H ∪ {k}) − N(H)`; `Δ_k ≤ 0` → "Doesn't add value for you".
- **Sample wallets**: one constrained run each, scored against `N(W*)`:
  Lounge & credits (must include a lounge card, lounges = Yes) · Simple cash
  back (cash cards, ≤ 3) · Points traveler (bank-points cards incl. an unlock
  card) · Hotel loyalist (their brand) · Costco family (Costco Visa, Costco
  gas, $300/mo warehouse if they gave none).

## 5b. Application cost and keepers (v7 Part C)

**Hurdle** (`apply.js applicationHurdle`, modeling defaults): a card the
person would apply for is recommended only if its yearly gain in the plan
(`N(W) − N(W ∖ k)`) beats

| Part | $ a year | When |
|---|---|---|
| The person's bar for a new card (2026-11-29; was a fixed $75 "hard inquiry + newer average account age") | **0 / 25 / 75** (skipped: 25) | every new card |
| A 5/24 slot | **50** | under 5/24, a Chase card is in the plan, and this card isn't Chase |
| Big loan in 12–24 months | **250** | survey: loan in 12–24 months |
| Welcome bonus offset | −min(hurdle, bonus) | only if "count the welcome bonus" is on |

A big loan **within 12 months**: the setup is still shown, but every new
card moves to "After your loan" (month 12) in When to apply. The search
subtracts each set's hurdles; the branch-and-bound bound uses the smallest
possible hurdle per added card, so the search stays exact. Narrow cards
(Costco, Amazon, store cards) clear the same hurdle. "Worth applying?":
**Yes** if gain − hurdle ≥ $50, **Marginal** ("Only just") if > $0, else
**No** — shown as **"Not worth it for you"** with the top reason (fee more
than what it adds; other cards already earn as much; doesn't cover the
application cost). v7c 5b.6: the gain is counted value only (picked credits,
2/3 of a free night, earning) minus the fee, and the line leads with the net
after the application cost. Cards you
hold carry no hurdle. When to apply now spaces new cards **6 months**
apart (owner rule, was 3).

**Keepers**: airline keeper = bags (A2 answers) + companion − fee; the
keeper hotel slot, when no free-night card is in the setup (independent /
not sure), lists the best options: certificate points × program value
(mode) × P(use) 0.85 + elite perks − fee.

**Why this card?** (`apply.js explainCard`): per spend lane, the dollars the
card takes over, its % vs the before-wallet's % there, $ difference; each
benefit counted after dedupe; lounge visits × $35 × coverage; fee; hurdle;
net. `gain = ΔE + ΔU − fee` exactly.

## 5c. Slots and swaps (v7 Part D)

**v7c 5d / 5d-2 — the Lab is two sections now.** *"Your cards"*: one tile
per card — its counted value (the earning it gets in this wallet + the
benefits counted for it) minus its fee, its jobs as tags (the categories it's
best for; Free night, Bags, Lounge, perks …) and why it's there
(`walletCards`). There are no "Keeper hotel / Keeper airline / Lounge" slots:
keepers are just cards whose tags are perk jobs. *"Which card to use where"*:
a table, one row per spending category — the best card, its % back, and the
program bonus line where it applies (`useWhereRows`); a card may be in many
rows. Each category's card is the one that **earns the most at counted point
values on the category's main spending** (was: the one with the most
dollars). A second card is named only where it beats the first on a
sub-category ("Chase Freedom Unlimited earns more on drugstores: 3%"); there's
no "overall" blend. Held cards a setup leaves out, or that cost more than
they give, show under **Consider cancelling / downgrading** with the reason
and the $ effect (`heldNotKept`). The page says which mode it's in: "Built
from your N cards" (the default whenever they hold cards) or "Starting from
zero". The rotating 5% is its own row and is never a card's rate in another
category's comparison.

*Older (v7 D4), kept for reference:*

**Slot %** (`slotsFor`): every allocation row in the slot's categories
counts — rotating 5% included. The slot shows the **lead card's own rate**
(its value ÷ its dollars); `overall` = all value ÷ all dollars, and when
several cards share the slot the screen says so: "This slot overall: 3.5%
(Robinhood Gold 3% + Freedom Flex 5% on rotating categories)". *Bug fixed:*
rotating rows were skipped in the value but their dollars stayed in the
total, so Robinhood's 3% showed as ≈ 2.3%.

**Swaps** (`alternativesForSlot`): each candidate is valued two ways —
**Add alongside** (default: the setup + the card; it takes only the lanes
where it pays more) and **Replace** (the slot's card removed everywhere;
lists the other slots that costs). Both must fit the card limit (v7c: no
fee budget). Cards they hold but the setup leaves out are listed first,
"You have this card", with **Put it back**. **Compare** (`compareCards`): % back per category (pctBack beside
the setup), credits used, lounges, fee, what each adds to the setup, and
the application cost — delta = candidate − current, coloured better /
worse.

**v7b swap drawer** (`alternativesForSlot`): every eligible card that fits the
budget and card limit, sorted by net change for the whole wallet. Each row:
*change in this slot* (spending slots: its % there − the current card's %,
× the slot's yearly spend — negative when it's worse; lounge / keeper slots:
that slot's benefit − the current card's), *net change for the wallet*
(add alongside), *fee change*. The current card is pinned with its own %,
fee and what it adds. Golden: Costco Visa in the Costco slot beside
Robinhood Gold, no Costco gas → −1% → −$36 a year on $3,600 at Costco.

**All your benefits** (`allBenefits`): every benefit of every card, biggest
value first, with *Overlap* (the same benefit from 2+ cards — only the best
counts), *Surplus* (counted at under 60% of face) and *Not used* (you said you
don't need it, with the reason).

**One % function** (v7 G): every "≈ % back" is `pctBack(rate, cpp)` or
`backPct(value, dollars)` (valuation.js), shown with `formatPctBack`.

## 6. Portal vs direct (Part I)

```
net_D = D × (1 − r_D)          r_D = best direct return in the wallet on that purchase
net_P = P × (1 − e_P × v)      e_P = best portal multiplier in the wallet; v = §1
L     = hotel points they'd have earned booking direct × that program's value
        (+ $15 a stay elite-perk value for a picked brand); 0 for flights
P*    = (net_D − L) / (1 − e_P × v)     → book in the portal if P < P*
```

The brief writes `(net_D + L)`, treating `L` as a signed adjustment; here `L`
is the value lost in the portal, so it's subtracted. Example: $400 direct on
a 3% card = $388 net; Sapphire Reserve 8x at 1.6¢ = 12.8% →
`P* = 388 / 0.872 ≈ $445`. Pay with points at the "up to" value: points =
`P / upTo`; compared with keeping them at `v`; flagged "Points Boost only
applies to select bookings".

## 6b. Fee ladder and loyalty strategies (v7 Part A)

**Fee ladder** (`plans.js feeLadder`) — *v7c: no longer on any screen (there's
no fee budget); kept in the engine as a what-if.* `W*(B)` for B = $0, $250, $500,
$1,000, $1,500. Per rung: net `E + U − F`, the cards, total fees, and the
extra net per extra fee dollar over the rung below,
`(net_B − net_prev) / (F_B − F_prev)`. **Returns flatten** at the first rung
whose next rung adds less than **$50 a year** (`FLAT_GAIN`, modeling
default). The same ladder is in the survey ("Whatever gives me the most
back") and Wallet Lab.

**Loyalty strategies** (`plans.js loyaltyStrategies`): candidate airlines =
the home airport's hub airlines (strongest first, `airports.js
hubAirlines`), then any picked; fallback United / American / Delta.
Candidate hotels = picked programs, then Hyatt, Marriott, Hilton, IHG (top
3). Each (airline × hotel) pair — plus "several programs" (hub airline + the
two strongest hotel options) when the person stays ≥ 10 nights or flies
abroad (≥ "Some") — is run through `W*(B)` with exactly those programs
picked; ranked by `N`, identical wallets dropped, top 3 shown (the
several-programs one always shown when it applies). The flexible currencies
that feed each strategy are listed with their ratio (Chase → Hyatt 1:1 only
with the Sapphire Reserve, 4:3 with Preferred / Ink).

## 6c. Every portal, ranked (v7 Part E)

`breakeven.js rankPortals`: for one direct price, every travel portal the
wallet earns extra in (Chase, Amex, Capital One, Citi, Bilt, Robinhood, US
Bank Travel Center — grouped by the card's issuer), its best card's
`e_P × v`, and `P* = (net_D − L) ÷ (1 − e_P × v)`. Hotels booked direct
with a picked program: `L` = base points (Hyatt 5/$ etc.) × the program's
value (mode) + elite perks ($15 a stay per 3 nights, picked brand only).
**Portal prices are only what the person types** — automatic portal pricing
and the premium-cabin markup are on hold (owner, 2026-11-20); without a
price each portal shows "worth it under P*". Pay with points uses the
card's "up to" value (Chase Points Boost) and is flagged "select bookings".

## 7. Golden profiles (tests)

| # | Profile | Asserted |
|---|---|---|
| 1 | $0 budget, student, 640 (fair), dining + groceries | every card $0 fee, student / fair-credit unsecured, never secured (Discover it Student, Freedom Rise); secured only at 550 or no history; neither at 705; one to get now, the rest in "When to apply" order |
| 2 | Costco family, Costco gas | Costco Visa in the wallet and in the Costco slot |
| 3 | Foodie: Dunkin', Resy, Uber; $1,200 dining / $1,000 groceries a month; Aeroplan + Flying Blue picked; $400 | Amex Gold, its picked credits counted, 4x at MR = 1.45¢ |
| 4 | Hyatt picker, $400 | World of Hyatt; Freedom points priced at Hyatt transfer value beside a Sapphire (1.65 × 0.75 = 1.24¢), 1¢ alone |
| 5 | ATL Delta flyer (domestic), $1,000 | Lounge Yes → Delta Reserve, lounge value from Sky Clubs; Priority Pass at ATL counts 0.4 (both lounges on Concourse F); mostly-international flyer 0.88; No counts none and holds no Reserve / Platinum; a Delta card either way |
| 6 | Sapphire Reserve vs Robinhood Gold, 3x dining | ties at 1.0¢; Chase ahead at 1.2¢ |
| 7 | Non-traveler holding Platinum, no brands | cancel or downgrade |
| 8 | Split hotel credit | $0 default; $300 (0.6 × $500 The Edit) after opt-in with 6 nights |

**v7b golden profiles** (`v7bPart3.test.jsx`): *Route-based airlines* — ATL
4 (+ Seoul 1), NYC 2 (Taipei 1, Tokyo 1), BDL 1: Delta 5 trips (domestic +
Seoul via Delta / Korean Air), United 2 (Taipei and Tokyo from EWR); Amex
points rank first; United Quest stays out (2 EWR trips don't justify it —
after niche credits like Renowned Hotels and JSX count $0 unless picked).
*Lounge middle answer* — the same profile with "I'd love it if my card
included it": Sapphire Reserve and Platinum are priced as real "Lounge &
credits" options with net value (Venture X nets most for this profile).

**v7 Part C changes** (application hurdle): golden 2 — beside Robinhood
Gold's 3%, the Costco Visa adds only Costco gas at 5% vs 3% (≈ $72 a year),
under the $75 hurdle + $25 minimum gain, so it's no longer in the wallet; with
no 3%-everywhere card it is (verdict Yes, +$348). Golden 5 — narrow no-fee
cards (Altitude Connect, Altitude Go, Freedom Flex, BCP) drop out when they
add less than their hurdle: lounges Yes → Delta Reserve, Robinhood Gold,
Discover it.

**Where the numbers differ from the brief's expectation** (recorded, not
forced):
- *4* — the brief expected Sapphire Preferred + Freedom Unlimited. Since
  Oct 1 2026 the Preferred moves points to Hyatt at 4:3, so with TPG's 1.65¢
  Hyatt value Chase points are worth 1.24¢ beside it; Freedom Unlimited's
  1.5x becomes 1.86%, below a 2% card, and the optimizer prefers World of
  Hyatt + no-fee cards.
- *5* — now matches the brief (Delta Reserve). Lounge breakdown at ATL,
  8 trips, lounges Yes → 16 visits wanted:

  | Card | Network | ATL lounges (concourse) | Visits | Coverage | $ |
  |---|---|---|---|---|---|
  | Delta Reserve | Sky Club (15/yr) | every concourse | 15 | 1.0 | 469 (cap) |
  | Delta Reserve | Centurion (flying Delta) | Centurion (E, intl) | 16 | 0.4 | 224 |
  | Platinum | Sky Club (10/yr) | every concourse | 10 | 1.0 | 350 |
  | Venture X | Priority Pass | The Club ATL (F), Poppin (F) | 16 | 0.4 | 224 |
  | Venture X | Capital One Lounge | none at ATL | — | 0 | 0 |
  | Sapphire Reserve | Priority Pass | same as above | 16 | 0.4 | 224 |
  | Altitude Connect | Priority Pass (4/yr) | same as above | 4 | 0.4 | 56 |

  Not counted at ATL: Minute Suites (B, E, F; Priority Pass covers the
  first hour, but it's a rest room, not a lounge); an Escape Lounge on A
  that some guides list as Priority Pass (unconfirmed).
  Before (fortress-hub ½): Venture X $280 → Delta Gold, Venture X,
  Altitude Connect, Freedom Flex, Altitude Go, Blue Cash Preferred
  (+$1,364). After (domestic, 0.4): **Delta Reserve, Robinhood Gold,
  Altitude Connect, Freedom Flex, Altitude Go, Blue Cash Preferred**
  (+$1,334 over a 2% card, fees $805 incl. Robinhood Gold's $60). With
  "Some" international (0.3) Venture X returns ($325, +$1,375); "Most"
  (0.8) $469, +$1,519. Lounge No → unchanged (Delta Gold lineup, +$1,145).
- *1* — 640 is fair credit, not poor: Freedom Rise now, Discover it Student
  in 3 months (+$50 over a 2% card at these answers). Secured cards only
  below 580 or with no history (Discover it Secured, Capital One Quicksilver
  Secured). Capital One's Savor / Quicksilver Student cards aren't in the
  catalog (not added: needs issuer-page verification and art).
- *3* — Gold wins only when MR is worth more than cash to them (airline
  partners picked) and spend is high; at 1¢ its 4x is 4%, matched by no-fee
  cards.

## 8. Now vs later (v7c 5e)

**Survey:** "Will your spending change?" right after spending. *About the
same* (default) skips the rest. *It'll grow* asks when (a month, plus an
optional "what happens then"), expected monthly spending per category —
pre-filled with typical new-grad figures (modeling defaults, `NEW_GRAD_MONTHLY`
in `src/data/growth.js`: dining $450, groceries $450, gas $150, rides $120,
flights $200, hotels $100, streaming $45, drugstores $40, online $300, rent
$1,800, phone $150, everything else $600) — and expected travel (round trips
a year, default 6; cabin).

**Future profile** (`futureProfile`): the same answers with that spending
(× 12) and travel (trip rows scaled to the new trip count, the new cabin).

**Plan** (`planRoadmap`): *Now* = today's best wallet ("From my wallet"
when they hold cards), applications ordered by When to apply (Chase first
while under 5/24, Amex Green → Gold → Platinum, 6 months apart). *Later* =
the best wallet for the future profile, starting from the now-wallet as
cards they hold (its new cards count toward 5/24). Cards only in the later
wallet are **held back until the change** — that is how premium cards wait
until the future spending pays for them ("Chase United Quest from May 2028,
when the perks you'd use cover its $350 fee"). Within the later phase:
upgrades, then Chase cards (5/24), then the card worth most; still one new
card every 6 months. Now-wallet cards with a fee that the later wallet drops
are marked *downgrade* (to an open no-fee card in the family) or *cancel*; an
upgraded card isn't "dropped". Closed cards (Ritz-Carlton …) appear only as
*Upgrade path: product-change your …*. Notes: "Apply while you're under 5/24
(you'd be at n/24 after this)", "Uses one of your 5/24 slots — keep one free
for the …", the Sapphire 48-month rule, Amex once-per-lifetime bonuses.

**Each step:** its date window ("May 2028 – Oct 2028"), the card, why now,
its net value at the spending level from then on (its gain in that phase's
wallet − the application cost), and what to downgrade or cancel.

## 9. Hotel credits on what you'd pay anyway (v7e Part 3)

Every prepaid hotel-program credit — The Edit (Sapphire Reserve), Fine Hotels
+ Resorts / The Hotel Collection (Platinum), the Gold's THC $100, Delta Stays,
the Sapphire Preferred's Chase Travel credit — is valued with

> **value = clamp(C − n × max(0, P − B), 0, C)**

- **C** — one credit "chunk" (Edit $250, FHR/THC $300 a half-year, Delta Stays
  $100–$200, Chase Travel $100).
- **B** — their nightly budget in that city: their per-city number → "My
  usual hotel budget" → the city estimate (`src/data/cityHotelBudget.js`,
  modeling defaults, marked "estimate").
- **P** — the cheapest eligible hotel's **realistic** rate in a city they
  travel to (`src/data/premiumHotels.generated.js`, from
  `docs/data/premium_hotel_prices.csv`): the source's average nightly rate,
  else lowest × 1.25 — never the lowest alone. A city with no data counts $0.
- **n** — max(the program's minimum nights, the hotel's, 1).
- **Any-hotel portals** (Delta Stays, Chase Travel): P = B × (1 + markup),
  markup 10% by default and editable — value = C − markup × the stay; the
  stay is the destination's hotel nights per trip (owner #9).
- **Timing:** semiannual credits (Platinum $300 + $300) count the second
  half only with hotel nights in both halves of the year (their months, or
  spread evenly); each Edit credit needs its own 2-night stay (one per trip).
- **Perks:** the Gold's THC $100 is on-property (dining, spa) — $0 unless
  they'd spend $100 at the hotel anyway; FHR breakfast counts only at the
  breakfast price they'd pay anyway; upgrades are Nice extras ($0).
- **Night budget:** hotel credits and free-night certificates share the
  hotel nights from the trips step (`applyNightBudget`, per card and across
  the wallet). The highest-value uses get nights first; the rest count $0:
  "You have ~4 hotel nights a year; these need 7. …".
- No yes/no gate (owner #10, 2026-11-23): the formula and their hotel choices decide.

## 10. Your benefits checklist (v7e Part 4)

Every benefit on a card (card detail) and across the wallet (Wallet Lab,
grouped: Dining & delivery · Travel & hotels · Tickets · Shopping ·
Subscriptions · Nice extras ($0)) is a row: "I'd use this" (default = the
survey result), "Worth to me: $___" (default = CardWise's value), the face
value and the reason. Edits are saved per card in
`profile.benefitOverrides` ({ cardId: { benefitId: { use, value } } }) and
win in `benefitBreakdown`: unticked → $0 ("You unticked it"); a typed value
is used as is and isn't cut by pools or the night budget. They feed every
screen and the optimizer, so the wallet and the plan re-rank. Card detail
shows live totals (Benefits you'd use · Card earns you · Fee · Net) and
"Reset to CardWise's estimate" per row and per card; the wallet list flags
overlaps ("Covered by the … already") and shows the hotel-night warning.

