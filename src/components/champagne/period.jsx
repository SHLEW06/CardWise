/* Yearly / Monthly: one choice for every amount on Home, saved in
   localStorage (inside try/catch: private mode and blocked storage just
   don't remember it). Amounts stay yearly in the engine; Monthly divides by
   12 and rounds only when shown (engine/v5/homeModel.js displayAmount). */
import React, { useCallback, useState } from "react";
import { PERIODS, PERIOD_STORAGE_KEY, formatAmount } from "../../engine/v5/homeModel.js";

export function readPeriod() {
  try {
    const v = typeof localStorage !== "undefined" ? localStorage.getItem(PERIOD_STORAGE_KEY) : null;
    return PERIODS[v] ? v : "year";
  } catch { return "year"; }
}
function writePeriod(v) {
  try { if (typeof localStorage !== "undefined") localStorage.setItem(PERIOD_STORAGE_KEY, v); } catch { /* not saved */ }
}

export function usePeriod() {
  const [period, set] = useState(readPeriod);
  const setPeriod = useCallback((v) => { if (!PERIODS[v]) return; set(v); writePeriod(v); }, []);
  return [period, setPeriod];
}

export function PeriodToggle({ period, onChange }) {
  return (
    <div className="ch-seg" role="group" aria-label="Show amounts" data-testid="period-toggle">
      {Object.values(PERIODS).map((p) => (
        <button key={p.key} type="button" aria-pressed={period === p.key} onClick={() => onChange(p.key)}>{p.label}</button>
      ))}
    </div>
  );
}

/** "$1,234 a year" / "$103 a month". */
export function Amount({ yearly, period, signed = false, per = true, className = "num", testId }) {
  return (
    <span className={className} data-testid={testId}>
      {formatAmount(yearly, period, { signed })}{per ? ` ${PERIODS[period].per}` : ""}
    </span>
  );
}
