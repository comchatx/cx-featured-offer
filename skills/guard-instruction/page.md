# The Buy Box page, arranged by the seller

The package's page is `page/buybox.html` in this package, two folders up from here: a short arrangement of pieces placed by name. `page.html` in `/tenant/board/<person>/buy-box/` is drawn in its place; a copy of the package's page there, changed, is the seller's own arrangement. Everything in it is open to change, and anything can stand beside the pieces: `Kit.chart` and what else the `cx-board` skill has, or what you write.

## The pieces

`<cx-featured-offer-guard show="…"></cx-featured-offer-guard>`, with its closing tag:

| `show` | What it draws |
|---|---|
| `start` | with no guard yet, the box to say what to guard in |
| `figures` | the three numbers: Buy Box percentage, guarded listings, to do; with a `store`, the last two |
| `days` | every listing together, a block a day |
| `open` | what waits for the seller: open problems, and what is asked while a guard is set up |
| `helper` | the helper's card and 「添加守护」 / Add guard |
| `listings` | each listing's card, by store where there are several |
| `listing` | one listing's card: `asin="…" marketplace="…"` |
| `done` | what was settled |

- The board brings the pieces' code, and a release changes it. A copy of `page/guard.js` in a page stays as it was that day and may stand in the way of the new one.
- A piece with nothing to show takes no room. `figures` and `days` have no frame of their own: they stand in a `<section class="entry">`.

## What a piece covers

- `marketplace="JP"`: a country's code or Amazon's marketplace id. `store="…"`: the `store` or `storeName` of the guard's lines. Left out: all of them.
- `days="30"`, 1 to 90, on `figures`, `days`, `listings` and `listing`: today and the days before it. Left out: 15, 30, 60 or 90, as many as the width holds.
- Pieces with different scopes can stand on one page.
- The percentage is the mean of the days that have Amazon's figure, which comes about two days late. A store's figure for one day is the mean of its listings' that day.

## A page of its own

- A page in another folder of the board, for one marketplace or one store, reads the guard's files by naming a piece. It reads the Inbox only where the name `cx-board-tasks-card` stands in it too, in a comment for one; without it `open` and the number to do are 「—」.
- `start` and `helper` draw on the Buy Box page alone. The helper's card is also cx Helpers' own `<cx-subagents-helper-card agent="buy-box">`.

## Back to the package's page

- With `page.html` renamed, the package's page is drawn again, and the seller's arrangement is still there under its new name.

## A piece a release added

- The line `<meta name="guard-pieces" …>` lists the pieces its page was offered. A piece the package's page lists and the seller's does not is new to the seller: they hear of it once, it is placed if they want it, and its name joins their line either way.
