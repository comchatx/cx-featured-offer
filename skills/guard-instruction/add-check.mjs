#!/usr/bin/env node
// One check of a listing, added to that UTC day's file without the helper reading anything:
//   node add-check.mjs <listing's file> won|lost [<name of the seller whose offer holds the Buy Box>]
// Its day files are `checks/<the listing's file's name>/<YYYY-MM-DD>.json` beside the listing's file. A listing's file of before that holds
// `checks` has them moved into its day files first, nothing written over, and then loses that one field. A day file older than the 90 days
// the page shows goes. It prints `done`.
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const [file, found, ...holder] = process.argv.slice(2);
if (file === undefined || (found !== "won" && found !== "lost")) {
  process.stderr.write("node add-check.mjs <listing's file> won|lost [<name of the seller holding the Buy Box>]\n");
  process.exit(2);
}
const folder = join(dirname(file), "checks", basename(file, ".json"));
const read = (path) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return undefined; } };
const write = (path, value) => { writeFileSync(`${path}.part`, JSON.stringify(value)); renameSync(`${path}.part`, path); };
/** Each check under its key into its UTC day's file; a key the file holds already is left as it is. */
function add(checks) {
  const byDay = new Map();
  for (const [key, value] of Object.entries(checks)) {
    const date = key.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    byDay.set(date, { ...byDay.get(date), [key]: value });
  }
  mkdirSync(folder, { recursive: true });
  for (const [date, adding] of byDay) {
    const path = join(folder, `${date}.json`);
    write(path, { ...adding, ...read(path) });
  }
}

const listing = read(file);
if (listing !== null && typeof listing === "object" && listing.checks !== null && typeof listing.checks === "object") {
  add(listing.checks);
  delete listing.checks;
  write(file, listing);
}
const now = new Date();
add({ [`${now.toISOString().slice(0, 19)}Z`]: holder.length > 0 ? { won: found === "won", by: holder.join(" ") } : { won: found === "won" } });
const oldest = new Date(now.getTime() - 90 * 86_400_000).toISOString().slice(0, 10);
for (const name of readdirSync(folder)) if (/^\d{4}-\d{2}-\d{2}\.json$/.test(name) && name.slice(0, 10) < oldest) rmSync(join(folder, name));
process.stdout.write("done\n");
