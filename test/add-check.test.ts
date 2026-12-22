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
/** A check as the helper makes it: all it found written into one file in `checks/`, its name alone on the command line. */
const check = (dir: string, found: Record<string, unknown>): string => {
  mkdirSync(join(dir, "checks"), { recursive: true });
  writeFileSync(join(dir, "checks", "found.json"), JSON.stringify(found));
  return execFileSync(process.execPath, [SCRIPT, join(dir, "checks", "found.json")], { encoding: "utf8" });
};
/** One listing's check, as the same file with one listing in it. */
const run = (dir: string, file: string, asin: string, won: boolean | undefined, given: Record<string, unknown> = {}): string =>
  check(dir, { [file]: { ...(typeof given["inbox"] === "string" ? { inbox: given["inbox"] } : {}), listings: { [asin]: { ...given, ...(won === undefined ? {} : { won }) } } } });
/** What the script prints, once, under the listings it names. */
const RESULT = "A result is won: true or won: false. The seller's own offer flagged false, missing from a reply that lists every offer it counts, or no offer at all (NoBuyableOffers) is won: false, with no holder where no offer is flagged true. failed is one of three: no reply, the request failed; cut short, the reply lists fewer offers than it counts, and not the seller's own; no flag, the seller's own offer came without one. Give those with no result again, alone.";
/** A check as `check` makes it, its exit code and what it printed. */
const given = (dir: string, found: Record<string, unknown>) => {
  mkdirSync(join(dir, "checks"), { recursive: true });
  writeFileSync(join(dir, "checks", "found.json"), JSON.stringify(found));
  return spawnSync(process.execPath, [SCRIPT, join(dir, "checks", "found.json")], { encoding: "utf8" });
};
const refused = (...args: string[]): number | null => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" }).status;

it("writes the listing into its marketplace's one file from what the helper wrote, takes that file away, and adds the check to its UTC day's file under the marketplace file's name and the ASIN", () => {
  const dir = tab();
  writeFileSync(join(dir, "stores.json"), JSON.stringify({ na: { region: "na", names: { [US]: "Me" } } }));
  expect(run(dir, `${US}.json`, "B000000001", true, { sku: "ONE", inbox: "inbox", shares: { [daysAgo(2)]: 96.4 } })).toMatch(/done\n$/);
  expect(run(dir, `${US}.json`, "B000000002", false, { holder: "Example\n  Outlet\n", problems: ["20261217-091500-buybox-atvpdkikx0der-b000000002.md"], cards: { "20261217-091500-buybox-atvpdkikx0der-b000000002.md": { level: 3, title: "Lost" } } })).toMatch(/done\n$/);
  expect(existsSync(join(dir, "checks", "listing.json"))).toBe(false);
  expect(json(join(dir, `${US}.json`))).toEqual({ marketplace: US, inbox: "inbox", listings: {
    B000000001: { asin: "B000000001", sku: "ONE", shares: { [daysAgo(2)]: 96.4 } },
    B000000002: { asin: "B000000002", problems: ["20261217-091500-buybox-atvpdkikx0der-b000000002.md"] },
  } });
  const day = json(dayPath(dir, today()));
  expect(Object.keys(day).sort()).toEqual([`${US}-B000000001`, `${US}-B000000002`]);
  expect([Object.values(day[`${US}-B000000001`]), Object.values(day[`${US}-B000000002`])]).toEqual([[{ won: true, by: "Me" }], [{ won: false, by: "Example Outlet" }]]);
  for (const key of Object.keys(day[`${US}-B000000001`])) expect(key).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
});

it("takes each date's share over what stood, joins the problems' names oldest first, keeps what the helper did not give, and takes in no copy of a problem's card, a copy of before left as it is", () => {
  const dir = tab();
  writeFileSync(join(dir, `${US}.json`), JSON.stringify({ marketplace: US, listings: { B000000001: { asin: "B000000001", problems: ["20261202-000000-b.md"], cards: { "20261202-000000-b.md": { level: 2, title: "B" } } } } }));
  run(dir, `${US}.json`, "B000000001", true, { sku: "ONE", shares: { "2026-12-01": 80 }, problems: ["20261202-000000-b.md"] });
  run(dir, `${US}.json`, "B000000001", true, { shares: { "2026-12-01": 81, "2026-12-02": 90 }, problems: ["20261201-000000-a.md"], cards: { "20261202-000000-b.md": { done: "read", doneAt: "2026-12-03T00:00:00Z" }, "20261201-000000-a.md": { level: 3, title: "A" } } });
  run(dir, `${US}.json`, "B000000001", true);
  expect(json(join(dir, `${US}.json`))["listings"]["B000000001"]).toEqual({ asin: "B000000001", sku: "ONE", shares: { "2026-12-01": 81, "2026-12-02": 90 }, problems: ["20261201-000000-a.md", "20261202-000000-b.md"],
    cards: { "20261202-000000-b.md": { level: 2, title: "B" } } });
});

it("takes every listing's own file of before into its marketplace's file at its next run, its checks into the day files over none, and the old files go after", () => {
  const dir = tab();
  const yesterday = daysAgo(1);
  writeFileSync(join(dir, `${US}-B000000001.json`), JSON.stringify({ asin: "B000000001", marketplace: US, inbox: "inbox", sku: "ONE", shares: { [yesterday]: 88.5 }, problems: ["p.md"], cards: { "p.md": { level: 2, title: "P" } }, checks: { [`${yesterday}T09`]: { won: true, by: "Me" }, [`${yesterday}T10:15:00Z`]: { won: false, by: "Them" } } }));
  writeFileSync(join(dir, `${US}-B000000002.json`), JSON.stringify({ asin: "B000000002", marketplace: US, gone: true }));
  writeFileSync(join(dir, `s1~${DE}-B000000009.json`), JSON.stringify({ asin: "B000000009", marketplace: DE, store: "s1", shares: { [yesterday]: 70 } }));
  mkdirSync(join(dir, "checks"));
  writeFileSync(dayPath(dir, yesterday), JSON.stringify({ [`${US}-B000000001`]: { [`${yesterday}T09`]: { won: false, by: "Kept" } }, other: { x: 1 } }));
  expect(run(dir, `${US}.json`, "B000000003", true)).toMatch(/done\n$/);
  expect(readdirSync(dir).filter((one) => one.endsWith(".json")).sort()).toEqual([`${US}.json`, `s1~${DE}.json`]);
  expect(json(join(dir, `${US}.json`))).toEqual({ marketplace: US, inbox: "inbox", listings: {
    B000000001: { asin: "B000000001", sku: "ONE", shares: { [yesterday]: 88.5 }, problems: ["p.md"], cards: { "p.md": { level: 2, title: "P" } } },
    B000000002: { asin: "B000000002", gone: true },
    B000000003: { asin: "B000000003" },
  } });
  expect(json(join(dir, `s1~${DE}.json`))).toEqual({ marketplace: DE, store: "s1", listings: { B000000009: { asin: "B000000009", shares: { [yesterday]: 70 } } } });
  expect(json(dayPath(dir, yesterday))).toEqual({ [`${US}-B000000001`]: { [`${yesterday}T09`]: { won: false, by: "Kept" }, [`${yesterday}T10:15:00Z`]: { won: false, by: "Them" } }, other: { x: 1 } });
});

it("moves a marketplace's file to its store's word: its listings' checks in every day join the new names', over none, and the old file goes; where the store's file stands, the old one joins it, what the store's file holds winning", () => {
  const dir = tab();
  const yesterday = daysAgo(1);
  run(dir, `${US}.json`, "B000000007", true, { shares: { [yesterday]: 91 } });
  writeFileSync(dayPath(dir, yesterday), JSON.stringify({ [`${US}-B000000007`]: { [`${yesterday}T09:00:00Z`]: { won: true, by: "Red" } }, [`red~${US}-B000000007`]: { [`${yesterday}T09:00:00Z`]: { won: false, by: "Kept" } } }));
  expect(execFileSync(process.execPath, [SCRIPT, "move", join(dir, `${US}.json`), join(dir, `red~${US}.json`)], { encoding: "utf8" })).toMatch(/done\n$/);
  expect(existsSync(join(dir, `${US}.json`))).toBe(false);
  expect(json(join(dir, `red~${US}.json`))).toEqual({ marketplace: US, store: "red", listings: { B000000007: { asin: "B000000007", shares: { [yesterday]: 91 } } } });
  expect(json(dayPath(dir, yesterday))).toEqual({ [`red~${US}-B000000007`]: { [`${yesterday}T09:00:00Z`]: { won: false, by: "Kept" } } });
  expect(Object.keys(json(dayPath(dir, today())))).toEqual([`red~${US}-B000000007`]);
  // Done twice: a later file with no store joins the store's.
  run(dir, `${US}.json`, "B000000007", true, { shares: { [yesterday]: 50, [daysAgo(2)]: 60 } });
  run(dir, `${US}.json`, "B000000008", true, { sku: "EIGHT" });
  expect(execFileSync(process.execPath, [SCRIPT, "move", join(dir, `${US}.json`), join(dir, `red~${US}.json`)], { encoding: "utf8" })).toMatch(/done\n$/);
  expect(existsSync(join(dir, `${US}.json`))).toBe(false);
  expect(json(join(dir, `red~${US}.json`))["listings"]).toEqual({ B000000007: { asin: "B000000007", shares: { [yesterday]: 91, [daysAgo(2)]: 60 } }, B000000008: { asin: "B000000008", sku: "EIGHT" } });
  expect(refused("move", join(dir, `${US}.json`), join(dir, `blue~${DE}.json`))).toBe(2);
});

it("moves aside a day's file that is not JSON, never writing over it, and lets a day file older than the 90 days the tab draws go, keeping the 90th", () => {
  const dir = tab();
  mkdirSync(join(dir, "checks"));
  writeFileSync(dayPath(dir, today()), "{not json");
  writeFileSync(dayPath(dir, daysAgo(90)), "{}");
  writeFileSync(dayPath(dir, daysAgo(91)), "{}");
  run(dir, `${US}.json`, "B000000001", true);
  const names = readdirSync(join(dir, "checks"));
  expect(names.filter((one) => one.endsWith(".bad"))).toHaveLength(1);
  expect(names.filter((one) => one.endsWith(".json")).sort()).toEqual([`${daysAgo(90)}.json`, `${today()}.json`]);
});

it("takes the holder's name from the check's file as text: a quote, a $ or a backtick in it runs as nothing; a lost listing with no holder is written lost with no name", () => {
  const dir = tab();
  run(dir, `${US}.json`, "B000000001", false, { holder: "O'Brien $(touch x) `id` \"Shop\"" });
  run(dir, `${US}.json`, "B000000002", false);
  const day = json(dayPath(dir, today()));
  expect([Object.values(day[`${US}-B000000001`]), Object.values(day[`${US}-B000000002`])]).toEqual([[{ won: false, by: "O'Brien $(touch x) `id` \"Shop\"" }], [{ won: false }]]);
  expect(existsSync(join(dir, "x"))).toBe(false);
});

it("a lost listing's holder as the source gives it, a name or a seller id, or none: each written as given, and the lost with no holder counted beside what was written", () => {
  const dir = tab();
  const out = check(dir, { [`${US}.json`]: { listings: { B000000001: { won: false, holder: "Example Outlet" }, B000000002: { won: false, holder: "A1EXAMPLE0SELLER" }, B000000003: { won: false }, B000000004: { won: true } } } });
  const day = json(dayPath(dir, today()));
  expect([1, 2, 3].map((k) => Object.values(day[`${US}-B00000000${k}`]))).toEqual([[{ won: false, by: "Example Outlet" }], [{ won: false, by: "A1EXAMPLE0SELLER" }], [{ won: false }]]);
  expect(out).toContain(`${US}.json: 4 listings, 4 checks, 1 lost with no holder\n`);
  const named = check(tab(), { [`${US}.json`]: { listings: { B000000001: { won: false, holder: "A1EXAMPLE0SELLER" } } } });
  expect(named).toContain(`${US}.json: 1 listings, 1 checks\n`);
});

it("names a won check's holder as stores.json names the seller: under the file's store, else under its region", () => {
  const dir = tab();
  writeFileSync(join(dir, "stores.json"), JSON.stringify({ red: { region: "na", names: { [US]: "Red Store" } }, eu: { region: "eu", names: { [DE]: "EU Store" } } }));
  run(dir, `red~${US}.json`, "B000000001", true);
  run(dir, `${DE}.json`, "B000000002", true);
  const day = json(dayPath(dir, today()));
  expect([Object.values(day[`red~${US}-B000000001`]), Object.values(day[`${DE}-B000000002`])]).toEqual([[{ won: true, by: "Red Store" }], [{ won: true, by: "EU Store" }]]);
});

it("a wrong line does not lose the rest: what cannot be taken is named and the rest written; a listing that failed gets no check; it prints each marketplace's count", () => {
  const dir = tab();
  const out = check(dir, { [`${US}.json`]: { listings: { B000000001: { won: true }, B000000002: { sku: "UNREAD", failed: "no reply" }, b1: { won: true } } }, "notes.json": { listings: {} }, [`${DE}.json`]: { listings: { B000000009: { won: false, holder: "X" } } } });
  expect(out).toBe(`${US}.json: 2 listings, 1 checks, 1 failed\n${DE}.json: 1 listings, 1 checks\nnot taken: ${US}.json b1: not a listing\nnot taken: notes.json: not a marketplace's file\nfailed: ${US}.json B000000002: no reply\n${RESULT}\ndone\n`);
  expect(Object.keys(json(join(dir, `${US}.json`))["listings"])).toEqual(["B000000001", "B000000002"]);
  expect(json(join(dir, `${US}.json`))["listings"]["B000000002"]).toEqual({ asin: "B000000002", sku: "UNREAD" });
  expect(Object.keys(json(dayPath(dir, today()))).sort()).toEqual([`${DE}-B000000009`, `${US}-B000000001`]);
  expect(existsSync(join(dir, "checks", "found.json"))).toBe(false);
});

it("a listing with neither won nor failed is named, with what a result is, once, and the script ends 1, the rest written; given again alone it is written and the others not twice", () => {
  const dir = tab();
  const first = given(dir, { [`${US}.json`]: { listings: { B000000001: { won: true }, B000000002: { won: false }, B000000003: { failed: "no flag" }, B000000004: { sku: "FOUR" } } } });
  expect([first.status, first.stdout]).toEqual([1, `${US}.json: 4 listings, 2 checks, 1 lost with no holder, 1 failed\nno result: ${US}.json B000000004\nfailed: ${US}.json B000000003: no flag\n${RESULT}\n`]);
  expect(Object.keys(json(join(dir, `${US}.json`))["listings"])).toEqual(["B000000001", "B000000002", "B000000003", "B000000004"]);
  expect(Object.keys(json(dayPath(dir, today()))).sort()).toEqual([`${US}-B000000001`, `${US}-B000000002`]);
  expect(existsSync(join(dir, "checks", "found.json"))).toBe(false);
  const again = given(dir, { [`${US}.json`]: { listings: { B000000004: { won: false } } } });
  expect([again.status, again.stdout]).toEqual([0, `${US}.json: 1 listings, 1 checks, 1 lost with no holder\ndone\n`]);
  const day = json(dayPath(dir, today()));
  expect([1, 2, 4].map((k) => Object.keys(day[`${US}-B00000000${k}`]).length)).toEqual([1, 1, 1]);
  expect(day[`${US}-B000000003`]).toBeUndefined();
});

it("failed is one of three words, each counted and named, ending 0; any other word is as no field, named as having no result, ending 1", () => {
  const three = given(tab(), { [`${US}.json`]: { listings: { B000000001: { failed: "no reply" }, B000000002: { failed: "cut short" }, B000000003: { failed: "no flag" }, B000000004: { won: true } } } });
  expect([three.status, three.stdout]).toEqual([0, `${US}.json: 4 listings, 1 checks, 3 failed\n${["no reply", "cut short", "no flag"].map((word, k) => `failed: ${US}.json B00000000${k + 1}: ${word}\n`).join("")}${RESULT}\ndone\n`]);
  const others = given(tab(), { [`${US}.json`]: { listings: { B000000001: { failed: "unknown" }, B000000002: { failed: "NoBuyableOffers" }, B000000003: { failed: "no buyable offers" }, B000000004: { failed: "" }, B000000005: { won: true } } } });
  expect([others.status, others.stdout]).toEqual([1, `${US}.json: 5 listings, 1 checks\n${[1, 2, 3, 4].map((k) => `no result: ${US}.json B00000000${k}\n`).join("")}${RESULT}\n`]);
  const whole = given(tab(), { [`${US}.json`]: { listings: { B000000001: { won: true }, B000000002: { won: false, holder: "Other" } } } });
  expect([whole.status, whole.stdout]).toEqual([0, `${US}.json: 2 listings, 2 checks\ndone\n`]);
});

it("an old file that does not read stays and is named; a marketplace's file that does not parse is moved aside, .bad, and named, never written over", () => {
  const dir = tab();
  writeFileSync(join(dir, `${US}-B000000001.json`), "{broken");
  writeFileSync(join(dir, `${US}-B000000002.json`), JSON.stringify({ asin: "B000000002", marketplace: US, sku: "TWO" }));
  writeFileSync(join(dir, `${DE}.json`), "{broken too");
  const out = check(dir, { [`${DE}.json`]: { listings: { B000000009: { won: true } } } });
  expect(out).toContain(`not taken: ${US}-B000000001.json, not JSON; it stays`);
  expect(out).toMatch(new RegExp(`moved aside: ${DE}\\.json, not JSON, as ${DE}\\.json\\.\\d+\\.bad`));
  expect(readdirSync(dir).sort()).toEqual(expect.arrayContaining([`${US}-B000000001.json`, `${US}.json`, `${DE}.json`]));
  expect(readdirSync(dir).some((one) => one.startsWith(`${DE}.json.`) && one.endsWith(".bad"))).toBe(true);
  expect(existsSync(join(dir, `${US}-B000000002.json`))).toBe(false);
  expect(json(join(dir, `${DE}.json`))["listings"]).toEqual({ B000000009: { asin: "B000000009" } });
});

it("refuses a command that is not one check's file in checks/ or a move, and writes nothing", () => {
  const dir = tab();
  writeFileSync(join(dir, "found.json"), "{}");
  expect(refused(join(dir, "found.json"))).toBe(2);
  expect(refused(join(dir, `${US}.json`), "B000000001", "won")).toBe(2);
  expect(refused("move", join(dir, `${US}.json`))).toBe(2);
  expect(readdirSync(dir)).toEqual(["found.json"]);
});

/** What one check of a made-up large shop found: 600 listings in 10 marketplaces. */
const MARKETS = ["ATVPDKIKX0DER", "A2EUQ1WTGCTBG2", "A1AM78C64UM0Y8", "A2Q3Y263D00KWC", "A28R8C7NBKEWEA", "A1RKKUPIHCS9HS", "A1F83G8C2ARO7P", "A13V1IB3VIYZZH", "AMEN7PMS3EDWL", "A1805IZSGTT6HS"];
const found600 = (): Record<string, { listings: Record<string, unknown> }> => {
  const found: Record<string, { listings: Record<string, unknown> }> = {};
  for (let k = 0; k < 600; k += 1) {
    const market = MARKETS[k % 10]!;
    ((found[`${market}.json`] ??= { listings: {} }).listings)[`B0${String(k + 1).padStart(8, "0")}`] = { sku: `SKU-${k + 1}`, shares: { [daysAgo(3)]: 95 }, won: k % 7 !== 0, ...(k % 7 === 0 ? { holder: "Other" } : {}) };
  }
  return found;
};

it("600 listings in 10 marketplaces in one run, with and without 0.7.0's 600 files to take in: each marketplace's file and the day's file written once", () => {
  const timed: Record<string, number> = {};
  for (const withOld of [false, true]) {
    const dir = tab();
    if (withOld) for (let k = 0; k < 600; k += 1) {
      const market = MARKETS[k % 10]!, asin = `B0${String(k + 1).padStart(8, "0")}`;
      writeFileSync(join(dir, `${market}-${asin}.json`), JSON.stringify({ asin, marketplace: market, inbox: "inbox", sku: `SKU-${k + 1}`, shares: { [daysAgo(4)]: 90 }, checks: { [`${daysAgo(1)}T09:00:00Z`]: { won: true, by: "Me" } } }));
    }
    const started = performance.now();
    const out = check(dir, found600());
    timed[withOld ? "with 600 old files, ms" : "alone, ms"] = Math.round(performance.now() - started);
    expect(out.split("\n").filter((one) => one.includes("listings,"))).toHaveLength(10);
    expect(readdirSync(dir).filter((one) => one.endsWith(".json")).sort()).toEqual(MARKETS.map((one) => `${one}.json`).sort());
    const listings = MARKETS.flatMap((one) => Object.values(json(join(dir, `${one}.json`))["listings"]) as { shares: Record<string, number> }[]);
    expect(listings).toHaveLength(600);
    if (withOld) expect(listings.every((one) => one.shares[daysAgo(4)] === 90 && one.shares[daysAgo(3)] === 95)).toBe(true);
    expect(Object.keys(json(dayPath(dir, today())))).toHaveLength(600);
  }
  writeFileSync(join(tmpdir(), "cx-featured-offer-add-check.json"), JSON.stringify(timed));
}, 60_000);
