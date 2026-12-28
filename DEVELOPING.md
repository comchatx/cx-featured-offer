# Developing cx-featured-offer

What a seller reads is `README.md`, which npm and the Plugins page show. This page is for whoever works on the package.

A [pi](https://pi.dev) package for a [ComChatX](https://comchatx.com) box. It guards a listing's Buy Box (Amazon's Featured Offer) and holds:

- `agents/buy-box.md`: the Buy Box helper. It says what the guard is for, what a check is, whose words hold and what is news. How to look, what to do first and how to mend are the model's, with the skills of the plugins it uses.
- `skills/guard-instruction/SKILL.md`: where the seller's words are kept, how a guard is a scheduled task, a problem's card, the lines the page reads, and what Amazon's replies say.
- `extensions/hold-price.ts`: keeps what the seller says in the chat, and refuses the guard's helper a change of a listing until the words of the 指令 have changed, or the helper has named the sentences that do not concern the guard. What it cannot read, it takes for something said.
- `page/guard.js`: the part `<cx-featured-offer-guard show="…">`, which draws every piece of the guard's page. It writes nothing.
- `page/buybox.html`: the board's tab Buy Box, the folder `buy-box`: the pieces by name, in their first arrangement. A seller's own is a copy of it.
- `prompts/featured-offer-guard.md`: the command's one sentence.
- `extensions/helper-name.ts`: says the helper's name to cx Helpers.

A sentence that tells the model how to do its work is measured before it goes in: the guard must find and do at least what a bare pi does with the same shop and the same words.

## What it needs

- **Every plugin it uses is in the `comchatx` field's `builds`**, which the Plugins page installs with it: `@comchatx/cx-schedule`, `cx-listing-playbook`, `cx-amazon-sp-api` and `cx-keepa` as optional, the board and its Inbox, and `@comchatx/cx-subagents`. `comchatx.needs` names `@comchatx/cx-schedule`, without which it cannot work.
- **The checks are the helper's.** cx Helpers loads it from the `pi-subagents` field's `agents`. Its `advertise` and `timeoutMs` lines are pi-subagents', for a cx Helpers before 0.20.0; a later one reads neither. A guard is a scheduled task whose first line is `helper: buy-box`: at its time cx-schedule hands the run to cx Helpers, with no turn of cx's. The helper's one conversation, what of an end reaches the seller, and that a check with nothing new says nothing are cx Helpers' from 0.22.0; an earlier one starts the helper afresh each check and gives cx a turn at every end.
- **The seller's words have two places, each written once.** The Instructions (指令) are the body of `helpers/agent-buy-box.md` on the board, whose head is cx Helpers'; one listing's own terms are `/tenant/listings/<ASIN>/featured-offer.md`. Where the words do not say whether something may be changed, the helper judges; the floor holds for every price.
- **The page places the helper's card, cx Helpers' part**, `<cx-subagents-helper-card agent="buy-box">`, which draws 定时任务 with cx-schedule's rows. `cx-schedule-tasks` is not placed beside it: the same tasks would stand twice. Where either plugin is off or hands out no part, or the board lets the page reach no 帮手 tab, the page draws without the card. The card's keys send `cron`, and `cx-background` to stop a helper's background command, through `board.command`; `comchatx.board.commands` names both.

## Install

```bash
pi install -l npm:@comchatx/cx-featured-offer
```

Run in `/tenant`; without `-l` the install is gone at the box's next start. On ComChatX, a seller installs it from the Plugins page, which installs what it uses with it.

## Develop

```bash
npm ci
npm run typecheck
npm test
```

- `test/package.test.ts` loads the package on the pinned pi (1.8.0): one template, one skill, one extension, the manifest, the helper's front matter and what its definition must say, and what `npm pack` puts in the tarball.
- `test/skill.test.ts` holds each fact the skill states about Amazon's replies against `test/evidence/sources.json`, which holds what Amazon's own model says at a pinned commit. It is not a live validation. Its word check (no must, should, prefer) is a lint, not the facts.
- `test/page.dom.test.ts` draws the page in happy-dom from made-up lines and cards, the skill's own example lines among them.
- `test/grow.dom.test.ts` walks from 开始 to a standing guard with the Inbox's part as a stand-in, since the pinned Inbox has none.
- `test/page.chrome.test.ts` draws it in Chrome at the board's widths, and is skipped where there is none. `STILLS_DIR`, `MEASURE_LARGE` and `MEASURE_CARDS` name where its pictures and measurements go.
- `test/helper.pi.test.ts` runs the helper on the pinned pi in RPC mode with the scheduler, cx-subagents, cx-schedule and cx-board-tasks, and a scripted model on loopback: a guard's own time starts the helper with no request of cx's before it, each task hands its own scope, the helper's question is answered, a guard of an earlier version moves by changing its task, and a rule in the Instructions is kept through a run. It waits for one real timed run and takes about two minutes. That a real model keeps to its task is not held here.

## Facts

- **The files.** A check's line stands in the file of its UTC day, one file for every listing: the board lists at most 2,000 files, which a file a listing a day would pass. Shares stand apart, a file a month, so the strips' 90 days are read without the 90 days of checks. A later line of the same listing and time, or day, stands over an earlier one, and a line that is not one, as a check cut off leaves, is passed over.
- **A day is drawn by Amazon's figure**, or, where there is none for it, by its checks: usually yesterday and today. The checks go into neither the listing's figure nor the board's card. The page reads the shares' months, today and the two newest days, then the days a listing has no figure for; any other day is read when the seller opens it. The figure's day is by the marketplace's clock and the page's by the reader's, so a day's share and its checks need not cover the same 24 hours.
- **The listings are the ones a line names.** A listing its newest check calls `gone` is not guarded now.
- **A problem is its Inbox card**, and its title, urgency and whether it is done are read from nowhere else. The page finds the listing and the time in the card's name, `<YYYYMMDD-HHMMSS>-buybox-<marketplace>-<asin>.md`, the one 0.9.0 wrote. A card no line names yet still stands among the open problems or in 已处理. The page lists the Inbox once a load and reads a card again only where that list says it changed. The Inbox's list holds the board's newest 2,000 files, and a card past them is not drawn. A card that names no store is of the listing whose 0.9.0 file names it, else of each store's that has the listing.
- **✓ says every card is read, none is open, and the last check was no loss**, unless a card since the Buy Box was last held speaks for that loss. A problem a 0.9.0 file names, with no card here, withholds it until a later check finds the Buy Box held; nothing of 0.10.0 keeps such a list, so a new problem's card moved away leaves its listing at what its last check found. A day says 正常 only once its checks are read: the two newest days with checks, a day with no share, and a day that was opened. Where the Inbox is off, or a card is not read, there is no ✓, no colour under a day, and — for the counts it bears on.
- **A list or a file the board refuses is not an empty tab.** The page draws as its files are read (when 8 are, each time that number doubles, and at a load's end), counts its draws and ended loads on its element (`data-draws`, `data-loads`), keeps what it last read of a refused file, and loads again 3 s later. It keeps at most 16 asks out. A refusal because cx's computer is off is not asked again by the clock; the board's `files` brings the next reading. The start (开始) is drawn only from a list that answered empty.
- **From 开始 to a standing guard there is no record of the press.** The step is read (`readSteps`) from the helper's 指令, its tasks, its run under way, the cards that ask, `<YYYYMMDD-HHMMSS>-buybox-setup-<what>.md` or any whose `about` names this page or a card of it that was answered (looked for among the Inbox's 24 newest), and the Inbox's card of a run on this page's words, which names the page they came from (`about`; an Inbox before that line gives the words back only while the page stays open), and from `cxBoard.context.work`, which names what cx is at work on. The page remembers a press only while it is open, until cx has rested from it. Seconds between a press and the first file, in a page loaded again on a board that names no `work`, draw the box. 指令 with no task and cx at rest is no guard, so the box stands; a board that names no `connected` is one that names no `work` either, and there the 指令 alone keep the outline.
- **A first check's results are drawn at its run's end**, together with the card of a loss, which the helper writes after the lines. A run in a guard that has earlier results is drawn as it goes.
- **An open problem, a setup question and a stopped run are the Inbox's part**, `<cx-board-tasks-card>`, placed and never copied. Marking and answering are the Inbox's. Where the Inbox hands out no part, a problem is a row, as in 已处理.
- **A problem's row opens its card in place**, drawn by the classes of cx Helpers' view of a job (`.hc-all` and the rest), which `test/page.dom.test.ts` holds are in the pinned part. It only shows the card: marking it is the Inbox's.
- **A store is one connected Amazon account**, `store` on a line, with `storeName`, Amazon's name for it. Lines with no `store` are of the one store that has the listing; with two such stores, or none, they stand under no store's head.
- **Two stores of one ASIN and marketplace**, each with a problem written in the same second, would name one card, and the second would write over the first. It is not built against.
- **A marketplace is named by its country**, from Amazon's list of Marketplace IDs, by the browser's `Intl.DisplayNames`; Amazon's UK is taken as GB, and an id not on the list prints as it is.
- **The older files** (`buy-box/*.json`, `buy-box/checks/*.json`) are 0.9.0's and earlier. The page reads them where they stand and nothing writes them: their facts are laid down first, so a new line stands over them, and a settled card with no `did` takes the one its file holds. The reader is one piece in the page, between its two marks; the dev dependency `cx-featured-offer-0.9.0`, whose page a test draws beside this one, goes with it. It goes in the first release 90 days after no computer runs a version before 0.10.0; a problem settled before then loses its line of what cx did.

## Release

A `v*` tag whose name is the version publishes by npm's trusted publishing (`.github/workflows/release.yml`, copied from `comchatx/cx-schedule`). A version with a `-`, such as `0.10.0-next.0`, goes out under npm's tag `next`, and `latest` stays where it is. The first publish is a maintainer's, by hand, after which this workflow is set as the package's trusted publisher.
