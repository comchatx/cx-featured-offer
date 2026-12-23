import { appendFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import extension, { type Amazon, AT_ONCE, fillAll, lacking, PACE, REST } from "../extensions/past-days.js";

const DAY = 86_400_000, START = Date.UTC(2026, 11, 23, 18), US = "ATVPDKIKX0DER", UK = "A1F83G8C2ARO7P";
const day = (back: number): string => new Date(START - back * DAY).toISOString().slice(0, 10);
let tree: string, dir: string;
beforeEach(() => { tree = mkdtempSync(join(tmpdir(), "past-days-")); dir = join(tree, "board", "p1", "buy-box"); mkdirSync(join(dir, "shares"), { recursive: true }); });
afterEach(() => { rmSync(tree, { recursive: true, force: true }); vi.unstubAllEnvs(); });

const check = (asin: string, more: object = {}, back = 0): void => appendFileSync(join(dir, `${day(back)}.jsonl`), `${JSON.stringify({ at: new Date(START).toISOString(), marketplace: US, asin, won: true, ...more })}\n`);
const shares = (): Record<string, unknown>[] => readdirSync(join(dir, "shares")).sort().flatMap((file) => readFileSync(join(dir, "shares", file), "utf8").trim().split("\n").filter(Boolean).map((one) => JSON.parse(one) as Record<string, unknown>));
type Ended = Awaited<ReturnType<Amazon["getReports"]>>[number];
type Asked = Parameters<Amazon["getReports"]>[2];

/** Amazon's plugin as a stand-in: `end` says how each report ends, else done with a share of 90 for each ASIN of `rows`. The clock jumps. */
function world(rows: string[], end: (day: string, now: number) => Partial<Ended> | undefined = () => undefined, other = 200) {
  let now = START, n = 0;
  const calls: { at: number; asked: Asked; again: number }[] = [], cx: string[][] = [];
  const amazon: Amazon = { ORIGINS: { na: "na.example", eu: "eu.example", fe: "fe.example" }, getReports: async (ports, _tree, asked) => {
    calls.push({ at: now, asked, again: ports.again });
    now += 60_000;
    return asked.reports.map((one) => {
      const said = end(one.dataStartTime!.slice(0, 10), now), file = `report-${++n}.json`;
      if (said === undefined) writeFileSync(join(tree, file), JSON.stringify({ salesAndTrafficByAsin: rows.map((asin) => ({ parentAsin: "B0PARENT00", childAsin: asin, trafficByAsin: { buyBoxPercentage: 90 } })) }));
      return { state: "done", reportType: one.reportType, reportId: String(n), how: "made", file, bytes: 1, ...said } as Ended;
    });
  } };
  const ports = { now: () => now, sleep: async (ms: number) => { now += ms; }, read: async () => "", fetch: async () => ({ status: 200, bytes: Buffer.from("") }), cx: async (args: readonly string[]) => { cx.push([...args]); return { code: 0, stdout: JSON.stringify({ paths: [{ http_status: other }] }), stderr: "" }; } };
  const asked = new Map<string, number>();
  return { calls, cx, go: (signal = new AbortController().signal) => fillAll(dir, tree, amazon, ports, asked, signal), wait: (ms: number) => { now += ms; }, days: () => calls.flatMap((one) => one.asked.reports.map((each) => each.dataStartTime!.slice(0, 10))) };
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

it("asks each store for its own days, in its marketplace's region and by its name", async () => {
  check("B000000001", { store: "one", storeName: "Shop" }); check("B000000001", { store: "two", marketplace: UK });
  const w = world(["B000000001"]);
  await w.go();
  expect(new Set(w.calls.map(({ asked: { origin, store, reports } }) => `${origin} ${store} ${reports[0]!.marketplaceIds}`))).toEqual(new Set([`na one ${US}`, `eu two ${UK}`]));
  expect(shares().find((one) => one["store"] === "one")).toMatchObject({ store: "one", storeName: "Shop", marketplace: US });
});

it("writes `null` for a day over three days old with no row, leaves a newer one out, and asks for that again six hours later at the soonest", async () => {
  check("B000000001");
  const w = world([], (of) => (of === day(5) ? { state: "cancelled" } : undefined));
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

it("says in the month's file that the role is missing where the same address answers for another role's report, once, and that it is over", async () => {
  check("B000000001");
  let role = false;
  const w = world(["B000000001"], () => (role ? undefined : failed(403)));
  await w.go(); await w.go();
  expect([w.calls.length, shares()]).toEqual([2, [{ at: expect.any(String), region: "na", refused: "Unauthorized" }]]);
  expect(w.cx[0]).toEqual(["raw", "amazon-sp-api", "--origin", "na.example", "--method", "GET", "--path", "/reports/2021-06-30/reports", "--query", "reportTypes=GET_MERCHANT_LISTINGS_ALL_DATA", "--json"]);
  role = true;
  await w.go();
  expect(shares().filter((one) => "refused" in one).map((one) => one["refused"])).toEqual(["Unauthorized", null]);
});

it("says nothing of the role where Amazon refuses that question too", async () => {
  check("B000000001");
  const w = world([], () => failed(403), 403);
  await w.go();
  expect(shares()).toEqual([]);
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
