/* "Try another spend": rerun the engine for a what-if profile in a Web
   Worker, debounced 150ms. Never saves anything: the profile passed in is a
   copy the caller made. Without Worker support (tests, very old browsers)
   the same summary runs on the main thread after the debounce. */
import { useEffect, useRef, useState } from "react";
import { planSummary } from "../engine/v5/planSummary.js";

export const TRY_SPEND_DEBOUNCE_MS = 150;

let shared = null;   // one worker for the page
function getWorker() {
  if (shared !== null) return shared;
  try {
    shared = typeof Worker === "undefined" ? false
      : new Worker(new URL("../engine/v5/plan.worker.js", import.meta.url), { type: "module" });
  } catch {
    shared = false;
  }
  return shared;
}

/** → { result, pending, error } for `profile` (null = idle). */
export function useTrySpend(profile) {
  const [state, setState] = useState({ result: null, pending: false, error: null });
  const seq = useRef(0);
  useEffect(() => {
    if (!profile) { setState({ result: null, pending: false, error: null }); return undefined; }
    const id = ++seq.current;
    setState((s) => ({ ...s, pending: true }));
    let off = false;
    let onMessage = null;
    const t = setTimeout(() => {
      const w = getWorker();
      if (w) {
        onMessage = (e) => {
          if (off || e.data?.id !== id) return;
          setState({ result: e.data.result || null, pending: false, error: e.data.error || null });
        };
        w.addEventListener("message", onMessage);
        w.postMessage({ id, profile });
      } else {
        try { if (!off) setState({ result: planSummary(profile), pending: false, error: null }); }
        catch (err) { if (!off) setState({ result: null, pending: false, error: String(err?.message || err) }); }
      }
    }, TRY_SPEND_DEBOUNCE_MS);
    return () => {
      off = true;
      clearTimeout(t);
      if (onMessage && shared) shared.removeEventListener("message", onMessage);
    };
  }, [profile]);
  return state;
}

/** The same hook under a general name: a plan summary for any what-if or
 *  draft profile (the full survey's live wallet uses it). */
export const usePlanSummary = useTrySpend;
