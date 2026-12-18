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
  says("`IsBuyBoxWinner` may be absent and two offers may win at once: the seller's own offer (`MyOffer`) flagged `true` holds the Buy Box. Flagged `false`, missing from a reply that lists every offer it counts, or a reply with no offer at all (`NoBuyableOffers`) is `won: false`, with the offer flagged `true` as `holder` and none where none is; `failed` is `no reply` for a request that failed, `cut short` for a reply that lists fewer offers than it counts and not the seller's own, and `no flag` for the seller's own offer with no flag.");
});

it("a check is the buy-box helper's, started by a scheduled task whose prompt names it, the scheduler's words quoted, naming no only channel", () => {
  const scheduler = evidence["taskScheduler"]!;
  says("A check is the Buy Box helper's, `buy-box`, which this package ships: its task starts it at the task's time, with no turn of yours");
  says("A guard is one scheduled task of its own, made with the scheduler's `scheduler_create`.");
  says('`scheduler_create({"name": "<the guard, in the seller\'s words>", "type": "cron", "schedule": "17 * * * *", "prompt": "helper: buy-box\\nGuard the Buy Box: find why an offer is at risk or lost, fix what the seller\'s words allow, and leave the seller a plan for the rest.\\nListings: B0EXAMPLE2 in ATVPDKIKX0DER, B0EXAMPLE3 in A2EUQ1WTGCTBG2"})`');
  says("Its `prompt` is the line `helper: buy-box`, then what the guard is for, then its scope");
  says("A guard of the whole store's scope is `Listings: every listing on sale in the store, in <the marketplaces the guard names>`. It needs no file for each listing.");
  expect(scheduler["types"]).toEqual(["cron", "once", "interval"]);
  says("`type` `cron`, `once` or `interval`");
  for (const quoted of ["schedule", "update"] as const) says(`"${scheduler[quoted]}"`);
  says("An hourly guard is `cron` at a minute of the hour: the minute the seller named, else one of the guard's own other than 0, so that not every guard asks Amazon in the same minute; `17` above is one guard's.");
  says("An `interval` begins anew each time the scheduler loads, at each open of the box, update of a plugin and reload, so an hourly interval on a box awake less than an hour at a time never runs; a time of the clock keeps.");
  says("A guard that stands as an `interval` is moved to the clock with `scheduler_update`: its `taskId`, `type: \"cron\"`, and the `schedule` at a minute of its own (`\"1h\"` is `\"<minute> * * * *\"`). It is the same task; its name, prompt and runs stay. Nothing moves by itself.");
  says("A guard whose time comes while the helper is on another check waits, and its check runs once the checks before it have ended, in the order they came due; a guard already waiting is not added again. What waits is not kept when this conversation reloads: that guard's next time runs it. A time missed while cx's computer is off or this conversation is closed is not run later.");
  says("At each check's end, what the helper found comes to you, and gives you a turn.");
  says("The helper reads, at each check, the Instructions and each listing's own file where it has one.");
  says("In either file, a rule the seller gave for some marketplaces, stores or listings is written with them in its line, in the seller's words (「美国站：跟价可以低到 20 美元」), with the store where more than one of the seller's stores sells the listing; a line that names none holds for every guard of the seller's in the Instructions, and wherever the ASIN sells in the listing's own file.");
  says("Its `prompt` is the line `helper: buy-box`, then what the guard is for, then its scope: the listings the seller set it for, each by ASIN with its marketplace, and with its store where more than one of the seller's stores sells it, or the whole store.");
  // Each fact once: where the 帮手 plugin is missing or older, a task naming the helper comes to cx as a turn.
  expect(flat.match(/comes to you as a turn/g)).toHaveLength(1);
  says("so an edit made in that file, or in the task's card on the board, is gone at the task's next run; an update of this package changes no task's text.");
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
  says("`inbox` is the Inbox's directory, as the `cx-board-tasks` skill names it.");
  expect(skill).not.toMatch(/待办|`inbox\/`/);
  says("So the same ASIN in two marketplaces, met in the same second, is two cards.");
  says("`level: 3` is drawn 特急 / Very urgent, and `level: 2` 加急 / Urgent.");
  says("The level a card carries is a judgement of what the seller's words say: the Instructions, and the listing's `featured-offer.md` where it has one. This package sets no threshold.");
  says("The card's `level` and `done` are the authoritative record of how urgent the problem is and whether it is handled.");
});

it("a store's listings in one marketplace are one file, written by the skill's script alone from what the helper wrote into checks/listing.json; a listing's file of before is taken in", () => {
  says("**A store's guarded listings in one marketplace are one file**, `/tenant/board/<person>/buy-box/<marketplaceId>.json`, every listing under its ASIN; so the same ASIN in two marketplaces stands in two files. This file is `ATVPDKIKX0DER.json`:");
  expect(skill).toContain('{"marketplace":"ATVPDKIKX0DER","inbox":"inbox","listings":{"B000000000":{"asin":"B000000000",');
  says("`cards`, each card's `level` and `title`, and its `done` and `doneAt` once the card has them");
  says("**A check is written into the board at once by this skill's script**: `node <this skill's directory>/add-check.mjs <the check's file>`, with the Bash tool. The check's file stands in `checks/` beside the marketplaces' files, written by the write tool or by a program; only its name is on the command line, since a seller's name in it is a stranger's text. A program you keep for checks names the version of this package it was written under, `version` in `package.json` two folders above this skill's directory; one that names another, or none, is read against this skill before it runs.");
  says("(for each open card, its `level`, `title`, `done` and `doneAt` as the Inbox card holds them), `won`, and, where the seller's own offer does not hold the Buy Box, `holder`: who holds it as the source gives it, the seller's name, or the seller id where that is all the source gives, as in Amazon's offers; absent where no offer holds it:");
  expect(skill).toContain('{"ATVPDKIKX0DER.json":{"inbox":"inbox","listings":{"B000000000":{"shares":{"2026-12-06":71.2},"won":false},"B000000001":{"won":true},"B000000002":{"failed":"no flag"}}}}');
  says("writes each marketplace's file and each day's file once, takes the check's file away, and prints for each marketplace how many listings and checks it wrote and how many failed, and what it could not take. `failed` is `no reply`, `cut short` or `no flag`; with neither, exit 1.");
  says("Each day's checks stand in `checks/<YYYY-MM-DD>.json`, under `<the marketplace file's name without .json>-<ASIN>` and each check's time, `YYYY-MM-DDTHH:MM:SSZ`, with `won` and `by`; days older than the 90 the tab draws go. They are the script's and the tab's alone.");
  says("A listing's own file of an earlier version, `<marketplaceId>-<ASIN>.json`, is taken into its marketplace's file at the script's next run, its checks into the day files, and goes after; one that does not parse stays, and is named. Until then the tab draws from both.");
  says("The board's Buy Box tab draws each marketplace's listings from its file and the day files, each under its store, from `store` and `stores.json`.");
  says("Where the helper named a connection, the marketplace's file is `<word>~<marketplaceId>.json` and holds `\"store\": \"<word>\"`. So two stores selling one ASIN in one marketplace are two files.");
  says("Where the region's one connection carried the call, the file is `<marketplaceId>.json`, with no `store`.");
  says("by the script: `node <this skill's directory>/add-check.mjs move <the file with no store> <word>~<the same name>.json`. Its listings and their checks join the keyed file's, what that holds winning, and the file with no `store` goes.");
});

it("as a lint, not as the facts: the skill picks no source, orders no step and sets no rule", () => {
  for (const source of ["**Sales and Traffic report**", "**`getListingOffers`**", "**`getItemOffers`**", "**Keepa**"]) expect(skill).toContain(source);
  expect(skill.replace(/"[^"]*"/g, "")).not.toMatch(/\b(must|should|prefer|recommend|first check|then ask|ask the seller|every \d+ (minutes|hours))\b/i);
});

it("the listing's file holds what the board's Buy Box tab draws: each problem's level, title, done and doneAt beside its name, and each day's checks in that day's file, added by the package's script", () => {
  expect(skill).not.toContain('"checks":{');
});

it("a store is one connected Amazon account: a listing's file names it only where the helper named a connection, and stores.json keeps Amazon's names, read once", () => {
  says("**A store is one connected Amazon account.**");
  says("The names are Amazon's `GET /sellers/v1/marketplaceParticipations`, read with that store's connection, for a store not yet in the file; a store already there keeps them.");
  says("The file holds a region's own entry or that region's words, never both");
});

it("已处理's facts: a check copies doneAt with done, and a problem the helper settled itself carries by and did in the listing's file, not by in the Inbox card", () => {
  says("gives its entry in `cards` `done`, `doneAt`, `by: \"cx\"` and `did`");
  says("A `done` in `cards` with no `by` is the seller's.");
});
