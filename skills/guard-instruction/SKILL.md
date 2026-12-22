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

## A guard

- A guard is a scheduled task whose first line is `helper: buy-box`; the lines after it name what it guards: ASINs with their marketplaces, or a whole store.

## A problem

- A problem is a card in the seller's Inbox, in the `cx-board-tasks` skill's form, with `from: "@comchatx/cx-featured-offer"`, `asin`, `marketplace` and, where the seller has several, `store` in its head.
- The card alone says the problem's title, how urgent it is and whether it is done.
- `did` in its head, with `done: read`, is what you changed that brought the Buy Box back, in the seller's language. A card done with no `did` is the seller's.
- A new loss, a Buy Box that came back and a listing that could not be checked are news to the seller. A check that found nothing changed leaves no card and no message.

## What the Buy Box page reads

- `buy-box/<YYYY-MM-DD>.jsonl` on the seller's board, the day in UTC, a line a fact:

  {"at":"2026-12-22T08:17:00Z","marketplace":"ATVPDKIKX0DER","asin":"B000000000","sku":"KETTLE-1","won":false,"by":"Another Seller"}
  {"day":"2026-12-20","marketplace":"ATVPDKIKX0DER","asin":"B000000000","share":96.4}

- `won` is one check's finding; `failed`, in place of it, says why there is none. `by` is who holds it, absent where nobody does. `share` is Amazon's `buyBoxPercentage` for that one day. `store` stands on a line where the seller has several, and `storeName` is Amazon's name for it.
- The `.json` files in `buy-box/` and `buy-box/checks/` are the page's older form, which it no longer reads: the days in them belong in the new form.

## Amazon's replies

- `buyBoxPercentage` is a share of page views, not of time. A report without the listing's row leaves its share unknown, not zero.
- `IsBuyBoxWinner` may be absent, and two offers may win at once. The seller's own offer (`MyOffer`) flagged `true` holds the Buy Box.
- A reply that lists fewer offers than it counts, and not the seller's own, does not say the seller lost.
