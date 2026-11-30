/* Hotels (shared by Home and the Hotels tab): filter chips, the stays (a
   scroll-snap carousel on a phone, a grid on a laptop) with a save heart,
   and the selected stay: nights 1–14, a price a night ($200 / $350 / $500 or
   your own), and what it earns on the best hotel card on the market vs your
   best card for hotels — from the engine (stayCalc). Stays are labelled by
   style only: our hotel data has no styles or prices, so nothing is named,
   priced or credited that we don't know. */
import React, { useId, useMemo, useState } from "react";
import { Heart } from "lucide-react";
import { Photo } from "./Art.jsx";
import { HOTEL_STAYS, STAY_STYLES, STYLE_LABEL, stayPhoto } from "../../data/hotelStays.js";
import { stayCalc, STAY_PRICES, NIGHTS_MIN, NIGHTS_MAX, clampNights, money, pctText } from "../../engine/v5/homeModel.js";
import { BY_ID } from "../../data/cards/index.js";
import { cardDisplayName } from "../../data/cardNames.js";

export const SAVED_STAYS_KEY = "cw.champagne.savedStays";
export function readSaved() {
  try {
    const v = JSON.parse(localStorage.getItem(SAVED_STAYS_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => HOTEL_STAYS.some((s) => s.id === x)) : [];
  } catch { return []; }
}
function writeSaved(ids) {
  try { localStorage.setItem(SAVED_STAYS_KEY, JSON.stringify(ids)); } catch { /* not saved */ }
}

function StayResult({ profile, nights, nightly }) {
  const r = useMemo(() => stayCalc({ nights, nightly, profile }), [profile, nights, nightly]);
  const row = (label, x, testId) => (
    <tr data-testid={testId}>
      <th scope="row">{label}</th>
      <td>{x ? <><b>{cardDisplayName(BY_ID[x.cardId])}</b><span className="num">{pctText(x.pct)} · {money(x.back)} back</span></> : "You don't hold a card yet"}</td>
    </tr>
  );
  return (
    <div aria-live="polite">
      <table className="ch-results" data-testid="stay-results">
        <caption className="ch-muted" style={{ textAlign: "left", paddingBottom: 8 }}>
          {nights} night{nights === 1 ? "" : "s"} × {money(nightly)} = <span className="num" data-testid="stay-total">{money(r.total)}</span>
        </caption>
        <tbody>
          {row("Best hotel card on the market", r.market, "stay-market")}
          {row("Your best card for hotels", r.owned, "stay-owned")}
          <tr className="is-total"><th scope="row">Difference</th><td className="num" data-testid="stay-diff">{money(r.diff)}</td></tr>
        </tbody>
      </table>
      <p className="ch-faint">Rates for booking direct with the hotel.</p>
    </div>
  );
}

export default function HotelStays({ profile, headingLevel = 2, title = "Hotels" }) {
  const [style, setStyle] = useState("all");
  const [saved, setSaved] = useState(readSaved);
  const [selected, setSelected] = useState(HOTEL_STAYS[0].id);
  const [nights, setNights] = useState(3);
  const [nightly, setNightly] = useState(350);
  const [custom, setCustom] = useState("");
  const hid = useId();
  const H = `h${headingLevel}`;
  const stays = HOTEL_STAYS.filter((s) => style === "all" || s.style === style);
  const stay = HOTEL_STAYS.find((s) => s.id === selected) || HOTEL_STAYS[0];
  const toggleSave = (id) => {
    const next = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
    setSaved(next); writeSaved(next);
  };
  const onCustom = (v) => {
    setCustom(v);
    const n = Math.round(Number(v));
    if (Number.isFinite(n) && n > 0) setNightly(Math.min(n, 100000));
  };
  return (
    <section className="ch-hotels" aria-labelledby={hid} data-testid="hotel-stays">
      <div className="ch-hotels-head">
        <H className="ch-h2" id={hid}>{title}</H>
        <div className="ch-chips" role="group" aria-label="Show stays">
          {STAY_STYLES.map((s) => (
            <button key={s.key} type="button" className="ch-chip" aria-pressed={style === s.key} onClick={() => setStyle(s.key)}>{s.label}</button>
          ))}
        </div>
      </div>
      <div className="ch-hotels-body">
        <div className="ch-stays-wrap">
          <ul className="ch-stays" aria-label="Stays">
            {stays.map((s) => {
              const isSaved = saved.includes(s.id);
              return (
                <li key={s.id}>
                  <article className="ch-stay" data-testid={`stay-${s.id}`}>
                    <button type="button" className="ch-stay-pick" aria-pressed={selected === s.id} onClick={() => setSelected(s.id)}>
                      <Photo base={stayPhoto(s)} alt={s.alt} sizes="(min-width: 768px) 240px, 78vw" />
                      <span className="ch-stay-name">{STYLE_LABEL[s.style]}</span>
                    </button>
                    <button type="button" className="ch-heart" aria-pressed={isSaved} data-testid="save-stay"
                      aria-label={`${isSaved ? "Saved" : "Save"}: ${STYLE_LABEL[s.style].toLowerCase()}, ${s.alt.charAt(0).toLowerCase()}${s.alt.slice(1)}`}
                      onClick={() => toggleSave(s.id)}>
                      <Heart size={18} aria-hidden="true" />
                    </button>
                  </article>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="ch-panel ch-stay-panel" data-testid="stay-panel">
          <Photo base={stayPhoto(stay)} alt={stay.alt} sizes="(min-width: 768px) 420px, 90vw" />
          <p className="ch-stay-name">{STYLE_LABEL[stay.style]}</p>
          <div className="ch-field">
            <span className="ch-muted" id={`${hid}-n`}>Nights</span>
            <div className="ch-stepper" role="group" aria-labelledby={`${hid}-n`}>
              <button type="button" aria-label="One night fewer" disabled={nights <= NIGHTS_MIN} onClick={() => setNights((n) => clampNights(n - 1))}>−</button>
              <output aria-live="polite" data-testid="stay-nights">{nights} night{nights === 1 ? "" : "s"}</output>
              <button type="button" aria-label="One night more" disabled={nights >= NIGHTS_MAX} onClick={() => setNights((n) => clampNights(n + 1))}>+</button>
            </div>
          </div>
          <fieldset className="ch-field">
            <legend>Price a night</legend>
            <div className="ch-chips">
              {STAY_PRICES.map((p) => (
                <button key={p} type="button" className="ch-chip" aria-pressed={!custom && nightly === p} onClick={() => { setCustom(""); setNightly(p); }}>{money(p)}</button>
              ))}
              <label className="ch-custom">
                <span>Your own $</span>
                <input type="number" inputMode="numeric" min="1" step="1" value={custom} aria-label="Your own price a night, in dollars"
                  onChange={(e) => onCustom(e.target.value)} />
              </label>
            </div>
          </fieldset>
          <StayResult profile={profile} nights={nights} nightly={nightly} />
        </div>
      </div>
    </section>
  );
}
