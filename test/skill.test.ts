import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// Each fact the skill states about a source, held against the source itself: `test/evidence/sources.json` holds what each one says,
// read from the vendor's model at a pinned commit, a pinned npm package or the platform at a pinned commit, each named in its `from`.
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const skill = readFileSync(join(ROOT, "skills", "guard-instruction", "SKILL.md"), "utf8");
const evidence = JSON.parse(readFileSync(join(ROOT, "test", "evidence", "sources.json"), "utf8")) as Record<string, Record<string, any>>;
const flat = skill.replace(/\s+/g, " ");
const says = (words: string): void => expect(flat).toContain(words.replace(/\s+/g, " "));

it("each source's evidence names where it was read, and a vendor's names its file's commit and hash", () => {
  for (const [name, one] of Object.entries(evidence)) expect(String(one["from"]), name).not.toBe("undefined");
  for (const name of ["salesAndTraffic", "pricing", "keepaStats"]) {
    expect(evidence[name]!["from"]).toMatch(/\/blob\/[0-9a-f]{40}\//);
    expect(evidence[name]!["sha256"]).toMatch(/^[0-9a-f]{64}$/);
  }
});

it("Sales and Traffic: a share of page views, in Amazon's words; date rows carry no ASIN and ASIN rows no date; a day's figure is a one-day report", () => {
  const report = evidence["salesAndTraffic"]!;
  says(`"${report["buyBoxPercentage"]}"`);
  says("It is a share of page views, not of time.");
  expect(report["byDate"]).toContain("date");
  for (const asin of ["parentAsin", "childAsin", "sku"]) expect(report["byDate"]).not.toContain(asin);
  expect(report["byAsin"]).toEqual(expect.arrayContaining(["parentAsin", "childAsin", "sku"]));
  expect(report["byAsin"]).not.toContain("date");
  says("Its rows by date (`salesAndTrafficByDate`) carry a `date` and no ASIN.");
  says("Its rows by ASIN (`salesAndTrafficByAsin`) carry `parentAsin`, `childAsin` and `sku`, and no date.");
  expect(report["range"]).toEqual(["dataStartTime", "dataEndTime", "marketplaceIds"]);
  says(`at its \`asinGranularity\` (${(report["asinGranularity"] as string[]).map((one) => `\`${one}\``).join(", ").replace(/, ([^,]+)$/, " or $1")})`);
  says("a listing's figure for one day is in a report whose range is that one day, for that marketplace, at the granularity the listing is read at.");
  says("a listing a report has no row for has no figure in it; that is not 0.");
  says(`"${evidence["cxAmazonSpApi"]!["costs"]}"`);
});

it("Offers: scoped by marketplace and condition, the winner flag optional in Amazon's model, the rates its defaults", () => {
  const pricing = evidence["pricing"]!;
  const ops = pricing["operations"] as Record<string, { rate: number; burst: number; query: string[]; defaults: string; higher: string }>;
  for (const one of ["getListingOffers", "getItemOffers"]) expect(ops[one]!.query).toEqual(["MarketplaceId", "ItemCondition"]);
  expect(pricing["batchRequestRequired"]).toEqual(["MarketplaceId", "ItemCondition"]);
  says("for the one `MarketplaceId` and the one `ItemCondition` the call names. Each entry of the batch operations names its own.");
  says(`"${pricing["IsBuyBoxWinner"]}"`);
  expect(pricing["offerRequired"]).not.toContain("IsBuyBoxWinner");
  says("Amazon's model makes `IsBuyBoxWinner` optional.");
  says("An offer without it, or a call that failed, says nothing about the Buy Box.");
  says("A winner at the call says who held it then, not since when.");
  const plan = (rate: number, burst: number, first: boolean): string => `${rate}${first ? " request" : ""} a second, burst ${burst}`;
  for (const [name, one] of Object.entries(ops)) {
    says(`\`${name}\`: ${plan(one.rate, one.burst, name === "getListingOffers")}`);
    expect(one.defaults).toContain("the default rate and burst values for this operation");
    expect(one.higher).toBe(ops["getListingOffers"]!.higher);
  }
  says("\"the default rate and burst values for this operation\"");
  says(`"${ops["getListingOffers"]!.higher}"`);
});

it("Keepa: buyBoxStats is history over the asked interval, and what a call costs is the platform key's or the seller's own", () => {
  const stats = evidence["keepaStats"]!;
  says(`"${stats["buyBoxStats"].replace(/\.$/, "")}"`);
  says(`"${stats["percentageWon"]}"`);
  says("It is history over that interval, not who holds the Buy Box now.");
  says(`"${evidence["cxKeepa"]!["meter"]}"`);
  expect(evidence["keepaPart"]!["noMeter"]).toContain("no usable consumption");
  says("a failed reply may state no usable consumption.");
  says("**On the platform's Keepa key:**");
  says("The price of a token is the one Keepa's page in Plugins shows.");
  expect(evidence["keepaPart"]!["shared"]).toBe("the platform's key is every tenant's");
  says("The platform's key is every seller's, so its tokens a minute are shared.");
  expect(evidence["plugins"]!["ownKey"]).toBe("{supplier} bills your own account; ComChatX charges nothing.");
  says("Keepa bills the seller's own account and ComChatX charges nothing, as Keepa's page in Plugins says.");
  expect(evidence["keepaPart"]!["sellerKey"]).toContain("reserves nothing and settles nothing");
  says("ComChatX reserves and settles nothing on it.");
  expect(evidence["keepaPart"]!["sellerRate"]).toContain("the seller's plan's refill rate");
  says("The seller's own Keepa plan's rate bounds the calls.");
  // No price is copied in: the token's price is read where Keepa's page shows it.
  expect(skill).not.toMatch(/US\$|\$\d|millionths|793|20 tokens/);
});

it("the scheduler and the helper: quoted from their packages, scoped to a scheduled task, and naming no only channel", () => {
  const schedule = evidence["cxSchedule"]!, helpers = evidence["cxSubagents"]!;
  says(`A check \`cx-schedule\` runs is a scheduled task. In that package's skill's words, "${schedule["awake"]}", and "${schedule["followUp"]}".`);
  expect(skill).not.toContain("open one");
  says(`"${helpers["task"]}"`);
  expect(helpers["inherits"]).toEqual(["inheritProjectContext: true", "inheritSkills: true"]);
  says("It starts with the project's context and the skills you have.");
  says(`"${helpers["fork"]}"`);
  expect(skill).not.toMatch(/nothing else|only where|no other file/);
});

it("a problem is one Inbox card naming its marketplace, its level judged from the seller's words and authoritative there; a listing's file is keyed by marketplace and ASIN", () => {
  says("`/tenant/board/<person>/待办/<time>-buybox-<asin>.md`");
  says("The card names the listing's marketplace.");
  says("`level: 3` is drawn 特急 / Very urgent, and `level: 2` 加急 / Urgent.");
  says("The level a card carries is a judgement of what that listing's `featured-offer.md` says. This package sets no threshold.");
  says("The card's `level` and `done` are the authoritative record of how urgent the problem is and whether it is handled.");
  says("`/tenant/board/<person>/Buy Box/<marketplaceId>-<ASIN>.json`");
  says("So the same ASIN in two marketplaces has two files.");
  says("This file is `ATVPDKIKX0DER-B000000000.json`:");
  expect(skill).toContain('{"asin":"B000000000","marketplace":"ATVPDKIKX0DER",');
  says("A check adds to the file: a date's share, and the name of each card it writes for the listing.");
});

it("as a lint, not as the facts: the skill picks no source, orders no step and sets no rule", () => {
  for (const source of ["**Sales and Traffic report**", "**`getListingOffers`**", "**`getItemOffers`**", "**Keepa**"]) expect(skill).toContain(source);
  expect(skill.replace(/"[^"]*"/g, "")).not.toMatch(/\b(must|should|prefer|recommend|first check|then ask|ask the seller|every \d+ (minutes|hours))\b/i);
});
