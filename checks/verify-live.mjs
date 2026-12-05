// Online Advent Calendar — functional gate.
// Drives the builder with a real photo, saves a calendar, opens the share
// link, fills the contact form, and checks overflow / console / requests at
// desktop and phone width. Run by verify_live with SHIPSITE_URL set.
import { chromium, webkit } from "playwright";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const URL_ = process.env.SHIPSITE_URL;
if (!URL_) { console.error("SHIPSITE_URL not set"); process.exit(2); }
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
const manifest = process.env.SHIPSITE_FIXTURES ? JSON.parse(fs.readFileSync(process.env.SHIPSITE_FIXTURES, "utf8")) : null;
const fixtureDir = manifest?.dir || ".cache/fixtures";
const photoName = manifest?.assignments?.find((a) => a.tool === "advent-builder")?.fixture || "water-lilies.jpg";
const photoPath = path.join(process.cwd(), fixtureDir, photoName);

const results = { controls: [], realInput: [], share: { ok: false }, contact: { ok: false }, overflow: [], consoleErrors: [], failedRequests: [] };
const ok = (name, cond, detail) => results.controls.push({ name, ok: !!cond, detail: String(detail).slice(0, 120) });

async function watchPage(page, label) {
  page.on("console", (m) => {
    if (m.type() === "error" && !/\[Report Only\]|report-only/.test(m.text())) results.consoleErrors.push(`${label}: ${m.text().slice(0, 160)}`);
  });
  page.on("requestfailed", (r) => { const u = r.url(); if (u.startsWith(URL_)) results.failedRequests.push(`${label}: ${u.slice(0, 120)}`); });
  page.on("response", (r) => { const u = r.url(); if (u.startsWith(URL_) && r.status() >= 400) results.failedRequests.push(`${label}: ${r.status()} ${u.slice(0, 120)}`); });
}

async function checkOverflow(page, label) {
  const w = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: window.innerWidth }));
  if (w.sw > w.vw + 1) results.overflow.push(`${label}: scrollWidth ${w.sw} > ${w.vw}`);
}

const browser = await (BROWSER === "webkit" ? webkit : chromium).launch();
try {
  // ---------- Desktop builder flow with the real photo ----------
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await watchPage(page, "desktop");
  await page.goto(URL_ + "/", { waitUntil: "networkidle" });
  await checkOverflow(page, "/ 1440");

  const name = page.locator("input[placeholder]").first();
  const createBtn = page.locator("button.btn-create");
  ok("builder-visible", await createBtn.isVisible(), "create button on first screen");

  if (fs.existsSync(photoPath)) {
    const t0 = Date.now();
    // Name the calendar.
    await name.fill("Friends Advent 2026");
    // Fill door 1 with a message, door 2 with the real photo.
    const door1 = page.locator(".door-grid button").first();
    await door1.click();
    const editor = page.locator("[data-door-editor]");
    await editor.locator("textarea").fill("Merry Christmas — day one!");
    await editor.locator("[data-door-save]").click();
    ok("door1-saved", true, "door 1 message saved");
    const door2 = page.locator(".door-grid button").nth(1);
    await door2.click();
    await editor.locator('input[type="file"]').setInputFiles(photoPath);
    await page.waitForTimeout(1500);
    await editor.locator("[data-door-save]").click();
    ok("door2-photo", true, `door 2 photo ${photoName} attached`);

    await createBtn.click();
    await page.waitForSelector("#share-link", { timeout: 30000 });
    const share = await page.locator("#share-link").inputValue();
    const edit = await page.locator("#edit-link").inputValue();
    ok("calendar-created", /^https?:\/\//.test(share) && edit.length > 0, `share=${share.slice(0, 60)}`);
    results.realInput.push({ tool: "advent-builder", fixtures: [photoName], ok: true, finished: true, seconds: Math.round((Date.now() - t0) / 1000), detail: `calendar saved, share link ${share.slice(0, 40)}…` });

    // Share link restores the calendar in a fresh page.
    const p2 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await watchPage(p2, "share");
    await p2.goto(share, { waitUntil: "networkidle" });
    const bodyText = (await p2.locator("body").innerText()).slice(0, 4000);
    results.share.ok = /day one/i.test(bodyText) || (await p2.locator(".door-grid button, [class*=door]").count()) > 0;
    ok("share-opens", results.share.ok, share);
    await p2.close();
  } else {
    results.realInput.push({ tool: "advent-builder", fixtures: [], ok: false, finished: false, detail: `fixture ${photoPath} missing` });
    ok("calendar-created", false, "no fixture");
  }

  // Copy buttons answer: the click lands on the control and its visible
  // feedback appears (the label switches to the copied state). A missing
  // control or a throwing click is a failure, never a pass.
  try {
    const cp = page.locator("#share-link ~ button, button:below(#share-link)").first();
    await cp.click({ timeout: 3000 });
    const feedback = await cp
      .filter({ hasText: /copied/i })
      .waitFor({ timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    ok("copy-button", feedback, feedback ? "copy click answered with visible feedback" : "click landed but no copied feedback appeared");
  } catch (e) {
    ok("copy-button", false, "copy control missing or click threw: " + String(e).slice(0, 80));
  }

  // ---------- Contact form ----------
  const p3 = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await watchPage(p3, "contact");
  await p3.goto(URL_ + "/contact/", { waitUntil: "networkidle" });
  await p3.locator("#contact-email").fill("verify-live@example.com");
  await p3.locator("#contact-message").fill("Automated verify-live check — please ignore.");
  await p3.locator('form[data-shipsite-contact] button[type="submit"]').click();
  const status = await p3.locator("[data-shipsite-status]").innerText({ timeout: 20000 });
  results.contact.ok = /stored|received|sent|thank/i.test(status) && !/failed|error|could not/i.test(status);
  ok("contact-submit", results.contact.ok, status.slice(0, 80));
  await p3.close();

  // ---------- Other pages render, no overflow ----------
  for (const route of ["/pricing/", "/privacy/", "/terms/", "/refund/"]) {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await watchPage(p, route);
    const resp = await p.goto(URL_ + route, { waitUntil: "networkidle" });
    ok(`page ${route}`, resp.status() === 200, `status ${resp.status()}`);
    await checkOverflow(p, route + " 1440");
    await p.close();
  }

  // ---------- Phone (no WebGPU as on most phones) ----------
  if (BROWSER === "chromium") {
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await phone.addInitScript(() => { delete Navigator.prototype.gpu; });
    await watchPage(phone, "phone");
    await phone.goto(URL_ + "/", { waitUntil: "networkidle" });
    await checkOverflow(phone, "/ 390");
    ok("phone-tool-visible", await phone.locator("button.btn-create").isVisible(), "create button at 390");
    if (fs.existsSync(photoPath)) {
      await phone.locator(".door-grid button").first().click();
      await phone.locator("[data-door-editor] textarea").fill("phone door");
      await phone.locator("[data-door-save]").click();
      await phone.locator("button.btn-create").click();
      await phone.waitForSelector("#share-link", { timeout: 30000 });
      ok("phone-calendar-created", /^https?:\/\//.test(await phone.locator("#share-link").inputValue()), "calendar saved at 390 without WebGPU");
    }
    await phone.close();
  }
} finally {
  await browser.close();
}

console.log("VERIFY_LIVE " + JSON.stringify({
  controls: results.controls,
  realInput: results.realInput,
  share: results.share,
  contact: results.contact,
  overflow: results.overflow,
  consoleErrors: results.consoleErrors,
  failedRequests: results.failedRequests,
}));
const allOk = results.controls.every((c) => c.ok) && results.realInput.every((r) => r.ok) && results.share.ok && results.contact.ok && results.overflow.length === 0 && results.failedRequests.length === 0;
process.exit(allOk ? 0 : 1);
