// The exported calendar shell (dist/c/view/, served for every /c/<id>) ships
// marked: its literal id is never a real calendar, so the page must render
// its "does not exist" state without hydrating into a request its own API
// would answer 404. The Worker strips the marker only for ids it can prove
// exist (worker.mjs), so no serving stack — Worker or plain static hosting —
// can ship a shell whose only act is a doomed request.
import { readFileSync, writeFileSync } from "node:fs";

const file = "dist/c/view/index.html";
let html;
try {
  html = readFileSync(file, "utf8");
} catch {
  console.log("mark-calendar-shell: no calendar shell in this build, skipped");
  process.exit(0);
}
if (!html.includes("data-shipsite-calendar")) {
  const marked = html.replace("<html", '<html data-shipsite-calendar="missing"');
  if (marked === html) throw new Error("mark-calendar-shell: no <html> tag in the calendar shell");
  writeFileSync(file, marked);
}
console.log("mark-calendar-shell: dist/c/view/index.html marked missing");
