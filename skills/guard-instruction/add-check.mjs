#!/usr/bin/env node
// One check of a listing, added to that UTC day's file without the helper reading anything:
//   node add-check.mjs <listing's file> won|lost
// With `lost`, the name of the seller whose offer holds the Buy Box is read from `holder.txt` in the listing's day folder, which the
// helper writes with pi's write tool just before, and which is then taken away: a name is Amazon's, a stranger's text, and never enters a
// shell. `lost` without that file is refused. With `won`, the name is the seller's own, as `stores.json` holds it for the listing's store.
// Its day files are `checks/<the listing's file's name>/<YYYY-MM-DD>.json` beside the listing's file. A listing's file of before that holds
// `checks` has them moved into its day files first, nothing written over, and then loses that one field. A day file older than the 90 days
// the page shows goes. It prints `done`.
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const [file, found, ...more] = process.argv.slice(2);
const refuse = (why) => { process.stderr.write(`${why}\nnode add-check.mjs <listing's file> won|lost\n`); process.exit(2); };
if (file === undefined || (found !== "won" && found !== "lost") || more.length > 0) refuse("A check is won or lost.");
const folder = join(dirname(file), "checks", basename(file, ".json"));
const read = (path) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return undefined; } };
const named = (value) => (typeof value === "string" && value.trim() !== "" ? value.replace(/\s+/g, " ").trim() : undefined);
const holderFile = join(folder, "holder.txt");
let lostTo;
if (found === "lost") {
  try { lostTo = readFileSync(holderFile, "utf8"); } catch { refuse(`A lost check needs the holder's name in ${holderFile}, written with the write tool.`); }
}
/** The seller's own name in the listing's marketplace, as `stores.json` holds it under the listing's store, else under its region. */
function ownName(listing) {
  const stores = read(join(dirname(file), "stores.json"));
  if (stores === null || typeof stores !== "object" || listing === null || typeof listing !== "object") return undefined;
  const market = listing.marketplace;
  const entry = typeof listing.store === "string" ? stores[listing.store] : Object.values(stores).find((one) => one?.region !== undefined && one === stores[one.region] && one.names?.[market] !== undefined);
  return named(entry?.names?.[market]);
}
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
const by = found === "lost" ? named(lostTo) : ownName(listing);
add({ [`${now.toISOString().slice(0, 19)}Z`]: by !== undefined ? { won: found === "won", by } : { won: found === "won" } });
if (found === "lost") rmSync(holderFile);
const oldest = new Date(now.getTime() - 90 * 86_400_000).toISOString().slice(0, 10);
for (const name of readdirSync(folder)) if (/^\d{4}-\d{2}-\d{2}\.json$/.test(name) && name.slice(0, 10) < oldest) rmSync(join(folder, name));
process.stdout.write("done\n");
