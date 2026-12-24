---
name: guard-instruction
description: "The Amazon Buy Box guard: where the seller's words for it are kept, how a guard is a scheduled task, what the board's Buy Box page reads, and what Amazon's replies say of who holds the Buy Box. For setting up or changing a guard, and for a check."
---

The causes of a lost Buy Box and what mends them are in `cx-listing-playbook`'s `featured-offer` skill. The files named here are the computer's; the seller knows them as 指令 / Instructions, 收件箱 / the Inbox and the Buy Box page.

## The seller's words

- What holds for every listing is the Instructions, the lines under the head of `helpers/agent-buy-box.md` on the seller's board. The head is cx Helpers'.
- One listing's own terms are in `/tenant/listings/<ASIN>/featured-offer.md`.
- What the seller says of the guard is written there in their words, and changed when they change it.
- A line that names listings, marketplaces or stores holds for those.
- A floor is kept in the seller's words. Where they allow price changes, a check also writes it as Amazon's own minimum price; where they do not, the guard leaves Amazon's minimum price alone.

## A guard

- A guard is a scheduled task whose first line is `helper: buy-box`; the lines after it name what it guards: ASINs with their marketplaces, or a whole store.

## A problem

- A problem is a card in the seller's Inbox, in the `cx-board-tasks` skill's form, named `<YYYYMMDD-HHMMSS>-buybox-<marketplace>-<asin>.md`, the time in UTC: the Buy Box page finds the listing by that name. Its head has `from: "@comchatx/cx-featured-offer"` and, where the seller has several stores, `store`.
- What is a problem stands in the seller's words: to one any loss, to another a low share. A card is for the seller to act on; the page shows what is not held without one.
- Not held at a listing's earliest check is how things stand, not a new loss. A check that found nothing new leaves no card and no message.
- The guard settles its own open cards, also one that is no problem to this seller, with `done: read`, `doneAt` and `did`, what you changed or found, in their language. A card done with no `did` is the seller's.

## What the Buy Box page reads

These files are the guard's own record, and each check adds its lines, also one that found nothing changed. Each listing's line is written by itself as soon as Amazon has answered for it, before its cause, any change or the minimum price; a new loss is told without waiting for the other listings. The day's file holds the earlier checks of the day too, each with its own answer.

- `buy-box/<YYYY-MM-DD>.jsonl` on the seller's board, the day in UTC, a line for each listing of each check:

  {"at":"2026-12-22T08:17:00Z","marketplace":"ATVPDKIKX0DER","asin":"B000000000","sku":"KETTLE-1","won":false,"by":"<who holds the Buy Box, the seller id or name Amazon gives; with nobody, or nobody known, the line has no by>"}

- A line is one check of the guard's own. What Keepa says of a past time is Keepa's record, kept and shown under its name.
- `by` is known also where the cause is not, and the seller hears it with the loss. With their own id it is another offer of theirs: the store holds the Buy Box.
- `at` is when Amazon answered: `fetched_at` in the `.ask.json` beside the reply the line was read from.
- `cx raw` saves a reply only when one came, and an error reply is saved too. After a call with no answer, the newest saved reply is an earlier check's; the call's exit code is then not 0.
- `won` is the check's finding. In place of `won`, `failed` says why there is no finding, and `gone: true` that the listing is no longer in the store.
- `buy-box/shares/<YYYY-MM>.jsonl`, the day's month, a line for each day's share of a listing, Amazon's `buyBoxPercentage` for that one day:

  {"day":"2026-12-20","marketplace":"ATVPDKIKX0DER","asin":"B000000000","share":96.4}

- The page shows up to 90 days. After each check the guard's own program fetches the ones it still lacks and writes their lines in `shares/`; a check does neither.

- Where the seller has several stores, `store` stands on each line, and `storeName`, Amazon's name for it.
- The `.json` files in `buy-box/` and `buy-box/checks/` are the days before this form; the page reads them too.

## Amazon's replies

- `buyBoxPercentage` is a share of page views, not of time. A report over several days gives a listing one figure for them all, so a day's share is in the report of that day alone.
- `IsBuyBoxWinner` may be absent, and two offers may win at once. The seller's own offer (`MyOffer`) flagged `true` holds the Buy Box.
- A reply that lists fewer offers than it counts, and not the seller's own, does not say the seller lost.
