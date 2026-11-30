/* Cards near you (Home): stores matched to the person's best card and any
   offer to add first. */
import { useEffect, useState } from "react";
import { matchStore, rankPurchase } from "../../engine/v5/checkout.js";
import { queryNearbyStores } from "../../connector/nearby.js";

/* Near-you strip: only when location permission is ALREADY granted (we never
   prompt from Home). Coordinates go only to OpenStreetMap's places service. */
export function useNearYou(profile, offers) {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    let off = false;
    (async () => {
      try {
        if (typeof navigator === "undefined" || !navigator.permissions || !navigator.geolocation) return;
        const st = await navigator.permissions.query({ name: "geolocation" });
        if (st.state !== "granted") return;
        navigator.geolocation.getCurrentPosition(async (pos) => {
          const stores = await queryNearbyStores({ lat: pos.coords.latitude, lng: pos.coords.longitude }, { radius: 200 }).catch(() => []);
          if (off) return;
          const seen = new Set();
          const out = [];
          for (const s of stores) {
            const m = matchStore(s.name, 0.8);
            if (!m || seen.has(m.key)) continue;
            seen.add(m.key);
            const r = rankPurchase({ store: m, channel: "in" }, profile, offers);
            out.push({ store: m, best: r.rows.find((x) => !x.blocked) || null, offer: r.activateFirst[0]?.text || null });
            if (out.length >= 6) break;
          }
          setRows(out.sort((a, b) => (b.offer ? 1 : 0) - (a.offer ? 1 : 0)));
        }, () => {}, { enableHighAccuracy: false, maximumAge: 300000, timeout: 8000 });
      } catch { /* permissions API missing */ }
    })();
    return () => { off = true; };
  }, [profile, offers]);
  return rows;
}
