import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const SCRIPT = join(import.meta.dirname, "..", "skills", "guard-instruction", "add-check.mjs");
const US = "ATVPDKIKX0DER", DE = "A1PA6795UKMFR9";
const tab = (): string => mkdtempSync(join(tmpdir(), "add-check-"));
const json = (path: string): Record<string, any> => JSON.parse(readFileSync(path, "utf8")) as Record<string, any>;
const today = (): string => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number): string => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
const dayPath = (dir: string, date: string): string => join(dir, "checks", `${date}.json`);
/** A check as the helper makes it: what it has of the listing first written alone into `checks/listing.json`, as the write tool does. */
const run = (dir: string, file: string, asin: string, found: string, given?: Record<string, unknown>): string => {
  if (given !== undefined) { mkdirSync(join(dir, "checks"), { recursive: true }); writeFileSync(join(dir, "checks", "listing.json"), JSON.stringify(given)); }
  return execFileSync(process.execPath, [SCRIPT, join(dir, file), asin, found], { encoding: "utf8" });
};
const refused = (dir: string, ...args: string[]): number | null => spawnSync(process.execPath, [SCRIPT, ...args.map((one, k) => (k === 0 && one !== "move" ? join(dir, one) : one))], { encoding: "utf8" }).status;

it("writes the listing into its marketplace's one file from what the helper wrote, takes that file away, and adds the check to its UTC day's file under the marketplace file's name and the ASIN", () => {
  const dir = tab();
  writeFileSync(join(dir, "stores.json"), JSON.stringify({ na: { region: "na", names: { [US]: "Me" } } }));
  expect(run(dir, `${US}.json`, "B000000001", "won", { sku: "ONE", inbox: "inbox", shares: { [daysAgo(2)]: 96.4 } })).toBe("done\n");
  expect(run(dir, `${US}.json`, "B000000002", "lost", { holder: "Example\n  Outlet\n", problems: ["20261217-091500-buybox-atvpdkikx0der-b000000002.md"], cards: { "20261217-091500-buybox-atvpdkikx0der-b000000002.md": { level: 3, title: "Lost" } } })).toBe("done\n");
  expect(existsSync(join(dir, "checks", "listing.json"))).toBe(false);
  expect(json(join(dir, `${US}.json`))).toEqual({ marketplace: US, inbox: "inbox", listings: {
    B000000001: { asin: "B000000001", sku: "ONE", shares: { [daysAgo(2)]: 96.4 } },
    B000000002: { asin: "B000000002", problems: ["20261217-091500-buybox-atvpdkikx0der-b000000002.md"], cards: { "20261217-091500-buybox-atvpdkikx0der-b000000002.md": { level: 3, title: "Lost" } } },
  } });
  const day = json(dayPath(dir, today()));
  expect(Object.keys(day).sort()).toEqual([`${US}-B000000001`, `${US}-B000000002`]);
  expect([Object.values(day[`${US}-B000000001`]), Object.values(day[`${US}-B000000002`])]).toEqual([[{ won: true, by: "Me" }], [{ won: false, by: "Example Outlet" }]]);
  for (const key of Object.keys(day[`${US}-B000000001`])) expect(key).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
});

it("takes each date's share and each card's fields over what stood, joins the problems' names oldest first, and keeps what the helper did not give", () => {
  const dir = tab();
  run(dir, `${US}.json`, "B000000001", "won", { sku: "ONE", shares: { "2026-12-01": 80 }, problems: ["20261202-000000-b.md"], cards: { "20261202-000000-b.md": { level: 2, title: "B" } } });
  run(dir, `${US}.json`, "B000000001", "won", { shares: { "2026-12-01": 81, "2026-12-02": 90 }, problems: ["20261201-000000-a.md"], cards: { "20261202-000000-b.md": { done: "read", doneAt: "2026-12-03T00:00:00Z" }, "20261201-000000-a.md": { level: 3, title: "A" } } });
  run(dir, `${US}.json`, "B000000001", "won");
  expect(json(join(dir, `${US}.json`))["listings"]["B000000001"]).toEqual({ asin: "B000000001", sku: "ONE", shares: { "2026-12-01": 81, "2026-12-02": 90 }, problems: ["20261201-000000-a.md", "20261202-000000-b.md"],
    cards: { "20261202-000000-b.md": { level: 2, title: "B", done: "read", doneAt: "2026-12-03T00:00:00Z" }, "20261201-000000-a.md": { level: 3, title: "A" } } });
});

it("takes every listing's own file of before into its marketplace's file at its next run, its checks into the day files over none, and the old files go after", () => {
  const dir = tab();
  const yesterday = daysAgo(1);
  writeFileSync(join(dir, `${US}-B000000001.json`), JSON.stringify({ asin: "B000000001", marketplace: US, inbox: "inbox", sku: "ONE", shares: { [yesterday]: 88.5 }, problems: ["p.md"], cards: { "p.md": { level: 2, title: "P" } }, checks: { [`${yesterday}T09`]: { won: true, by: "Me" }, [`${yesterday}T10:15:00Z`]: { won: false, by: "Them" } } }));
  writeFileSync(join(dir, `${US}-B000000002.json`), JSON.stringify({ asin: "B000000002", marketplace: US, gone: true }));
  writeFileSync(join(dir, `s1~${DE}-B000000009.json`), JSON.stringify({ asin: "B000000009", marketplace: DE, store: "s1", shares: { [yesterday]: 70 } }));
  mkdirSync(join(dir, "checks"));
  writeFileSync(dayPath(dir, yesterday), JSON.stringify({ [`${US}-B000000001`]: { [`${yesterday}T09`]: { won: false, by: "Kept" } }, other: { x: 1 } }));
  expect(run(dir, `${US}.json`, "B000000003", "won")).toBe("done\n");
  expect(readdirSync(dir).filter((one) => one.endsWith(".json")).sort()).toEqual([`${US}.json`, `s1~${DE}.json`]);
  expect(json(join(dir, `${US}.json`))).toEqual({ marketplace: US, inbox: "inbox", listings: {
    B000000001: { asin: "B000000001", sku: "ONE", shares: { [yesterday]: 88.5 }, problems: ["p.md"], cards: { "p.md": { level: 2, title: "P" } } },
    B000000002: { asin: "B000000002", gone: true },
    B000000003: { asin: "B000000003" },
  } });
  expect(json(join(dir, `s1~${DE}.json`))).toEqual({ marketplace: DE, store: "s1", listings: { B000000009: { asin: "B000000009", shares: { [yesterday]: 70 } } } });
  expect(json(dayPath(dir, yesterday))).toEqual({ [`${US}-B000000001`]: { [`${yesterday}T09`]: { won: false, by: "Kept" }, [`${yesterday}T10:15:00Z`]: { won: false, by: "Them" } }, other: { x: 1 } });
});

it("moves a marketplace's file to its store's word: its listings' checks in every day join the new names', over none, and the old file goes; refused where the new one stands", () => {
  const dir = tab();
  const yesterday = daysAgo(1);
  run(dir, `${US}.json`, "B000000007", "won", { shares: { [yesterday]: 91 } });
  writeFileSync(dayPath(dir, yesterday), JSON.stringify({ [`${US}-B000000007`]: { [`${yesterday}T09:00:00Z`]: { won: true, by: "Red" } }, [`red~${US}-B000000007`]: { [`${yesterday}T09:00:00Z`]: { won: false, by: "Kept" } } }));
  expect(execFileSync(process.execPath, [SCRIPT, "move", join(dir, `${US}.json`), join(dir, `red~${US}.json`)], { encoding: "utf8" })).toBe("done\n");
  expect(existsSync(join(dir, `${US}.json`))).toBe(false);
  expect(json(join(dir, `red~${US}.json`))).toEqual({ marketplace: US, store: "red", listings: { B000000007: { asin: "B000000007", shares: { [yesterday]: 91 } } } });
  expect(json(dayPath(dir, yesterday))).toEqual({ [`red~${US}-B000000007`]: { [`${yesterday}T09:00:00Z`]: { won: false, by: "Kept" } } });
  expect(Object.keys(json(dayPath(dir, today())))).toEqual([`red~${US}-B000000007`]);
  run(dir, `${US}.json`, "B000000008", "won");
  expect(refused(dir, "move", join(dir, `${US}.json`), join(dir, `red~${US}.json`))).toBe(2);
  expect(refused(dir, "move", join(dir, `${US}.json`), join(dir, `blue~${DE}.json`))).toBe(2);
});

it("moves aside a day's file that is not JSON, never writing over it, and lets a day file older than the 90 days the tab draws go, keeping the 90th", () => {
  const dir = tab();
  mkdirSync(join(dir, "checks"));
  writeFileSync(dayPath(dir, today()), "{not json");
  writeFileSync(dayPath(dir, daysAgo(90)), "{}");
  writeFileSync(dayPath(dir, daysAgo(91)), "{}");
  run(dir, `${US}.json`, "B000000001", "won");
  const names = readdirSync(join(dir, "checks"));
  expect(names.filter((one) => one.endsWith(".bad"))).toHaveLength(1);
  expect(names.filter((one) => one.endsWith(".json")).sort()).toEqual([`${daysAgo(90)}.json`, `${today()}.json`]);
});

it("takes the holder's name from the file the write tool wrote, as text: a quote, a $ or a backtick in it runs as nothing", () => {
  const dir = tab();
  run(dir, `${US}.json`, "B000000001", "lost", { holder: "O'Brien $(touch x) `id` \"Shop\"" });
  expect(Object.values(json(dayPath(dir, today()))[`${US}-B000000001`])).toEqual([{ won: false, by: "O'Brien $(touch x) `id` \"Shop\"" }]);
  expect(existsSync(join(dir, "x"))).toBe(false);
});

it("names a won check's holder as stores.json names the seller: under the file's store, else under its region", () => {
  const dir = tab();
  writeFileSync(join(dir, "stores.json"), JSON.stringify({ red: { region: "na", names: { [US]: "Red Store" } }, eu: { region: "eu", names: { [DE]: "EU Store" } } }));
  run(dir, `red~${US}.json`, "B000000001", "won");
  run(dir, `${DE}.json`, "B000000002", "won");
  const day = json(dayPath(dir, today()));
  expect([Object.values(day[`red~${US}-B000000001`]), Object.values(day[`${DE}-B000000002`])]).toEqual([[{ won: true, by: "Red Store" }], [{ won: true, by: "EU Store" }]]);
});

it("refuses a finding that is neither won nor lost, a file that is not a marketplace's, an ASIN that is not one, or a lost check with no holder, and writes nothing", () => {
  const dir = tab();
  expect(refused(dir, `${US}.json`, "B000000001", "maybe")).toBe(2);
  expect(refused(dir, `${US}-B000000001.json`, "B000000001", "won")).toBe(2);
  expect(refused(dir, `${US}.json`, "b1", "won")).toBe(2);
  expect(refused(dir, `${US}.json`, "B000000001", "lost")).toBe(2);
  expect(readdirSync(dir)).toEqual([]);
});
