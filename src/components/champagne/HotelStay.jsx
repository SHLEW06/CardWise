/* A stay at a real program hotel (Champagne): its photo, name and program,
   the nightly price from a dated snapshot when there is one (never an
   estimate: otherwise the field is empty for the person to fill), nights,
   rewards on the best card on the market and on their best card (stayCalc),
   the program credit when they hold the card that earns it, and the cost
   after rewards and credits. Used by Home's row 3, the hotel directory and
   (in dev) the workbook gallery. */
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, X } from "lucide-react";
import { hotelStay, datedNightly, money, pctText, clampNights, NIGHTS_MIN, NIGHTS_MAX, PROGRAM_NAME } from "../../engine/v5/homeModel.js";
import { FEATURED_HOTELS } from "../../data/hotels/featuredHotels.generated.js";
import { BY_ID } from "../../data/cards/index.js";
import { cardDisplayName } from "../../data/cardNames.js";

const nameOf = (id) => cardDisplayName(BY_ID[id]);

/** A hotel photo: the Wikimedia thumbnail first, the original if it fails,
 *  then a quiet placeholder (never an empty box). `photo` is {src|url, …}. */
export function HotelPhoto({ hotel, eager = false, className = "ch-photo", width = 960 }) {
  const list = useMemo(() => photoSources(hotel?.photo, width), [hotel, width]);
  const [step, setStep] = useState(0);
  useEffect(() => setStep(0), [list]);
  if (!list[step]) return <div className={`${className} ch-photo-missing`} role="img" aria-label={`No photo of ${hotel?.name}`}><span>{hotel?.city}</span></div>;
  return <img className={className} src={list[step]} alt={`${hotel.name}, ${hotel.city}`} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setStep((n) => n + 1)} />;
}
/* Wikimedia photos at a standard thumbnail width (500 for cards, 960 for the
   dialog and hero), then larger, then the original file. */
export function photoSources(photo, width = 960) {
  const src = photo?.src || photo?.url;
  if (!src) return [];
  const orig = src.match(/^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/(?!thumb\/)([0-9a-f])\/([0-9a-f]{2})\/([^/]+)$/);
  if (orig) {
    const t = (w) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${orig[1]}/${orig[2]}/${orig[3]}/${w}px-${orig[3]}`;
    return [...new Set([t(width), t(960), src])];
  }
  const thumb = src.match(/^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/thumb\/.+\/)(\d+)px-([^/]+)$/);
  if (thumb && Number(thumb[2]) > width) return [`${thumb[1]}${width}px-${thumb[3]}`, src];
  return [src];
}
export const photoCreditText = (p) => (p ? `Photo: ${p.author || "Wikimedia Commons"} · ${p.license || ""}`.trim() : "");

/** The calculator itself (no dialog chrome). */
export function HotelStayPanel({ hotel, profile, headingId }) {
  const id = useId();
  const snap = useMemo(() => datedNightly(hotel, profile), [hotel, profile]);
  const [nights, setNights] = useState(2);
  const [price, setPrice] = useState(snap ? String(snap.nightly) : "");
  useEffect(() => setPrice(snap ? String(snap.nightly) : ""), [snap]);
  const nightly = Math.max(0, Math.round(Number(price) || 0));
  const r = useMemo(() => (nightly > 0 ? hotelStay({ hotel, nights, nightly, profile }) : null), [hotel, nights, nightly, profile]);
  const photo = hotel.photo;
  return (
    <div className="ch-hotel" data-testid="hotel-stay">
      <HotelPhoto hotel={hotel} eager />
      {photo && <p className="ch-faint">{photo.page || photo.filePage ? <a href={photo.page || photo.filePage} target="_blank" rel="noreferrer">{photoCreditText(photo)}</a> : photoCreditText(photo)}</p>}
      <div>
        <p className="ch-muted">{[hotel.city, hotel.country].filter(Boolean).join(", ")}</p>
        <h2 className="ch-h2" id={headingId}>{hotel.name}</h2>
        <p className="ch-muted" data-testid="hotel-programs">{hotel.programs.map((p) => PROGRAM_NAME[p]).join(" · ")}</p>
      </div>
      <div className="ch-field">
        <label className="ch-muted" htmlFor={`${id}-p`}>Nightly price</label>
        <span className="ch-custom"><span>$</span><input id={`${id}-p`} type="number" inputMode="numeric" min="1" step="1" value={price} placeholder="" onChange={(e) => setPrice(e.target.value)} data-testid="hotel-price" /></span>
        <p className="ch-faint" data-testid="hotel-price-note">{snap ? snap.label : "No dated price for this hotel yet: enter the nightly price you see."}</p>
      </div>
      <div className="ch-field">
        <span className="ch-muted" id={`${id}-n`}>Nights</span>
        <div className="ch-stepper" role="group" aria-labelledby={`${id}-n`}>
          <button type="button" aria-label="One night fewer" disabled={nights <= NIGHTS_MIN} onClick={() => setNights((n) => clampNights(n - 1))}>−</button>
          <output aria-live="polite" data-testid="stay-nights">{nights} night{nights === 1 ? "" : "s"}</output>
          <button type="button" aria-label="One night more" disabled={nights >= NIGHTS_MAX} onClick={() => setNights((n) => clampNights(n + 1))}>+</button>
        </div>
      </div>
      {r && (
        <div aria-live="polite">
          <table className="ch-results" data-testid="stay-results">
            <caption className="ch-muted ch-results-cap">{r.nights} night{r.nights === 1 ? "" : "s"} × {money(r.nightly)} = <span className="num" data-testid="stay-total">{money(r.total)}</span> before taxes</caption>
            <tbody>
              <tr data-testid="stay-market"><th scope="row">Best card on the market, booked direct</th><td><b>{nameOf(r.market.cardId)}</b><span className="num">{pctText(r.market.pct, r.total)} · {money(r.market.back)} back</span></td></tr>
              <tr data-testid="stay-owned"><th scope="row">Your best card, booked direct</th><td>{r.owned ? <><b>{nameOf(r.owned.cardId)}</b><span className="num">{pctText(r.owned.pct, r.total)} · {money(r.owned.back)} back</span></> : "You don't hold a card yet"}</td></tr>
              {r.credit && (
                <tr data-testid="stay-credit"><th scope="row">{r.credit.programName} credit, booked through the program with your {nameOf(r.credit.cardId)}</th>
                  <td><b className="num">{money(r.credit.amount)} credit</b><span className="num">+ {pctText(r.credit.pct, r.total)} · {money(r.credit.back)} back</span></td></tr>
              )}
              <tr className="is-total" data-testid="stay-after"><th scope="row">Cost after rewards{r.credit ? " and credits" : ""}</th><td className="num">{money(r.after)}</td></tr>
            </tbody>
          </table>
          <p className="ch-faint">{r.path === "credit" ? `Best with ${/^The /.test(r.credit.programName) ? "" : "the "}${r.credit.programName} credit on your ${nameOf(r.credit.cardId)}.` : r.credit ? "Booking direct on your best card beats the credit here." : `No ${hotel.programs.map((p) => PROGRAM_NAME[p]).join(" or ")} credit in your wallet.`} Rates for booking direct with the hotel; prices before taxes and fees.</p>
        </div>
      )}
    </div>
  );
}

/** The calculator in a dialog. */
export function HotelStayDialog({ hotel, profile, onClose }) {
  const headingId = useId();
  const box = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const prev = document.activeElement;
    box.current?.querySelector("button")?.focus();
    const key = (e) => { if (e.key === "Escape") onCloseRef.current(); };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); prev?.focus?.(); };
  }, []);
  const node = (
    <div className="v5 champagne ch-dialog-wrap" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ch-dialog" role="dialog" aria-modal="true" aria-labelledby={headingId} ref={box} data-testid="hotel-dialog">
        <button type="button" className="ch-dialog-close" aria-label="Close" onClick={onClose}><X size={20} aria-hidden="true" /></button>
        <HotelStayPanel hotel={hotel} profile={profile} headingId={headingId} />
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(node, document.body) : node;
}

/** Home row 3: three real program hotels with photos, and the way to all. */
export function FeaturedHotels({ profile, onOpenHotels }) {
  const [open, setOpen] = useState(null);
  const hid = useId();
  return (
    <section className="ch-featured" aria-labelledby={hid} data-testid="featured-hotels">
      <div className="ch-hotels-head">
        <h2 className="ch-h2" id={hid}>Hotels where your cards add perks</h2>
        <button type="button" className="ch-link" onClick={onOpenHotels} data-testid="featured-all">All hotels <ArrowRight size={14} aria-hidden="true" /></button>
      </div>
      <ul className="ch-featured-list">
        {FEATURED_HOTELS.map((h) => {
          const snap = datedNightly(h, profile);
          return (
            <li key={h.id}>
              <button type="button" className="ch-featured-card" onClick={() => setOpen(h)} data-testid={`featured-${h.id}`}>
                <HotelPhoto hotel={h} width={500} />
                <span className="ch-stay-name">{h.name}</span>
                <span className="ch-faint">{h.city} · {h.programs.map((p) => PROGRAM_NAME[p]).join(" · ")}{snap ? ` · from ${money(snap.nightly)} a night` : ""}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {open && <HotelStayDialog hotel={open} profile={profile} onClose={() => setOpen(null)} />}
    </section>
  );
}
