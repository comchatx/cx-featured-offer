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

it("each source's evidence names where it was read, and the vendor's names its file's commit and hash", () => {
  for (const [name, one] of Object.entries(evidence)) expect(String(one["from"]), name).not.toBe("undefined");
  expect(evidence["salesAndTraffic"]!["from"]).toMatch(/\/blob\/[0-9a-f]{40}\//);
  expect(evidence["salesAndTraffic"]!["sha256"]).toMatch(/^[0-9a-f]{64}$/);
});

it("the vendors' own words are not restated: the skill names where each source says what it gives and costs, and copies no rate, price or field meaning", () => {
  says("What a source's figures mean, and what a call costs, are said where cx reads that source:");
  for (const gone of ["percentageWon", "tokensConsumed", "burst", "a second", "charges"]) expect(skill, gone).not.toContain(gone);
});

it("Sales and Traffic: one marketplace a report, as Amazon's schema says", () => {
  const report = evidence["salesAndTraffic"]!;
  expect(report["marketplaceIds"]).toContain("This report type supports only one marketplaceId per report.");
  says(`in Amazon's words, "This report type supports only one marketplaceId per report."`);
});

it("Sales and Traffic: WEEK and MONTH widen the dates asked, as Amazon's schema says, and the skill says a one-day range is that day's only where nothing widens it", () => {
  const report = evidence["salesAndTraffic"]!;
  for (const [field, edge] of [["dataStartTime", "first day"], ["dataEndTime", "last day"]] as const) {
    expect(report[field]).toContain("For WEEK and MONTH dateGranularity");
    expect(report[field]).toContain("will be expanded to include the " + edge);
  }
  says("With a `dateGranularity` of `WEEK` or `MONTH`, Amazon widens `dataStartTime` and `dataEndTime` to the first and last days of the period");
  says("a range asked as one day covers that day alone unless such a granularity widens it.");
});

it("Sales and Traffic: an ASIN row requires parentAsin alone; childAsin and sku are conditional, as the schema and its examples show", () => {
  const report = evidence["salesAndTraffic"]!;
  expect(report["byAsinRequired"]).toContain("parentAsin");
  for (const conditional of ["childAsin", "sku"]) expect(report["byAsinRequired"]).not.toContain(conditional);
  const keys = (granularity: string): string[] => (report["examples"] as { reportOptions: { asinGranularity: string }; byAsinKeys: string[] }[]).find((one) => one.reportOptions.asinGranularity === granularity)!.byAsinKeys;
  expect([keys("PARENT"), keys("CHILD"), keys("SKU")]).toEqual([["parentAsin"], ["childAsin", "parentAsin"], ["childAsin", "parentAsin", "sku"]]);
  expect(report["childAsin"]).toContain("only present when ASIN aggregation is CHILD or SKU");
  expect(report["sku"]).toContain("only present when ASIN aggregation is SKU");
  says('every row carries `parentAsin`; `childAsin` is "only present when ASIN aggregation is CHILD or SKU", and `sku` "only present when ASIN aggregation is SKU".');
  expect(flat).not.toMatch(/carr(y|ies) `parentAsin`, `childAsin` and `sku`/);
});

it("Sales and Traffic: a share is of page views, as Amazon's schema says, and a listing with no row or figure has no share, not a zero one", () => {
  const report = evidence["salesAndTraffic"]!;
  expect(report["buyBoxPercentage"]).toMatch(/^The percentage of page views where the buy box/);
  says("`buyBoxPercentage` is a share of page views, not of time.");
  expect(report["byAsin"]).toEqual({ type: "array", items: { $ref: "#/definitions/SalesAndTrafficByAsin" } });
  says("A report without the listing's row or figure leaves its share unknown, not zero.");
});

it("the offers replies: the winner flag is optional and two offers may win, as Pricing v0 says, so only the seller's own offer flagged false shows a loss", () => {
  const pricing = evidence["pricingV0"]!;
  expect(pricing["from"]).toMatch(/\/blob\/[0-9a-f]{40}\//);
  expect(pricing["sha256"]).toMatch(/^[0-9a-f]{64}$/);
  for (const optional of ["IsBuyBoxWinner", "MyOffer"]) expect(pricing["offerDetailRequired"]).not.toContain(optional);
  expect(pricing["IsBuyBoxWinner"]).toContain("There can be up to two Buy Box winners at any time per ASIN");
  expect(pricing["MyOffer"]).toBe("When true, this is the seller's offer.");
  says("`IsBuyBoxWinner` may be absent and two offers may win at once: another seller winning, or the seller's own offer unflagged, shows no loss; only the seller's own offer (`MyOffer`) flagged `false` does.");
});

it("a check is the buy-box helper's, started by a scheduled task whose prompt names it, the scheduler's words quoted, naming no only channel", () => {
  const scheduler = evidence["taskScheduler"]!;
  says("A check is the Buy Box helper's, `buy-box`, which this package ships. It is not a turn of yours: a scheduled task whose prompt's first line names the helper starts it at the task's time, with no turn of yours");
  says('`scheduler_create({"name": "<the guard, in the seller\'s words>", "type": "interval", "schedule": "1h", "prompt": "helper: buy-box\\nBuy Box check of B0EXAMPLE2 in ATVPDKIKX0DER, B0EXAMPLE3 in A2EUQ1WTGCTBG2"})`');
  says("Its `prompt` is the line `helper: buy-box`, then the check and its scope");
  says("A guard of the whole store's prompt is `helper: buy-box`, then `Buy Box check of every listing on sale in the store, in <the marketplaces the guard names>`. It needs no file for each listing.");
  expect(scheduler["types"]).toEqual(["cron", "once", "interval"]);
  says("`type` `cron`, `once` or `interval`");
  for (const quoted of ["schedule", "update"] as const) says(`"${scheduler[quoted]}"`);
  says('`"1h"` above is an example.');
  says("A guard whose time comes while the helper is on another check waits, and its check runs once the checks before it have ended, in the order they came due; a guard already waiting is not added again. What waits is not kept when this conversation reloads: that guard's next time runs it. A time missed while cx's computer is off or this conversation is closed is not run later.");
  says("At each check's end, what the helper found comes to you, and gives you a turn.");
  says("The helper reads, at each check, the Instructions and each listing's own file where it has one.");
  says("In either file, a rule the seller gave for some marketplaces, stores or listings is written with them in its line, in the seller's words (「美国站：跟价可以低到 20 美元」), with the store where more than one of the seller's stores sells the listing; a line that names none holds for every guard of the seller's in the Instructions, and wherever the ASIN sells in the listing's own file.");
  says("Its `prompt` is the line `helper: buy-box`, then the check and its scope: the listings the seller set it for, each by ASIN with its marketplace, and with its store where more than one of the seller's stores sells it, or the whole store. A change to its listings writes them the same way.");
  expect(skill).not.toContain("You pass the seller's Buy Box needs");
  says("which `subagent_supervisor` with `action: \"reply\"` answers.");
  says("from the version that takes a scheduled task's run, 0.15.0. Where it is not installed, or an earlier version is, a task naming the helper comes to you as a turn, its whole prompt, and the check is yours, as that prompt asks.");
  says("It still fires as that turn, and its prompt asks you for the check, as before.");
  says("It is moved by changing its task, not by deleting it and making another: `scheduler_update` with its `prompt` given the first line `helper: buy-box`, the guard's scope after it.");
  says("Updating this plugin from a version that did not need the 帮手 plugin changes no other plugin, so it may not be there, or may be an earlier version.");
  // What the helper's ask and an old guard's turn give cx are facts, not orders.
  expect(skill).not.toMatch(/answer it with|do the check its prompt asks/);
  expect(skill).not.toContain("A check is a turn of yours");
  expect(skill).not.toMatch(/schedule\.create|sessionOnly|nothing else|only where|no other file/);
});

it("a problem is one Inbox card named by its marketplace and ASIN, its level judged from the seller's words and authoritative there; a listing's file is keyed by marketplace and ASIN", () => {
  says("`/tenant/board/<person>/<inbox>/<time>-buybox-<marketplaceid>-<asin>.md`");
  says("`<inbox>` is the Inbox's directory under the board, as the `cx-board-tasks` skill names it.");
  says("`inbox` is the Inbox's directory the cards are in, as the `cx-board-tasks` skill names it; the tab opens a problem's card there.");
  expect(skill).not.toMatch(/待办|`inbox\/`/);
  says("So the same ASIN in two marketplaces, met in the same second, is two cards.");
  says("`level: 3` is drawn 特急 / Very urgent, and `level: 2` 加急 / Urgent.");
  says("The level a card carries is a judgement of what the seller's words say: the Instructions, and the listing's `featured-offer.md` where it has one. This package sets no threshold.");
  says("The card's `level` and `done` are the authoritative record of how urgent the problem is and whether it is handled.");
  says("`/tenant/board/<person>/buy-box/<marketplaceId>-<ASIN>.json`");
  says("So the same ASIN in two marketplaces has two files.");
  says("This file is `ATVPDKIKX0DER-B000000000.json`:");
  expect(skill).toContain('{"asin":"B000000000","marketplace":"ATVPDKIKX0DER",');
  says("A check adds to the file: `inbox`, a date's share, and the name of each card it writes for the listing, with that card's entry in `cards`.");
});

it("as a lint, not as the facts: the skill picks no source, orders no step and sets no rule", () => {
  for (const source of ["**Sales and Traffic report**", "**`getListingOffers`**", "**`getItemOffers`**", "**Keepa**"]) expect(skill).toContain(source);
  expect(skill.replace(/"[^"]*"/g, "")).not.toMatch(/\b(must|should|prefer|recommend|first check|then ask|ask the seller|every \d+ (minutes|hours))\b/i);
});

it("the listing's file holds what the board's Buy Box tab draws: each problem's level, title, done and doneAt beside its name, and each day's checks in that day's file, added by the package's script", () => {
  says("`cards` holds, under each name in `problems`, that card's `level` and `title` as the card has them, written in the same step as the card, and its `done` and `doneAt` once the card has them.");
  says("**A check's finding is not in this file.** It is added by this skill's script, before the listing's file is read, with the Bash tool: `node <this skill's directory>/add-check.mjs <the listing's file> won` where the seller's own offer holds the Buy Box, and `lost` where it does not.");
  says("is written with the write tool, never the Bash tool, alone into `checks/holder.txt` beside the listings' files, and left empty where no offer holds it. A name is a stranger's text: it never enters a command.");
  says("The script prints `done`; nothing of the checks is read to add one.");
  says("The script keeps each UTC day's checks in that day's own file, `checks/<YYYY-MM-DD>.json` beside the listings' files, one for every listing: under each listing's file name without `.json`");
  says("Days older than the 90 the tab draws go. The day files are the script's and the tab's: the helper does not read or write them.");
  says("The board's Buy Box tab draws each listing from its file and its day files:");
  says("by the script alone: `node <this skill's directory>/add-check.mjs move <the file with no store> <word>~<the same name>.json`, for the store whose listing it is.");
  expect(skill).not.toContain('"checks":{');
});

it("a store is one connected Amazon account: a listing's file names it only where the helper named a connection, and stores.json keeps Amazon's names, read once", () => {
  says("**A store is one connected Amazon account.**");
  says("Where the helper named a connection, the listing's file is `<word>~<marketplaceId>-<ASIN>.json` and holds `\"store\": \"<word>\"`. So two stores selling one ASIN in one marketplace are two files.");
  says("Where the region's one connection carried the call, the file is `<marketplaceId>-<ASIN>.json`, with no `store`.");
  says("The names are Amazon's `GET /sellers/v1/marketplaceParticipations`, read with that store's connection, for a store not yet in the file; a store already there keeps them.");
  says("The file holds a region's own entry or that region's words, never both");
});

it("已处理's facts: a check copies doneAt with done, and a problem the helper settled itself carries by and did in the listing's file, not by in the Inbox card", () => {
  says("At each check, for each open card, its `level`, `title`, `done` and `doneAt` as the card in the Inbox's directory holds them are copied into `cards`.");
  says("into its entry in `cards` `done`, `doneAt`, `by: \"cx\"` and `did`");
  says("The Inbox card gets no `by`: there `by` is the id of the person who marked it. A `done` in `cards` with no `by` is the seller's.");
});
