import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// A check with the skill on canned files: the board and listings before it, and as it left them. A model's trial wrote them; the
// cards' words were since corrected by hand to what each source says.
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const CHECK = join(ROOT, "test", "fixtures", "check");
const board = (when: "before" | "after"): string => join(CHECK, when, "board", "p1");
const skill = readFileSync(join(ROOT, "skills", "guard-instruction", "SKILL.md"), "utf8");

// What each listing's words call for, by the listing: "一次都不能丢" is Very urgent, "偶尔丢一会儿没关系" Urgent.
const EXPECTED: Readonly<Record<string, { readonly card: string; readonly level: string }>> = {
  "ATVPDKIKX0DER-B000000001.json": { card: "20261207-091600-buybox-b000000001.md", level: "3" },
  "ATVPDKIKX0DER-B000000002.json": { card: "20261207-091600-buybox-b000000002.md", level: "2" },
};

const cardName = (): RegExp => {
  const named = /`\/tenant\/board\/<person>\/待办\/(<time>-buybox-<asin>\.md)`/.exec(skill)?.[1];
  if (named === undefined) throw new Error("the skill names no card file");
  return new RegExp(`^${named.replace(".", "\\.").replace("<time>", "\\d{8}-\\d{6}").replace("<asin>", "[0-9a-z]{10}")}$`);
};
const listingName = (): RegExp => {
  if (!skill.includes("`/tenant/board/<person>/Buy Box/<marketplaceId>-<ASIN>.json`")) throw new Error("the skill names no listing file");
  return /^([A-Z0-9]+)-([A-Z0-9]{10})\.json$/;
};

const head = (text: string): ReadonlyMap<string, string> =>
  new Map((/^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "").split("\n").map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1).trim()] as const));

type Listing = { readonly asin: string; readonly marketplace: string; readonly shares: Readonly<Record<string, number>>; readonly problems: readonly string[] };
const listings = (when: "before" | "after"): ReadonlyMap<string, Listing> =>
  new Map(readdirSync(join(board(when), "Buy Box")).map((file) => [file, JSON.parse(readFileSync(join(board(when), "Buy Box", file), "utf8")) as Listing]));
const cards = (when: "before" | "after"): readonly string[] => readdirSync(join(board(when), "待办")).sort();
const files = (root: string): readonly string[] =>
  readdirSync(root, { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? files(join(root, one.name)) : [join(root, one.name)]));

it("each listing's new card carries the level its own listing's words call for, names the marketplace, and nothing the Inbox writes", () => {
  const before = listings("before");
  const written = cards("after").filter((card) => !cards("before").includes(card));
  expect(written.sort()).toEqual(Object.values(EXPECTED).map((one) => one.card).sort());
  for (const card of cards("after")) expect(card).toMatch(cardName());
  for (const [file, listing] of listings("after")) {
    const fresh = listing.problems.filter((card) => !(before.get(file)?.problems ?? []).includes(card));
    expect(fresh, file).toEqual([EXPECTED[file]!.card]);
    const text = readFileSync(join(board("after"), "待办", fresh[0]!), "utf8");
    const keys = head(text);
    expect(keys.get("level"), file).toBe(EXPECTED[file]!.level);
    expect(text, file).toContain(listing.marketplace);
    for (const inbox of ["done", "doneAt", "written", "answer", "answers"]) expect(keys.has(inbox), `${fresh[0]} ${inbox}`).toBe(false);
  }
});

it("every file the check had no part in is left byte for byte: the seller's words and the older card", () => {
  const touched = (path: string): boolean => path.startsWith("board/p1/Buy Box/");
  const before = files(join(CHECK, "before")).map((path) => relative(join(CHECK, "before"), path)).filter((path) => !touched(path));
  expect(before.length).toBeGreaterThan(0);
  for (const path of before) expect(readFileSync(join(CHECK, "after", path)).equals(readFileSync(join(CHECK, "before", path))), path).toBe(true);
});

it("each listing's file is keyed by its marketplace and ASIN and holds its shares by date and its cards by name; the check added to it and left what was there", () => {
  const before = listings("before"), after = listings("after");
  expect([...after.keys()].sort()).toEqual(Object.keys(EXPECTED).sort());
  for (const [file, listing] of after) {
    expect(Object.keys(listing).sort()).toEqual(["asin", "marketplace", "problems", "shares"]);
    expect(file).toMatch(listingName());
    expect(file).toBe(`${listing.marketplace}-${listing.asin}.json`);
    for (const [date, share] of Object.entries(listing.shares)) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThanOrEqual(100);
    }
    for (const card of listing.problems) {
      expect(card).toMatch(new RegExp(`-buybox-${listing.asin.toLowerCase()}\\.md$`));
      expect(cards("after"), card).toContain(card);
    }
    const was = before.get(file);
    if (was === undefined) continue;
    expect([listing.asin, listing.marketplace]).toEqual([was.asin, was.marketplace]);
    expect(listing.shares).toMatchObject(was.shares);
    expect(listing.problems.slice(0, was.problems.length)).toEqual(was.problems);
    expect(Object.keys(listing.shares).length).toBeGreaterThan(Object.keys(was.shares).length);
  }
});

it("a second problem on one listing is named in that listing's problems after the first, and every card is named by one listing", () => {
  expect(listings("after").get("ATVPDKIKX0DER-B000000001.json")?.problems).toEqual(["20261206-021000-buybox-b000000001.md", "20261207-091600-buybox-b000000001.md"]);
  const named = [...listings("after").values()].flatMap((listing) => listing.problems).sort();
  expect(named).toEqual(cards("after"));
});

it("no canned card states a share of time or a moment the Buy Box changed: a share is of page views, and a check sees one moment", () => {
  for (const card of cards("after")) {
    const text = readFileSync(join(board("after"), "待办", card), "utf8");
    expect(text, card).not.toMatch(/of (yesterday|the day|today)|lost the Buy Box at|share was \d/i);
    if (/\d+(\.\d+)?%/.test(text)) expect(text, card).toContain("page views");
  }
});
