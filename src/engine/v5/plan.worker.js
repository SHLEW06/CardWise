/* Runs buildPlan off the main thread for Home's "Try another spend" slider.
   Message in:  { id, profile }   (a what-if profile; nothing is saved)
   Message out: { id, result } or { id, error }  (planSummary below) */
import { planSummary } from "./planSummary.js";

self.onmessage = (e) => {
  const { id, profile } = e.data || {};
  try {
    self.postMessage({ id, result: planSummary(profile) });
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) });
  }
};
