import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// Each fact the skill states about a source, held against the source itself: `test/evidence/sources.json` holds what each one says,
// read from the vendor's model at a pinned commit, named in its `from`.
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const skill = readFileSync(join(ROOT, "skills", "guard-instruction", "SKILL.md"), "utf8");
const evidence = JSON.parse(readFileSync(join(ROOT, "test", "evidence", "sources.json"), "utf8")) as Record<string, Record<string, any>>;
const flat = skill.replace(/\s+/g, " ");
const says = (words: string): void => expect(flat).toContain(words.replace(/\s+/g, " "));

it("each source's evidence names where it was read, and the vendor's names its file's commit and hash", () => {
  for (const [name, one] of Object.entries(evidence)) expect(String(one["from"]), name).not.toBe("undefined");
  expect(evidence["salesAndTraffic"]!["from"]).toMatch(/\/blob\/[0-9a-f]{40}\//);
  expect(evidence["salesAndTraffic"]!["sha256"]).toMatch(/^[0-9a-f]{64}$/);
});

it("the vendors' own words are not restated: the skill copies no rate, price or field meaning", () => {
  for (const gone of ["percentageWon", "tokensConsumed", "burst", "a second", "charges"]) expect(skill, gone).not.toContain(gone);
});

it("Sales and Traffic: a share is of page views, as Amazon's schema says, and a listing with no row has no share, not a zero one", () => {
  const report = evidence["salesAndTraffic"]!;
  expect(report["buyBoxPercentage"]).toMatch(/^The percentage of page views where the buy box/);
  says("`buyBoxPercentage` is a share of page views, not of time.");
  expect(report["byAsin"]).toEqual({ type: "array", items: { $ref: "#/definitions/SalesAndTrafficByAsin" } });
  says("A report over several days gives a listing one figure for them all, so a day's share is in the report of that day alone.");
});

it("the offers replies: the winner flag is optional and two offers may win, as Pricing v0 says", () => {
  const pricing = evidence["pricingV0"]!;
  expect(pricing["from"]).toMatch(/\/blob\/[0-9a-f]{40}\//);
  expect(pricing["sha256"]).toMatch(/^[0-9a-f]{64}$/);
  for (const optional of ["IsBuyBoxWinner", "MyOffer"]) expect(pricing["offerDetailRequired"]).not.toContain(optional);
  expect(pricing["IsBuyBoxWinner"]).toContain("There can be up to two Buy Box winners at any time per ASIN");
  expect(pricing["MyOffer"]).toBe("When true, this is the seller's offer.");
  says("`IsBuyBoxWinner` may be absent, and two offers may win at once. The seller's own offer (`MyOffer`) flagged `true` holds the Buy Box.");
  says("A reply that lists fewer offers than it counts, and not the seller's own, does not say the seller lost.");
});

it("a guard is a scheduled task whose first line names the helper; a problem is one card, for the seller to act on, by the seller's own words; nothing new is no card and no message", () => {
  says("A guard is a scheduled task whose first line is `helper: buy-box`;");
  says("named `<YYYYMMDD-HHMMSS>-buybox-<marketplace>-<asin>.md`, the time in UTC");
  says("A card done with no `did` is the seller's.");
  says("What is a problem stands in the seller's words: to one any loss, to another a low share. A card is for the seller to act on; the page shows what is not held without one.");
  says("Not held at a listing's earliest check is how things stand, not a new loss. A check that found nothing new leaves no card and no message.");
  says("The guard settles its own open cards, also one that is no problem to this seller, with `done: read`, `doneAt` and `did`, what you changed or found, in their language.");
  expect(flat).not.toContain("are news to the seller");
});

it("the files are the guard's own record, to which each check adds its lines, one that found nothing changed too; the older files are named as what they hold", () => {
  says("These files are the guard's own record, and each check adds its lines, also one that found nothing changed.");
  says("Each listing's line is written by itself as soon as Amazon has answered for it, before its cause, any change or the minimum price; a new loss is told without waiting for the other listings. The day's file holds the earlier checks of the day too, each with its own answer.");
  says("`by` is known also where the cause is not, and the seller hears it with the loss. With their own id it is another offer of theirs: the store holds the Buy Box.");
  says("A line is one check of the guard's own. What Keepa says of a past time is Keepa's record, kept and shown under its name.");
  says("The page shows up to 90 days. After each check the guard's own program fetches the ones it still lacks and writes their lines in `shares/`; a check does neither.");
  says("The `.json` files in `buy-box/` and `buy-box/checks/` are the days before this form; the page reads them too.");
  expect(flat).not.toMatch(/\.mjs|\bnode\b/);
  // The holder in the example is a place to fill: a model copied a name that stood there.
  expect(/"by":"([^"]*)"/.exec(skill)![1]).toMatch(/^<.*nobody.*>$/);
});

it("as a lint, not as the facts: the skill picks no source, orders no step and sets no rule", () => {
  expect(skill.replace(/"[^"]*"/g, "")).not.toMatch(/\b(must|should|prefer|recommend|first check|then ask|ask the seller|every \d+ (minutes|hours))\b/i);
});
