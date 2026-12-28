import { appendFileSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import type { Ended, getReports, Ports } from "cx-amazon-sp-api/extensions/report.js";

/**
 * The shares of the days before today that the Buy Box page has no line for, fetched from Amazon by this program and not by the helper: a
 * check's new lines start it, and it goes on by itself, the newest day first, until none is missing.
 */
const HOUR = 3_600_000, DAY = 24 * HOUR;
/** The days the page draws, today among them. */
const DAYS = 90;
/** A day is over in every marketplace 8 hours after it is in UTC: Seattle's ends last. */
const OVER = 32 * HOUR;
/** Amazon takes three of these reports in five minutes; the half minute more is room for the seller's own, which are asked for every 20 seconds. */
export const AT_ONCE = 3, PACE = 330_000;
/** A day Amazon gave no figure for yet, or whose report failed, is not asked for again before. */
export const REST = 6 * HOUR;
const REPORT = "GET_SALES_AND_TRAFFIC_REPORT";
const NA = ["ATVPDKIKX0DER", "A2EUQ1WTGCTBG2", "A1AM78C64UM0Y8", "A2Q3Y263D00KWC"], FE = ["A1VC38T7YXB528", "A39IBJ37TRP1C6", "A19VAU5U5O7RUS"];
const regionOf = (marketplace: string) => (NA.includes(marketplace) ? "na" : FE.includes(marketplace) ? "fe" : "eu");

type Line = { readonly [name: string]: unknown };
type Listing = { readonly marketplace: string; readonly asin: string; readonly names: Line };
/** One store in one region: Amazon counts its reports together. */
type Store = { readonly region: "na" | "eu" | "fe"; readonly store?: string; readonly names: Line; readonly missing: { readonly day: string; readonly marketplace: string; readonly of: Listing[] }[] };
/** cx-amazon-sp-api's own code, from 0.1.27 on: the wait after a 429 can be named, and a refused report has its status. */
export type Amazon = { readonly getReports: (ports: Ports & { readonly again: number }, ...rest: Parameters<typeof getReports> extends [unknown, ...infer R] ? R : never) => Promise<readonly (Ended & { readonly status?: number | string })[]> };

const day = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const text = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);
const read = (file: string): string => { try { return readFileSync(file, "utf8"); } catch { return ""; } };
/** A file's lines; one that is not a fact, as a check cut off leaves, is passed over. */
const lines = (file: string): Line[] => read(file).split("\n").flatMap((one) => { try { const line: unknown = JSON.parse(one); return typeof line === "object" && line !== null ? [line as Line] : []; } catch { return []; } });
const month = (dir: string, of: string): string => join(dir, "shares", `${of.slice(0, 7)}.jsonl`);
const months = (dir: string, now: number): string[] => [...new Set(Array.from({ length: DAYS }, (_, back) => month(dir, day(now - back * DAY))))].reverse();
/** The two newest days' files of checks among the days the page draws, the older first: after days without a check they still name the listings, and a guard stopped for good falls silent. */
const newest = (dir: string, now: number): string[] => { try { return readdirSync(dir).filter((one) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(one) && one >= day(now - (DAYS - 1) * DAY)).sort().slice(-2).map((one) => join(dir, one)); } catch { return []; } };
function append(file: string, added: readonly Line[]): void {
  if (added.length === 0) return;
  const was = read(file);
  appendFileSync(file, `${was === "" || was.endsWith("\n") ? "" : "\n"}${added.map((one) => `${JSON.stringify(one)}\n`).join("")}`);
}

/**
 * What the page lacks, by store: the listings are those of the two newest days with a check, of the days the page draws, that are still in the shop. A line names its
 * store only once the seller has several, so with a second one connected the first one's past days all count as lacking and are asked for
 * once more: about 90 of Amazon's reports for each marketplace, no money.
 */
export function lacking(dir: string, now: number): Map<string, Store> {
  const listings = new Map<string, Listing>(), stores = new Map<string, Store>();
  const key = (one: Line): string => JSON.stringify([one["store"] ?? one["storeName"] ?? "", one["marketplace"], one["asin"]]);
  for (const one of newest(dir, now).flatMap(lines)) {
    const marketplace = text(one["marketplace"]), asin = text(one["asin"]), store = text(one["store"]), storeName = text(one["storeName"]);
    if (marketplace === undefined || asin === undefined) continue;
    if (one["gone"] === true) listings.delete(key(one)); else listings.set(key(one), { marketplace, asin, names: { ...(store === undefined ? {} : { store }), ...(storeName === undefined ? {} : { storeName }) } });
  }
  const has = new Set(months(dir, now).flatMap(lines).filter((one) => one["share"] !== undefined).map((one) => `${key(one)} ${String(one["day"])}`));
  for (let at = now - OVER; day(at) >= day(now - (DAYS - 1) * DAY); at -= DAY) for (const [name, one] of listings) {
    if (has.has(`${name} ${day(at)}`)) continue;
    const region = regionOf(one.marketplace), store = text(one.names["store"]), id = `${region} ${store ?? text(one.names["storeName"]) ?? ""}`;
    if (!stores.has(id)) stores.set(id, { region, ...(store === undefined ? {} : { store }), names: one.names, missing: [] });
    const { missing } = stores.get(id)!, same = missing.find((each) => each.day === day(at) && each.marketplace === one.marketplace);
    if (same === undefined) missing.push({ day: day(at), marketplace: one.marketplace, of: [one] }); else same.of.push(one);
  }
  return stores;
}

/** Fetches one store's missing days, three at a time, until none is left to ask for. `asked`: when each was last asked for. */
async function fill(dir: string, tree: string, id: string, amazon: Amazon, ports: Ports, asked: Map<string, number>, signal: AbortSignal): Promise<void> {
  // By listing: one whose line came after a day was asked for has that day still to come.
  const keys = (one: Store["missing"][number]): string[] => one.of.map(({ asin }) => `${id} ${one.marketplace} ${one.day} ${asin}`);
  /** The marketplaces Amazon refused: this round is over for them. */
  const no = new Set<string>();
  while (!signal.aborted) {
    const began = ports.now(), store = lacking(dir, began).get(id);
    const now = store?.missing.filter((one) => !no.has(one.marketplace) && keys(one).some((each) => began - (asked.get(each) ?? -REST) >= REST)).slice(0, AT_ONCE) ?? [];
    if (store === undefined || now.length === 0) return;
    const reports = now.map((one) => ({ reportType: REPORT, marketplaceIds: [one.marketplace], dataStartTime: `${one.day}T00:00:00Z`, dataEndTime: `${one.day}T23:59:59Z`, reportOptions: { dateGranularity: "DAY", asinGranularity: "CHILD" } }));
    // After a 429 this waits out a whole round, so what the seller asks for goes first.
    const ended = await amazon.getReports({ ...ports, again: PACE }, tree, { origin: store.region, reports, ...(store.store === undefined ? {} : { store: store.store }) }, signal);
    if (signal.aborted) return;
    for (const [n, one] of ended.entries()) {
      const { day: of, marketplace, of: listings } = now[n]!;
      if (one.state === "failed" && one.step === "createReport" && one.status !== 429) no.add(marketplace);
      if (one.state !== "failed" || one.status !== 429) for (const each of keys(now[n]!)) asked.set(each, began);
      // Amazon cancels a report it has no data for. That day, and a row without a figure, is `null` once old, as a day without a row: asked for
      // after every check, it would cost the seller's own reports their place.
      let rows: unknown = one.state === "cancelled" ? [] : undefined;
      if (one.state === "done") try { rows = (JSON.parse(read(join(tree, one.file))) as Line)["salesAndTrafficByAsin"]; } catch { /* no report: nothing is known of the day */ }
      if (!Array.isArray(rows)) continue;
      const found = new Map((rows as Line[]).map((row) => [row["childAsin"] ?? row["parentAsin"], (row["trafficByAsin"] as Line | undefined)?.["buyBoxPercentage"]]));
      const old = of < day(began - 3 * DAY);
      append(month(dir, of), listings.flatMap(({ asin, names }) => { const share = found.get(asin); return typeof share === "number" || old ? [{ day: of, marketplace, asin, share: typeof share === "number" ? share : null, ...names }] : []; }));
    }
    // Amazon counts from when it took the reports: after a wait for room, that is no longer when the round began.
    await ports.sleep(ports.now() - began < PACE ? began + PACE - ports.now() : PACE, signal).catch(() => undefined);
  }
}

/** Every store's missing days, each store at its own pace, but for those `under` way: a store or region whose lines came later begins beside them. */
export async function fillAll(dir: string, tree: string, amazon: Amazon, ports: Ports, asked: Map<string, number>, signal: AbortSignal, under = new Set<string>()): Promise<void> {
  mkdirSync(join(dir, "shares"), { recursive: true });
  // A second apart: a call's own folder is named by its time. One that throws leaves the others to their end, so no second round begins beside them.
  await Promise.allSettled([...lacking(dir, ports.now()).keys()].filter((id) => !under.has(id)).map(async (id, n) => {
    under.add(id);
    try { await ports.sleep(n * 1000, signal); await fill(dir, tree, id, amazon, ports, asked, signal); } finally { under.delete(id); }
  }));
}

/** The seller's board: the one the computer names (`CX_PERSON_FACTS`), else the one directory under `board/`. */
export function boardOf(cwd: string): string | undefined {
  const named = /Their board directory is (.+?)\/?\.\s*$/m.exec(process.env["CX_PERSON_FACTS"] ?? "")?.[1]?.trim();
  if (named) return named;
  try { const all = readdirSync(join(cwd, "board"), { withFileTypes: true }).filter((one) => one.isDirectory()); return all.length === 1 ? join(cwd, "board", all[0]!.name) : undefined; } catch { return undefined; }
}

/** How often the day's files are looked at for a check's new lines. */
const LOOK = 15_000;

export default function (pi: ExtensionAPI): void {
  // A check runs in a process of its own, which ends with it.
  if (process.env["PI_SUBAGENT_CHILD"] === "1") return;
  const asked = new Map<string, number>();
  let timer: NodeJS.Timeout | undefined, stop = new AbortController();
  pi.on("session_start", (_event, ctx) => {
    const board = boardOf(ctx.cwd);
    if (board === undefined) return;
    // What 0.15.0 to 0.18.0 kept of the chat, and their mark of a sentence lost: deleted here from 0.19.0 on. These two lines go out again with 0.25.0.
    const old = [join(board, "buy-box", ".said.jsonl"), join(board, "buy-box", ".said-apart"), join(ctx.cwd, ".guard-said-lost")];
    for (const one of old) try { rmSync(one, { force: true }); } catch { /* the next start tries again */ }
    clearInterval(timer); stop.abort();
    const { signal } = (stop = new AbortController()), dir = join(board, "buy-box"), tree = process.env["CMX_TENANT_ROOT"] ?? "/tenant";
    const ports: Ports = {
      cx: (args, on) => pi.exec("cx", [...args], on === undefined ? {} : { signal: on }),
      fetch: async (url, on) => { const got = await fetch(url, on === undefined ? {} : { signal: on }); return { status: got.status, bytes: Buffer.from(await got.arrayBuffer()) }; },
      now: Date.now,
      sleep: (ms, on) => new Promise((done, fail) => { const wait = setTimeout(done, ms); on?.addEventListener("abort", () => { clearTimeout(wait); fail(on.reason); }, { once: true }); }),
      read: (file) => readFile(file, "utf8"),
    };
    const under = new Set<string>();
    let seen = "";
    const look = async (): Promise<void> => {
      const now = newest(dir, Date.now()).map((file) => { try { const { size, mtimeMs } = statSync(file); return `${file}:${size}:${mtimeMs}`; } catch { return ""; } }).join(" ");
      if (now === "" || now === seen) return;
      seen = now;
      // With no Amazon plugin there is nothing to ask; what fails is asked for again after the next check.
      try { await fillAll(dir, tree, await import("cx-amazon-sp-api/extensions/report.js") as unknown as Amazon, ports, asked, signal, under); } catch { /* as said */ }
    };
    timer = setInterval(() => void look(), LOOK);
    timer.unref();
    void look();
  });
  pi.on("session_shutdown", () => { clearInterval(timer); stop.abort(); });
}
