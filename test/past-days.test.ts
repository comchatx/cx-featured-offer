import { appendFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import extension, { type Amazon, AT_ONCE, fillAll, lacking, PACE, REST } from "../extensions/past-days.js";

const DAY = 86_400_000, START = Date.UTC(2026, 11, 23, 18), US = "ATVPDKIKX0DER", UK = "A1F83G8C2ARO7P", CA = "A2EUQ1WTGCTBG2";
const day = (back: number): string => new Date(START - back * DAY).toISOString().slice(0, 10);
let tree: string, dir: string;
beforeEach(() => { tree = mkdtempSync(join(tmpdir(), "past-days-")); dir = join(tree, "board", "p1", "buy-box"); mkdirSync(join(dir, "shares"), { recursive: true }); });
afterEach(() => { rmSync(tree, { recursive: true, force: true }); vi.unstubAllEnvs(); });

const check = (asin: string, more: object = {}, back = 0): void => appendFileSync(join(dir, `${day(back)}.jsonl`), `${JSON.stringify({ at: new Date(START).toISOString(), marketplace: US, asin, won: true, ...more })}\n`);
const shares = (): Record<string, unknown>[] => readdirSync(join(dir, "shares")).sort().flatMap((file) => readFileSync(join(dir, "shares", file), "utf8").trim().split("\n").filter(Boolean).map((one) => JSON.parse(one) as Record<string, unknown>));
type Ended = Awaited<ReturnType<Amazon["getReports"]>>[number];
type Asked = Parameters<Amazon["getReports"]>[2];

/** Amazon's plugin as a stand-in: `end` says how each report ends, else done with a share of 90 for each ASIN of `rows`. The clock jumps. */
function world(rows: string[], end: (day: string, marketplace: string) => Partial<Ended> | undefined = () => undefined) {
  let now = START, n = 0;
  const calls: { at: number; asked: Asked; again: number }[] = [];
  const amazon: Amazon = { getReports: async (ports, _tree, asked) => {
    calls.push({ at: now, asked, again: ports.again });
    now += 60_000;
    return asked.reports.map((one) => {
      const said = end(one.dataStartTime!.slice(0, 10), one.marketplaceIds[0]!), file = `report-${++n}.json`;
      if (said === undefined) writeFileSync(join(tree, file), JSON.stringify({ salesAndTrafficByAsin: rows.map((asin) => ({ parentAsin: "B0PARENT00", childAsin: asin, trafficByAsin: { buyBoxPercentage: 90 } })) }));
      return { state: "done", reportType: one.reportType, reportId: String(n), how: "made", file, bytes: 1, ...said } as Ended;
    });
  } };
  const ports = { now: () => now, sleep: async (ms: number) => { now += ms; }, read: async () => "", fetch: async () => ({ status: 200, bytes: Buffer.from("") }), cx: async () => ({ code: 0, stdout: "", stderr: "" }) };
  const asked = new Map<string, number>();
  return { calls, go: (signal = new AbortController().signal) => fillAll(dir, tree, amazon, ports, asked, signal), wait: (ms: number) => { now += ms; }, days: () => calls.flatMap((one) => one.asked.reports.map((each) => each.dataStartTime!.slice(0, 10))) };
}
const failed = (status?: number): Partial<Ended> => ({ state: "failed", step: "createReport", words: "Unauthorized", ...(status === undefined ? {} : { status }) }) as Partial<Ended>;

it("asks for each day before today the page lacks, newest first, three at a time and at Amazon's pace, and writes a line for each listing", async () => {
  check("B000000001"); check("B000000002"); check("B000000003", { gone: true });
  appendFileSync(join(dir, "shares", `${day(2).slice(0, 7)}.jsonl`), ["B000000001", "B000000002"].map((asin) => JSON.stringify({ day: day(2), marketplace: US, asin, share: 50 })).join("\n"));
  const w = world(["B000000001", "B000000002"]);
  await w.go();
  expect(w.days()).toEqual(Array.from({ length: 89 }, (_, n) => day(n + 1)).filter((one) => one !== day(2)));
  expect(w.calls.slice(1).every((one, n) => one.at - w.calls[n]!.at === PACE && w.calls[n]!.asked.reports.length === AT_ONCE && one.again === PACE)).toBe(true);
  expect(shares()).toHaveLength(2 * 89);
  expect(shares().find((one) => one["day"] === day(1))).toEqual({ day: day(1), marketplace: US, asin: "B000000001", share: 90 });
  expect(lacking(dir, START).size).toBe(0);
});

it("does not ask for the day that is not over yet in every marketplace", () => {
  check("B000000001");
  expect(lacking(dir, Date.UTC(2026, 11, 23, 7, 59)).get("na ")!.missing[0]!.day).toBe("2026-12-21");
  expect(lacking(dir, Date.UTC(2026, 11, 23, 8)).get("na ")!.missing[0]!.day).toBe("2026-12-22");
});

it("asks for the past days also where the newest checks are older than yesterday, for the listings of the two newest days with one", () => {
  check("B000000001", {}, 6); check("B000000002", {}, 5); check("B000000003", {}, 9);
  const { missing } = lacking(dir, START).get("na ")!;
  expect([missing[0]!.day, missing[0]!.of.map((one) => one.asin)]).toEqual([day(1), ["B000000001", "B000000002"]]);
});

it("takes the listings from the days the page draws alone: a guard stopped for longer asks for nothing, and an older file beside a new one adds none", () => {
  check("B000000001", {}, 90);
  expect(lacking(dir, START).size).toBe(0);
  check("B000000002", {}, 89);
  expect(lacking(dir, START).get("na ")!.missing[0]!.of.map((one) => one.asin)).toEqual(["B000000002"]);
  rmSync(join(dir, `${day(89)}.jsonl`)); check("B000000003");
  expect(lacking(dir, START).get("na ")!.missing[0]!.of.map((one) => one.asin)).toEqual(["B000000003"]);
});

it("asks each store for its own days, in its marketplace's region and by its name", async () => {
  check("B000000001", { store: "one", storeName: "Shop" }); check("B000000001", { store: "two", marketplace: UK });
  const w = world(["B000000001"]);
  await w.go();
  expect(new Set(w.calls.map(({ asked: { origin, store, reports } }) => `${origin} ${store} ${reports[0]!.marketplaceIds}`))).toEqual(new Set([`na one ${US}`, `eu two ${UK}`]));
  expect(shares().find((one) => one["store"] === "one")).toMatchObject({ store: "one", storeName: "Shop", marketplace: US });
});

it("writes `null` for a day over three days old with no row, leaves a newer one out, and asks for that again six hours later at the soonest", async () => {
  check("B000000001");
  const w = world([]);
  await w.go();
  expect(shares().every((one) => one["share"] === null)).toBe(true);
  expect([1, 2, 3, 4, 5].map((back) => shares().some((one) => one["day"] === day(back)))).toEqual([false, false, false, true, true]);
  const asked = w.calls.length;
  w.wait(-w.calls.at(-1)!.at + START + 60_000);
  await w.go();
  expect(w.calls).toHaveLength(asked);
  w.wait(REST);
  await w.go();
  expect(w.days().slice(-3)).toEqual([day(1), day(2), day(3)]);
});

it("asks again for the days of a listing whose line came after they were asked for", async () => {
  check("B000000001");
  const w = world(["B000000001", "B000000002"], () => (w.calls.length === 1 ? (check("B000000002"), undefined) : undefined));
  await w.go();
  expect(w.days().slice(0, 6)).toEqual([day(1), day(2), day(3), day(1), day(2), day(3)]);
  expect([shares().length, lacking(dir, START).size]).toEqual([2 * 89, 0]);
});

it("writes nothing of a report that failed or is no report, and leaves off where a whole round is refused for another cause", async () => {
  check("B000000001");
  const w = world([], () => failed());
  await w.go();
  expect([w.calls.length, shares()]).toEqual([1, []]);
});

it("writes `null` for an old day whose report Amazon cancelled or whose row has no figure, and nothing for a new one", async () => {
  check("B000000001");
  writeFileSync(join(tree, "bare.json"), JSON.stringify({ salesAndTrafficByAsin: [{ parentAsin: "B0PARENT00", childAsin: "B000000001", trafficByAsin: { sessions: 3 } }] }));
  await world(["B000000001"], (of) => (of === day(10) || of === day(2) ? { state: "cancelled" } : of === day(11) ? { file: "bare.json" } : undefined)).go();
  expect([2, 9, 10, 11].map((back) => shares().find((one) => one["day"] === day(back))?.["share"])).toEqual([undefined, 90, null, null]);
});

it("ends the round of a marketplace Amazon refuses, and goes on with the store's others", async () => {
  check("B000000001"); check("B000000001", { marketplace: CA });
  const w = world(["B000000001"], (_day, marketplace) => (marketplace === CA ? failed(403) : undefined));
  await w.go();
  expect([shares().length, new Set(shares().map((one) => one["marketplace"]))]).toEqual([89, new Set([US])]);
  expect(w.calls.flatMap((one) => one.asked.reports).filter((one) => one.marketplaceIds[0] === CA)).toHaveLength(1);
});

it("lets no second round begin beside a store that still runs when another throws", async () => {
  check("B000000001", { store: "one" }); check("B000000001", { store: "two" });
  const w = world(["B000000001"], () => { if (w.calls.at(-1)!.asked.store === "one") throw new Error("broken"); return undefined; });
  await w.go();
  expect(shares().filter((one) => one["store"] === "two")).toHaveLength(89);
});

it("begins a second region within a minute of its first line, beside the first region's round, and never a second round of either", async () => {
  const calls: { at: number; origin: string; days: string[] }[] = [];
  vi.useFakeTimers({ now: START });
  vi.stubEnv("PI_SUBAGENT_CHILD", ""); vi.stubEnv("CX_PERSON_FACTS", ""); vi.stubEnv("CMX_TENANT_ROOT", tree);
  vi.doMock("cx-amazon-sp-api/extensions/report.js", () => ({ getReports: async (_ports: unknown, _tree: string, asked: Asked) => {
    calls.push({ at: Date.now(), origin: asked.origin, days: asked.reports.map((one) => one.dataStartTime!.slice(0, 10)) });
    return asked.reports.map((one) => ({ state: "cancelled", reportType: one.reportType }));
  } }));
  // Loaded before the clock is moved: loading takes real time.
  await import("cx-amazon-sp-api/extensions/report.js");
  const on = new Map<string, (...of: unknown[]) => void>();
  try {
    extension({ on: (name: string, run: (...of: unknown[]) => void) => on.set(name, run), exec: vi.fn() } as never);
    on.get("session_start")!({}, { cwd: tree });
    // The first check writes each line as Amazon answers: North America's first, Europe's a minute later, and one more of each after that.
    await vi.advanceTimersByTimeAsync(20_000);
    check("B000000001");
    await vi.advanceTimersByTimeAsync(60_000);
    check("B000000001", { marketplace: UK });
    const line = Date.now();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls.map((one) => one.origin)).toEqual(["na", "eu"]);
    expect(calls[1]!.at - line).toBeLessThan(60_000);
    check("B000000002"); check("B000000002", { marketplace: UK });
    await vi.advanceTimersByTimeAsync(2 * PACE);
    for (const region of ["na", "eu"]) {
      const its = calls.filter((one) => one.origin === region);
      expect(its.length).toBeGreaterThan(2);
      expect(its.slice(1).every((one, n) => one.at - its[n]!.at >= PACE)).toBe(true);
      // The listing that came after the first three days has them asked for again.
      expect(its[1]!.days).toEqual(its[0]!.days);
    }
  } finally { on.get("session_shutdown")?.(); vi.useRealTimers(); vi.doUnmock("cx-amazon-sp-api/extensions/report.js"); }
});

it("begins as cx starts with no check since the day before yesterday", async () => {
  const getReports = vi.fn(async (_ports: unknown, _tree: string, asked: Asked) => asked.reports.map((one) => ({ state: "cancelled", reportType: one.reportType })));
  vi.useFakeTimers({ now: START });
  vi.stubEnv("PI_SUBAGENT_CHILD", ""); vi.stubEnv("CX_PERSON_FACTS", ""); vi.stubEnv("CMX_TENANT_ROOT", tree);
  vi.doMock("cx-amazon-sp-api/extensions/report.js", () => ({ getReports }));
  await import("cx-amazon-sp-api/extensions/report.js");
  const on = new Map<string, (...of: unknown[]) => void>();
  check("B000000001", {}, 4);
  try {
    extension({ on: (name: string, run: (...of: unknown[]) => void) => on.set(name, run), exec: vi.fn() } as never);
    on.get("session_start")!({}, { cwd: tree });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(getReports).toHaveBeenCalledTimes(1);
  } finally { on.get("session_shutdown")?.(); vi.useRealTimers(); vi.doUnmock("cx-amazon-sp-api/extensions/report.js"); }
});

it("does nothing in a helper's own process, and in cx's begins at the session's start and ends with it", () => {
  const on = vi.fn();
  vi.stubEnv("PI_SUBAGENT_CHILD", "1");
  extension({ on } as never);
  expect(on).not.toHaveBeenCalled();
  vi.stubEnv("PI_SUBAGENT_CHILD", "");
  extension({ on } as never);
  expect(on.mock.calls.map(([name]) => name as string)).toEqual(["session_start", "session_shutdown"]);
});

it("deletes at cx's start what 0.15.0 to 0.18.0 kept of the chat, and nothing else, also where only some of it stands", () => {
  vi.stubEnv("PI_SUBAGENT_CHILD", ""); vi.stubEnv("CX_PERSON_FACTS", `Their board directory is ${join(tree, "board", "p1")}/.`);
  const other = join(tree, "board", "p2", "buy-box"), left = (): string[] => [...readdirSync(dir), ...readdirSync(tree)].sort();
  mkdirSync(other, { recursive: true }); writeFileSync(join(other, ".said.jsonl"), "theirs");
  check("B000000001"); const stands = left();
  const start = (): void => { const on = new Map<string, (...of: unknown[]) => void>(); extension({ on: (name: string, run: (...of: unknown[]) => void) => on.set(name, run), exec: vi.fn() } as never); on.get("session_start")!({}, { cwd: tree }); on.get("session_shutdown")!(); };
  for (const old of [[join(dir, ".said.jsonl"), join(dir, ".said-apart"), join(tree, ".guard-said-lost")], [join(dir, ".said-apart")], []]) {
    for (const one of old) writeFileSync(one, "words");
    start();
    expect(left()).toEqual(stands);
  }
  expect(readFileSync(join(other, ".said.jsonl"), "utf8")).toBe("theirs");
});
