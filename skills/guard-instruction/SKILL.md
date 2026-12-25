---
name: guard-instruction
description: "The Amazon Buy Box guard: where the seller's words for it are kept, how a guard is a scheduled task, what the board's Buy Box page reads, and what Amazon's replies say of who holds the Buy Box. For setting up or changing a guard, and for a check."
---

The causes of a lost Buy Box and what mends them are in `cx-listing-playbook`'s `featured-offer` skill. The files named here are the computer's; the seller knows them as 指令 / Instructions, 收件箱 / the Inbox and the Buy Box page.

## Setting up a guard

A guard is the seller's words, the Instructions, and a scheduled task. This section is all that setting one up needs of the plugins' files.

- **The words** are Markdown lines under the head of `helpers/agent-buy-box.md` on the seller's board. The file is there, with its head, before the guard is.
- **The task** is one `scheduler_create`. Its prompt's first line is `helper: buy-box`, and the lines after it name what is guarded: ASINs with their marketplaces, or a whole store. The helper reads the words and this skill itself at each check, so the prompt repeats neither. For example, every hour:

  {"type":"cron","schedule":"17 * * * *","name":"Buy Box guard","prompt":"helper: buy-box\nCheck the Buy Box of B000000000 and B000000001 in the US (ATVPDKIKX0DER)."}

- `helper_start` with `agent: "buy-box"` begins a check at once; the task alone begins with its next time.
- A guard stands without a floor and without leave to change prices: it tells of losses and changes no price. An answer that comes later is written into the words and holds from the next check on.
- Each check reads the shop and the other sources itself. What was read of them before is no check: no line of it is on the page, and the check asks again.
- The seller who starts a guard on the Buy Box page is looking at that page. It shows the guard's cards and not the chat. A question of the setup stands there as a card named `<YYYYMMDD-HHMMSS>-buybox-setup-<what>.md`, the time in UTC: `ask_user_question` and `propose` write it with `place: {"file":"/tenant/board/<board>/inbox/<name>"}`. Without `place` their card is in the chat alone.

## The seller's words

- What holds for every listing is the Instructions, the lines in `helpers/agent-buy-box.md`; its head is cx Helpers'.
- One listing's own terms, where they differ, are in `/tenant/listings/<ASIN>/featured-offer.md`. A listing with none has no such file.
- What the seller says of the guard is written there in their words, and changed when they change it.
- A line that names listings, marketplaces or stores holds for those.
- A listing's floor is the higher of two: the figure in the seller's words, and the minimum price that stands at Amazon now. Where the words allow price changes, a check raises that minimum to the figure and never lowers it; where they do not, the guard leaves it alone. A new floor from the seller takes the place of the minimum there, also a lower one, and they hear the old figure and the new.
- A floor set against a price, "5% below today's price", is reckoned once for each listing: when the seller says it, or on the day they allow price changes if that is later; for a listing that joins later, at the check that begins with it. The figure is written as Amazon's minimum price, read back and told to the seller, and from then on it is the floor. Until it stands there, the listing's price stays.
- Where a listing of such a floor has lines of an earlier check in `buy-box/` and no minimum price at Amazon now, or cannot have one, there is no figure and none is reckoned anew: its price stays, and the seller hears why.

## A problem

- A problem is a card in the seller's Inbox, in the `cx-board-tasks` skill's form, named `<YYYYMMDD-HHMMSS>-buybox-<marketplace>-<asin>.md`, the time in UTC: the Buy Box page finds the listing by that name. Its head has `from: "@comchatx/cx-featured-offer"` and, where the seller has several stores, `store`.
- The card alone says the problem's title, how urgent it is and whether it is done.
- `did` in its head, with `done: read` and `doneAt`, the time it was settled, is what you changed that brought the Buy Box back, in the seller's language. A card done with no `did` is the seller's.
- A new loss, a Buy Box that came back and a listing that could not be checked are news to the seller. A check that found nothing changed leaves no card and no message.

## What the Buy Box page reads

These files are the guard's own record, and each check adds its lines, also one that found nothing changed. Each listing's line is written by itself as soon as Amazon has answered for it, before its cause, any change or the minimum price, and a loss is told then; the lines of one check need not come together. The day's file holds the earlier checks of the day too, each with its own answer.

- `buy-box/<YYYY-MM-DD>.jsonl` on the seller's board, the day in UTC, a line for each listing of each check:

  {"at":"2026-12-22T08:17:00Z","marketplace":"ATVPDKIKX0DER","asin":"B000000000","sku":"KETTLE-1","won":false,"by":"<who holds the Buy Box, the seller id or name Amazon gives; with nobody, or nobody known, the line has no by>"}

- A line is one check of the guard's own. What Keepa says of a past time is Keepa's record, kept and shown under its name.
- `at` is when Amazon answered: `fetched_at` in the `.ask.json` beside the reply the line was read from.
- `cx raw` saves a reply only when one came, and an error reply is saved too. After a call with no answer, the newest saved reply is an earlier check's; the call's exit code is then not 0.
- `won` is the check's finding. A listing nobody holds is `won: false`. A held line's `by` is the seller's own id, left out only where Amazon gives none. In place of `won`, `failed` says why there is no finding, and `gone: true` that the listing is no longer in the store.
- `buy-box/shares/<YYYY-MM>.jsonl`, the day's month, a line for each day's share of a listing, Amazon's `buyBoxPercentage` for that one day:

  {"day":"2026-12-20","marketplace":"ATVPDKIKX0DER","asin":"B000000000","share":96.4}

- The page shows up to 90 days. After each check the guard's own program fetches the ones it still lacks and writes their lines in `shares/`; a check does neither. Amazon has each day's share for two years back, in a report for each day and marketplace, and takes three requests for them in five minutes.

- Where the seller has several stores, `store` stands on each line, and `storeName`, Amazon's name for it.
- The `.json` files in `buy-box/` and `buy-box/checks/` hold the days before this form, and what was done about problems settled then. The page reads them too.

## Amazon's replies

- `buyBoxPercentage` is a share of page views, not of time. A report over several days gives a listing one figure for them all, so a day's share is in the report of that day alone.
- `IsBuyBoxWinner` may be absent, and two offers may win at once. The seller's own offer (`MyOffer`) flagged `true` holds the Buy Box.
- A reply that lists fewer offers than it counts, and not the seller's own, does not say the seller lost.
