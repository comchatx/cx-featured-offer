---
name: guard-instruction
description: "Guarding a listing's Buy Box (the Featured Offer): the guard finds why an offer is at risk or lost, fixes what the seller's words allow, and leaves the seller a plan for the rest. Here: where the seller's words are kept, how a guard is a scheduled task, the board's record of a check and its Inbox cards, and what Amazon's answers mean. Use whenever the seller asks to guard the Buy Box of an ASIN, says what may change or the lowest price, asks what they have set for a listing's Buy Box, or a check of the guard runs."
---

# The seller's words for the guard

- What holds for the guard, its Instructions (指令), is the body of the Buy Box helper's own file, `/tenant/board/<person>/helpers/agent-buy-box.md`: one rule a line, in the seller's words. You write a rule there with the write or edit tool when the seller says it, and change or take away its line when they do. The head, between the `---` lines, is cx Helpers' and stays as it stands. The board's Buy Box page shows the Instructions on the helper's card.
- What the seller said of one listing alone is the file `/tenant/listings/<ASIN>/featured-offer.md`, under the listing's ASIN. The file holds the seller's own words for that listing.
- The seller's words say what may change, and the seller's floor, below which no price goes.
- In either file, a rule the seller gave for some marketplaces, stores or listings is written with them in its line, in the seller's words (「美国站：跟价可以低到 20 美元」), with the store where more than one of the seller's stores sells the listing; a line that names none holds for every guard of the seller's in the Instructions, and wherever the ASIN sells in the listing's own file.
- Both files are in the seller's files: the seller can read each and change it.
- How Amazon picks the Featured Offer, and which causes a change can reach, is in `cx-listing-playbook`'s `featured-offer` skill.

## A guard

- A check is the Buy Box helper's, `buy-box`, which this package ships. It is not a turn of yours: a scheduled task whose prompt's first line names the helper starts it at the task's time, with no turn of yours, and the helper can ask you on its way.
- A guard is one such task, made with the scheduler's `scheduler_create`. Its `prompt` is the line `helper: buy-box`, then what the guard is for, then its scope: the listings the seller set it for, each by ASIN with its marketplace, and with its store where more than one of the seller's stores sells it, or the whole store. Each guard is its own task. For a guard of two listings:

  `scheduler_create({"name": "<the guard, in the seller's words>", "type": "cron", "schedule": "17 * * * *", "prompt": "helper: buy-box\nGuard the Buy Box: find why an offer is at risk or lost, fix what the seller's words allow, and leave the seller a plan for the rest.\nListings: B0EXAMPLE2 in ATVPDKIKX0DER, B0EXAMPLE3 in A2EUQ1WTGCTBG2"})`

  - A guard of the whole store's scope is `Listings: every listing on sale in the store, in <the marketplaces the guard names>`. It needs no file for each listing.
  - The time is the one the seller gave, as the scheduler takes it: `type` `cron`, `once` or `interval`, and in its words "Schedule expression. Cron: "0 9 * * 1-5"; Once: ISO timestamp or "+10m"; Interval: "30s", "5m", "1h"." An hourly guard is `cron` at a minute of the hour: the minute the seller named, else one of the guard's own other than 0, so that not every guard asks Amazon in the same minute; `17` above is one guard's. An `interval` begins anew each time the scheduler loads, at each open of the box, update of a plugin and reload, so an hourly interval on a box awake less than an hour at a time never runs; a time of the clock keeps. The `cx-schedule` skill says what cron can write.
  - The helper does one check at a time. A guard whose time comes while the helper is on another check waits, and its check runs once the checks before it have ended, in the order they came due; a guard already waiting is not added again. What waits is not kept when this conversation reloads: that guard's next time runs it. A time missed while cx's computer is off or this conversation is closed is not run later.
  - At each check's end, what the helper found comes to you, and gives you a turn.
  - A change to a guard's listings, time or words is a change to its task, with `scheduler_update`: in the scheduler's words, "Update a scheduled prompt. Can change schedule, prompt text, name, or enable/disable." Its name and its runs stay. The scheduler writes its tasks' file back at each run, so an edit made in that file, or in the task's card on the board, is gone at the task's next run; an update of this package changes no task's text.
- The helper reads, at each check, the Instructions and each listing's own file where it has one.
- The helper's ask comes to you as pi-subagents' supervisor request, which `subagent_supervisor` with `action: "reply"` answers.
- The helper is started by the 帮手 plugin, `@comchatx/cx-subagents`, from the version that takes a scheduled task's run, 0.15.0. Where it is not installed, or an earlier version is, a task naming the helper comes to you as a turn, its whole prompt, and the check is yours, as that prompt asks.

### A guard set up before this version

- Its prompt keeps the words it was made with, which may say what to check and not what the guard is for. The helper's own definition says what the guard is for at every check, whatever the task's text. A guard of the whole store made before names its scope `every guarded listing`: every listing on sale in the store, in the marketplaces it names.
- A guard that stands as an `interval` is moved to the clock with `scheduler_update`: its `taskId`, `type: "cron"`, and the `schedule` at a minute of its own (`"1h"` is `"<minute> * * * *"`). It is the same task; its name, prompt and runs stay. Nothing moves by itself.
- A guard with no `helper:` line is a scheduled task whose prompt is a turn of yours. It still fires as that turn, and its prompt asks you for the check, as before. It is moved by changing its task, not by deleting it and making another: `scheduler_update` with its `prompt` given the first line `helper: buy-box`, the guard's scope after it. Its name, time and runs stay.
- Updating this plugin from a version that did not need the 帮手 plugin changes no other plugin, so it may not be there, or may be an earlier version. Where it is not there or is earlier than 0.15.0, a task that names the helper still comes to you as a turn.

## Where a check leaves what it found

The seller's board is `/tenant/board/<person>/`, as the `cx-board` skill says.

- **A problem is one card in the seller's Inbox**, in `cx-board-tasks`' format, at `/tenant/board/<person>/<inbox>/<time>-buybox-<marketplaceid>-<asin>.md`.
  - `<inbox>` is the Inbox's directory under the board, as the `cx-board-tasks` skill names it.
  - `<time>` is when it was written, as `YYYYMMDD-HHMMSS` in UTC; `<marketplaceid>` and `<asin>` are the listing's marketplace identifier and ASIN in lowercase. So the same ASIN in two marketplaces, met in the same second, is two cards.
  - Its head carries `from: "@comchatx/cx-featured-offer"`, this package's name, as the `cx-board-tasks` skill says.
  - Its body is Markdown, as long as it needs: why, as far as Amazon's answers show it, what was done, and what is asked of the seller. The board shows it when the seller opens the card.
  - `level: 3` is drawn 特急 / Very urgent, and `level: 2` 加急 / Urgent.
  - The level a card carries is a judgement of what the seller's words say: the Instructions, and the listing's `featured-offer.md` where it has one. This package sets no threshold.
  - The Inbox writes into the card `done` and `doneAt`, and `level` where the seller changed it.
  - The card's `level` and `done` are the authoritative record of how urgent the problem is and whether it is handled.
- **A store's guarded listings in one marketplace are one file**, `/tenant/board/<person>/buy-box/<marketplaceId>.json`, every listing under its ASIN; so the same ASIN in two marketplaces stands in two files. This file is `ATVPDKIKX0DER.json`:

  ```json
  {"marketplace":"ATVPDKIKX0DER","inbox":"inbox","listings":{"B000000000":{"asin":"B000000000","sku":"SKU-ZERO","shares":{"2026-12-05":96.4},"problems":["20261207-091500-buybox-atvpdkikx0der-b000000000.md"],"cards":{"20261207-091500-buybox-atvpdkikx0der-b000000000.md":{"level":3,"title":"Another seller holds B000000000's Buy Box on Amazon.com"}}}}}
  ```

  - `inbox` is the Inbox's directory, as the `cx-board-tasks` skill names it. Under each listing: `shares`, a date's `buyBoxPercentage` for that one day, from Amazon's Sales and Traffic report; `problems`, its Inbox cards' file names, the oldest first; `cards`, each card's `level` and `title`, and its `done` and `doneAt` once the card has them; `sku`, where known; `gone: true` once the listing is no longer in the store.
  - A problem the helper settled itself is one where a change it made has the seller's own offer holding the Buy Box again. The helper then writes `done: read` and `doneAt` into the Inbox card, and gives its entry in `cards` `done`, `doneAt`, `by: "cx"` and `did`, in the seller's language, what it changed and when the Buy Box came back. A `done` in `cards` with no `by` is the seller's.
- **A check is written into the board at once by this skill's script**: `node <this skill's directory>/add-check.mjs <the check's file>`, with the Bash tool. The check's file stands in `checks/` beside the marketplaces' files, written by the write tool or by a program; only its name is on the command line, since a seller's name in it is a stranger's text. A program you keep for checks names the version of this package it was written under, `version` in `package.json` two folders above this skill's directory; one that names another, or none, is read against this skill before it runs. The check's file has the marketplaces' files' shape, with what the check found of each listing it read (for each open card, its `level`, `title`, `done` and `doneAt` as the Inbox card holds them), `won`, and, where the seller's own offer does not hold the Buy Box, `holder`: who holds it as the source gives it, the seller's name, or the seller id where that is all the source gives, as in Amazon's offers; absent where no offer holds it:

  ```json
  {"ATVPDKIKX0DER.json":{"inbox":"inbox","listings":{"B000000000":{"shares":{"2026-12-06":71.2},"won":false},"B000000001":{"won":true},"B000000002":{"failed":"no flag"}}}}
  ```

  - The script takes in each date's share and each card's fields over what stood, joins the problems, writes each marketplace's file and each day's file once, takes the check's file away, and prints for each marketplace how many listings and checks it wrote and how many failed, and what it could not take. `failed` is `no reply`, `cut short` or `no flag`; with neither, exit 1.
  - Each day's checks stand in `checks/<YYYY-MM-DD>.json`, under `<the marketplace file's name without .json>-<ASIN>` and each check's time, `YYYY-MM-DDTHH:MM:SSZ`, with `won` and `by`; days older than the 90 the tab draws go. They are the script's and the tab's alone.
  - A listing's own file of an earlier version, `<marketplaceId>-<ASIN>.json`, is taken into its marketplace's file at the script's next run, its checks into the day files, and goes after; one that does not parse stays, and is named. Until then the tab draws from both.
  - The board's Buy Box tab draws each marketplace's listings from its file and the day files, each under its store, from `store` and `stores.json`.
- **A store is one connected Amazon account.**
  - The gate carries a call to a region's origin on that region's one connection. Where the region holds two or more, a call that names none is refused `key_required`, and the refusal names each connection by its word, with Amazon's store names and countries; a call names one in the `x-cx-store` header, as `cx-amazon-sp-api`'s skill says.
  - Where the helper named a connection, the marketplace's file is `<word>~<marketplaceId>.json` and holds `"store": "<word>"`. So two stores selling one ASIN in one marketplace are two files.
  - Where the region's one connection carried the call, the file is `<marketplaceId>.json`, with no `store`.
  - A file with no `store` in a region where the helper now names a connection goes to its keyed name before that marketplace's next check, by the script: `node <this skill's directory>/add-check.mjs move <the file with no store> <word>~<the same name>.json`. Its listings and their checks join the keyed file's, what that holds winning, and the file with no `store` goes.
  - `stores.json`, in the same folder, holds each store's names as Amazon gives them: under the store's word, or under its region (`na`, `eu` or `fe`) where the region holds one connection, `{"region":"na","names":{"ATVPDKIKX0DER":"<Amazon's store name>"}}`. The names are Amazon's `GET /sellers/v1/marketplaceParticipations`, read with that store's connection, for a store not yet in the file; a store already there keeps them. The file holds a region's own entry or that region's words, never both: once a region has a word, its region entry goes.
  - The board draws each Markdown file of a folder as a card (the `cx-board` skill); a `.json` file is not one.

## What each source gives

What a source's figures mean, and what a call costs, are said where cx reads that source: Amazon's models, through `cx-amazon-sp-api`, for the **Sales and Traffic report** and for **`getListingOffers`** and **`getItemOffers`**; `cx-keepa`'s skill, and Keepa's page in Plugins, for **Keepa**'s `buyBoxStats`.

Three facts of Amazon's Sales and Traffic report bear on a day's share in a marketplace's file:

- A report has one marketplace: in Amazon's words, "This report type supports only one marketplaceId per report."
- With a `dateGranularity` of `WEEK` or `MONTH`, Amazon widens `dataStartTime` and `dataEndTime` to the first and last days of the period, so a range asked as one day covers that day alone unless such a granularity widens it.
- In `salesAndTrafficByAsin`, every row carries `parentAsin`; `childAsin` is "only present when ASIN aggregation is CHILD or SKU", and `sku` "only present when ASIN aggregation is SKU".

Three facts bear on a check's reading of a reply:

- `buyBoxPercentage` is a share of page views, not of time.
- A report without the listing's row or figure leaves its share unknown, not zero.
- `IsBuyBoxWinner` may be absent and two offers may win at once: the seller's own offer (`MyOffer`) flagged `true` holds the Buy Box. Flagged `false`, missing from a reply that lists every offer it counts, or a reply with no offer at all (`NoBuyableOffers`) is `won: false`, with the offer flagged `true` as `holder` and none where none is; `failed` is `no reply` for a request that failed, `cut short` for a reply that lists fewer offers than it counts and not the seller's own, and `no flag` for the seller's own offer with no flag.
