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

it("a guard is a scheduled task whose first line names the helper; a problem is one card, which alone says its title, its urgency and whether it is done; nothing changed is no card and no message", () => {
  says("A listing's floor is the higher of the seller's figure in its currency, never converted, and the minimum price at Amazon now. With no such figure, the check first reads that minimum; where it finds none, no price is changed, and the seller is asked how low it may go. Where the words allow price changes, a check raises that minimum to the figure and never lowers it; where they do not, it stays. A new floor from the seller replaces the minimum there, also a lower one, and they hear both figures.");
  says("A floor set against a price, \"5% below today's price\", is reckoned once for each listing: when the seller says it, or on the day they allow price changes if that is later; for a listing that joins later, at the check that begins with it. The figure is written as Amazon's minimum price, read back and told to the seller, and from then on it is the floor. Until it stands there, the listing's price stays.");
  says("Where such a listing has earlier lines in `buy-box/` and no minimum price at Amazon now, no figure is reckoned anew, and the seller hears why.");
  says("A guard is a scheduled task whose first line is `helper: buy-box`;");
  says("named `<YYYYMMDD-HHMMSS>-buybox-<marketplace id>-<asin>.md`, the time in UTC");
  says("The card alone says the problem's title, how urgent it is and whether it is done.");
  says("`did` in its head, with `done: read` and `doneAt`, the time it was settled, is what you changed that brought the Buy Box back, in the seller's language. A loss a check finds held again with nothing changed is settled too, and `did` says that.");
  says("A card done with no `did` is the seller's.");
  says("A new loss, a Buy Box that came back and a listing that could not be checked are news to the seller. A listing that could not be checked for the same reason as at the check before is not. A check with no news leaves no card and no message.");
});

it("the files are the guard's own record, to which each check adds its lines, one that found nothing changed too; the older files are named as what they hold", () => {
  says("These files are the guard's own record, and each check adds its lines, also one asked for in the chat or one that found nothing changed.");
  says("Each listing's line is written by itself as soon as Amazon has answered for it, before its cause, any change or the minimum price, and a loss is told then; the lines of one check need not come together. The day's file holds the day's earlier checks too, each with its own answer.");
  // With no store connected a source's line is all a check can write of a listing: none with `failed` beside it.
  says("Where that look is over a day old, `failed` stands in place of `won`, `by` and `since`.");
  says("It has its line in `buy-box/` too, under that source's name, and that is the listing's line for this check.");
  says("After each check the guard's own program fetches the shares it lacks into `shares/`; a check does not.");
  says("The `.json` files in `buy-box/` and `buy-box/checks/` hold the days before this form, and what was done about problems settled then.");
  expect(flat).not.toMatch(/\.mjs|\bnode\b/);
  // A bare `buy-box/` was read as one beside `listings/`, where the page does not look.
  says("`/tenant/board/<person>/buy-box/<YYYY-MM-DD>.jsonl`, the day in UTC, a line for each listing of each check:");
  // The holder in the example is a place to fill: a model copied a name that stood there.
  expect(/"by":"([^"]*)"/.exec(skill)![1]).toMatch(/^<.*nobody.*>$/);
});

it("as a lint, not as the facts: the skill picks no source, orders no step and sets no rule", () => {
  expect(skill.replace(/"[^"]*"/g, "")).not.toMatch(/\b(must|should|prefer|recommend|first check|then ask|ask the seller|every \d+ (minutes|hours))\b/i);
});

it("the page's playbook names every piece the part draws and the package's page places, copies none of its code, and is a file a check does not open", () => {
  const playbook = readFileSync(join(ROOT, "skills", "guard-instruction", "page.md"), "utf8"), page = readFileSync(join(ROOT, "page", "buybox.html"), "utf8");
  const listed = [...playbook.matchAll(/^\| `(\w+)` \|/gm)].map((one) => one[1]).filter((one) => one !== "show" && one !== "listing");
  expect(listed).toEqual(/name="guard-pieces" content="([^"]+)"/.exec(page)![1]!.split(" "));
  expect(playbook.replace(/"[^"]*"/g, "")).not.toMatch(/\b(must|should|prefer|recommend|do not|never)\b/i);
  says("`page.md` beside this file");
});
