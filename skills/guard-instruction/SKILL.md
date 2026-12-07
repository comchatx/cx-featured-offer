---
name: guard-instruction
description: "Guarding a listing's Buy Box (the Featured Offer): where the seller's standing instruction for each listing is kept (featured-offer.md in the listing's folder under /tenant/listings, in the seller's own words, which the seller can read and change), where a check leaves a problem it met (one card in the seller's Inbox, its level judged from those words) and a listing's Buy Box share by day (one file per listing and marketplace in the board's Buy Box folder), and what each source of Buy Box facts gives and costs. Use whenever the seller asks to guard the Buy Box of an ASIN, says what may change or the lowest price, asks what they have set for a listing's Buy Box, or a check of the guard runs."
---

# A listing's standing instruction for its Buy Box

- The seller's standing instruction for guarding one listing's Featured Offer is the file `/tenant/listings/<ASIN>/featured-offer.md`, one file for each listing, under the listing's ASIN.
- The file holds the seller's own words for that listing.
- The file is in the seller's files: the seller can read it and change it.
- How Amazon picks the Featured Offer, and which causes a change can reach, is in `cx-listing-playbook`'s `featured-offer` skill.

## A check

- A check is a turn of yours. A check `cx-schedule` runs is a scheduled task. In that package's skill's words, "A task runs only while the box is awake", and "It runs as a follow-up turn there, after any turn under way".
- A helper you hand a check to (`cx-subagents`) is given your task's text as its work: in that package's words, "The work a helper is given is its `task`, whole".
  - It starts with the project's context and the skills you have.
  - "A helper started with `context: "fork"` carries your conversation".
  - A listing's `featured-offer.md` is where a task finds the seller's current words for that listing.

## Where a check leaves what it found

The seller's board is `/tenant/board/<person>/`, as the `cx-board` skill says.

- **A problem is one card in the seller's Inbox**, in `cx-board-tasks`' format, at `/tenant/board/<person>/待办/<time>-buybox-<asin>.md`.
  - `<time>` is when it was written, as `YYYYMMDD-HHMMSS` in UTC, and `<asin>` is the listing's ASIN in lowercase.
  - The card names the listing's marketplace.
  - `level: 3` is drawn 特急 / Very urgent, and `level: 2` 加急 / Urgent.
  - The level a card carries is a judgement of what that listing's `featured-offer.md` says. This package sets no threshold.
  - The Inbox writes into the card `done`, `doneAt` and `written`, and `level` where the seller changed it.
  - The card's `level` and `done` are the authoritative record of how urgent the problem is and whether it is handled.
- **A listing's Buy Box share by day is one file for each listing in each marketplace**, `/tenant/board/<person>/Buy Box/<marketplaceId>-<ASIN>.json`.
  - `<marketplaceId>` is Amazon's marketplace identifier, and `<ASIN>` is the listing's ASIN as Amazon writes it.
  - So the same ASIN in two marketplaces has two files.
  - This file is `ATVPDKIKX0DER-B000000000.json`:

    ```json
    {"asin":"B000000000","marketplace":"ATVPDKIKX0DER","shares":{"2026-12-05":96.4,"2026-12-06":71.2},"problems":["20261207-091500-buybox-b000000000.md"]}
    ```

  - `shares` maps a date to the listing's `buyBoxPercentage` for that one day in that marketplace, from Amazon's Sales and Traffic report.
  - `problems` names each of the listing's Inbox cards by its file name in `待办/`, the oldest first.
  - A check adds to the file: a date's share, and the name of each card it writes for the listing.
  - The board draws each Markdown file of a folder as a card (the `cx-board` skill); a `.json` file is not one.

## What each source gives

Each answers a different question: what it gives, what it costs and what it cannot tell.

- **Sales and Traffic report** (`cx-amazon-sp-api`, report type `GET_SALES_AND_TRAFFIC_REPORT`):
  - **What it gives:** `buyBoxPercentage`, in Amazon's words "The percentage of page views where the buy box (the add to shopping cart link) appeared on the page for customers to add your product to their cart." It is a share of page views, not of time.
  - **How its rows are shaped:**
    - Its rows by date (`salesAndTrafficByDate`) carry a `date` and no ASIN.
    - Its rows by ASIN (`salesAndTrafficByAsin`) carry `parentAsin`, `childAsin` and `sku`, and no date.
    - Each ASIN row covers the report's whole range, `dataStartTime` to `dataEndTime`, in its `marketplaceIds`, at its `asinGranularity` (`PARENT`, `CHILD` or `SKU`).
    - So a listing's figure for one day is in a report whose range is that one day, for that marketplace, at the granularity the listing is read at.
  - **A missing figure:** a listing a report has no row for has no figure in it; that is not 0.
  - **What it costs:** nothing. In `cx-amazon-sp-api`'s README, "Neither Amazon nor ComChatX charges for it."
  - **What it cannot tell:** who holds the Buy Box now. A day has no figure until Amazon writes it, and how long that takes is not in Amazon's model.
- **`getListingOffers`** (by the seller's SKU) and **`getItemOffers`** (by ASIN), Product Pricing v0, through `cx-amazon-sp-api`:
  - **What they give:** the lowest-priced offers at the moment of the call, for the one `MarketplaceId` and the one `ItemCondition` the call names. Each entry of the batch operations names its own.
  - **`IsBuyBoxWinner`:** an offer may carry it. In Amazon's words, "When true, the offer is currently in the Buy Box. There can be up to two Buy Box winners at any time per ASIN, one that is eligible for Prime and one that is not eligible for Prime."
    - Amazon's model makes `IsBuyBoxWinner` optional.
    - An offer without it, or a call that failed, says nothing about the Buy Box.
    - A winner at the call says who held it then, not since when.
  - **Usage plans:** Amazon's model calls these "the default rate and burst values for this operation":
    - `getListingOffers`: 1 request a second, burst 2;
    - `getItemOffers`: 0.5 a second, burst 1;
    - `getListingOffersBatch`: 0.5 a second, burst 1;
    - `getItemOffersBatch`: 0.1 a second, burst 1.
    - In Amazon's words, "Selling partners whose business demands require higher throughput may see higher rate and burst values than those shown here."
  - **What they cost:** nothing, as above.
  - **What they cannot tell:** what happened between two calls, nor a share over a day.
- **Keepa** (`cx-keepa`, `GET /product` with `buybox=1` and `stats`):
  - **What it gives:** `stats.buyBoxStats`, in Keepa's words "A map containing buy box statistics for the interval specified".
    - For each seller who held the Buy Box in the interval the request's `stats` names, it gives `percentageWon`, "an approximation of the percentage the seller won the buy box".
    - It is history over that interval, not who holds the Buy Box now.
  - **How Keepa meters:** in tokens. Each reply states `tokensConsumed`, and a failed reply may state no usable consumption.
  - **On the platform's Keepa key:**
    - In `cx-keepa`'s skill's words, "Every call reserves 50 tokens and settles at the consumption Keepa states; reservations are not charges".
    - The price of a token is the one Keepa's page in Plugins shows.
    - The platform's key is every seller's, so its tokens a minute are shared.
  - **On a key the seller saved for Keepa:**
    - Keepa bills the seller's own account and ComChatX charges nothing, as Keepa's page in Plugins says.
    - ComChatX reserves and settles nothing on it.
    - The seller's own Keepa plan's rate bounds the calls.
  - **What it cannot tell:** who holds the Buy Box at this moment; its figure is an approximation.
