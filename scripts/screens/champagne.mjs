#!/usr/bin/env node
// Champagne Home and Hotels screenshots at 390x844 (phone) and 1440x900
// (laptop), from a running dev server:
//   npm run dev -- --host 127.0.0.1 --port 5191
//   node scripts/screens/champagne.mjs [baseUrl] [outDir]
// Uses the synthetic README profile (no personal data). Writes the viewport
// shot and a full-page shot of each.
import { createRequire } from "node:module";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync } from "node:fs";
import { SPEND_PRESETS } from "../../src/engine/profileDefaults.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(resolve(root, "connector/package.json"));
const { chromium } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:5191/";
const out = resolve(root, process.argv[3] || "docs/screenshots");
mkdirSync(out, { recursive: true });

const PROFILE = {
  cardsHeld: ["freedom-unlimited", "delta-gold"],
  memberships: ["amazon-prime"],
  spend: SPEND_PRESETS.heavy,
  wants: "travel",
  paymentBehavior: "always",
  brands: { airlines: ["delta"], hotels: ["hyatt", "marriott"], habits: { rideshare: { answer: "monthly", apps: ["uber"] }, takeout: { answer: "monthly", apps: ["ubereats"] }, resy: { answer: "monthly" }, disney: { answer: "pay" } } },
  travel: {
    tripRows: [{ from: "ATL", to: "LHR", trips: 2, nights: 4 }, { from: "ATL", to: "CUN", trips: 2, nights: 4 }, { from: "ATL", to: "LAX", trips: 2, nights: 3 }],
    airports: [{ code: "ATL", trips: 6, destinations: [] }],
    lounges: "bundle", hotelBudget: 220,
  },
  credit: { score: 750, newCards24mo: 1 },
};
const RECORD = { profile: PROFILE, answers: { v: 6 }, completedAt: "2026-11-26T12:00:00.000Z" };

const browser = await chromium.launch({ channel: "chrome", headless: true });
async function open(w, h) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await c.newPage();
  await page.goto(base);
  await page.evaluate((r) => { localStorage.clear(); localStorage.setItem("cardwise/v5/profile", JSON.stringify(r)); }, RECORD);
  await page.goto(base);
  await page.getByTestId("champagne-home").waitFor({ timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  return page;
}
async function shoot(page, name) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${name}.png` });
  /* load the lazy images below the fold before the full-page shot */
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 300)); } window.scrollTo(0, 0); });
  /* wait until every image has loaded (or failed and been replaced) */
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 60000, polling: 500 }).catch(async () => console.log("still loading:", await page.evaluate(() => [...document.images].filter((i) => !i.complete).map((i) => i.alt || i.src).slice(0, 5))));
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/${name}-full.png`, fullPage: true });
  console.log("wrote", `${name}.png`, `${name}-full.png`);
}
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const page = await open(w, h);
  await shoot(page, `home-${w}x${h}`);
  await page.getByRole("button", { name: "Hotels", exact: true }).filter({ visible: true }).first().click();
  await page.getByTestId("champagne-hotels").waitFor();
  await page.waitForTimeout(1500);
  await shoot(page, `hotels-${w}x${h}`);
  /* one hotel's stay calculator, opened from Home's row 3 */
  await page.getByRole("button", { name: "Home", exact: true }).filter({ visible: true }).first().click();
  await page.getByTestId("featured-hotels").scrollIntoViewIfNeeded();
  await page.getByTestId("featured-hotels").getByRole("button").nth(1).click();
  await page.getByTestId("hotel-dialog").waitFor();
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/hotel-stay-${w}x${h}.png` });
  console.log("wrote", `hotel-stay-${w}x${h}.png`);
  await page.context().close();
}
await browser.close();
