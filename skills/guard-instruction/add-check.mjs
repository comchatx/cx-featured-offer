#!/usr/bin/env node
// A whole check written into the board at once:
//   node add-check.mjs <the check's file>
//   node add-check.mjs move <a marketplace's file with no store> <its file under the store's word, <word>~<name>.json>
// The check's file stands in `checks/` beside the marketplaces' files, written by the write tool or by a program, and is taken away. It has
// the marketplaces' files' shape: under each marketplace file's name, `<marketplaceId>.json` or `<word>~<marketplaceId>.json`, its
// `inbox` and its `listings`, and under each ASIN what the check has of it (`sku`, `shares`, `problems`, `gone`), `won`, and
// with `won: false` who holds the Buy Box as `holder`, a name or a seller id. Each marketplace's file and each day's file is written once. A listing with no `won`
// says `failed`, one of the three words of `FAILED`, and is counted and named; one with neither, or another word, is named as having
// no result and the script ends 1. Under the names stands, once, what a result is. What cannot be taken is named in what the script prints; the rest is written. A listing's own file of before is taken
// into its marketplace's file, its checks into the day files, and goes after.
// `move` is a marketplace's file going to its store's word: its listings' checks in every day file join the new names', its listings
// join the store's file where that stands, what the store's file holds winning, and the old file goes. A file that stands but does not
// parse is moved aside, `.bad`, and named; a listing's file of before that does not parse stays, and is named.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const USAGE = "node add-check.mjs <the check's file, in checks/ beside the marketplaces' files>\nnode add-check.mjs move <old file> <word>~<name>.json\n";
const refuse = (why) => { process.stderr.write(`${why}\n${USAGE}`); process.exit(2); };
const MARKET_FILE = /^(?:([^~/]+)~)?(A[A-Z0-9]{8,13})\.json$/;
const OLD_FILE = /^(?:([^~/]+)~)?(A[A-Z0-9]{8,13})-([A-Z0-9]{10})\.json$/;
const ASIN = /^[A-Z0-9]{10}$/;
const DAY = /^\d{4}-\d{2}-\d{2}\.json$/;

const args = process.argv.slice(2);
const moving = args[0] === "move";
if (moving) {
  if (args.length !== 3 || !MARKET_FILE.test(basename(args[2]))) refuse("A move names the old file and the new one.");
  if (dirname(args[1]) !== dirname(args[2]) || basename(args[1]).includes("~") || basename(args[2]) !== `${basename(args[2]).split("~")[0]}~${basename(args[1])}`) refuse("A move is from <name>.json to <word>~<name>.json in the same folder.");
} else if (args.length !== 1 || basename(dirname(args[0])) !== "checks") refuse("A check is one file in checks/.");
const tab = moving ? dirname(args[2]) : dirname(dirname(args[0]));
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
/** The day files as they will be written, by date: each read once, written once at the end. */
const dayFiles = new Map();
const dayAt = (date) => { if (!dayFiles.has(date)) dayFiles.set(date, dayOf(join(folder, `${date}.json`))); return dayFiles.get(date); };
/** Checks under their keys, each into its UTC day's file under `key`; a time the day holds for it already is left as it is. */
function add(key, checks) {
  for (const [at, value] of Object.entries(checks)) {
    const date = at.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const day = dayAt(date);
    const held = isObject(day[key]) ? day[key] : (day[key] = {});
    if (held[at] === undefined) held[at] = value;
  }
}
function writeDays() {
  if (dayFiles.size > 0) mkdirSync(folder, { recursive: true });
  for (const [date, day] of dayFiles) write(join(folder, `${date}.json`), day);
  dayFiles.clear();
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
/** What the script names in what it prints, beside what it wrote. */
const notes = [];
/** A marketplace's file as it stands, or a new one for the name; one that stands but does not parse is moved aside, `.bad`, as a day's file is. */
function marketOf(path) {
  const [, store, market] = MARKET_FILE.exec(basename(path));
  const held = read(path);
  if (held === undefined && existsSync(path)) { const aside = `${path}.${Date.now()}.bad`; renameSync(path, aside); notes.push(`moved aside: ${basename(path)}, not JSON, as ${basename(aside)}`); }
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
    const taken = [];
    for (const one of files) {
      const held = read(join(tab, one));
      if (held === undefined) { notes.push(`not taken: ${one}, not JSON; it stays`); continue; }
      taken.push(one);
      const asin = OLD_FILE.exec(one)[3];
      if (isObject(held.checks)) add(one.replace(/\.json$/, ""), held.checks);
      if (typeof held.inbox === "string" && market.inbox === undefined) market.inbox = held.inbox;
      const { checks: _checks, marketplace: _market, store: _store, inbox: _inbox, ...rest } = held;
      // What the marketplace's file holds already is newer than a file of before.
      market.listings[asin] = merged(merged({}, rest), market.listings[asin] ?? {});
    }
    writeDays();
    write(path, market);
    for (const one of taken) rmSync(join(tab, one));
  }
}
/** The seller's own name in the marketplace, as `stores.json` holds it under the file's store, else under its region. */
let storesRead;
function ownName(market) {
  const stores = (storesRead ??= { held: read(join(tab, "stores.json")) }).held;
  if (stores === undefined) return undefined;
  const id = market.marketplace;
  const entry = typeof market.store === "string" ? stores[market.store] : Object.values(stores).find((one) => isObject(one) && stores[one.region] === one && isObject(one.names) && one.names[id] !== undefined);
  return named(entry?.names?.[id]);
}

takeIn();
if (moving) {
  const [, from, file] = args;
  if (!existsSync(from)) refuse(`${from} is not a marketplace's file to move.`);
  // Where the store's file stands already, the old file's listings join it, what the store's file holds winning.
  const market = marketOf(from), there = marketOf(file);
  for (const [asin, one] of Object.entries(there.listings)) market.listings[asin] = merged(market.listings[asin], one);
  if (there.inbox !== undefined) market.inbox = there.inbox;
  const before = basename(from, ".json"), after = basename(file, ".json");
  for (const one of days()) {
    const day = dayAt(one.slice(0, 10));
    for (const asin of Object.keys(market.listings)) {
      const was = `${before}-${asin}`, now = `${after}-${asin}`;
      if (!isObject(day[was])) continue;
      day[now] = { ...day[was], ...(isObject(day[now]) ? day[now] : {}) };
      delete day[was];
    }
  }
  writeDays();
  write(file, { ...market, store: after.split("~")[0] });
  rmSync(from);
  process.stdout.write([...notes, "done", ""].join("\n"));
  process.exit(0);
}
const found = read(args[0]);
if (found === undefined) refuse(`${args[0]} is not a check's file.`);
const at = `${new Date().toISOString().slice(0, 19)}Z`;
/** The three words `failed` takes, each with what it is for. */
const FAILED = new Map([["no reply", "the request failed"], ["cut short", "the reply lists fewer offers than it counts, and not the seller's own"], ["no flag", "the seller's own offer came without one"]]);
const lines = [], skipped = [], missing = [], failing = [];
for (const [name, given] of Object.entries(found)) {
  if (!MARKET_FILE.test(name) || !isObject(given)) { skipped.push(`${name}: not a marketplace's file`); continue; }
  const path = join(tab, name);
  const market = marketOf(path);
  if (typeof given.inbox === "string") market.inbox = given.inbox;
  let listings = 0, checks = 0, unheld = 0, failed = 0;
  for (const [asin, one] of Object.entries(isObject(given.listings) ? given.listings : {})) {
    if (!ASIN.test(asin) || !isObject(one)) { skipped.push(`${name} ${asin}: not a listing`); continue; }
    // A problem's title, urgency and whether it is done are its Inbox card's: a check takes in no copy of them.
    market.listings[asin] = merged(market.listings[asin], { ...one, asin, cards: undefined });
    listings += 1;
    if (typeof one.won !== "boolean") {
      if (FAILED.has(one.failed)) { failed += 1; failing.push(`failed: ${name} ${asin}: ${one.failed}`); } else missing.push(`no result: ${name} ${asin}`);
      continue;
    }
    const by = one.won ? ownName(market) : named(one.holder);
    if (!one.won && by === undefined) unheld += 1;
    add(`${name.replace(/\.json$/, "")}-${asin}`, { [at]: by !== undefined ? { won: one.won, by } : { won: one.won } });
    checks += 1;
  }
  write(path, market);
  lines.push(`${name}: ${listings} listings, ${checks} checks${unheld > 0 ? `, ${unheld} lost with no holder` : ""}${failed > 0 ? `, ${failed} failed` : ""}`);
}
writeDays();
rmSync(args[0]);
const oldest = new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10);
for (const one of days()) if (one.slice(0, 10) < oldest) rmSync(join(folder, one));
const RESULT = `A result is won: true or won: false. The seller's own offer flagged false, missing from a reply that lists every offer it counts, or no offer at all (NoBuyableOffers) is won: false, with no holder where no offer is flagged true. failed is one of three: ${[...FAILED].map(([word, use]) => `${word}, ${use}`).join("; ")}. Give those with no result again, alone.`;
const listed = [...missing, ...failing];
process.stdout.write([...lines, ...notes, ...skipped.map((one) => `not taken: ${one}`), ...listed, ...(listed.length > 0 ? [RESULT] : []), ...(missing.length > 0 ? [] : ["done"]), ""].join("\n"));
if (missing.length > 0) process.exitCode = 1;
