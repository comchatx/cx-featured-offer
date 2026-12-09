---
name: guard-instruction
description: "Guarding a listing's Buy Box (the Featured Offer): where the seller's standing instruction for each listing is kept (featured-offer.md in the listing's folder under /tenant/listings, in the seller's own words, which the seller can read and change), where a check leaves a problem it met (one card in the seller's Inbox, its level judged from those words) and a listing's Buy Box share by day (one file per listing and marketplace in the board's Buy Box folder), and where each source of Buy Box facts says what it gives and costs. Use whenever the seller asks to guard the Buy Box of an ASIN, says what may change or the lowest price, asks what they have set for a listing's Buy Box, or a check of the guard runs."
---

# A listing's standing instruction for its Buy Box

- The seller's standing instruction for guarding one listing's Featured Offer is the file `/tenant/listings/<ASIN>/featured-offer.md`, one file for each listing, under the listing's ASIN.
- The file holds the seller's own words for that listing.
- The file is in the seller's files: the seller can read it and change it.
- How Amazon picks the Featured Offer, and which causes a change can reach, is in `cx-listing-playbook`'s `featured-offer` skill.

## A check

- A check is the Buy Box helper's, `buy-box`, which this package ships. It is not a turn of yours, and not a scheduled task that wakes you to pass it on: the helper runs each check, and comes to you where the seller's words do not decide what to do.
- The helper's schedule is yours to make, once the seller asks for the guard, with pi-subagents' own call and, in the same reply, its one-line script. Each guard is its own schedule, and its script's `task` names that guard's scope: the listings the seller set it for, by ASIN, or the whole store. For a guard of two listings:

  ```js workflow
  return runs.run("main", { agent: "buy-box", task: "Buy Box check of B0EXAMPLE2 B0EXAMPLE3" });
  ```

  `subagent({"action": "schedule.create", "workflow": true, "options": {"name": "<the guard, in the seller's words>", "every": "1h", "quiet": true, "sessionOnly": true}})`

  - A guard of the whole store hands `task: "Buy Box check of every guarded listing"`. The helper checks the scope its task names and no other listing, so each listing is checked at its own guard's time.
  - The time is the one the seller gave: `every` with `m`, `h`, `d` or `w`; `every: "day"` with `at: "HH:mm"` and the seller's `timezone`; or `every: "week"` with `at`, `timezone` and `on`, in pi-subagents' words "a non-empty array of `mon`–`sun`". `"1h"` above is an example.
  - `quiet`: in pi-subagents' words, "Successful automatic fires stay visible without a parent turn; failed, stopped, or paused outcomes still wake the session." A check that finds nothing gives you no turn; its notice stays in the conversation.
  - `sessionOnly`: "Pass `sessionOnly: true` to bind restoration and every fire to the creating session; other sessions in the project never arm it." The guard is the conversation's it was asked in.
  - "Runs always launch async with fresh context." The helper does not remember the last check.
  - A change to a guard's listings or time is a new schedule for it, made and read back as below before the old one is deleted with `subagent` `action: "schedule.delete"`.
- You pass the seller's Buy Box needs to the helper by writing them in each listing's `featured-offer.md`, which the helper reads at each check.
- The helper's ask comes to you as pi-subagents' supervisor request: answer it with `subagent_supervisor`, `action: "reply"`.

### A guard set up before this version

- It is a `cx-schedule` task whose prompt is a turn of yours. Until it is moved it still fires as that turn: do the check its prompt asks, as before.
- The helper needs the 帮手 plugin, `@comchatx/cx-subagents`, which brings the `subagent` tool. Installing this plugin installs it; updating this plugin from a version that did not need it changes no other plugin, so it may not be there.
- When the seller next speaks of the guard:
  - Where the `subagent` tool is not there, offer `@comchatx/cx-subagents` with `suggest_plugins` where you have it, else name the plugin in words, and leave the old task as it is.
  - Where it is there, make the helper's schedule for that guard as above and read it back: `subagent` `action: "schedule.list"` lists it, and its file `/tenant/.pi/subagents/schedules/<id>/schedule.json` holds its task in `target.workflowScript` and its time in `trigger`. Only when it is listed with the guard's scope and time, delete the old task with `scheduler_delete`. The old task is never deleted before the new schedule is seen listed.

## Where a check leaves what it found

The seller's board is `/tenant/board/<person>/`, as the `cx-board` skill says.

- **A problem is one card in the seller's Inbox**, in `cx-board-tasks`' format, at `/tenant/board/<person>/<inbox>/<time>-buybox-<marketplaceid>-<asin>.md`.
  - `<inbox>` is the Inbox's directory under the board, as the `cx-board-tasks` skill names it.
  - `<time>` is when it was written, as `YYYYMMDD-HHMMSS` in UTC; `<marketplaceid>` and `<asin>` are the listing's marketplace identifier and ASIN in lowercase. So the same ASIN in two marketplaces, met in the same second, is two cards.
  - `level: 3` is drawn 特急 / Very urgent, and `level: 2` 加急 / Urgent.
  - The level a card carries is a judgement of what that listing's `featured-offer.md` says. This package sets no threshold.
  - The Inbox writes into the card `done` and `doneAt`, and `level` where the seller changed it.
  - The card's `level` and `done` are the authoritative record of how urgent the problem is and whether it is handled.
- **A listing's Buy Box share by day is one file for each listing in each marketplace**, `/tenant/board/<person>/Buy Box/<marketplaceId>-<ASIN>.json`.
  - `<marketplaceId>` is Amazon's marketplace identifier, and `<ASIN>` is the listing's ASIN as Amazon writes it.
  - So the same ASIN in two marketplaces has two files.
  - This file is `ATVPDKIKX0DER-B000000000.json`:

    ```json
    {"asin":"B000000000","marketplace":"ATVPDKIKX0DER","sku":"SKU-ZERO","shares":{"2026-12-05":96.4,"2026-12-06":71.2},"problems":["20261207-091500-buybox-atvpdkikx0der-b000000000.md"],"cards":{"20261207-091500-buybox-atvpdkikx0der-b000000000.md":{"level":3,"title":"Another seller holds B000000000's Buy Box on Amazon.com"}},"checks":{"2026-12-07T09":{"won":false,"by":"Example Outlet"}}}
    ```

  - `shares` maps a date to the listing's `buyBoxPercentage` for that one day in that marketplace, from Amazon's Sales and Traffic report.
  - `inbox` is the Inbox's directory the cards are in, as the `cx-board-tasks` skill names it; the tab opens a problem's card there.
  - `problems` names each of the listing's Inbox cards by its file name in that directory, the oldest first.
  - `cards` holds, under each name in `problems`, that card's `level` and `title` as the card has them, written in the same step as the card, and its `done` once the card has one.
  - At each check, for each open card, its `level`, `title` and `done` as the card in the Inbox's directory holds them are copied into `cards`.
  - `checks` maps the UTC hour of each check, as `YYYY-MM-DDTHH`, to what it found: `won`, whether the seller's own offer held the Buy Box, and `by`, the name of the seller whose offer held it.
  - `checks` keeps the same days as `shares` and no older ones.
  - `sku` is the seller's SKU for the listing, where it is known; `gone: true` is written once the listing is no longer in the seller's store.
  - A check adds to the file: `inbox`, a date's share, its own hour in `checks`, and the name of each card it writes for the listing, with that card's entry in `cards`.
  - The board's Buy Box tab draws each listing from its file alone: the share by day, the hours, and each problem's level, title and `done`.
  - The board draws each Markdown file of a folder as a card (the `cx-board` skill); a `.json` file is not one.

## What each source gives

What a source's figures mean, and what a call costs, are said where cx reads that source: Amazon's models, through `cx-amazon-sp-api`, for the **Sales and Traffic report** and for **`getListingOffers`** and **`getItemOffers`**; `cx-keepa`'s skill, and Keepa's page in Plugins, for **Keepa**'s `buyBoxStats`.

Three facts of Amazon's Sales and Traffic report bear on a day's share in a listing's file:

- A report has one marketplace: in Amazon's words, "This report type supports only one marketplaceId per report."
- With a `dateGranularity` of `WEEK` or `MONTH`, Amazon widens `dataStartTime` and `dataEndTime` to the first and last days of the period, so a range asked as one day covers that day alone unless such a granularity widens it.
- In `salesAndTrafficByAsin`, every row carries `parentAsin`; `childAsin` is "only present when ASIN aggregation is CHILD or SKU", and `sku` "only present when ASIN aggregation is SKU".

Three facts bear on a check's reading of a reply:

- `buyBoxPercentage` is a share of page views, not of time.
- A report without the listing's row or figure leaves its share unknown, not zero.
- `IsBuyBoxWinner` may be absent and two offers may win at once: another seller winning, or the seller's own offer unflagged, shows no loss; only the seller's own offer (`MyOffer`) flagged `false` does.
