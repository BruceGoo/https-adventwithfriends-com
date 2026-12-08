// Independent recomputation probe: the pay plan contract and the example calendar.
const URL = process.env.SHIPSITE_URL;
let bad = 0;
const line = (name, cond, value, unit = "", detail = "") => {
  console.log(`MEASURE ${JSON.stringify({ name, ok: !!cond, value, unit, detail })}`);
  if (!cond) bad++;
};

const plans = await (await fetch(URL + "/api/pay/plan")).json();
// /api/pay/plan returns plans as a map: { free: {limits}, classic: {limits} }
const plansMap = plans?.plans ?? {};
const tierList = Array.isArray(plansMap) ? plansMap : Object.entries(plansMap).map(([id, v]) => ({ id, ...v }));
line("pay plan tiers", tierList.length >= 2, tierList.length, "tiers", tierList.map((t) => t.id).join(" "));
const ids = new Set(tierList.map((t) => t.id));
line("tier ids unique", ids.size === tierList.length, ids.size, "ids");
// the paid tier's limits must differ from free (calendars, door kinds)
const free = plansMap.free?.limits ?? {};
const paid = plansMap.classic?.limits ?? {};
line("paid tier differs from free", paid.calendars !== free.calendars || JSON.stringify(paid.door_kinds) !== JSON.stringify(free.door_kinds), paid.calendars, "calendars", `${free.calendars} free vs ${paid.calendars} classic, kinds ${JSON.stringify(paid.door_kinds)}`);

// Example calendar: the demo id the home page links, opened read-only.
const home = await (await fetch(URL + "/")).text();
const demo = home.match(/\/c\/([a-z0-9-]+)/i);
line("example calendar linked on home", !!demo, demo ? demo[1] : null, "id");
if (demo) {
  const demoPage = await (await fetch(URL + "/c/" + demo[1])).text();
  line("example calendar renders", demoPage.includes("data-door"), (demoPage.match(/data-door-number/g) || []).length, "doors");
}

process.exit(bad ? 1 : 0);
