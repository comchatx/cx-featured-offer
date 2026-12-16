#!/usr/bin/env node
// One check of a listing, added to that UTC day's file without the helper reading anything:
//   node add-check.mjs <listing's file> won|lost
//   node add-check.mjs move <listing's file with no store> <its file under the store's word, <word>~<name>.json>
// A day's file is `checks/<YYYY-MM-DD>.json` beside the listings' files, one for all of them: under each listing's file name without
// `.json`, its checks of that day by their times. With `lost`, the name of the seller whose offer holds the Buy Box is read from
// `checks/holder.txt`, which the helper writes with pi's write tool just before, and which is then taken away: a name is Amazon's, a
// stranger's text, and never enters a shell. `lost` without that file is refused. With `won`, the name is the seller's own, as
// `stores.json` holds it for the listing's store. A listing's file of before that holds `checks` has them moved into the day files first,
// nothing written over, and then loses that one field. A day file older than the 90 days the page shows goes. `move` is a listing's
// going to its store's name, done once by the helper, who knows whose it is: the file is written under the new name with `store`, its
// checks in every day file joined to the new name's, and the old file goes; it is refused where the new file stands already. Both print `done`.
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const args = process.argv.slice(2);
const refuse = (why) => { process.stderr.write(`${why}\nnode add-check.mjs <listing's file> won|lost\nnode add-check.mjs move <old file> <word>~<name>.json\n`); process.exit(2); };
const moving = args[0] === "move";
const [file, found, ...more] = moving ? [args[2], "move", ...args.slice(3)] : args;
if (moving) {
  const from = args[1];
  if (from === undefined || file === undefined || more.length > 0) refuse("A move names the old file and the new one.");
  if (dirname(from) !== dirname(file) || basename(file, ".json") !== `${basename(file, ".json").split("~")[0]}~${basename(from, ".json")}` || basename(from).includes("~")) refuse("A move is from <name>.json to <word>~<name>.json in the same folder.");
} else if (file === undefined || (found !== "won" && found !== "lost") || more.length > 0) refuse("A check is won or lost.");
const tab = dirname(file);
const name = basename(file, ".json");
const folder = join(tab, "checks");
const holderFile = join(folder, "holder.txt");
let lostTo;
if (found === "lost") {
  try { lostTo = readFileSync(holderFile, "utf8"); } catch { refuse(`A lost check needs the holder's name in ${holderFile}, written with the write tool.`); }
}
const read = (path) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return undefined; } };
const named = (value) => (typeof value === "string" && value.trim() !== "" ? value.replace(/\s+/g, " ").trim() : undefined);
const write = (path, value) => { writeFileSync(`${path}.part`, JSON.stringify(value)); renameSync(`${path}.part`, path); };
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const DAY = /^\d{4}-\d{2}-\d{2}\.json$/;

/** A day's file as it stands; one that is not a JSON object is moved aside, `.bad`, and the day begins again. */
function dayOf(path) {
  let raw;
  try { raw = readFileSync(path, "utf8"); } catch { return {}; }
  try { const held = JSON.parse(raw); if (isObject(held)) return held; } catch { /* moved aside below */ }
  renameSync(path, `${path}.${Date.now()}.bad`);
  return {};
}
/** Checks under their keys, each into its UTC day's file under `listing`; a key the day holds for it already is left as it is. */
function add(listing, checks) {
  const byDay = new Map();
  for (const [key, value] of Object.entries(checks)) {
    const date = key.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) byDay.set(date, { ...byDay.get(date), [key]: value });
  }
  mkdirSync(folder, { recursive: true });
  for (const [date, adding] of byDay) {
    const path = join(folder, `${date}.json`);
    const day = dayOf(path);
    write(path, { ...day, [listing]: { ...adding, ...(isObject(day[listing]) ? day[listing] : {}) } });
  }
}
/** A listing's file of before: its `checks` moved into the day files under its name, and then that one field gone. */
function moveOld(path, listing) {
  const held = read(path);
  if (!isObject(held) || !isObject(held.checks)) return held;
  add(listing, held.checks);
  delete held.checks;
  write(path, held);
  return held;
}
/** The seller's own name in the listing's marketplace, as `stores.json` holds it under the listing's store, else under its region. */
function ownName(listing) {
  const stores = read(join(tab, "stores.json"));
  if (!isObject(stores) || !isObject(listing)) return undefined;
  const market = listing.marketplace;
  const entry = typeof listing.store === "string" ? stores[listing.store] : Object.values(stores).find((one) => isObject(one) && stores[one.region] === one && isObject(one.names) && one.names[market] !== undefined);
  return named(entry?.names?.[market]);
}

if (moving) {
  const from = args[1];
  const before = basename(from, ".json");
  const held = read(from);
  if (!isObject(held)) refuse(`${from} is not a listing's file to move.`);
  let free = false;
  try { readFileSync(file); } catch { free = true; }
  if (!free) refuse(`${file} stands already.`);
  // Its own checks of before go under the new name, then every day's keys of the old name join the new name's, over none.
  if (isObject(held.checks)) { add(name, held.checks); delete held.checks; }
  let days = [];
  try { days = readdirSync(folder).filter((one) => DAY.test(one)); } catch { /* no day files yet */ }
  for (const one of days) {
    const path = join(folder, one);
    const day = dayOf(path);
    if (!isObject(day[before])) continue;
    const { [before]: theirs, ...rest } = day;
    write(path, { ...rest, [name]: { ...theirs, ...(isObject(rest[name]) ? rest[name] : {}) } });
  }
  write(file, { ...held, store: name.split("~")[0] });
  rmSync(from);
  process.stdout.write("done\n");
  process.exit(0);
}
const listing = moveOld(file, name);
const now = new Date();
const by = found === "lost" ? named(lostTo) : ownName(listing);
add(name, { [`${now.toISOString().slice(0, 19)}Z`]: by !== undefined ? { won: found === "won", by } : { won: found === "won" } });
if (found === "lost") rmSync(holderFile);
const oldest = new Date(now.getTime() - 90 * 86_400_000).toISOString().slice(0, 10);
for (const one of readdirSync(folder)) if (DAY.test(one) && one.slice(0, 10) < oldest) rmSync(join(folder, one));
process.stdout.write("done\n");
