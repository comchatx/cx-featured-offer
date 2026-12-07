# Developing cx-featured-offer

What a seller reads is `README.md`, which npm and the Plugins page show. This page is for whoever works on the package.

A [pi](https://pi.dev) package for a [ComChatX](https://comchatx.com) box that carries one prompt template, `prompts/featured-offer-guard.md`: the seller's standing instruction for guarding a listing's Featured Offer: by default, fix first within what the seller allowed, then report, and hand back what cannot be fixed as a plan naming who does what, and where. It carries one skill, `guard-instruction`: where each listing's instruction is kept, where a check leaves a problem (an Inbox card with its level) and a listing's share by day (`Buy Box/<ASIN>.json` in the seller's board), and what each source of Buy Box facts gives and costs. It carries no extension or script. How to check and how to fix are the model's, with the skills of the plugins it uses; the template holds only the seller's half: the goal, when to look, what may be changed unasked, where to report, and when to hand over (the roadmap's §15, Jack 2026-10-16).

## What it needs

- **Every plugin it uses is in the `comchatx` field's `builds`**, which the Plugins page installs with it: `@comchatx/cx-schedule`, `cx-listing-playbook`, `cx-amazon-sp-api`, and `cx-feishu` and `cx-keepa` as optional.
- **`comchatx.needs` names `@comchatx/cx-schedule`**, the one it cannot work without that ships a skill of its own name (`docs/parts/plugin-interface.md` §2 item 5). `cx-feishu` is optional (Jack, 2026-11-02): where the seller asked for Feishu and no cx-feishu skill is listed, the template has cx tell the seller in the chat.
- **It ships no skill, so it carries no `needs` sentence of its own.** No package needs a template-only package, and none names this one. The sentence cx reads lives in the skills of the plugins it uses: each of those skills says how it is installed, and what it means when none of that plugin's tools is there.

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

`test/package.test.ts` loads the package on the pinned pi (1.1.0, the pin of `cx-listing-playbook`): one template shown as `/featured-offer-guard`, no skill and no extension; the template expanded with an ASIN and the seller's words, no placeholder left; the manifest's `builds` and `needs`; the skill's sentences; and a tarball holding the template, the skill, the README and the licence alone. `test/check.test.ts` reads a check a model ran with the skill on canned files (`test/fixtures/check/`, before and after): a card of each level named as the skill says, the listings' files added to, and a second problem on one listing named after the first.

## Release

A `v*` tag whose name is the version publishes by npm's trusted publishing (`.github/workflows/release.yml`, copied from `comchatx/cx-schedule`). The first publish is a maintainer's, by hand, after which this workflow is set as the package's trusted publisher.
