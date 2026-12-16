import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const SCRIPT = join(import.meta.dirname, "..", "skills", "guard-instruction", "add-check.mjs");
/** A check as the helper makes it: for a `lost`, the holder's name first written alone into `checks/holder.txt`, as the write tool does. */
const run = (file: string, found: string, holder?: string): string => {
  const folder = join(file.replace(/[^/]+$/, ""), "checks");
  if (holder !== undefined) { mkdirSync(folder, { recursive: true }); writeFileSync(join(folder, "holder.txt"), holder); }
  return execFileSync(process.execPath, [SCRIPT, file, found], { encoding: "utf8" });
};
const tab = (): string => mkdtempSync(join(tmpdir(), "add-check-"));
const json = (path: string): Record<string, Record<string, unknown>> => JSON.parse(readFileSync(path, "utf8")) as Record<string, Record<string, unknown>>;
const today = (): string => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number): string => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
const dayPath = (dir: string, date: string): string => join(dir, "checks", `${date}.json`);

it("adds a check to its UTC day's one file under the listing's name and its own time, prints done, and needs no listing's file yet", () => {
  const dir = tab();
  const one = join(dir, "ATVPDKIKX0DER-B000000001.json");
  const two = join(dir, "s1~A1PA6795UKMFR9-B000000009.json");
  expect(run(one, "lost", "Example\n  Outlet\n")).toBe("done\n");
  expect(run(two, "lost", "")).toBe("done\n");
  expect(readdirSync(join(dir, "checks"))).toEqual([`${today()}.json`]);
  const day = json(dayPath(dir, today()));
  expect(Object.keys(day).sort()).toEqual(["ATVPDKIKX0DER-B000000001", "s1~A1PA6795UKMFR9-B000000009"]);
  for (const key of [...Object.keys(day["ATVPDKIKX0DER-B000000001"]!), ...Object.keys(day["s1~A1PA6795UKMFR9-B000000009"]!)]) expect(key).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  expect([Object.values(day["ATVPDKIKX0DER-B000000001"]!), Object.values(day["s1~A1PA6795UKMFR9-B000000009"]!)]).toEqual([[{ won: false, by: "Example Outlet" }], [{ won: false }]]);
  expect(existsSync(one)).toBe(false);
});

it("moves a listing file's checks of before into the day files, writing over none, and the file loses that field alone", () => {
  const dir = tab();
  const file = join(dir, "ATVPDKIKX0DER-B000000002.json");
  const name = "ATVPDKIKX0DER-B000000002";
  const yesterday = daysAgo(1);
  const kept = { asin: "B000000002", marketplace: "ATVPDKIKX0DER", shares: { [yesterday]: 88.5 }, problems: [], cards: {} };
  writeFileSync(file, JSON.stringify({ ...kept, checks: { [`${yesterday}T09`]: { won: true, by: "Me" }, [`${yesterday}T10:15:00Z`]: { won: false, by: "Them" }, [`${today()}T00`]: { won: true, by: "Me" } } }));
  mkdirSync(join(dir, "checks"));
  writeFileSync(dayPath(dir, yesterday), JSON.stringify({ [name]: { [`${yesterday}T09`]: { won: false, by: "Kept" } }, other: { x: 1 } }));
  expect(run(file, "won")).toBe("done\n");
  expect(json(file)).toEqual(kept);
  expect(json(dayPath(dir, yesterday))).toEqual({ [name]: { [`${yesterday}T09`]: { won: false, by: "Kept" }, [`${yesterday}T10:15:00Z`]: { won: false, by: "Them" } }, other: { x: 1 } });
  const now = json(dayPath(dir, today()))[name]!;
  expect(now[`${today()}T00`]).toEqual({ won: true, by: "Me" });
  expect(Object.keys(now)).toHaveLength(2);
  expect(run(file, "won")).toBe("done\n");
  expect(json(file)).toEqual(kept);
});

it("where a store took a word, the checks of the name without it go to the keyed name once the file without it is gone", () => {
  const dir = tab();
  const before = "ATVPDKIKX0DER-B000000007", after = "s1~ATVPDKIKX0DER-B000000007";
  const yesterday = daysAgo(1);
  writeFileSync(join(dir, `${before}.json`), JSON.stringify({ asin: "B000000007", marketplace: "ATVPDKIKX0DER", checks: { [`${yesterday}T09`]: { won: true, by: "Me" } } }));
  // The check that writes the keyed file: the file without the word still stands, and its checks move under its own name.
  expect(run(join(dir, `${after}.json`), "won")).toBe("done\n");
  expect(json(dayPath(dir, yesterday))).toEqual({ [before]: { [`${yesterday}T09`]: { won: true, by: "Me" } } });
  expect(json(join(dir, `${before}.json`))).not.toHaveProperty("checks");
  // The helper takes the file without the word away; the next check moves its keys to the keyed name.
  renameSync(join(dir, `${before}.json`), join(dir, "gone.txt"));
  expect(run(join(dir, `${after}.json`), "won")).toBe("done\n");
  expect(json(dayPath(dir, yesterday))).toEqual({ [after]: { [`${yesterday}T09`]: { won: true, by: "Me" } } });
  expect(Object.keys(json(dayPath(dir, today())))).toEqual([after]);
});

it("moves aside a day's file that is not JSON, never writing over it", () => {
  const dir = tab();
  mkdirSync(join(dir, "checks"));
  writeFileSync(dayPath(dir, today()), '{"ATVPDKIKX0DER-B0000000');
  expect(run(join(dir, "ATVPDKIKX0DER-B000000008.json"), "won")).toBe("done\n");
  const bad = readdirSync(join(dir, "checks")).filter((one) => one.endsWith(".bad"));
  expect(bad).toHaveLength(1);
  expect(readFileSync(join(dir, "checks", bad[0]!), "utf8")).toBe('{"ATVPDKIKX0DER-B0000000');
  expect(Object.keys(json(dayPath(dir, today())))).toEqual(["ATVPDKIKX0DER-B000000008"]);
});

it("lets a day file older than the 90 days the tab draws go, and keeps the 90th", () => {
  const dir = tab();
  mkdirSync(join(dir, "checks"));
  for (const n of [91, 120, 90]) writeFileSync(dayPath(dir, daysAgo(n)), "{}");
  run(join(dir, "ATVPDKIKX0DER-B000000003.json"), "won");
  expect(readdirSync(join(dir, "checks")).sort()).toEqual([`${daysAgo(90)}.json`, `${today()}.json`]);
});

it("takes the holder's name from the file the write tool wrote, as text: a line break, the old end word, a quote, a $ or a backtick in it runs as nothing", () => {
  const dir = tab();
  const file = join(dir, "ATVPDKIKX0DER-B000000004.json");
  const name = "O'Brien\nCX_HOLDER\ntouch pwned; $(touch pwned) `touch pwned` \"Deals\"";
  mkdirSync(join(dir, "checks"));
  writeFileSync(join(dir, "checks", "holder.txt"), name);
  const shell = `${JSON.stringify(process.execPath)} ${JSON.stringify(SCRIPT)} ${JSON.stringify(file)} lost`;
  expect(execFileSync("/bin/bash", ["-c", shell], { cwd: dir, encoding: "utf8" })).toBe("done\n");
  expect(Object.values(json(dayPath(dir, today()))["ATVPDKIKX0DER-B000000004"]!)).toEqual([{ won: false, by: name.replace(/\s+/g, " ") }]);
  expect(readdirSync(dir).sort()).toEqual(["checks"]);
  expect(readdirSync(join(dir, "checks"))).toEqual([`${today()}.json`]);
});

it("names a won check's holder as stores.json names the seller: under the listing's store, else under its region", () => {
  const dir = tab();
  writeFileSync(join(dir, "stores.json"), JSON.stringify({ na: { region: "na", names: { ATVPDKIKX0DER: "My Store US" } }, s2: { region: "eu", names: { A1PA6795UKMFR9: "Mein Laden" } } }));
  writeFileSync(join(dir, "ATVPDKIKX0DER-B000000005.json"), JSON.stringify({ asin: "B000000005", marketplace: "ATVPDKIKX0DER" }));
  writeFileSync(join(dir, "s2~A1PA6795UKMFR9-B000000006.json"), JSON.stringify({ asin: "B000000006", marketplace: "A1PA6795UKMFR9", store: "s2" }));
  run(join(dir, "ATVPDKIKX0DER-B000000005.json"), "won");
  run(join(dir, "s2~A1PA6795UKMFR9-B000000006.json"), "won");
  const day = json(dayPath(dir, today()));
  expect([Object.values(day["ATVPDKIKX0DER-B000000005"]!), Object.values(day["s2~A1PA6795UKMFR9-B000000006"]!)]).toEqual([[{ won: true, by: "My Store US" }], [{ won: true, by: "Mein Laden" }]]);
});

it("refuses a finding that is neither won nor lost, a name in the command, or a lost check with no holder's file, and writes nothing", () => {
  const dir = tab();
  for (const args of [["yes"], ["won", "Example"], ["lost"]]) expect(() => execFileSync(process.execPath, [SCRIPT, join(dir, "x.json"), ...args], { stdio: "pipe" }), args.join(" ")).toThrow();
  expect(readdirSync(dir)).toEqual([]);
});
