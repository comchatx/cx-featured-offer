import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// A check as a model ran it with the skill, on canned files: the board and listings before it, and as it left them.
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const CHECK = join(ROOT, "test", "fixtures", "check");
const board = (when: "before" | "after"): string => join(CHECK, when, "board", "p1");
const skill = readFileSync(join(ROOT, "skills", "guard-instruction", "SKILL.md"), "utf8");

const cardName = (): RegExp => {
  const named = /`\/tenant\/board\/<person>\/待办\/(<time>-buybox-<asin>\.md)`/.exec(skill)?.[1];
  if (named === undefined) throw new Error("the skill names no card file");
  return new RegExp(`^${named.replace(".", "\\.").replace("<time>", "\\d{8}-\\d{6}").replace("<asin>", "[0-9a-z]{10}")}$`);
};

const head = (text: string): ReadonlyMap<string, string> =>
  new Map((/^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "").split("\n").map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1).trim()] as const));

type Listing = { readonly asin: string; readonly marketplace: string; readonly shares: Readonly<Record<string, number>>; readonly problems: readonly string[] };
const listings = (when: "before" | "after"): ReadonlyMap<string, Listing> =>
  new Map(readdirSync(join(board(when), "Buy Box")).map((file) => [file, JSON.parse(readFileSync(join(board(when), "Buy Box", file), "utf8")) as Listing]));
const cards = (when: "before" | "after"): readonly string[] => readdirSync(join(board(when), "待办")).sort();

it("each problem the check met is one Inbox card, named as the skill says, written with level 3 or 2 and nothing the Inbox writes", () => {
  const written = cards("after").filter((card) => !cards("before").includes(card));
  expect(written).toHaveLength(2);
  for (const card of cards("after")) expect(card).toMatch(cardName());
  const levels = written.map((card) => {
    const keys = head(readFileSync(join(board("after"), "待办", card), "utf8"));
    for (const inbox of ["done", "doneAt", "written", "answer", "answers"]) expect(keys.has(inbox), `${card} ${inbox}`).toBe(false);
    return keys.get("level");
  });
  expect(levels.sort()).toEqual(["2", "3"]);
});

it("each listing's file holds its ASIN, its shares by date and its cards by name; the check added to it and left what was there", () => {
  const before = listings("before"), after = listings("after");
  for (const [file, listing] of after) {
    expect(Object.keys(listing).sort()).toEqual(["asin", "marketplace", "problems", "shares"]);
    expect(file).toBe(`${listing.asin}.json`);
    for (const [date, share] of Object.entries(listing.shares)) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThanOrEqual(100);
    }
    for (const card of listing.problems) {
      expect(card).toMatch(new RegExp(`-buybox-${listing.asin.toLowerCase()}\\.md$`));
      expect(existsSync(join(board("after"), "待办", card)), card).toBe(true);
    }
    const was = before.get(file);
    if (was === undefined) continue;
    expect(listing.shares).toMatchObject(was.shares);
    expect(listing.problems.slice(0, was.problems.length)).toEqual(was.problems);
    expect(Object.keys(listing.shares).length).toBeGreaterThan(Object.keys(was.shares).length);
  }
});

it("a second problem on one listing is named in that listing's problems after the first", () => {
  const one = listings("after").get("B000000001.json");
  expect(one?.problems).toEqual(["20261206-021000-buybox-b000000001.md", "20261207-091600-buybox-b000000001.md"]);
  const named = [...listings("after").values()].flatMap((listing) => listing.problems).sort();
  expect(named).toEqual(cards("after"));
});
