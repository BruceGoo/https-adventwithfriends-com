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

// The home page's real sample: "Try an example" (data-shipsite-example) fills
// the builder with the shipped CC0 photo and a real sample message. The
// control must be on the page and its photo asset must ship as a decodable
// image, not a blank or a 404.
const home = await (await fetch(URL + "/")).text();
line("example control on home", home.includes("data-shipsite-example"), home.includes("data-shipsite-example") ? 1 : 0, "marker");
const photo = await fetch(URL + "/images/example-door-photo.jpg");
const buf = Buffer.from(await photo.arrayBuffer());
const magic = buf[0] === 0xff && buf[1] === 0xd8 ? "JPEG" : buf[0] === 0x89 && buf[1] === 0x50 ? "PNG" : "unknown";
line("sample photo ships and decodes", photo.ok && magic !== "unknown" && buf.length > 20000, buf.length, "bytes", `${magic}, status ${photo.status}`);

process.exit(bad ? 1 : 0);
