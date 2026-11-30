/* Home is the Champagne design (components/champagne/Home.jsx, 2026-11-29).
   This module keeps the old import path and the `nextMove` helper. */
import { buildPlan } from "../../engine/v5/plan.js";

export { default } from "../champagne/Home.jsx";
export { useNearYou } from "../champagne/useNearYou.js";
export const nextMove = (profile) => buildPlan(profile).nextMove;
