import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "@fontsource/inter-tight/400.css";
import "@fontsource/inter-tight/500.css";
import "@fontsource/inter-tight/600.css";
import "./styles/fonts.css";
import "./styles/animations.css";
import "./styles/globals.css";
import "./styles/cardwise.css";
import "./styles/wallet.css";
import "./styles/simple.css";
import "./styles/go.css";
import "./styles/v5/tokens.css";
import "./styles/v5/primitives.css";
import "./styles/v5/shell.css";
import "./styles/v5/screens.css";
import "./styles/v5/survey.css";
import "./styles/v6/backdrop.css";
import "./styles/v6/screens.css";
import "./styles/v6/lab.css";
import "./styles/v6/explore.css";
import "./styles/v6/checkout.css";
import "./styles/v6/offers.css";
import "./styles/v6/home.css";
import "./styles/v7/components.css";
import "./styles/v7/app.css";
import "./styles/v7/partA.css";
import "./styles/v7/partD.css";
import "./styles/v7/v7b.css";
import "./styles/v7/v7c.css";
import "./styles/v7/cardFace.css";
import "./styles/v7/motion.css";
import "./styles/v7/welcome.css";
import "./styles/champagne.css";   // last: Champagne tokens and the Home / Hotels design

/* v7 Part 0: the "Ink & Stone" style tile lives at /styletile in dev only
   (REDESIGN_SPEC §9.11). In a production build the condition is false at
   compile time, so the tile and its CSS are never bundled. */
const devPath = import.meta.env.DEV ? window.location.pathname.replace(/\/+$/, "") : "";
/* CARD_FACES Part 3: every card in both modes at 64 / 160 / 320px (dev only). */
const Root = devPath === "/styletile" ? React.lazy(() => import("./components/v7/StyleTile.jsx"))
  : devPath === "/dev/card-faces" ? React.lazy(() => import("./components/v7/CardFacesReview.jsx"))
  : App;

const renderApp = () => createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <React.Suspense fallback={null}>
      <Root />
    </React.Suspense>
  </React.StrictMode>
);

/* Resolve the dev-only database before the first calculation. Mutating it
   after React rendered left different screens with cached research/list
   values for the same profile. Production uses the research database. */
if (import.meta.env.DEV) {
  Promise.all([import("virtual:cardwise-local-hotels"), import("./engine/v5/hotelDb.js")])
    .then(([m, db]) => m.LOCAL_HOTELS && db.useLocalHotels(m.LOCAL_HOTELS))
    .catch(() => {}).finally(renderApp);
} else renderApp();
