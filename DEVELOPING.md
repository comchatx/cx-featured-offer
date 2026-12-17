# Developing cx-featured-offer

What a seller reads is `README.md`, which npm and the Plugins page show. This page is for whoever works on the package.

A [pi](https://pi.dev) package for a [ComChatX](https://comchatx.com) box that carries one prompt template, `prompts/featured-offer-guard.md`: the seller's standing instruction for guarding a listing's Featured Offer: by default, fix first within what the seller allowed, then report, and hand back what cannot be fixed as a plan naming who does what, and where. It carries one skill, `guard-instruction`: where each listing's instruction is kept, where a check leaves a problem (an Inbox card with its level) and a listing's share by day (`Buy Box/<marketplaceId>-<ASIN>.json` in the seller's board, one for each listing in each marketplace), and what each source of Buy Box facts gives and costs. It carries one board page, `page/buybox.html`, drawn in the board's tab Buy Box, the folder `buy-box`, from the listings' files and `stores.json` there; it reads only that tab's files and writes nothing; it draws the board's card (three figures, the strip of every listing together, the problems still open), the listings by store past one store, and 已处理; a problem's line opens its card in place, read at the press from the Inbox's folder the listing's file names as `inbox`, which cx writes as the `cx-board-tasks` skill names it; the package holds no copy of that name. It carries no extension or script. How to check and how to fix are the model's, with the skills of the plugins it uses; the template holds only the seller's half: the goal, when to look, what may be changed unasked, where to report, and when to hand over (the roadmap's §15, Jack 2026-10-16).

## What it needs

- **Every plugin it uses is in the `comchatx` field's `builds`**, which the Plugins page installs with it: `@comchatx/cx-schedule`, `cx-listing-playbook`, `cx-amazon-sp-api`, `cx-keepa` as optional, the board and its Inbox, and `@comchatx/cx-subagents`, which brings pi-subagents.
- **The checks are a helper's, `buy-box`** (`agents/buy-box.md`), which pi-subagents loads from the `pi-subagents` field's `agents`. `advertise: true` names it to cx; `timeoutMs: 2147483647` lifts pi-subagents' 30-minute clock on its runs. A guard is a scheduled task cx makes with the scheduler's `scheduler_create` (`skills/guard-instruction/SKILL.md`, "A check"), its prompt's first line `helper: buy-box` and its scope after it: at the task's time cx-schedule hands the run to cx-subagents, which starts the helper with fresh context and no turn of cx's. The run's end gives cx one turn, as any helper's end does; nothing in the packages silences it.
- **The seller's words have two places, each written once.** What holds for the guard, its Instructions (指令), is the body of the helper's own file, `helpers/agent-buy-box.md` on the board, a rule a line, which cx writes with write or edit when the seller says it; cx Helpers writes only the head, where no file stands, and keeps the body (`ensureHelper`), and the helper's card draws it. What the seller said of one listing alone stays in `/tenant/listings/<ASIN>/featured-offer.md`. The helper reads both at each check. A store guard's scope is every listing on sale in the store, in the marketplaces its task names, so it needs no file for each listing; which read finds them is the helper's. A guard made before this version keeps its words where they are and its task as it is; its `every guarded listing` is the store's. Nothing moves the words into the Instructions by itself, so its card reads 「未设置指令」 until the seller says a rule.
- **The page shows the helper's card, cx Helpers' own.** `page/buybox.html` mounts it with `window.cxHelperCard({ where, agent: "buy-box", tab: "helpers" })`, which reads the 帮手 tab the board lets the page reach (`context.reaches`) and answers false where it reaches none. On a platform older than the reach rule the page shows no helper card. The page's one script holds cx-schedule's `page/task-row.js` and then cx-subagents' `page/helper-card.js`, each between its region marks; `npm run fill` writes both from `node_modules`, and `test/package.test.ts` holds them byte for byte. The card's ▶, switch and × send `cron` through `board.command`, which `comchatx.board.commands` names. The page's ids keep off the ones the module keeps for itself.
- **`comchatx.needs` names `@comchatx/cx-schedule`**, the one it cannot work without that ships a skill of its own name (`docs/parts/plugin-interface.md` §2 item 5).
- **It ships one template and one skill, `guard-instruction`, and carries no `needs` sentence of its own.** No package names this one. The sentence cx reads about another plugin lives in that plugin's skills: each says how it is installed, and what it means when none of its tools is there.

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

`test/package.test.ts` loads the package on the pinned pi (1.8.0, the box's):
- one template shown as `/featured-offer-guard`, one skill, `guard-instruction`, and two extensions, `extensions/buy-box-folder.ts` and `extensions/card-from.ts`;
- the template expanded with an ASIN and the seller's words, no placeholder left;
- the manifest's `builds` and `needs`, and the helper's field, front matter and the places its prompt names;
- a tarball holding the helper, the extension, the template, the skill, the board page, the README and the licence alone, read from `npm pack --json` as npm 11 answers it (an array) and as npm 12 does (an object by name).

`test/folder.test.ts` holds the tab's folder: the manifest's `comchatx.board.tab` is an address part of `[a-z0-9-]` alone, and the skill names the listings' files in it. It also holds the move off the folder's name before 0.3.3, `Buy Box`: on every board under cx's folder, the old folder is taken into `buy-box/` at each session start, each file linked in under its own name before it leaves, nothing written over (other bytes come in as `-2`), the old folder gone once empty, with no marker. It holds this on the pinned pi too: the old folder laid after the start, then a reload. A listing's file written under the old name after the move is taken in at the next start; where the new folder holds that name already with other bytes, it comes in as `<marketplaceId>-<ASIN>-2.json`. A check writes `<marketplaceId>-<ASIN>.json` alone, never the `-2`, and nothing removes the copy: the tab draws the listing twice, once from each file, the `-2` as it stood when it came in, until the seller or cx removes it (a card fact).

`test/card-from.test.ts` holds the cards' `from`: the skill's form names it; at a session start, on every board, each card a listing's file names under its `inbox` gets it where its head has none, a head that has one is left byte for byte, a card no listing names is not touched, a card with no head gets one, and a listing with no `inbox` yet or a card not there is passed over.

`test/skill.test.ts` holds each fact the skill states about a source against the source itself, offline:
- `test/evidence/sources.json` holds what each source says: Amazon's Sales and Traffic schema at a pinned commit with its hash (the marketplace, the widened dates, the ASIN row's required and conditional fields and the examples that show them), and the scheduler's own words for its schedule expressions and its update, `@amaster.ai/pi-task-scheduler` 0.1.45's `dist/tools.js` with its hash, each named in its `from`.
- It is not a live validation: it reads the copy of each source taken at its pin.
- A test holds that the skill restates no vendor's rate, price or field meaning.
- Its word check (no must, should, prefer) is a lint, not the facts.

`test/check.test.ts` reads a check with the skill on canned files (`test/fixtures/check/`: the board, the listings and the saved replies, before and after). A model's trial wrote them, and the cards' sentences on the Sales and Traffic share were since corrected by hand to what the report counts. It holds:
- each listing's new card at the level that listing's own words call for, naming its marketplace;
- one ASIN met in two marketplaces in the same second as two cards;
- a card saying another seller holds the Buy Box resting on a saved reply that flags that seller's offer the winner and the seller's own offer not;
- every file the check had no part in, byte for byte;
- the listings' files, keyed by marketplace and ASIN, added to;
- a second problem on one listing named after the first.

`test/helper.pi.test.ts` runs the helper on the box's pi: pi 1.8.0 in RPC mode with pi-task-scheduler 0.1.45, pi-subagents 0.90.0, cx-subagents, cx-schedule, cx-board-tasks and this package, the box's pi-subagents config, and a scripted model on loopback. It holds:
- cx's `list` naming `buy-box`;
- two guards made as the skill says, each a scheduled task whose prompt names the helper and its own listing: A every minute, B weekly by cron;
- A's own time, a minute after it is made, starting the helper with no request of cx's before it; the helper reads A's listing alone; its end gives cx one request; A's 后台任务 card names `buy-box` as its runner and the helper's card names its task;
- B by ▶ (`/cron run`): no request of cx's before the helper, which reads B's listing alone and asks cx with `contact_supervisor`, and cx answers;
- a guard as an earlier version made it, a task whose prompt is a turn of cx's, moved by `scheduler_update` of its prompt: the same id, and its run starts the helper with no request of cx's;
- the helper's own file standing at `helpers/agent-buy-box.md`, where the skill has cx write the Instructions, a rule written under its head kept through a run, and the helper's prompt naming that file.

The scripted helper reads what its task names, so the test holds that each task hands its own scope; that a real model keeps to it is the prompt's. It waits for one real timed run, and takes about two minutes. Until cx-subagents and cx-schedule are released with the hand-over, it runs with their unreleased checkouts installed in `node_modules` by `npm install --no-save`; the development dependencies follow their releases.

## Facts

- A store is one connected Amazon account. The helper knows which store a call used only where it named one in `x-cx-store`; it learns a region's stores' names from the gate's `key_required` refusal, which lists them when a region holds two or more and a call names none. A change to that refusal's words would leave the helper unable to name a store; the skill says where the words come from, and nothing else depends on them.
- A listing's file with no `store` stands on the page under the one store whose Amazon names in `stores.json` hold its marketplace; with none or two such stores it stands under no store's head until its next check writes the keyed file.
- A list or a file the board refuses is not an empty tab: the page draws only a load in which the list and every file were read, so it keeps what it drew, or draws nothing yet, and reads the tab again 3 s later, one timer at a time; a read answered whole clears it. The start (开始) is drawn only from a list that answered empty.
- Two stores selling the same ASIN in one marketplace, each with a problem written in the same second, would name one Inbox card file, and the second card would write over the first. It needs two connected accounts listing the same product and two checks finding a problem in the same second; it is not built against.

- A time that comes while the helper is on another check waits in cx-subagents' line, and runs once the checks before it have ended, in the order they came due. What waits is not kept at a reload: that guard's next time runs it. A time missed while cx's computer is off or the conversation is closed is not run later.
- Each check's end gives cx one turn. Where cx writes a line, it is drawn in the conversation; where it writes nothing, pi-subagents asks again and its two notices are drawn.
- The helper has no board to write to where `CX_PERSON_FACTS` is absent; the product always sets it.
- The stamp of `from` at a session start reads a card and writes it again whole; a seller's mark written by the Inbox between the two would be lost. It needs a card without `from` marked in the same instant as cx's session starts, and the card is drawn again from what stands; not measured.
- A problem's row (the board's card, 已处理, a day's card) opens the problem's card in place: read from the Inbox at the press, drawn in cx Helpers' view of a job by that view's classes (`.hc-all`, `.hc-back`, `.hc-whole`, `.hc-quiet`, `.hc-name`, `.hc-line`), with the way back 「← Buy Box」, which puts the keyboard on the row. It only shows the card: marking it is the Inbox's. A read the board refuses opens the view with main's 「没有成功，请重试。」 in the failed form. `test/page.dom.test.ts` holds that those classes stand in the taken-in `helper-card.js`, so a later one cannot take them away unseen.
- Any day Amazon's report has no figure for, today or one before it, is drawn by its checks, on today's line; the day its figure comes, the figure takes its place. The checks go into neither the listing's figure nor the board's card. At each load the page reads the day files of the days drawn that have no figure for some listing: usually yesterday's and today's, and for a listing whose report has no figure yet, each day file there is, at most 90, one read each for every listing.
- Amazon's Sales and Traffic report names its days by the marketplace's clock, while the page reckons 「今天」 and the checks' hours in the reader's own day; so a past day's share and that date's checks need not cover the same 24 hours.
- A check's finding goes into its UTC day's file, `checks/<YYYY-MM-DD>.json`, one for every listing under each listing's file name, by `skills/guard-instruction/add-check.mjs`, which the helper runs with Bash and which prints `done`. The holder's name of a `lost` is Amazon's, a stranger's text, so it never enters a shell: the helper writes it with the write tool into `checks/holder.txt`, and the script reads it, takes it away, and refuses `lost` without it; a `won` is named from `stores.json`. So the helper reads nothing of the checks, so what it reads at a check does not grow with the guard's age. Before 0.6.2 it read the listing's whole file each check; a ten-listing check held every file in its conversation while it read the next, and past pi's 50 KB a one-line file was shown cut, without its newest checks. The script also moves a file of before's `checks` into the day files, writing over no key a day file holds, and lets day files older than 90 days go. One file a day for all listings, not one a listing: the board lists at most 2,000 files, which 22 listings of 91 day files each would pass, and the page reads one file for today and one for a day opened, however many listings. A day file that is not JSON is moved aside, `.bad`, never written over. A listing's going to its store's name is one act, `add-check.mjs move <name>.json <word>~<name>.json`, which the helper runs once, at the check where it knows whose the listing is: the file is written under the new name with `store`, its checks of before and its keys in every day file joined to the new name's, over none, and the old file goes; a check added under the new name before the move stands and is joined. Adding a check reads no other listing's file, so two stores of one ASIN and marketplace never take each other's days. Back on 0.6.1, the page reads `checks` in the listing's file alone, so the days moved out draw no hours and today no count until 0.6.1's checks write some again; the day files stay where they are.

## Release

A `v*` tag whose name is the version publishes by npm's trusted publishing (`.github/workflows/release.yml`, copied from `comchatx/cx-schedule`). The first publish is a maintainer's, by hand, after which this workflow is set as the package's trusted publisher.
