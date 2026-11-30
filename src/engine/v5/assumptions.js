// Labels correspond to editable survey steps. Saved provenance survives
// normalization; an explicit edit clears the matching assumption.
export const ASSUMPTIONS = {
  "credit.score": ["credit", "credit is unknown; only cards needing 670 or less are considered"],
  "credit.newCards24mo": ["credit", "recent applications are unknown; confirm Chase 5/24 eligibility before applying"],
  isStudent: ["credit", "student eligibility is unconfirmed; student cards are excluded"],
  canAffordDeposit: ["credit", "deposit affordability is unconfirmed; secured cards are excluded"],
  paymentBehavior: ["credit", "payment habits are unconfirmed; rewards shown before any interest"],
  "travel.bags": ["travel", "you check no bags"],
  "travel.lounges": ["travel", "you do not want lounge access"],
  "travel.hotelNights": ["travel", "you have no paid hotel nights"],
  "travel.hotelChoice": ["travel", "no hotel program unless you choose one"],
  "travel.booking": ["travel", "you book directly"],
  "travel.companions": ["travel", "no lounge guests"],
  "travel.hotelBudget": ["travel", "hotel prices use an estimated budget until you enter yours"],
  "travel.hotelMarkup": ["travel", "estimated hotel prices include 8% portal markup"],
  "travel.hotelTaxes": ["travel", "estimated hotel prices include 15% taxes and fees"],
  "travel.breakfast": ["travel", "breakfast has no extra value"],
  "travel.onProperty": ["travel", "no on-property spending"],
  "travel.stayStyle": ["travel", "hotel stay style is unconfirmed"],
  "travel.airlinePerks": ["travel", "no unselected airline perks"],
  spend: ["spend", "unanswered spending categories are $0"],
  wants: ["spend", "you want cash back"],
  maxCards: ["credit", "a limit of six cards"],
  newCardComfort: ["credit", "at most three new cards"],
  rotatingActivation: ["spend", "you will not activate quarterly categories"],
  groceryStore: ["spend", "grocery merchants are unconfirmed; no supermarket bonus"],
  phonePlanShare: ["spend", "bills are unconfirmed; no phone-plan bonus"],
  memberships: ["fee", "no paid memberships"],
  biltCashAnnualUse: ["spend", "Bilt Cash only has value for unlocking housing points"],
  newCardThreshold: ["manage", "you'd manage a few cards: each card has to add more than $25 a year"],
};
/* Utilities: card fees are assumed unless they said their utility doesn't charge one. */
const utilityFeeAssumed = (profile) => !profile.utilityNoCardFee && (profile.spendYear?.phone || 0) * (1 - (profile.phonePlanShare ?? 0)) > 0;
const broadPartner = profile => ["travel", "both"].includes(profile.wants) && !(profile.assumedFields || []).includes("wants") && (profile.travel?.trips || 0) >= 4
  && !Object.values(profile.partnerPicks || {}).some(Array.isArray);
export const assumptionsFor = profile => [
  ...(profile.assumedFields || []).filter(key => ASSUMPTIONS[key]).map(key => ({ key, step: ASSUMPTIONS[key][0], label: ASSUMPTIONS[key][1] })),
  ...(utilityFeeAssumed(profile) ? [{ key: "utilityNoCardFee", step: "spend", label: "your utility charges about 2.5% to pay by card, so utilities are paid from your bank unless a card earns more than that (turn on “My utility doesn't charge a card fee” in Profile if yours doesn't)" }] : []),
  ...(broadPartner(profile) ? [{ key: "partnerPicks", step: "points", label: "you'd move bank points to Flying Blue (reachable from every bank) at a conservative 1.1¢ — pick your own partners to change this" }] : []),
];
