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
  says("When a report lacks the listing's row, a day more than three days old is written `null`, not zero, and is not asked for again; a newer day is left out and asked for again.");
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

it("a guard is a scheduled task whose first line names the helper; a problem is one card, which alone says its title, its urgency and whether it is done; nothing changed is no card and no message", () => {
  says("A guard is a scheduled task whose first line is `helper: buy-box`;");
  says("named `<YYYYMMDD-HHMMSS>-buybox-<marketplace>-<asin>.md`, the time in UTC");
  says("The card alone says the problem's title, how urgent it is and whether it is done.");
  says("`did` in its head, with `done: read` and `doneAt`, the time it was settled, is what you changed that brought the Buy Box back");
  says("A card done with no `did` is the seller's.");
  says("A new loss, a Buy Box that came back and a listing that could not be checked are news to the seller. A check that found nothing changed leaves no card and no message.");
});

it("the files are the guard's own record, to which each check adds its lines, one that found nothing changed too; the older files are named as what they hold", () => {
  says("These files are the guard's own record, and each check adds its lines, also one that found nothing changed.");
  says("Each listing's line is written by itself as soon as Amazon has answered for it, before its cause, any change, the minimum price or an earlier day, and a loss is told then; the lines of one check need not come together. The day's file holds the earlier checks of the day too, each with its own answer.");
  says("A line is one check of the guard's own. What Keepa says of a past time is Keepa's record, kept and shown under its name.");
  says("The page shows up to 90 days, and a check fetches the ones it still lacks, newest first, as many as Amazon's rate allows; the next checks go on from there. Amazon has each day's share for two years back, in a report for each day and marketplace, and takes three requests for them in five minutes.");
  says("The `.json` files in `buy-box/` and `buy-box/checks/` hold the days before this form, and what was done about problems settled then. The page reads them too.");
  expect(flat).not.toMatch(/\.mjs|\bnode\b/);
  // The holder in the example is a place to fill: a model copied a name that stood there.
  expect(/"by":"([^"]*)"/.exec(skill)![1]).toMatch(/^<.*nobody.*>$/);
});

it("as a lint, not as the facts: the skill picks no source, orders no step and sets no rule", () => {
  expect(skill.replace(/"[^"]*"/g, "")).not.toMatch(/\b(must|should|prefer|recommend|first check|then ask|ask the seller|every \d+ (minutes|hours))\b/i);
});
