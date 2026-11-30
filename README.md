<div align="center">

# CardWise

**The credit-card wallet that pays you the most after fees, worked out from how you actually spend, travel and redeem.**

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![Vitest](https://img.shields.io/badge/Vitest-2%2C160%20tests%20passing-6E9F18?logo=vitest&logoColor=white)](#testing)
[![Firebase Hosting](https://img.shields.io/badge/Firebase-Hosting-FFCA28?logo=firebase&logoColor=black)](https://credit-card-optimizer-19762.web.app)
[![Held-out simulation](https://img.shields.io/badge/held--out%20simulation-5%2C000%20people%2C%200%20safety%20violations-2ea44f)](#simulations-and-validation)
[![Math audit](https://img.shields.io/badge/math%20audit-412%20plans%2C%200%20mismatches-2ea44f)](#simulations-and-validation)

**[Try it live](https://credit-card-optimizer-19762.web.app)** &nbsp;·&nbsp; [How it works](#how-recommendations-work) &nbsp;·&nbsp; [Validation](#simulations-and-validation) &nbsp;·&nbsp; [Methodology](docs/METHODOLOGY.md)

<br />

<img src="docs/assets/readme/home.webp" alt="CardWise Home: Your cards pay you $829 a year, after fees, 55% of your best wallet, with the two cards held shown as a stack" width="900" />

</div>

<br />

CardWise is not a "best cards" list. It asks how you spend, where you fly from, which hotels you use and which perks you would really use, then builds the set of cards that earns you the most **after annual fees**, and tells you the one thing to do next.

|   |   |
| --- | --- |
| **Only real value counts** | A $300 credit for something you would never buy counts as $0. A perk you would only try if it were free also counts as $0. |
| **Points at their real worth** | Valued through the airline or hotel partner you would transfer to, not a generic average. |
| **You set the bar** | Tell it how many cards you are willing to manage. Each new card has to add more than your bar ($0, $25 or $75 a year) after its fee. |
| **Every number shows its math** | Earning per category, each benefit, each fee. The next card's math adds up to its gain, to the dollar. |
| **Private by design** | Runs in your browser with no account and no AI calls. Share links leave out your credit score, balance, APR and payment habits. |

<br />

## Contents

[What it does](#what-it-does) · [The full survey](#the-full-survey-watch-your-wallet-being-built) · [How recommendations work](#how-recommendations-work) · [Hotel credits](#hotel-credits) · [Simulations and validation](#simulations-and-validation) · [Design](#design) · [Architecture](#architecture) · [Data sources](#data-sources-and-attribution) · [Privacy and security](#privacy-and-security) · [Getting started](#getting-started) · [Testing](#testing) · [Project structure](#project-structure) · [Limitations](#roadmap-and-limitations)

## What it does

The whole site is open on the first visit, so you can look around before answering anything. Start with the **quick survey** right on the front page (8 questions, about a minute) or the **full survey** (11 steps, about 6 minutes). Either way, every screen then switches to your own numbers. The screenshots use a synthetic example profile.

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/assets/readme/welcome.webp" alt="Front page: two ways to start, the quick survey here or the full survey" /><br /><b>Two ways to start.</b> The quick survey on the front page, with your wallet building beside it, or the full survey for the sharpest answer.</td>
    <td width="50%" valign="top"><img src="docs/assets/readme/home-next-move.webp" alt="Your next move: Get the Bilt Palladium, +$276 a year, beside the best card for each category" /><br /><b>Your next move.</b> One card, one gain number, the reason from its biggest category and the math behind it. Beside it, the best card for every category, with a note wherever a cap cuts a card off.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/assets/readme/hotels.webp" alt="Hotels: the directory of The Edit, Fine Hotels + Resorts and The Hotel Collection" /><br /><b>Hotels.</b> Every hotel in The Edit, Fine Hotels + Resorts and The Hotel Collection. Open one to price a stay: its dated price (never an estimate), nights, rewards on the best card and on yours, the program credit if you hold the card, and the cost after.</td>
    <td valign="top"><img src="docs/assets/readme/wallet-lab.webp" alt="Wallet Lab showing each card with its earning, credits and fees" /><br /><b>Wallet Lab.</b> Add or drop a card and every number moves. Which card to use where, and what to cancel or downgrade.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/assets/readme/explore.webp" alt="Explore: cards ranked by what they would add for you" /><br /><b>Explore</b> (inside Wallet Lab). The catalog of 130 cards from 18 issuers, ranked by what each would add to your wallet after its fee.</td>
    <td valign="top"><img src="docs/assets/readme/card-detail.webp" alt="Card detail: Bilt Palladium would add about $309 a year" /><br /><b>Card detail.</b> "Why this card?", the benefits you would use, nice extras and the full math.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/assets/readme/strategies.webp" alt="Strategies: card sets ranked for you" /><br /><b>Strategies.</b> Ready-made card sets (the Chase Trifecta, Amex Gold + Platinum and more), each valued for you. One tap sends one to Wallet Lab.</td>
    <td valign="top"><img src="docs/assets/readme/checkout.webp" alt="Checkout: best card for a Starbucks purchase" /><br /><b>Checkout.</b> Which card to use for a purchase right now, plus the best card you don't have. <b>Offers</b> sits in the same tab.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/assets/readme/hotels-map.webp" alt="Luxury hotel directory with The Edit, Fine Hotels + Resorts and The Hotel Collection" /><br /><b>Hotel map.</b> Where The Edit, Fine Hotels + Resorts and The Hotel Collection credits apply.</td>
    <td valign="top"><img src="docs/assets/readme/home.webp" alt="Home with Yearly and Monthly toggle and the share of your best wallet" /><br /><b>Home.</b> What your cards pay you, in a year or a month, and how close you are to your best wallet.</td>
  </tr>
</table>

Five tabs: **Home**, **Checkout** (with Offers), **Wallet Lab** (with Explore), **Hotels** and **Strategies**, plus **Profile** behind the avatar.

<p align="center">
  <img src="docs/assets/readme/wallet-lab-add-card.gif" alt="Animated: adding a Sapphire Preferred beside a Freedom Unlimited in Wallet Lab" width="640" /><br />
  <sub>Wallet Lab: add a card and the whole wallet re-values.</sub>
</p>

<details>
<summary><b>On a phone</b> (390 px wide)</summary>
<br />
<table>
  <tr>
    <td><img src="docs/assets/readme/phone-welcome.webp" alt="Front page on a phone" width="260" /></td>
    <td><img src="docs/assets/readme/phone-home.webp" alt="Home on a phone" width="260" /></td>
    <td><img src="docs/assets/readme/hotels-phone.webp" alt="Hotels on a phone" width="260" /></td>
  </tr>
</table>

One column, 20 px margins and a five-tab bottom bar that clears the home indicator.

</details>

## The full survey: watch your wallet being built

<img src="docs/assets/readme/survey-live.webp" alt="The full survey's spending step with the live wallet beside it: $728 a year, three cards, and a log of how each answer changed it" width="900" />

Beside every question of the full survey sits **your wallet so far**: the best set of cards for your answers, its value a year after fees, and a running log of how each answer changed it ("Spending +$728 a year · added Wells Fargo Autograph…"). Drag a spending slider and the wallet re-plans as you move it. The engine runs in a Web Worker, debounced to 150 ms, so the page never stutters. On a phone a one-line summary rides in the sticky header.

## How recommendations work

For any set of cards, CardWise works out:

```
value = earning + benefits you would use − annual fees − what a basic 2% card would earn
```

An exact branch-and-bound optimizer searches the catalog for the wallet with the highest value, within your fee limit, and only adds a new card if it clears **your bar for a new card** ("How many cards are you willing to manage?": as many as pay off = $0, a few = $25, keep it simple = $75; skipped = $25). Every screen reads one shared plan (`src/engine/v5/plan.js`), so Home, Wallet Lab and the survey never disagree. Skipped answers count cautiously and appear as editable "We assumed…" chips, and "Your plan depends on…" names the unanswered question that would change the plan most.

### Decision flow

```mermaid
flowchart TD
    A["Survey answers and assumptions"] --> B["Normalize profile"]
    B --> C{"Carries a balance?"}
    C -- "Yes" --> D["Pay down first: no fee cards, no applications"]
    C -- "No" --> E["Eligibility filter"]
    E --> E1["Credit score bands, student, waitlist, Chase 5 over 24"]
    E1 --> F{"Any eligible unsecured card?"}
    F -- "No, score under 600" --> G["Ask: can you afford a refundable deposit?"]
    G --> G1["Yes: no fee secured card, else a next step"]
    F -- "Yes" --> H["Exact optimizer: best wallet by net value"]
    H --> H1["Each new card must clear your bar: 0, 25 or 75 dollars a year"]
    H1 --> I["Practical rules"]
    I --> I1["Foundation card first if you hold no catch-all"]
    I1 --> I2["Prefer a catch-all in a near tie, 25 dollars a year or less"]
    I2 --> I3["Skipped rewards goal keeps Chase points flexible"]
    I3 --> J["Order applications: one every 6 months, foundation first"]
    J --> K["Shared plan: keep, get next, later, skip"]
    D --> K
    G1 --> K
    K --> L["Home, Wallet Lab, Strategies, Explore, Checkout, Hotels"]
```

1. **Eligibility first.** A card you couldn't be approved for is never recommended. Student cards go only to students, waitlisted cards are never applications, and Chase cards are skipped at 5 or more new cards in 24 months.
2. **Balance-carrier guard.** If you carry a balance (45% of people in the Federal Reserve SHED survey), no annual-fee card and no new application are suggested, and the first step is paying it down.
3. **Deposit question.** Under a 600 score (or no history) with no eligible unsecured card, CardWise asks whether you can afford a refundable deposit before suggesting a secured card.
4. **Your bar for a new card.** Each new card must add more than your bar a year, after its fee. A Chase card that uses a 5/24 slot you need adds $50 to it, and a big loan 12–24 months away adds $250 (one within 12 months holds new cards until after it).
5. **Utility card fees.** Most utilities charge about 2.5% to pay by card, so utilities are paid from the bank unless a card earns more than the fee. A Profile switch ("My utility doesn't charge a card fee") removes it.
6. **Practical rules** (`src/engine/v5/practical.js`). When the numbers are close, a careful adviser sometimes chooses differently: a no-fee **foundation card** first, **Chase 5/24** ordering only when it can bind, and a **catch-all** over a category card in a near tie. All are capped at $25 a year of modeled value.
7. **Timeline.** One new card every 6 months, foundation first, held until after a big loan: card 1 now, card 2 in 6 months.

<details>
<summary><b>Methodology deep dive: formulas and modeling choices</b></summary>

- **Earning.** An exact linear program routes each spending category across your cards at their net return (rate × value per point in this wallet, minus any card fee), respecting caps and pick-your-category rules. Overflow falls to the next best card.
- **Benefits.** Face value × how likely you are to use it, from your own habit answers. "Would start if free" counts $0. Lounges, Global Entry, CLEAR and protections are de-duplicated across a wallet.
- **Points.** Valued through the transfer partner you would use. For people who chose travel, fly 4+ times a year and named no partner, points that can transfer are valued at a conservative 1.1¢ (Flying Blue, reachable from Chase, Amex, Citi, Capital One, Bilt and Wells Fargo). It shows in "We assumed…" and can be changed.
- **Hotel credits.** A credit C is valued as `clamp(C − nights × max(0, P − B), 0, C)`, where B is what you would pay a night anyway and P is the hotel's realistic price (your saved quote, a dated program price or a public-rate estimate). Each credit's own rules apply: half-year periods, minimum nights and separate stays.
- **Fees.** Steady-state annual fee plus any required membership. New cards must also clear your bar.

The full method and every modeling default: **[docs/METHODOLOGY.md](docs/METHODOLOGY.md)**. The practical rules with before-and-after numbers: **[docs/PRACTICAL_RULES_REPORT.md](docs/PRACTICAL_RULES_REPORT.md)**.

</details>

## Hotel credits

Two premium cards carry hotel credits that only work at specific programs. CardWise values them with one shared hotel-credit engine, using the rules each issuer states, with the issuer page and the date it was read recorded in the card data.

| Card | Credit | Where it applies | Rules modeled |
| --- | --- | --- | --- |
| Chase Sapphire Reserve | **$500** The Edit credit | The Edit (Chase) | $250 per prepaid stay of 2+ nights, two stays a year |
| Chase Sapphire Reserve | **$250** Select Hotels credit (2026 only) | Select Hotels | Prepaid, 2+ nights, ends 2026-12-31 |
| Amex Platinum | **$600** Lodging Credit | Fine Hotels + Resorts, The Hotel Collection, prepaid Airbnb Luxe via Amex Travel | $300 January–June and $300 July–December. The Hotel Collection and Airbnb Luxe need 2+ nights; Fine Hotels + Resorts needs 2+ nights from 2027-01-01. |

A credit is worth what it saves you, not its face value: a $300 credit at a $500-a-night hotel is not worth $300 to someone who usually pays $200. The **Hotels** tab lists each program's properties (names, cities and map positions only); mark one "I'd stay here", "Too expensive" or "Not my style" and the credits re-value.

## Simulations and validation

Each result below is reproducible from the repository.

| Check | Population | Result |
| --- | --- | --- |
| Test suite | 140 files | **2,160 tests passing** |
| Math audit | 412 plans recomputed from their parts | **0 mismatches** across 2,773 earning rows and 780 strategy valuations |
| Training personas | 200 hand-written profiles, 200 known-answer replays and 12 balance carriers | Every changed plan documented |
| Held-out population | **5,000** synthetic people drawn from U.S. distributions | **0** violations on all 8 safety checks |

<details open>
<summary><b>Held-out population: 5,000 people the planner never saw during tuning</b></summary>
<br />

The rules were tuned while looking at the 200 hand-written personas, so those are a *training set*. `scripts/simulate-population.mjs` draws a separate synthetic population (seed 20261126). Credit bands come from Experian, the share carrying a balance (45%) from the Federal Reserve's SHED survey, and spending by income quintile from the BLS Consumer Expenditure Survey. Card share of each category, renting, travel, subscriptions, cards held and skipped questions are labelled assumptions.

**Safety checks, all 5,000 people:** balance carriers given an annual-fee card **0** · told to apply **0** · first step not paying down **0** · ineligible new cards **0** · student cards for non-students **0** · waitlisted cards as applications **0** · plans whose totals don't add up **0** · first-card seekers left with no next step **0**.

```mermaid
pie showData title First application, held-out population (percent of 5,000)
    "No new application" : 57.1
    "Wells Fargo Active Cash" : 13.4
    "Amex Blue Cash Everyday" : 8.2
    "Chase Freedom Rise" : 6.2
    "US Bank Altitude Go" : 5.6
    "All other cards" : 9.5
```

"No new application" covers balance carriers (45% of the population, told to pay down first), the deposit question, and people whose current cards already beat every addition by more than their bar.

```mermaid
xychart-beta
    title "Average annual fees in the plan, by income quintile (USD a year)"
    x-axis ["Q1 lowest", "Q2", "Q3", "Q4", "Q5 highest"]
    y-axis "USD a year" 0 --> 40
    bar [18, 20, 23, 26, 33]
```

```mermaid
xychart-beta
    title "Average net value a year after fees, by life stage (USD)"
    x-axis ["Student", "Rebuilding", "Retiree", "Young pro", "Family", "Mid-career", "Frequent traveler"]
    y-axis "USD a year" 0 --> 900
    bar [189, 232, 440, 465, 584, 590, 867]
```

Fees rise with income, as they should: premium cards are recommended where spending and travel pay for them.

</details>

<details open>
<summary><b>The bar for a new card: $0, $25 or $75</b></summary>
<br />

The same 5,000 people at each answer to "How many cards are you willing to manage?", with the same random draws, so the columns compare person by person (`node scripts/population/thresholds.mjs`).

| Measure | As many as pay off ($0) | A few ($25, default) | Keep it simple ($75) |
| --- | ---: | ---: | ---: |
| Average net a year | $503 | $502 | $481 |
| Rewards earned a year | $485 | $484 | $465 |
| Cards per person | 2.48 | 2.46 | 2.03 |
| New cards per person | 1.42 | 1.40 | 0.98 |
| Told to apply for a card | 43.3% | 42.9% | 37.2% |
| Realized net when true spending differs (±35%) | $501 | $500 | $479 |
| Regret against an oracle | $2.55 | $2.66 | $5.67 |
| Wallet changes when spending is re-entered (±5%) | 3.1% | 3.0% | 2.8% |
| Plans that differ from the default | 2.4% | — | 25.7% |
| Safety violations | 0 | 0 | 0 |

Going from $25 to $0 changes few plans and adds about one card where it does (+$22 a year). Going to $75 changes about a quarter of plans: about 1.7 fewer cards where it does, for $84 a year less. That is the trade the person chose.

</details>

<details>
<summary><b>Do the practical rules help? Training vs held-out, against an oracle</b></summary>
<br />

People misjudge their own spending, so each person is re-run 10 times with an independent lognormal error per category (σ = 0.35, about ±35%). The wallet recommended from the *stated* numbers is valued on the *true* numbers, and an oracle that knows the true spending gives the regret.

| Measure | Held-out (5,000) | Training (200) |
| --- | ---: | ---: |
| Plans the practical rules change | 37 (0.7%) | 7 (3.5%) |
| Realized net a year, rules on | $500 | $708 |
| Realized net a year, rules off | $500 | $709 |
| Rules on minus off, per person per year | −$0.04 | −$0.34 |
| Average regret vs oracle, rules on | $2.66 | $3.98 |
| Average regret vs oracle, rules off | $2.63 | $3.80 |
| Promised minus realized (optimizer's curse) | $2 | $4 |
| Wallet changes after a ±5% re-estimate of spending | 3.0% | 1.5% |

**Reading it honestly**

- **The practical rules are value-neutral.** Under spending error they cost cents per person per year and change fewer than 1 plan in 100. They stay for reasons the simulation doesn't price: one simple card is easier to use correctly, approval is easier, and Chase points keep the Sapphire upgrade path open.
- **The training personas are edge-case heavy.** The rules fire about 5× as often on them, and regret is about 1.5× higher. They are good stress tests, but population conclusions come from the held-out run.
- **The optimizer's curse is small:** a few dollars a year, so recommended values aren't materially inflated by picking the best of several noisy estimates.

**Limits.** Spending error is modeled per category and independently, so correlated error and checkout behaviour aren't modeled. Approval is modeled by score bands and issuer rules, not bank underwriting.

Details: [docs/POPULATION_SIMULATION.md](docs/POPULATION_SIMULATION.md). Raw numbers: [docs/population-simulation-results.json](docs/population-simulation-results.json), [docs/population-thresholds-results.json](docs/population-thresholds-results.json). Dataset for your own analysis: [docs/data/ml/](docs/data/ml/README.md).

</details>

<details>
<summary><b>Math audit and reproduction commands</b></summary>
<br />

`npm run audit:math` recomputes 412 plans from their parts (the 200 original profiles, 200 known-answer replays and 12 balance carriers). It checks that each earning row is dollars × rate × point value minus any card fee; that earning, benefits and fees each equal the sum of their parts and net = earning + benefits − fees; that the plan's net equals the shared wallet valuation; that no credit is counted above face value; that no spending is routed twice; and that strategy figures match the wallet valuation. Result: 0 mismatches.

```bash
node scripts/simulate.mjs                 # the 200 training personas, replays and balance carriers
node scripts/simulate-population.mjs      # the 5,000-person held-out population
node scripts/population/thresholds.mjs    # the same population at a $0 / $25 / $75 bar
node scripts/population/report.mjs        # the report tables
npm run audit:math                        # recompute 412 plans from their parts
```

</details>

## Design

The **Champagne** design: a warm charcoal ground, ivory type and one champagne accent, used in only four places: the next move's gain, the primary button, the progress bar and the active tab.

| | |
| --- | --- |
| **Type** | Inter Tight 400 / 500 / 600, tabular figures on every amount |
| **Palette** | `#1C1A17` ground · `#23201C` panels · `#F0EBE2` ink · `#D6CFC3` body · `#ADA496` muted · `#DCC6A0` accent |
| **Shape** | 2 px corners on photos and buttons, 10 px on card art; no gradients, glows or blur |
| **Layout** | Phone: one column and a five-tab bottom bar. Laptop (768 px+): top navigation and a 1200 px grid |
| **Motion** | 150 ms opacity and transform only, and none at all under "reduce motion" |
| **Access** | Real buttons and labels, `aria-expanded` / `aria-pressed`, 44 px touch targets, a 2 px focus ring, text contrast of at least 4.5:1 |

Category thumbnails are Pexels photos ([credits](public/images/CREDITS.md)); hotels are only ever shown with their own photo. Card art is never shown wider than its natural size ([images still to replace](docs/card-art-todo.md)).

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (React 18 + Vite)"]
        S["Survey"] --> N["normalizeProfile"]
        N --> O["Optimizer + practical rules"]
        O --> P["Shared plan: plan.js"]
        P --> U["Screens: Home, Wallet Lab, Explore, Strategies, Checkout, Hotels"]
        D[("Card catalog, point values, hotel data")] --> O
        W["Web Worker: what-if plans"] -.-> P
    end
    subgraph Local["Your machine (optional)"]
        X["Chrome extension"] --> C["Local connector: Node + Playwright"]
        C --> V[("Encrypted session vault")]
    end
    B["Your bank's own site"] --- X
    C --> B
    F["Firebase: Hosting, Auth, Firestore, Functions"] --- Browser
    U -. "Offers" .-> C
```

- **Engine** (`src/engine/v5/`): framework-free and pure. Valuation, exact routing, optimizer, plan and explanations. `homeModel.js` turns a plan into what Home and Hotels show.
- **Web Worker** (`plan.worker.js`): reruns the plan off the main thread for "Try another spend" and the full survey's live wallet.
- **Data** (`src/data/`): the card catalog, point values, transfer partners, airports, perk habits and hotels.
- **Connector and extension:** optional. They bring your bank's card-linked offers into Offers.
- **Firebase:** serves the static build and handles sign-in and saved profiles.

## Data sources and attribution

Card terms come from each issuer's own pages; every credit records the page it was read from and the date. Full text and licences: **[docs/THIRD_PARTY.md](docs/THIRD_PARTY.md)**.

| Data | Source | Use |
| --- | --- | --- |
| Card terms and credits | Issuer pages (read and dated in the card data) | Catalog and valuation |
| Credit score bands | Experian, 2025 FICO score distribution | Held-out simulation |
| Share carrying a balance | Federal Reserve, Economic Well-Being of U.S. Households (SHED) | Simulation and balance-carrier guard |
| Spending by income quintile | BLS Consumer Expenditure Survey 2024 | Simulation |
| Utility card fees | Published utility payment fees (sources in [METHODOLOGY.md](docs/METHODOLOGY.md)) | The 2.5% utilities default |
| Airline routes | US DOT BTS T-100 Segment, 2025-09 to 2026-08, public domain | Airline inference from your airport |
| Store brands | [name-suggestion-index](https://github.com/osmlab/name-suggestion-index), BSD-3-Clause | Checkout search |
| Nearby stores, geocoding | OpenStreetMap contributors (Overpass and Nominatim), ODbL | Checkout "Near me", hotel map |
| Hotel program lists | AwardHelper and edithotelsearch.com, **facts only** | Hotels |
| Premium hotel nightly rates | nextcard city guides (dated snapshots, 10 cities) | Valuing hotel credits |
| Photographs | [Pexels](public/images/CREDITS.md) (spending-category thumbnails only); Wikimedia Commons (hotel photos, credited beside each hotel) | Home, Hotels |
| Fonts | Inter Tight via @fontsource (SIL OFL 1.1) | Self-hosted |
| Card images | Issuers' artwork, to identify each card in this non-commercial project | Profile can switch to CardWise's own designed faces |

<details>
<summary><b>Hotel directory: what is and isn't published</b></summary>
<br />

The directory lists every hotel in The Edit (Chase Sapphire Reserve), Fine Hotels + Resorts and The Hotel Collection (Amex), so cardholders can see where those credits apply. The public build holds **facts only**: name, city, country, region, programs and coordinates. No prices, perk text, issuer URLs or workbook; a test (`src/__tests__/hotelPublicBoundary.test.js`) fails if any other field appears. Written permission from AwardHelper and edithotelsearch is still outstanding; on a takedown request the entries are removed and the build regenerated. Amex Travel and Chase are not scraped, because their terms prohibit automated access.

</details>

## Privacy and security

- **Your answers stay in your browser** unless you sign in, in which case your profile is saved to your own Firebase account.
- **Share links leave out the private parts:** no credit score, balance, APR or payment behavior. Whoever opens the link sees those as assumptions; your own link still reopens with your answers.
- **Your bank login happens on your bank's own page.** The connector never sees or stores a password, only an encrypted session (AES-256-GCM, per user and per bank). The Chrome extension never runs on a sign-in page, has no cookie access, keeps only the last 4 digits a page shows, and asks only for `storage`.
- **The connector token never ships in the web bundle.** After every build, `scripts/check-dist-secrets.mjs` fails if `dist/` contains the token name or any nonempty `.env.local` value. Rotate the token and vault key with `npm run keys`.
- **Local files stay local.** `.env` files and the large personal hotel lists are git-ignored.

More in [connector/README.md](connector/README.md) and [extension/README.md](extension/README.md).

## Getting started

```bash
git clone https://github.com/SHLEW06/CardWise.git
cd CardWise
npm install
npm run dev            # http://localhost:5173
```

Optional bank-offer sync: `npm run dev:all` starts the app and the local connector ([connector/README.md](connector/README.md)); then load [extension/](extension/README.md) unpacked in Chrome.

Deploy: `npm run deploy` (build, secret scan, `firebase deploy`).

<details>
<summary><b>All npm scripts</b></summary>
<br />

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server (builds the card-art manifest first) |
| `npm run dev:all` | App plus local connector together |
| `npm run build` | Production build, then the dist secret scan |
| `npm run preview` | Serve the production build locally |
| `npm run deploy` | Build, then `firebase deploy` |
| `npm test` | Vitest, run once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:extension` | Chrome extension tests (Node test runner) |
| `npm run test:connector` | Connector tests, including a mock-bank login, sync and add flow |
| `npm run test:all` | All three suites |
| `npm run audit:math` | Recompute 412 plans from their parts |
| `npm run audit:cards`, `audit:v7c` | Card data audits |
| `npm run golden` | Golden-profile report |
| `npm run connector` | Start the connector alone |
| `npm run keys` | Rotate the connector token, keeping its vault key |
| `npm run calibrate`, `extension:calibrations` | Connector bank-page calibration |
| `npm run art`, `art:missing`, `art:fetch`, `art:sources` | Card-art manifest and sources |
| `npm run brands` · `routes` · `hotels` · `hotel-db` · `hotels:public` | Rebuild store brands, airline routes and hotel data |
| `node scripts/simulate-population.mjs` | The 5,000-person held-out population |
| `node scripts/population/thresholds.mjs` | The population at a $0 / $25 / $75 bar |
| `node scripts/readme/shoot.mjs` | Retake the README screenshots (dev server and Chrome) |
| `node scripts/screens/champagne.mjs` | Home and Hotels at 390×844 and 1440×900 |

</details>

## Testing

```bash
npm test                  # 140 files, 2,160 tests: engine, UI and the 200-persona regressions
npm run test:extension    # Chrome extension
npm run test:connector    # connector, incl. a full login, sync and add flow against a mock bank
npm run audit:math        # 412 plans recomputed from their parts, 0 mismatches
```

On a busy machine, `npx vitest run --maxWorkers=4` keeps the slowest engine tests inside their time limits. The connector tests use Chrome (`CHROME_CHANNEL=chrome` by default). Some hotel-workbook tests skip themselves on a fresh clone because the local-only workbook isn't in the repository.

## Project structure

```
src/
  engine/v5/       valuation, routing, optimizer, practical rules, plan, hotel credits,
                   homeModel (Home and Hotels), plan.worker (what-if plans)
  engine/          shared profile defaults and helpers
  data/            card catalog (cards/), point values, partners, airports, perk habits, hotels
  components/
    champagne/     Home, Hotels, next move, categories, card stack, live wallet
    v5/ v6/ v7/    shell, survey, Wallet Lab, Explore, Checkout, Strategies, card detail
  state/           profile persistence (local first, Firestore when signed in)
  styles/          CSS (champagne.css is the current design layer)
  __tests__/       Vitest suites
public/images/     Pexels photos (hotels/, categories/) and CREDITS.md
connector/         local bank-offer connector (Node, Playwright, encrypted vault, mock bank)
extension/         Chrome extension for Amex and Chase offers
functions/         Firebase Functions
scripts/           builders, audits, simulations (population/), screenshots (readme/, screens/)
docs/              methodology, simulation and audit reports, README images (assets/readme/)
```

## Roadmap and limitations

- **Modeled, not guaranteed.** Values depend on the spending and habits you enter and on dated point values and credit terms. Skipped answers are assumed conservatively and listed.
- **Approval is a model** of score bands and issuer rules such as Chase 5/24, not bank underwriting.
- **Hotel prices are snapshots**, dated planning observations rather than live quotes. The Hotels stay calculator uses the prices you pick.
- **Card art:** 98 of the 114 issuer images are under 600 px wide and show small on a laptop ([list](docs/card-art-todo.md)).
- **Hotel list permissions** from the two list sites are still outstanding.
- **U.S. cards only**, from a snapshot catalog (130 cards, 18 issuers).
- **Bank offers** need the optional local connector or Chrome extension.

## Disclaimer

CardWise is a personal project, not financial advice. Card terms, credits and point values change often, so check the issuer's current terms before applying. Card images are the issuers' artwork, used only to identify each card in this non-commercial project.

<sub>Personal project, 2026.</sub>
