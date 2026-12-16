import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const SCRIPT = join(import.meta.dirname, "..", "skills", "guard-instruction", "add-check.mjs");
const run = (...args: string[]): string => execFileSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
const tab = (): string => mkdtempSync(join(tmpdir(), "add-check-"));
const json = (path: string): Record<string, unknown> => JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
const today = (): string => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number): string => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

it("adds a check to its UTC day's file under its own time, prints done and nothing else, and needs no listing's file yet", () => {
  const dir = tab();
  const file = join(dir, "ATVPDKIKX0DER-B000000001.json");
  const path = join(dir, "checks", "ATVPDKIKX0DER-B000000001", `${today()}.json`);
  expect(run(file, "lost", "Example", "Outlet")).toBe("done\n");
  // The second check comes in the same second here, as it never does in a guard: the first is set a minute back.
  writeFileSync(path, JSON.stringify(Object.fromEntries(Object.entries(json(path)).map(([key, value]) => [`${key.slice(0, 14)}${key.slice(14, 16) === "00" ? "01" : "00"}${key.slice(16)}`, value]))));
  expect(run(file, "won")).toBe("done\n");
  const day = json(path);
  const keys = Object.keys(day);
  expect(keys).toHaveLength(2);
  for (const key of keys) expect(key).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  expect(Object.keys(day).sort().map((key) => day[key])).toEqual([{ won: false, by: "Example Outlet" }, { won: true }]);
  expect(existsSync(file)).toBe(false);
});

it("moves a listing file's checks of before into their day files, writing over none, and the file loses that field alone", () => {
  const dir = tab();
  const file = join(dir, "s1~ATVPDKIKX0DER-B000000002.json");
  const yesterday = daysAgo(1);
  const kept = { asin: "B000000002", marketplace: "ATVPDKIKX0DER", store: "s1", shares: { [yesterday]: 88.5 }, problems: [], cards: {} };
  writeFileSync(file, JSON.stringify({ ...kept, checks: { [`${yesterday}T09`]: { won: true, by: "Me" }, [`${yesterday}T10:15:00Z`]: { won: false, by: "Them" }, [`${today()}T00`]: { won: true, by: "Me" } } }));
  const folder = join(dir, "checks", "s1~ATVPDKIKX0DER-B000000002");
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, `${yesterday}.json`), JSON.stringify({ [`${yesterday}T09`]: { won: false, by: "Kept" } }));
  expect(run(file, "won", "Me")).toBe("done\n");
  expect(json(file)).toEqual(kept);
  expect(json(join(folder, `${yesterday}.json`))).toEqual({ [`${yesterday}T09`]: { won: false, by: "Kept" }, [`${yesterday}T10:15:00Z`]: { won: false, by: "Them" } });
  const now = json(join(folder, `${today()}.json`));
  expect(now[`${today()}T00`]).toEqual({ won: true, by: "Me" });
  expect(Object.keys(now)).toHaveLength(2);
  expect(run(file, "won", "Me")).toBe("done\n");
  expect(json(file)).toEqual(kept);
});

it("lets a day file older than the 90 days the tab draws go, and keeps the 90th", () => {
  const dir = tab();
  const file = join(dir, "ATVPDKIKX0DER-B000000003.json");
  const folder = join(dir, "checks", "ATVPDKIKX0DER-B000000003");
  mkdirSync(folder, { recursive: true });
  for (const n of [91, 120, 90]) writeFileSync(join(folder, `${daysAgo(n)}.json`), "{}");
  run(file, "won");
  expect(readdirSync(folder).sort()).toEqual([`${daysAgo(90)}.json`, `${today()}.json`]);
});

it("refuses a finding that is neither won nor lost, and writes nothing", () => {
  const dir = tab();
  expect(() => execFileSync(process.execPath, [SCRIPT, join(dir, "x.json"), "yes"], { stdio: "pipe" })).toThrow();
  expect(readdirSync(dir)).toEqual([]);
});
