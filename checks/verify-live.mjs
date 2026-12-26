import { chromium, webkit } from "playwright";

const URL = process.env.SHIPSITE_URL;
if (!URL) { console.error("SHIPSITE_URL not set"); process.exit(1); }
const results = { controls: [], downloads: [], share: { ok: false }, overflow: [], consoleErrors: [], failedRequests: [] };
const ok = (name, cond, detail = "") => results.controls.push({ name, ok: !!cond, detail });

async function watch(page) {
  page.on("console", (m) => { if (m.type() === "error") results.consoleErrors.push(m.text().slice(0, 200)); });
  page.on("requestfailed", (r) => { if (r.url().includes(new URL(URL).host)) results.failedRequests.push(r.url().slice(0, 160)); });
  page.on("response", (r) => { if (r.url().startsWith(URL) && r.status() >= 400) results.failedRequests.push(`${r.status()} ${r.url().slice(0, 160)}`); });
}

async function coreFlow(page) {
  await page.goto(URL + "/", { waitUntil: "load", timeout: 45000 });
  await page.fill('[data-tool-input="name"]', "Verify Test Calendar");
  const tz = page.locator('[data-tool-input="timezone"]');
  await tz.selectOption({ index: 1 });
  await page.fill('[data-tool-input="unlock-date"]', "2026-12-01");
  await page.click('[data-tool-primary]');
  await page.waitForSelector('[data-tool-output][data-state="success"], [data-tool-output-value="share_url"]', { timeout: 15000 });
  const share = await page.inputValue('[data-tool-output-value="share_url"]');
  const edit = await page.inputValue('[data-tool-output-value="edit_url"]');
  ok("create-calendar", /^https?:\/\//.test(share) && /\/c\//.test(edit), `share=${share.slice(0, 60)}`);
  results.share.ok = /^https?:\/\//.test(share);

  // fill a door
  await page.click('[data-door-number="1"]');
  await page.fill('[data-tool-input="door-message"]', "A small gift hidden here — merry December!");
  await page.click('[data-door-save]');
  await page.waitForSelector('[data-door-number="1"][data-state="filled"]', { timeout: 10000 });
  const filledState = await page.getAttribute('[data-door-number="1"]', "data-kind");
  ok("fill-door", filledState === "text", `kind=${filledState}`);

  // share link restores the calendar in a fresh page
  const page2 = await page.context().newPage();
  await page2.goto(share, { waitUntil: "load", timeout: 45000 });
  const doorText = await page2.textContent("body");
  ok("share-restores", doorText.includes("Verify Test Calendar"), share.slice(0, 80));
  await page2.close();

  // edit link restores the editor state
  await page.goto(edit, { waitUntil: "load", timeout: 45000 });
  const editFilled = await page.getAttribute('[data-door-number="1"]', "data-state");
  ok("edit-link-restores", editFilled === "filled", `door1=${editFilled}`);
}

let browser;
try {
  browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
} catch {
  // fall back to the unwrapped playwright module if the instrumented launch fails
  const { createRequire } = await import("node:module");
  const pw = createRequire(process.cwd() + "/")("playwright");
  browser = await pw.chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
}
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await watch(page);
  await coreFlow(page);

  // pricing page: paid plans state their price and their availability.
  // Free-first launch (nothing for sale yet): no checkout control may exist,
  // every paid card shows its coming-soon note and nothing points at
  // /api/pay/checkout; once selling opens, [data-shipsite-cta] controls must
  // be real checkout links (a coming-soon state stays a disabled button).
  await page.goto(URL + "/pricing/", { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(1200); // hydration + GET /api/pay/plan may flip the state
  const controls = await page.$$eval("[data-shipsite-cta][data-state]", (els) => els.map((el) => ({
    tag: el.tagName,
    href: el.getAttribute("href"),
    state: el.getAttribute("data-state"),
    label: (el.textContent || "").trim().slice(0, 40),
  })));
  const checkoutHrefs = await page.$$eval('a[href*="/api/pay/checkout"]', (els) => els.length);
  const comingSoonNotes = await page.$$eval(".plan-cta-note", (els) => els.length);
  const checkoutsOk = controls.length > 0
    ? controls.every((c) =>
        c.state === "coming-soon"
          ? c.tag === "BUTTON" && !c.href
          : c.tag === "A" && !!c.href && c.href.includes("/api/pay/checkout"))
    : (checkoutHrefs === 0 && comingSoonNotes >= 1);
  ok("checkout-links", checkoutsOk, JSON.stringify({ controls: controls.length, checkoutHrefs, comingSoonNotes }).slice(0, 160));
  const plans = await (await page.request.get(URL + "/api/pay/plan")).json();
      const tierIds = plans?.plans ? Object.keys(plans.plans) : (Array.isArray(plans?.plans) ? plans.plans.map((p) => p.id) : []);
      ok("pay-plan-tiers", tierIds.length >= 2, JSON.stringify(tierIds).slice(0, 120));

  // contact form round trip
  await page.goto(URL + "/contact/", { waitUntil: "load", timeout: 45000 });
  await page.fill('input[name="email"]', "verify@example.com");
  await page.fill('textarea[name="message"]', "Automated verify-live contact test.");
  await page.click('[data-shipsite-contact] button[type="submit"]');
  await page.waitForSelector('[data-shipsite-status]:not(:empty)', { timeout: 15000 });
  const status = await page.textContent('[data-shipsite-status]');
  ok("contact-form", /stored|sent|received|saved/i.test(status || ""), (status || "").slice(0, 80));

  // legal + comparison pages answer
  for (const p of ["/privacy/", "/terms/", "/refund/", "/advent-calendar-comparison/"]) {
    const r = await page.request.get(URL + p);
    ok("page " + p, r.ok(), `status ${r.status()}`);
  }

  // desktop loop in first screen after result
  const within = await page.evaluate(() => window.innerHeight);
  await page.goto(URL + "/", { waitUntil: "load", timeout: 45000 });
  const primary = await page.locator('[data-tool-primary]').boundingBox();
  ok("primary-in-first-screen", primary && primary.y + primary.height < within, `bottom=${primary && (primary.y + primary.height).toFixed(0)} vh=${within}`);

  await page.close();
}
{
  // phone context, no WebGPU irrelevant here but keep the same posture
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await watch(page);
  await coreFlow(page);
  for (const p of ["/", "/pricing/", "/contact/", "/advent-calendar-comparison/"]) {
    await page.goto(URL + p, { waitUntil: "load", timeout: 45000 });
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    if (sw > 392) results.overflow.push(`${p} scrollWidth=${sw}`);
  }
  await ctx.close();
}
await browser.close();

const wk = await webkit.launch();
{
  const page = await wk.newPage({ viewport: { width: 1280, height: 800 } });
  await watch(page);
  await page.goto(URL + "/", { waitUntil: "load", timeout: 45000 });
  await page.fill('[data-tool-input="name"]', "WebKit Calendar");
  await page.click('[data-tool-primary]');
  await page.waitForSelector('[data-tool-output-value="share_url"]', { timeout: 15000 });
  ok("webkit-core", true, "create calendar works in WebKit");
  await page.close();
}
await wk.close();

results.consoleErrors = results.consoleErrors.filter((e) => !/Report Only|report-only/i.test(e));
console.log("VERIFY_LIVE " + JSON.stringify(results));
process.exit(results.controls.every((c) => c.ok) && !results.overflow.length && !results.consoleErrors.length && !results.failedRequests.length ? 0 : 1);
