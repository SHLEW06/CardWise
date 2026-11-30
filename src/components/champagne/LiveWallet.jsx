/* The full survey's live wallet: the best wallet for the answers so far, its
   yearly value after fees, and a log of how each answer changed it (cards
   added or dropped, $ a year). Recomputed by the engine in a Web Worker,
   debounced 150ms, so dragging a spending slider shows the wallet move.
   Nothing here saves: the survey saves its own draft as before. */
import React, { useEffect, useRef, useState } from "react";
import { CardArt } from "./Art.jsx";
import { money } from "../../engine/v5/homeModel.js";
import { BY_ID } from "../../data/cards/index.js";
import { cardDisplayName } from "../../data/cardNames.js";

const nameOf = (id) => cardDisplayName(BY_ID[id]);
const list = (ids) => ids.map(nameOf).join(", ");

/** How the wallet moved, one entry per change: { key, step, net, delta,
 *  added, removed }. The first result is the starting point. */
export function useWalletLog(result, step) {
  const [log, setLog] = useState([]);
  const prev = useRef(null);
  const n = useRef(0);
  useEffect(() => {
    if (!result) return;
    const p = prev.current;
    prev.current = result;
    if (!p) { setLog([{ key: n.current++, step: "Starting point", net: result.bestNet, delta: 0, added: [], removed: [], start: true }]); return; }
    const added = result.wallet.filter((id) => !p.wallet.includes(id));
    const removed = p.wallet.filter((id) => !result.wallet.includes(id));
    const delta = result.bestNet - p.bestNet;
    if (!added.length && !removed.length && Math.abs(delta) < 1) return;
    setLog((l) => {
      /* repeated moves on the same step (a slider drag) fold into one line */
      const last = l[l.length - 1];
      if (last && !last.start && last.step === step) {
        const base = l.length > 1 ? l[l.length - 2] : null;
        const from = base ? base.net : last.net - last.delta;
        const firstWallet = last.walletBefore;
        const merged = {
          ...last, net: result.bestNet, delta: result.bestNet - from,
          added: result.wallet.filter((id) => !firstWallet.includes(id)),
          removed: firstWallet.filter((id) => !result.wallet.includes(id)),
        };
        return [...l.slice(0, -1), merged];
      }
      return [...l, { key: n.current++, step, net: result.bestNet, delta, added, removed, walletBefore: p.wallet }].slice(-8);
    });
  }, [result, step]);
  return log;
}

/** One line for the sticky survey header (phones see it without scrolling). */
export function LiveWalletLine({ preview, log }) {
  const r = preview.result;
  const last = log[log.length - 1];
  return (
    <p className="ch-live-line" aria-hidden="true" data-testid="live-wallet-line">
      {r ? <>Your wallet so far: <span className="num">{money(r.bestNet)}</span> a year · {r.wallet.length} card{r.wallet.length === 1 ? "" : "s"}
        {last && !last.start && Math.round(last.delta) !== 0 && <span className="num ch-live-delta"> ({money(last.delta, { signed: true })})</span>}</>
        : "Your wallet builds here as you answer."}
    </p>
  );
}

export default function LiveWallet({ preview, log }) {
  const r = preview.result;
  return (
    <aside className="ch-live" aria-label="Your wallet so far" data-testid="live-wallet">
      <p className="ch-label">Your wallet so far</p>
      {!r ? (
        <p className="ch-muted">{preview.error ? "Couldn't work it out just now." : "Working it out…"}</p>
      ) : (
        <>
          <p className="ch-live-amount"><span className="num" data-testid="live-wallet-net">{money(r.bestNet)}</span> <span className="ch-muted">a year, after fees</span></p>
          {preview.pending && <p className="ch-faint">Updating…</p>}
          {r.wallet.length > 0 ? (
            <ul className="ch-live-cards" aria-label="Cards in it">
              {r.wallet.map((id) => <li key={id}><span className="ch-live-art"><CardArt card={BY_ID[id]} /></span><span>{nameOf(id)}</span></li>)}
            </ul>
          ) : <p className="ch-muted">No card yet: answer a few questions.</p>}
          {r.nextMove?.title && r.nextMove.impact > 0 && <p className="ch-faint">First move: {r.nextMove.title} ({money(r.nextMove.impact, { signed: true })} a year).</p>}
        </>
      )}
      {log.length > 0 && (
        <>
          <h2 className="ch-label ch-live-log-h">How your answers changed it</h2>
          <ol className="ch-live-log" aria-live="polite" data-testid="live-wallet-log">
            {[...log].reverse().map((e) => (
              <li key={e.key}>
                <span className="ch-live-step">{e.step}</span>
                {e.start
                  ? <span className="ch-muted"> {money(e.net)} a year</span>
                  : <span className="num"> {money(e.delta, { signed: true })} a year</span>}
                {e.added.length > 0 && <span className="ch-muted"> · added {list(e.added)}</span>}
                {e.removed.length > 0 && <span className="ch-muted"> · dropped {list(e.removed)}</span>}
              </li>
            ))}
          </ol>
        </>
      )}
    </aside>
  );
}
