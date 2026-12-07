---
name: guard-instruction
description: "Guarding a listing's Buy Box (the Featured Offer): where the seller's standing instruction for each listing is kept (featured-offer.md in the listing's folder under /tenant/listings, in the seller's own words, which the seller can read and change), where a check leaves a problem it met (one card in the seller's Inbox, its level judged from those words) and a listing's Buy Box share by day (one file per listing in the board's Buy Box folder), and what each source of Buy Box facts gives and costs. Use whenever the seller asks to guard the Buy Box of an ASIN, says what may change or the lowest price, asks what they have set for a listing's Buy Box, or a check of the guard runs."
---

# A listing's standing instruction for its Buy Box

- The seller's standing instruction for guarding one listing's Featured Offer is the file `/tenant/listings/<ASIN>/featured-offer.md`, one file for each listing, under the listing's ASIN.
- The file holds the seller's own words for that listing.
- The file is in the seller's files: the seller can read it and change it.
- How Amazon picks the Featured Offer, and which causes a change can reach, is in `cx-listing-playbook`'s `featured-offer` skill.

## A check

- A check is a turn of yours. When one can run at all is `cx-schedule`'s: in its skill's words, a task runs "only while the box is awake", and "only while that conversation is the open one".
- A helper you hand a check to (`cx-subagents`) is given your task's text and nothing else. The seller's words for a listing reach it only where that text names the listing's `featured-offer.md`.

## Where a check leaves what it found

The seller's board is `/tenant/board/<person>/`, as the `cx-board` skill says.

- **A problem is one card in the seller's Inbox**, in `cx-board-tasks`' format, at `/tenant/board/<person>/待办/<time>-buybox-<asin>.md`: `<time>` is when it was written, as `YYYYMMDD-HHMMSS` in UTC, and `<asin>` is the listing's ASIN in lowercase.
  - `level: 3` is drawn 特急 / Very urgent, and `level: 2` 加急 / Urgent.
  - The level a card carries is a judgement of what that listing's `featured-offer.md` says. This package sets no threshold.
  - The Inbox writes into the card `done`, `doneAt` and `written`, and `level` where the seller changed it. The card's `level` and `done` are the one record of how urgent the problem is and whether it is handled; no other file holds them.
- **A listing's Buy Box share by day is one file**, `/tenant/board/<person>/Buy Box/<ASIN>.json`, with the listing's ASIN as Amazon writes it:

  ```json
  {"asin":"B000000000","marketplace":"ATVPDKIKX0DER","shares":{"2026-12-05":96.4,"2026-12-06":71.2},"problems":["20261207-091500-buybox-b000000000.md"]}
  ```

  - `shares` maps a date to that day's `buyBoxPercentage` from Amazon's Sales and Traffic report, as the report gives it for that date.
  - `problems` names each of the listing's Inbox cards by its file name in `待办/`, the oldest first.
  - A check adds to the file: a date's share, and the name of each card it writes for the listing. Nothing else writes it.
  - The board draws each Markdown file of a folder as a card (the `cx-board` skill); a `.json` file is not one.

## What each source gives

Each answers a different question: what it gives, what it costs and what it cannot tell.

- **Sales and Traffic report** (`cx-amazon-sp-api`, report type `GET_SALES_AND_TRAFFIC_REPORT`, by ASIN and date):
  - It gives `buyBoxPercentage` for each day, in Amazon's words "the percentage of page views where the buy box (the add to shopping cart link) appeared on the page for customers to add your product to their cart".
  - It costs nothing: neither Amazon nor ComChatX charges for it (`cx-amazon-sp-api`'s README, What it costs).
  - It cannot tell who holds the Buy Box now. A day has no figure until Amazon writes it, and how long that takes is not in Amazon's model.
- **`getListingOffers`** (by the seller's SKU) and **`getItemOffers`** (by ASIN), Product Pricing v0, through `cx-amazon-sp-api`:
  - They give the lowest-priced offers at the moment of the call, each with `IsBuyBoxWinner`, in Amazon's words: "When true, the offer is currently in the Buy Box. There can be up to two Buy Box winners at any time per ASIN, one that is eligible for Prime and one that is not eligible for Prime."
  - Amazon's usage plan is 1 request a second, burst 2, for `getListingOffers`, and 0.5 a second, burst 1, for `getItemOffers`; for the batch operations, 0.5 a second, burst 1, for `getListingOffersBatch`, and 0.1 a second, burst 1, for `getItemOffersBatch`.
  - They cost nothing, as above.
  - They cannot tell what happened between two calls, nor a share over a day.
- **Keepa** (`cx-keepa`, `GET /product` with `buybox=1` and `stats`):
  - It gives `stats.buyBoxStats`: for each seller who held the Buy Box in the statistics' interval, `percentageWon`, in Keepa's words "an approximation of the percentage the seller won the buy box".
  - Keepa meters in tokens: each reply states `tokensConsumed`, and every call reserves 50 tokens and settles at what Keepa states (`cx-keepa`'s skill). ComChatX's price for a token is 793 millionths of a US dollar, so a call costs what it consumed times US$0.000793.
  - The platform's Keepa key gives 20 tokens a minute, shared by every seller.
  - It cannot tell who holds the Buy Box at this moment, and its figure is an approximation.
