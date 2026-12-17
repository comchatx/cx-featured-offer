---
name: guard-instruction
description: "Guarding a listing's Buy Box (the Featured Offer): where the seller's words are kept (the guard's Instructions in the Buy Box helper's own file on the board, and what they said of one listing in featured-offer.md in its folder under /tenant/listings, which the seller can read and change), where a check leaves a problem it met (one card in the seller's Inbox, its level judged from those words) and a listing's Buy Box share by day (one file per listing and marketplace in the board's Buy Box folder), and where each source of Buy Box facts says what it gives and costs. Use whenever the seller asks to guard the Buy Box of an ASIN, says what may change or the lowest price, asks what they have set for a listing's Buy Box, or a check of the guard runs."
---

# The seller's words for the guard

- What holds for the guard, its Instructions (指令), is the body of the Buy Box helper's own file, `/tenant/board/<person>/helpers/agent-buy-box.md`: one rule a line, in the seller's words. You write a rule there with the write or edit tool when the seller says it, and change or take away its line when they do. The head, between the `---` lines, is cx Helpers' and stays as it stands. The board's Buy Box page shows the Instructions on the helper's card.
- What the seller said of one listing alone is the file `/tenant/listings/<ASIN>/featured-offer.md`, under the listing's ASIN. The file holds the seller's own words for that listing.
- In either file, a rule the seller gave for some marketplaces, stores or listings is written with them in its line, in the seller's words (「美国站：跟价可以低到 20 美元」), with the store where more than one of the seller's stores sells the listing; a line that names none holds for every guard of the seller's in the Instructions, and wherever the ASIN sells in the listing's own file.
- Both files are in the seller's files: the seller can read each and change it.
- How Amazon picks the Featured Offer, and which causes a change can reach, is in `cx-listing-playbook`'s `featured-offer` skill.

## A check

- A check is the Buy Box helper's, `buy-box`, which this package ships. It is not a turn of yours: a scheduled task whose prompt's first line names the helper starts it at the task's time, with no turn of yours, and the helper comes to you where the seller's words do not decide what to do.
- A guard is one such task, which you make with the scheduler's `scheduler_create` once the seller asks for the guard. Its `prompt` is the line `helper: buy-box`, then the check and its scope: the listings the seller set it for, each by ASIN with its marketplace, and with its store where more than one of the seller's stores sells it, or the whole store. A change to its listings writes them the same way. Each guard is its own task. For a guard of two listings:

  `scheduler_create({"name": "<the guard, in the seller's words>", "type": "cron", "schedule": "17 * * * *", "prompt": "helper: buy-box\nBuy Box check of B0EXAMPLE2 in ATVPDKIKX0DER, B0EXAMPLE3 in A2EUQ1WTGCTBG2"})`

  - A guard of the whole store's prompt is `helper: buy-box`, then `Buy Box check of every listing on sale in the store, in <the marketplaces the guard names>`. It needs no file for each listing. The helper checks the scope its task names and no other listing, so each listing is checked at its own guard's time.
  - The time is the one the seller gave, as the scheduler takes it: `type` `cron`, `once` or `interval`, and in its words "Schedule expression. Cron: "0 9 * * 1-5"; Once: ISO timestamp or "+10m"; Interval: "30s", "5m", "1h"." An hourly guard is `cron` at a minute of the hour, `"17 * * * *"` above, and each guard at a minute of its own other than 0, so that not every guard asks Amazon in the same minute. An `interval` begins anew each time the scheduler loads, at each open of the box, update of a plugin and reload, so an hourly interval on a box awake less than an hour at a time never runs; a time of the clock keeps. The `cx-schedule` skill says what cron can write.
  - The helper does one check at a time. A guard whose time comes while the helper is on another check waits, and its check runs once the checks before it have ended, in the order they came due; a guard already waiting is not added again. What waits is not kept when this conversation reloads: that guard's next time runs it. A time missed while cx's computer is off or this conversation is closed is not run later.
  - Each check starts fresh: the helper does not remember the last one.
  - At each check's end, what the helper found comes to you, and gives you a turn.
  - A change to a guard's listings or time is a change to its task, with `scheduler_update`: in the scheduler's words, "Update a scheduled prompt. Can change schedule, prompt text, name, or enable/disable." Its name and its runs stay.
- The helper reads, at each check, the Instructions and each listing's own file where it has one.
- The helper's ask comes to you as pi-subagents' supervisor request, which `subagent_supervisor` with `action: "reply"` answers.
- The helper is started by the 帮手 plugin, `@comchatx/cx-subagents`, from the version that takes a scheduled task's run, 0.15.0. Where it is not installed, or an earlier version is, a task naming the helper comes to you as a turn, its whole prompt, and the check is yours, as that prompt asks.

### A guard set up before this version

- A guard that stands as an `interval` is moved to the clock with `scheduler_update`: its `taskId`, `type: "cron"`, and the `schedule` at a minute of its own (`"1h"` is `"<minute> * * * *"`). It is the same task; its name, prompt and runs stay. Nothing moves by itself.

- It is a scheduled task whose prompt is a turn of yours, with no `helper:` line. It still fires as that turn, and its prompt asks you for the check, as before.
- It is moved by changing its task, not by deleting it and making another: `scheduler_update` with its `prompt` given the first line `helper: buy-box`, the guard's scope after it. Its name, time and runs stay.
- Updating this plugin from a version that did not need the 帮手 plugin changes no other plugin, so it may not be there, or may be an earlier version. Where it is not there or is earlier than 0.15.0, a task that names the helper still comes to you as a turn.

## Where a check leaves what it found

The seller's board is `/tenant/board/<person>/`, as the `cx-board` skill says.

- **A problem is one card in the seller's Inbox**, in `cx-board-tasks`' format, at `/tenant/board/<person>/<inbox>/<time>-buybox-<marketplaceid>-<asin>.md`.
  - `<inbox>` is the Inbox's directory under the board, as the `cx-board-tasks` skill names it.
  - `<time>` is when it was written, as `YYYYMMDD-HHMMSS` in UTC; `<marketplaceid>` and `<asin>` are the listing's marketplace identifier and ASIN in lowercase. So the same ASIN in two marketplaces, met in the same second, is two cards.
  - Its head carries `from: "@comchatx/cx-featured-offer"`, which the Inbox shows as where the card came from.
  - `level: 3` is drawn 特急 / Very urgent, and `level: 2` 加急 / Urgent.
  - The level a card carries is a judgement of what the seller's words say: the Instructions, and the listing's `featured-offer.md` where it has one. This package sets no threshold.
  - The Inbox writes into the card `done` and `doneAt`, and `level` where the seller changed it.
  - The card's `level` and `done` are the authoritative record of how urgent the problem is and whether it is handled.
- **A store's guarded listings in one marketplace are one file**, `/tenant/board/<person>/buy-box/<marketplaceId>.json`, every listing under its ASIN.
  - `<marketplaceId>` is Amazon's marketplace identifier; a listing's ASIN is as Amazon writes it. So the same ASIN in two marketplaces stands in two files.
  - This file is `ATVPDKIKX0DER.json`:

    ```json
    {"marketplace":"ATVPDKIKX0DER","inbox":"inbox","listings":{"B000000000":{"asin":"B000000000","sku":"SKU-ZERO","shares":{"2026-12-05":96.4,"2026-12-06":71.2},"problems":["20261207-091500-buybox-atvpdkikx0der-b000000000.md"],"cards":{"20261207-091500-buybox-atvpdkikx0der-b000000000.md":{"level":3,"title":"Another seller holds B000000000's Buy Box on Amazon.com"}}}}}
    ```

  - `inbox` is the Inbox's directory the cards are in, as the `cx-board-tasks` skill names it; the tab opens a problem's card there.
  - Under each listing: `shares` maps a date to its `buyBoxPercentage` for that one day in that marketplace, from Amazon's Sales and Traffic report; `problems` names each of its Inbox cards by its file name in that directory, the oldest first; `cards` holds, under each name in `problems`, that card's `level` and `title` as the card has them, and its `done` and `doneAt` once the card has them; `sku` is the seller's SKU, where it is known; `gone: true` once the listing is no longer in the seller's store.
  - A problem the helper settled itself is one where a change it made has the seller's own offer holding the Buy Box again, at the check that made the change or a later one. In the same step the helper writes `done: read` and `doneAt` into its Inbox card, and gives its entry in `cards` `done`, `doneAt`, `by: "cx"` and `did`, one line in the seller's language of what it changed and when the Buy Box came back. The Inbox card gets no `by`: there `by` is the id of the person who marked it. A `done` in `cards` with no `by` is the seller's.
  - **The file is written by this skill's script alone**, at each check of each listing, with the Bash tool: `node <this skill's directory>/add-check.mjs <the marketplace's file> <ASIN> won` where the seller's own offer holds the Buy Box, and `lost` where it does not. The script prints `done`; nothing of the file is read to write it.
  - Before it, what the check has of the listing is written with the write tool, never the Bash tool, alone into `checks/listing.json` beside the marketplaces' files: any of `sku`, `inbox`, `shares` (the dates' shares read), `problems` (the names of the cards written for it), `cards` (each such card's entry, and for each open card its `level`, `title`, `done` and `doneAt` as the card in the Inbox's directory holds them), `gone`, and, for a `lost`, `holder`: the name of the seller whose offer holds the Buy Box, as Amazon gives it, `""` where no offer holds it. A name is a stranger's text: it never enters a command. The script takes the file in, each date's share and each card's fields over what stood and the cards' names joined, and takes the file away; it refuses `lost` without `holder`. A `won` names the seller from `stores.json`.
  - The script keeps each UTC day's checks in that day's own file, `checks/<YYYY-MM-DD>.json` beside the marketplaces' files, one for every listing: under `<the marketplace file's name without .json>-<ASIN>`, each check under its own time, `YYYY-MM-DDTHH:MM:SSZ`, with `won` and `by`. Days older than the 90 the tab draws go. The day files are the script's and the tab's: the helper does not read or write them.
  - A listing's own file of an earlier version, `<marketplaceId>-<ASIN>.json`, is taken into its marketplace's file by the script at its next run, its checks into the day files, nothing lost; it goes once the marketplace's file is written. Until then the tab draws from both.
  - The board's Buy Box tab draws each marketplace's listings from its file and the day files: the share by day, the hours, and each problem's level, title, `done`, `doneAt`, `by` and `did`; and each listing under its store, from `store` and `stores.json`.
- **A store is one connected Amazon account.**
  - The gate carries a call to a region's origin on that region's one connection. Where the region holds two or more, a call that names none is refused `key_required`, and the refusal names each connection by its word, with Amazon's store names and countries; a call names one in the `x-cx-store` header, as `cx-amazon-sp-api`'s skill says.
  - Where the helper named a connection, the marketplace's file is `<word>~<marketplaceId>.json` and holds `"store": "<word>"`. So two stores selling one ASIN in one marketplace are two files.
  - Where the region's one connection carried the call, the file is `<marketplaceId>.json`, with no `store`.
  - A file with no `store` in a region where the helper now names a connection goes to its keyed name at that marketplace's next check, before its finding is added, by the script alone: `node <this skill's directory>/add-check.mjs move <the file with no store> <word>~<the same name>.json`, for the store whose listings they are. The script writes the file under the keyed name with `"store": "<word>"`, joins its listings' checks to the keyed names' in every day's file, removes the file with no `store`, and prints `done`; it refuses where the keyed file stands already.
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
- `IsBuyBoxWinner` may be absent and two offers may win at once: another seller winning, or the seller's own offer unflagged, shows no loss; only the seller's own offer (`MyOffer`) flagged `false` does.
