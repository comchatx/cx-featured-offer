# Developing cx-featured-offer

What a seller reads is `README.md`, which npm and the Plugins page show. This page is for whoever works on the package.

A [pi](https://pi.dev) package for a [ComChatX](https://comchatx.com) box that carries one prompt template, `prompts/featured-offer-guard.md`: the seller's standing instruction for guarding a listing's Featured Offer: by default, fix first within what the seller allowed, then report, and hand back what cannot be fixed as a plan naming who does what, and where. It carries one skill, `guard-instruction`: where each listing's instruction is kept, where a check leaves a problem (an Inbox card with its level) and a listing's share by day (`Buy Box/<marketplaceId>-<ASIN>.json` in the seller's board, one for each listing in each marketplace), and what each source of Buy Box facts gives and costs. It carries one board page, `page/buybox.html`, drawn in the board's tab Buy Box, the folder `buy-box`, from the listings' files there; it reads only that tab's files and writes nothing; a problem's line opens its card in the Inbox, in the folder the listing's file names as `inbox`, which cx writes as the `cx-board-tasks` skill names it; the package holds no copy of that name. It carries no extension or script. How to check and how to fix are the model's, with the skills of the plugins it uses; the template holds only the seller's half: the goal, when to look, what may be changed unasked, where to report, and when to hand over (the roadmap's §15, Jack 2026-10-16).

## What it needs

- **Every plugin it uses is in the `comchatx` field's `builds`**, which the Plugins page installs with it: `@comchatx/cx-schedule`, `cx-listing-playbook`, `cx-amazon-sp-api`, and `cx-keepa` as optional.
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

`test/package.test.ts` loads the package on the pinned pi (1.1.0, the pin of `cx-listing-playbook`):
- one template shown as `/featured-offer-guard`, one skill, `guard-instruction`, and one extension, `extensions/buy-box-folder.ts`;
- the template expanded with an ASIN and the seller's words, no placeholder left;
- the manifest's `builds` and `needs`;
- a tarball holding the extension, the template, the skill, the README and the licence alone, read from `npm pack --json` as npm 11 answers it (an array) and as npm 12 does (an object by name).

`test/folder.test.ts` holds the tab's folder: the manifest's `comchatx.board.tab` is an address part of `[a-z0-9-]` alone, and the skill names the listings' files in it. It also holds the move off the folder's name before 0.3.3, `Buy Box`: on every board under cx's folder, the old folder is taken into `buy-box/` at each session start, each file linked in under its own name before it leaves, nothing written over (other bytes come in as `-2`), the old folder gone once empty, with no marker. It holds this on the pinned pi too: the old folder laid after the start, then a reload. A listing's file written under the old name after the move is taken in at the next start; where the new folder holds that name already with other bytes, it comes in as `<marketplaceId>-<ASIN>-2.json`. A check writes `<marketplaceId>-<ASIN>.json` alone, never the `-2`, and nothing removes the copy: the tab draws the listing twice, once from each file, the `-2` as it stood when it came in, until the seller or cx removes it (a card fact).

`test/skill.test.ts` holds each fact the skill states about a source against the source itself, offline:
- `test/evidence/sources.json` holds what each source says: Amazon's Sales and Traffic schema at a pinned commit with its hash (the marketplace, the widened dates, the ASIN row's required and conditional fields and the examples that show them), and the pinned `cx-schedule` and `cx-subagents` passages, each named in its `from`.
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

## Release

A `v*` tag whose name is the version publishes by npm's trusted publishing (`.github/workflows/release.yml`, copied from `comchatx/cx-schedule`). The first publish is a maintainer's, by hand, after which this workflow is set as the package's trusted publisher.
