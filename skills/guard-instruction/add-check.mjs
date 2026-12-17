#!/usr/bin/env node
// One check of a listing, with what the helper has of the listing at that check, written into its marketplace's file:
//   node add-check.mjs <the marketplace's file> <ASIN> won|lost
//   node add-check.mjs move <a marketplace's file with no store> <its file under the store's word, <word>~<name>.json>
// A marketplace's file is `<marketplaceId>.json`, or `<word>~<marketplaceId>.json` for a named store, holding every guarded listing of
// that store in that marketplace under its ASIN. What the helper has of the listing this check (`sku`, `inbox`, `shares`, `problems`,
// `cards`, `gone`, and with `lost` the holder's name as `holder`) it writes first with pi's write tool alone into `checks/listing.json`;
// the script takes it in and takes the file away: a holder's name is a stranger's text and never enters a shell. `lost` without that
// file or its `holder` is refused. With `won`, the name is the seller's own, as `stores.json` holds it for the store. The check goes into
// its UTC day's file, `checks/<YYYY-MM-DD>.json`, under `<the marketplace file's name>-<ASIN>` and its time; a day file older than the
// 90 days the page shows goes. A listing's own file of before, `<marketplaceId>-<ASIN>.json` or `<word>~<marketplaceId>-<ASIN>.json`,
// is taken into its marketplace's file at any run, its checks into the day files, and goes once the marketplace's file is written.
// `move` is a marketplace's file going to its store's word, done once by the helper, who knows whose it is: its listings' checks in every
// day file join the new names', and the old file goes; it is refused where the new file stands already. Both print `done`.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const USAGE = "node add-check.mjs <the marketplace's file> <ASIN> won|lost\nnode add-check.mjs move <old file> <word>~<name>.json\n";
const refuse = (why) => { process.stderr.write(`${why}\n${USAGE}`); process.exit(2); };
const MARKET_FILE = /^(?:([^~/]+)~)?(A[A-Z0-9]{8,13})\.json$/;
const OLD_FILE = /^(?:([^~/]+)~)?(A[A-Z0-9]{8,13})-([A-Z0-9]{10})\.json$/;
const ASIN = /^[A-Z0-9]{10}$/;
const DAY = /^\d{4}-\d{2}-\d{2}\.json$/;

const args = process.argv.slice(2);
const moving = args[0] === "move";
const file = moving ? args[2] : args[0];
if (file === undefined || !MARKET_FILE.test(basename(file))) refuse("A marketplace's file is <marketplaceId>.json or <word>~<marketplaceId>.json.");
if (moving) {
  if (args.length !== 3) refuse("A move names the old file and the new one.");
  if (dirname(args[1]) !== dirname(file) || basename(args[1]).includes("~") || basename(file) !== `${basename(file).split("~")[0]}~${basename(args[1])}`) refuse("A move is from <name>.json to <word>~<name>.json in the same folder.");
} else if (args.length !== 3 || !ASIN.test(args[1]) || (args[2] !== "won" && args[2] !== "lost")) refuse("A check names the listing's ASIN and is won or lost.");
const tab = dirname(file);
const folder = join(tab, "checks");
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const read = (path) => { try { const held = JSON.parse(readFileSync(path, "utf8")); return isObject(held) ? held : undefined; } catch { return undefined; } };
const named = (value) => (typeof value === "string" && value.trim() !== "" ? value.replace(/\s+/g, " ").trim() : undefined);
const write = (path, value) => { writeFileSync(`${path}.part`, JSON.stringify(value)); renameSync(`${path}.part`, path); };

/** A day's file as it stands; one that is not a JSON object is moved aside, `.bad`, and the day begins again. */
function dayOf(path) {
  let raw;
  try { raw = readFileSync(path, "utf8"); } catch { return {}; }
  try { const held = JSON.parse(raw); if (isObject(held)) return held; } catch { /* moved aside below */ }
  renameSync(path, `${path}.${Date.now()}.bad`);
  return {};
}
/** Checks under their keys, each into its UTC day's file under `key`; a time the day holds for it already is left as it is. */
function add(key, checks) {
  const byDay = new Map();
  for (const [at, value] of Object.entries(checks)) {
    const date = at.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) byDay.set(date, { ...byDay.get(date), [at]: value });
  }
  if (byDay.size > 0) mkdirSync(folder, { recursive: true });
  for (const [date, adding] of byDay) {
    const path = join(folder, `${date}.json`);
    const day = dayOf(path);
    write(path, { ...day, [key]: { ...adding, ...(isObject(day[key]) ? day[key] : {}) } });
  }
}
const days = () => { try { return readdirSync(folder).filter((one) => DAY.test(one)); } catch { return []; } };
/** One listing's entry with `given` taken in: each date's share and each card's fields over what stood, the problems' names joined, oldest first. */
function merged(entry, given) {
  const was = isObject(entry) ? entry : {};
  const next = { ...was };
  if (typeof given.asin === "string") next.asin = given.asin;
  if (named(given.sku) !== undefined) next.sku = named(given.sku);
  if (given.gone === true) next.gone = true; else if (given.gone === false) delete next.gone;
  if (isObject(given.shares)) next.shares = { ...(isObject(was.shares) ? was.shares : {}), ...Object.fromEntries(Object.entries(given.shares).filter(([, v]) => typeof v === "number")) };
  if (Array.isArray(given.problems)) next.problems = [...new Set([...(Array.isArray(was.problems) ? was.problems : []), ...given.problems.filter((one) => typeof one === "string")])].sort();
  if (isObject(given.cards)) {
    const cards = { ...(isObject(was.cards) ? was.cards : {}) };
    for (const [name, card] of Object.entries(given.cards)) if (isObject(card)) cards[name] = { ...(isObject(cards[name]) ? cards[name] : {}), ...card };
    next.cards = cards;
  }
  return next;
}
/** A marketplace's file as it stands, or a new one for the name. */
function marketOf(path) {
  const [, store, market] = MARKET_FILE.exec(basename(path));
  const held = read(path);
  return { marketplace: market, ...(store !== undefined ? { store } : {}), ...held, listings: isObject(held?.listings) ? held.listings : {} };
}
/** Every listing's own file of before, taken into its marketplace's file, its checks into the day files; each goes once that is written. */
function takeIn() {
  const old = new Map();
  for (const one of readdirSync(tab)) {
    const m = OLD_FILE.exec(one);
    if (m === null) continue;
    const target = `${m[1] !== undefined ? `${m[1]}~` : ""}${m[2]}.json`;
    old.set(target, [...(old.get(target) ?? []), one]);
  }
  for (const [target, files] of old) {
    const path = join(tab, target);
    const market = marketOf(path);
    for (const one of files) {
      const held = read(join(tab, one));
      if (held === undefined) continue;
      const asin = OLD_FILE.exec(one)[3];
      if (isObject(held.checks)) add(one.replace(/\.json$/, ""), held.checks);
      if (typeof held.inbox === "string" && market.inbox === undefined) market.inbox = held.inbox;
      const { checks: _checks, marketplace: _market, store: _store, inbox: _inbox, ...rest } = held;
      // What the marketplace's file holds already is newer than a file of before.
      market.listings[asin] = merged(merged({}, rest), market.listings[asin] ?? {});
    }
    write(path, market);
    for (const one of files) rmSync(join(tab, one));
  }
}
/** The seller's own name in the marketplace, as `stores.json` holds it under the file's store, else under its region. */
function ownName(market) {
  const stores = read(join(tab, "stores.json"));
  if (stores === undefined) return undefined;
  const id = market.marketplace;
  const entry = typeof market.store === "string" ? stores[market.store] : Object.values(stores).find((one) => isObject(one) && stores[one.region] === one && isObject(one.names) && one.names[id] !== undefined);
  return named(entry?.names?.[id]);
}

takeIn();
if (moving) {
  const from = args[1];
  if (!existsSync(from)) refuse(`${from} is not a marketplace's file to move.`);
  if (existsSync(file)) refuse(`${file} stands already.`);
  const market = marketOf(from);
  const before = basename(from, ".json"), after = basename(file, ".json");
  for (const one of days()) {
    const path = join(folder, one);
    const day = dayOf(path);
    let changed = false;
    for (const asin of Object.keys(market.listings)) {
      const was = `${before}-${asin}`, now = `${after}-${asin}`;
      if (!isObject(day[was])) continue;
      day[now] = { ...day[was], ...(isObject(day[now]) ? day[now] : {}) };
      delete day[was];
      changed = true;
    }
    if (changed) write(path, day);
  }
  write(file, { ...market, store: after.split("~")[0] });
  rmSync(from);
  process.stdout.write("done\n");
  process.exit(0);
}
const [, asin, found] = args;
const givenFile = join(folder, "listing.json");
const given = read(givenFile) ?? {};
if (found === "lost" && typeof given.holder !== "string") refuse(`A lost check needs the holder's name as "holder" in ${givenFile}, written with the write tool.`);
const market = marketOf(file);
if (typeof given.inbox === "string") market.inbox = given.inbox;
market.listings[asin] = merged(market.listings[asin], { ...given, asin });
write(file, market);
const now = new Date();
const by = found === "lost" ? named(given.holder) : ownName(market);
add(`${basename(file, ".json")}-${asin}`, { [`${now.toISOString().slice(0, 19)}Z`]: by !== undefined ? { won: found === "won", by } : { won: found === "won" } });
if (existsSync(givenFile)) rmSync(givenFile);
const oldest = new Date(now.getTime() - 90 * 86_400_000).toISOString().slice(0, 10);
for (const one of days()) if (one.slice(0, 10) < oldest) rmSync(join(folder, one));
process.stdout.write("done\n");
