/*
  The pieces of the Buy Box guard's page: `page/buybox.html` places them in the tab Buy Box, the folder `buy-box`, and a page cx makes may place
  them too. They read and never write. A listing's checks are lines of `<YYYY-MM-DD>.jsonl` and its days' shares lines of `shares/<YYYY-MM>.jsonl`, as the
  guard-instruction skill lays them down; a problem is a card in the Inbox, found by its file's name, and that card alone says its title, how
  urgent it is and whether it is done. A listing is one card: its days as a strip of equal blocks, the share of each day its shade, a
  problem met that day a band at the day's foot (red for an urgent problem still open, gold for a warning still open, the theme's settled
  purple where every problem of the day is handled), the label over a day, and a day by the hour. Its parts are status pages'
  (status.claude.com's strip and label, Better Stack's row, cells and feet) and GitHub's contribution graph's keyboard.
  Above the listings stands the board's card: three figures (the Buy Box percentage of every listing together, how many are guarded, how
  many problems are open), the strip of every listing together and the problems still open. Past one store, each store's listings stand
  under its head, folded (a store is one connected Amazon account, which a line names as `store`). Under them, 已处理: what was settled,
  by cx (its line of what it did, cx's mark) or by the seller. Every 查看其余 opens its rows in place.
*/
(() => {
  "use strict";
  const PIECE = "cx-featured-offer-guard";
  // The first to define the name has it: a page with a copy of an earlier release's code in it draws by that code alone, or by this alone.
  if (customElements.get(PIECE) !== undefined) return;
  const STYLE = `
  cx-featured-offer-guard { display: block; min-width: 0; }
  cx-featured-offer-guard:empty { display: none; }
  .bb-rows { display: flex; flex-direction: column; gap: var(--space-4); margin: 0; padding: 0; list-style: none; }
  .bb-rows + .bb-rows { margin-top: var(--space-4); }
  .bb-group { margin: var(--space-6) 0 var(--space-3); color: var(--quiet); font-size: var(--size-small); font-weight: var(--weight-strong); line-height: var(--leading-small); }
  .bb-name { margin: 0; color: var(--ink); font-size: var(--size-body); font-weight: var(--weight-strong); line-height: var(--leading-tight); overflow-wrap: anywhere; }
  .bb-where { color: var(--quiet); font-size: var(--size-small); font-weight: var(--weight-regular); line-height: var(--leading-small); }
  .bb-line { margin: 0; color: var(--quiet); font-size: var(--size-small); line-height: var(--leading-small); overflow-wrap: anywhere; }
  .bb-gone .bb-blocks { opacity: 0.4; }

  .bb-empty { display: flex; flex-direction: column; align-items: center; gap: var(--space-4); padding: var(--space-8) var(--space-6); text-align: center; }
  .bb-empty > svg { width: var(--space-7); height: var(--space-7); fill: currentColor; color: var(--quiet); }
  .bb-empty > h2 { margin: 0; font-size: var(--size-body); font-weight: var(--weight-strong); }
  /* The box the seller says what to guard in: the board's own answer box, 开始 at its right edge; on the empty page and under 添加守护. */
  .bb-ask { display: flex; flex-direction: column; align-items: stretch; gap: var(--space-3); width: 100%; max-width: 32rem; text-align: start; }
  .bb-keys { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--space-3); }
  .bb-adding { display: flex; flex-direction: column; gap: var(--space-3); }
  .bb-adding > .bb-ask { max-width: none; }
  .bb-adding:empty { display: none; }
  .bb-add { display: inline-flex; align-items: center; gap: var(--space-2); align-self: flex-start; padding: var(--space-2) var(--space-3); margin-inline-start: calc(-1 * var(--space-3)); border: none; border-radius: var(--radius); background: none; color: var(--act); font-size: var(--size-small); line-height: var(--leading-small); cursor: pointer; }
  .bb-add:hover { background: var(--float-hover); color: var(--act); }
  .bb-add > svg { width: var(--space-6); height: var(--space-6); fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  /* The Inbox's own cards on this page. One answered draws nothing, so its row takes no room. */
  .bb-asks { display: flex; flex-direction: column; gap: var(--space-4); margin: 0; padding: 0; list-style: none; }
  .bb-asks > li:has(> cx-board-tasks-card:not([data-state="waits"], [data-state="undo"])) { display: none; }
  .bb-waits:not(:has(> .bb-asks > li > [data-state="waits"], > .bb-asks > li > [data-state="undo"])) { display: none; }
  /* The page's own outline, at the size and place of what will come. It breathes only while a record says that somebody works. */
  .bb-sk { display: block; flex: none; height: 1em; max-width: 100%; border-radius: var(--radius-small); background: var(--line); }
  .bb-moving .bb-sk { animation: bb-breathe 1.6s linear infinite; animation-delay: var(--bb-at, 0ms); }
  @keyframes bb-breathe { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .bb-moving .bb-sk { animation: none; } }
  .bb-sk-figs { display: flex; flex-wrap: wrap; gap: var(--space-4) var(--space-7); }
  .bb-sk-figs > div { display: flex; flex-direction: column; gap: var(--space-1); }
  .bb-sk-figs .bb-sk:first-child { width: 3.5rem; height: calc(var(--size-title) * var(--leading-tight)); }
  .bb-sk-figs .bb-sk:last-child { width: 5rem; height: calc(var(--size-caption) * var(--leading-small) - 4px); margin-top: 2px; }
  .bb-sk-strip { width: 100%; height: var(--space-8); }
  .bb-sk-ends { display: flex; justify-content: space-between; margin: var(--space-3) var(--space-2) 0; }
  .bb-sk-ends > .bb-sk { width: 3rem; height: calc(var(--size-small) - 2px); }
  .bb-sk-top { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); min-height: var(--space-7); }
  .bb-sk-top > .bb-sk { width: 2.5rem; height: calc(var(--size-small) - 2px); }
  .bb-sk-top > .bb-sk:first-child { width: 7.5rem; height: 1em; }
  .bb-sk-top > .bb-sk.bb-sk-face { width: var(--space-8); height: var(--space-8); border-radius: 50%; }
  .bb-sk-top:has(> .bb-sk-face) { justify-content: flex-start; min-height: var(--space-8); }
  .bb-sk-face + .bb-sk { width: 6rem; }
  .bb-sk-line { height: calc(var(--size-small) - 2px); }
  .bb-sk-task > .bb-sk-line:last-child { width: 40%; }
  .bb-sk-top + .bb-sk-line { width: 2.5rem; }
  .bb-sk-line:has(+ .bb-sk-task) { width: 70%; }
  .bb-card.bb-sk-card { gap: var(--space-3); }
  .bb-sk-task { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-3) var(--space-4); border: 1px solid var(--line); border-radius: var(--radius); }
  .bb-unseen { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  .bb-card { --bb-full: var(--act); --bb-low: var(--line); display: flex; flex-direction: column; gap: 0; padding: var(--space-4) var(--space-5); border: 1px solid var(--line); border-radius: var(--radius); background: var(--raised); }
  .bb-top { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-3); min-width: 0; min-height: var(--space-7); }
  .bs-name { flex: 1; min-width: 0; display: flex; align-items: flex-start; gap: var(--space-2); padding-top: calc((var(--space-7) - 1lh) / 2); font-size: var(--size-body); line-height: var(--leading-small); }
  .bs-name > .bs-icon { margin-top: calc((1lh - 18px) / 2); }
  .bb-card .bb-name { line-height: var(--leading-small); }
  .bb-card > .bb-line { margin-top: var(--space-2); }
  .bb-days { margin-top: var(--space-3); }
  .bb-title { min-width: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--space-3); }
  .bb-end { flex: none; display: inline-flex; align-items: center; gap: var(--space-3); min-height: var(--space-7); }
  .bb-at { flex: none; display: inline-flex; align-items: center; gap: var(--space-1); color: var(--ink); font-size: var(--size-small); line-height: var(--leading-small); font-variant-numeric: tabular-nums; }
  .bb-at:empty { display: none; }
  .bb-pct { flex: none; color: var(--ink); font-size: var(--size-small); line-height: var(--leading-small); text-align: end; font-variant-numeric: tabular-nums; }
  .bb-icon { flex: none; display: inline-flex; align-items: center; justify-content: center; width: var(--space-7); height: var(--space-7); padding: 0; border: none; border-radius: var(--radius-small); background: none; color: var(--quiet); }
  .bb-icon > svg { width: var(--space-6); height: var(--space-6); fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .bb-track { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--space-5); }
  .bb-blocks { --n: 30; display: flex; column-gap: 1px; height: var(--space-8); margin: 0; padding: 0; list-style: none; }
  .bb-src { display: flex; flex-direction: column; gap: var(--space-2); }
  .bb-src .bb-blocks { height: var(--space-6); }
  .bb-src-head { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: var(--space-3); margin: 0; font-size: var(--size-small); line-height: var(--leading-small); font-variant-numeric: tabular-nums; }
  .bb-src-head > span:not(:last-child)::after { content: "·"; margin-inline-start: var(--space-3); color: var(--quiet); font-weight: normal; }
  .bb-src-head > :first-child { font-weight: var(--weight-strong); }
  .bb-src-head > .bb-src-when, .bb-quiet { color: var(--quiet); }
  .bb-src-all { display: flex; flex-direction: column; gap: var(--space-5); }
  .bb-src-day { display: grid; gap: var(--space-1); margin: 0; padding: var(--space-4); list-style: none; font-variant-numeric: tabular-nums; }
  .bb-quiet { margin: 0; font-size: var(--size-small); line-height: var(--leading-small); }
  .bb-quiet + button { margin-top: var(--space-3); }
  .bb-add.bb-more-src { gap: var(--space-1); padding: var(--space-1) var(--space-2); margin-inline-start: calc(-1 * var(--space-2)); color: var(--quiet); }
  .bb-more-src > svg { width: var(--space-5); height: var(--space-5); stroke-width: 1.7; }
  .bb-blocks > li { flex: 1 1 0; min-width: 0; display: flex; }
  .bb-blocks > li:first-child > .bb-block { border-radius: var(--radius-small) 0 0 var(--radius-small); }
  .bb-blocks > li:last-child > .bb-block { border-radius: 0 var(--radius-small) var(--radius-small) 0; }
  .bb-block { position: relative; flex: 1; min-width: 0; height: 100%; padding: 0; border: none; border-radius: 0; background: var(--bb-full); cursor: pointer; overflow: hidden; }
  .bb-block[data-v="part"] { background: color-mix(in oklab, var(--bb-full) calc(var(--t) * 100%), var(--bb-low)); }
  .bb-block[data-v="none"] { background: repeating-linear-gradient(-45deg, var(--line) 0 1px, transparent 1px 4px), var(--raised); box-shadow: inset 0 0 0 1px var(--line); }
  /* A problem is a band at its day's foot, a hairline of the card's ground over it: red at half the block for an urgent problem still
     open, gold at a quarter for a warning still open, purple at a quarter where every problem of the day is handled. */
  .bb-block[data-p]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 25%; box-sizing: border-box; border-top: 1px solid var(--raised); background: var(--bb-foot); }
  .bb-block[data-p="now"]::after { height: 50%; }
  :is(.bb-block, .bb-foot)[data-p="now"] { --bb-foot: var(--bad); }
  :is(.bb-block, .bb-foot)[data-p="warn"] { --bb-foot: var(--warn); }
  :is(.bb-block, .bb-foot)[data-p="done"] { --bb-foot: var(--settled); }
  /* Over the kit's own press under the pointer ('button:hover'), which would take the block's colour away. */
  .bb-card .bb-block:hover:not(:disabled) { background: var(--bb-full); }
  .bb-card .bb-block:where([data-v="part"]):hover:not(:disabled) { background: color-mix(in oklab, var(--bb-full) calc(var(--t) * 100%), var(--bb-low)); }
  .bb-card .bb-block:where([data-v="none"]):hover:not(:disabled) { background: repeating-linear-gradient(-45deg, var(--line) 0 1px, transparent 1px 4px), var(--raised); }
  .bb-card .bb-block:is(:focus-visible, [data-open]):not(:disabled) { background: var(--ink); box-shadow: none; }
  .bb-card .bb-block:is(:focus-visible, [data-open])::after { display: none; }
  .bb-foot { --bb-foot-h: var(--space-4); flex: none; display: inline-block; width: var(--space-4); height: var(--bb-foot-h); background: var(--bb-foot); }
  .bb-foot[data-p="now"] { --bb-foot-h: var(--space-6); }
  .bb-span { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); color: var(--quiet); margin: 0 var(--space-2); font-size: var(--size-small); line-height: var(--leading-glyph); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .bb-card :is(.bb-icon, .bb-tip-link):hover:not(:disabled) { background: var(--float-hover); color: inherit; }
  /* The label over a block, as the kit draws its own ('.cx-tip'), but one a pointer can go into: its links are pressed in it. */
  .bb-tip2 { position: fixed; z-index: 5; left: 0; top: 0; max-width: min(20rem, calc(100vw - 8px)); padding: var(--space-3) var(--space-4); border: 1px solid var(--float-edge); border-radius: var(--radius); background: var(--raised); color: var(--ink); font-size: var(--size-small); line-height: var(--leading-small); box-shadow: var(--float-shadow); }
  .bb-tip2[hidden] { display: none; }
  .bb-tip-head { margin: 0; font-variant-numeric: tabular-nums; }
  .bb-tip2[data-form="bs"] { width: min(25rem, calc(100vw - 2 * var(--space-4))); max-width: none; padding: var(--space-3); }
  .bs-tip-date { padding: var(--space-2); color: var(--quiet); font-size: var(--size-caption); line-height: var(--leading-glyph); }
  .bs-tip-rule { height: 0; margin: var(--space-3) calc(-1 * var(--space-3)); border: none; border-top: 1px solid color-mix(in oklab, var(--line) 50%, transparent); }
  .bb-tip-list.bs-tip-list { gap: 0; margin: 0; }
  .bb-tip-link.bs-tip-row { justify-content: space-between; align-items: flex-start; gap: var(--space-4); width: 100%; margin: 0; padding: var(--space-4); border-radius: var(--radius); }
  .bs-tip-left { min-width: 0; display: flex; align-items: flex-start; gap: var(--space-2); }
  .bs-tip-left > .bs-icon, .bs-tip-state > .bs-icon { margin-top: calc((1lh - 18px) / 2); }
  .bs-tip-name { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere; }
  .bs-tip-end { flex: none; color: var(--quiet); font-size: var(--size-caption); line-height: calc(var(--size-small) * var(--leading-small)); white-space: nowrap; }
  /* The board's own strip's day card says the date and the figure alone: as wide as its line. */
  .bb-total > .bb-tip2[data-form="bs"] { width: auto; white-space: nowrap; }
  .bs-tip-state { display: flex; align-items: flex-start; gap: var(--space-2); margin: 0; padding: var(--space-4); color: var(--ink); }
  .bb-tip-list { display: flex; flex-direction: column; gap: var(--space-1); margin: var(--space-2) 0 0; padding: 0; list-style: none; }
  .bb-tip-link { display: flex; align-items: baseline; gap: var(--space-2); margin: 0 calc(-1 * var(--space-2)); padding: var(--space-1) var(--space-2); border: none; border-radius: var(--radius-small); background: none; color: var(--act); font-size: var(--size-small); line-height: var(--leading-small); text-align: start; cursor: pointer; }

  /* The board's own card, as the sheet's (guard.js '.gd-sum'): the kit's count, the strip of every listing together under it, then the
     problems still open. */
  .bb-total .bb-track { flex: none; }
  .bb-card.bb-total { padding: 0; border: none; border-radius: 0; background: none; }
  /* The sheet's state mark (card.js 'discOf'): a disc, a tick where the Buy Box is held and nothing is open or the problem is handled, a sign where one is open. */
  .bs-icon { flex: none; display: block; }
  .bs-icon[data-k="ok"] { color: var(--act); }
  .bs-icon[data-k="now"] { color: var(--bad); }
  .bs-icon[data-k="warn"] { color: var(--warn); }
  .bs-icon[data-k="done"] { color: var(--settled); }
  .bs-icon .bs-glyph { stroke: var(--raised); }
  .bs-icon .bs-dot { fill: var(--raised); }
  /* A problem's row, open or handled, on the board's card and under 已处理 alike (the sheet's '.gd-ask'): its mark, its name, cx's line
     where cx settled it, where it is and when it was handled, and the row's arrow at its right edge. */
  .bb-lines { display: flex; flex-direction: column; margin: var(--space-3) 0 0; padding: 0; list-style: none; }
  .bb-prob { display: flex; align-items: flex-start; gap: var(--space-2); width: calc(100% + 2 * var(--space-3)); margin: 0 calc(-1 * var(--space-3)); padding: var(--space-2) var(--space-3); border: none; border-radius: var(--radius); background: none; color: var(--act); font-size: var(--size-small); font-weight: var(--weight-regular); line-height: var(--leading-small); text-align: start; cursor: pointer; }
  .bb-prob:hover:not(:disabled) { background: var(--float-hover); color: var(--act); }
  .bb-prob > .bs-icon { margin-top: calc((1lh - 18px) / 2); }
  /* A problem opened in place: its mark beside how it stands, as a row of 已处理 sets them. */
  .hc-whole > .hc-line:has(> .bs-icon) { display: flex; align-items: center; gap: var(--space-2); }
  .bb-line-words { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .bb-line-words > span { overflow-wrap: anywhere; }
  .bb-prob > svg.icon { flex: none; width: var(--space-6); height: var(--space-6); margin-top: calc((1lh - var(--space-6)) / 2); fill: none; stroke: var(--quiet); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .bb-prob.bb-more { color: var(--quiet); }
  .bb-prob.bb-more:hover:not(:disabled) { color: var(--ink); }
  .bb-did { color: var(--ink); font-size: var(--size-caption); line-height: var(--leading-small); }
  .bb-under { color: var(--quiet); font-size: var(--size-caption); line-height: var(--leading-small); }
  .bb-when { white-space: nowrap; }
  .bb-who { display: inline-block; height: var(--size-small); aspect-ratio: 113 / 77; margin-inline-end: var(--space-2); vertical-align: -0.15em; }
  .bb-who > svg { display: block; width: 100%; height: 100%; }
  .bb-done { display: flex; flex-direction: column; gap: var(--space-4); }
  .bb-done > * { margin: 0; }
  .bb-done > .entry { padding: var(--space-3) var(--space-5); }
  .bb-done > .entry > .bb-lines { margin: 0; }
  /* A store's head, as the sheet's ('.gd-fold'): the Inbox's folded week, its name after its state mark, its percentage at the end. */
  .bb-stores { display: flex; flex-direction: column; gap: var(--space-2); }
  .bb-fold-head { margin: 0; font: inherit; }
  .bb-fold { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); width: 100%; padding: var(--space-3) calc(var(--space-5) + 1px); border: none; border-radius: var(--radius); background: none; color: var(--ink); font-size: var(--size-body); font-weight: var(--weight-strong); line-height: var(--leading-small); text-align: start; cursor: pointer; }
  .bb-fold:hover:not(:disabled) { background: var(--float-hover); }
  .bb-fold-name { min-width: 0; display: flex; align-items: flex-start; gap: var(--space-2); overflow-wrap: anywhere; }
  .bb-fold-name > .bs-icon { margin-top: calc((1lh - 18px) / 2); }
  .bb-fold-pct { flex: none; color: var(--quiet); font-size: var(--size-small); font-weight: var(--weight-regular); font-variant-numeric: tabular-nums; }
  .bb-store > .bb-rows { margin: var(--space-2) 0 var(--space-4); }
  .bb-store > .bb-rows[hidden] { display: none; }
  :is(cx-featured-offer-guard, .kit-page) :is(.bb-prob, .bb-fold, .bb-key):focus-visible { outline: 2px solid var(--act); outline-offset: 2px; }
  .bb-key { flex: none; margin-inline-end: calc(var(--space-2) * -1); }
  /* The listings as one block of the page, spaced as the page spaces its own. */
  .bb-list { display: flex; flex-direction: column; gap: var(--space-5); }
  .bb-list > * { margin: 0; }
  /* The helper's card, cx Helpers' own, in the place the sheet gives it: under the board's card; from 63rem a column of 24rem at the
     right, beside the board's card, the listings and 已处理 at the left (the sheet's guard.js and buybox.html). */
  .bb-helper { min-width: 0; display: flex; flex-direction: column; gap: var(--space-4); }
`;
  const { h, icon } = Kit;
  const board = window.cxBoard;
  const zh = () => Kit.lang === "zh";
  const w = (en, cn) => (zh() ? cn : en);

  // The words: the copy seat's cut of the designer's page words, each Claude's line or the product's for the same place, by its key.
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const md = (date) => w(`${MONTHS[date.getMonth()]} ${date.getDate()}`, `${date.getMonth() + 1} 月 ${date.getDate()} 日`);
  const two = (n) => String(n).padStart(2, "0");
  const W = {
    gone: () => w("No longer in your store", "已不在店铺中"),                         // Claude QN5gjDP6q3
    firstTitle: () => w("No guarded listings yet", "还没有守护中的 listing"),       // signed, 12-02
    start: () => w("Start", "开始"),                                                  // Claude mOFG3Ky7NA
    add: () => w("Add guard", "添加守护"),                                            // copy, 2565 (12-24)
    connect: () => w("Connect my store", "连接店铺"),                                 // copy, 2565 (12-24)
    handed: () => w("Sent to cx", "已交给 cx"),                                       // main board.handed, heard only
    working: () => w("cx is working", "cx 正在工作"),                                 // main cx.working, heard only
    never: (n, other) => w(`Not held on any of the ${n} days on record${other ? ". Another seller holds it now." : ""}`, `有记录的 ${n} 天都未持有${other ? "，目前由其他卖家持有" : ""}`),   // copy, 2565 (12-24)
    example: (words) => w(`For example: ${words}`, `例如：${words}`),                 // Claude 0A8AOh+hu8
    ago: (n) => w(`${n} days ago`, `${n} 天前`),                                      // Claude QE2U/vCRbC
    today: () => w("Today", "今天"),                                                  // main sw.today
    back: () => w("Back", "返回"),                                                    // main menu.back
    notDone: () => w("That did not go through. Try again.", "没有成功，请重试。"),    // main pl.toastNotDone, as the 后台任务 row says it
    noData: () => w("No data", "暂无数据"),                                           // Claude UG5qoSmoqf
    checks: (n) => w(` (${n} ${n === 1 ? "check" : "checks"})`, `（${n} 次检查）`),    // copy seat, 12-23
    mine: () => w("Another offer of yours", "你的另一个报价"),
    open: () => w("to do", "待处理"),                                                 // cx-board-tasks, heard only
    how: (how) => (how === "answered" ? w("Answered", "已回答") : how === "read" ? w("Done", "已完成") : undefined),   // cx-board-tasks W.how
    dismissed: () => w("Dismissed", "已忽略"),                                        // cx-board-tasks W.how.dismissed
    at: (how, when) => w(`${how} · ${when}`, `${when} ${how}`),                       // cx-board-tasks W.at
    more: (n) => w(`View ${n} more`, `查看其余 ${n} 项`),                             // Claude Bl9rY5tDcQ
    less: () => w("Show less", "收起"),                                               // main strings.ts, and cx-board-tasks W.less
    share: () => w("Buy Box percentage", "Buy Box 百分比"),                            // the sheet's figure (brief 2108 item 2)
    guarded: () => w("Guarded listings", "守护中的 listing"),                          // the sheet's figure (brief 2108 item 2)
    todo: () => w("To do", "待处理"),                                                 // the sheet's figure (brief 2108 item 2)
    all: () => w("All guarded listings", "全部守护中的 listing"),                      // heard only: the strip of every listing
    done: () => w("Done", "已处理"),                                                  // cx-board-tasks W.history
    noneDone: () => w("Nothing done yet", "暂无已处理"),                               // cx-board-tasks noneDone (brief 2108 item 4)
    quote: () => w("Quote", "引用"),                                                  // main quote.quote
    named: (words, name) => w(`${words} “${name}”`, `${words}“${name}”`),             // main quote.card
    helpers: () => w("Helpers", "帮手"),                                              // main's tab name, heard only
    stores: () => w("Stores", "店铺"),                                                // the sheet's, heard only
    level: (n) => (n === 3 ? w("Very urgent", "特急") : n === 2 ? w("Urgent", "加急") : w("Routine", "常规")), // cx-board-tasks levelWords, heard only
    ok: () => w("Operational", "正常"),                                               // the sheet's card, heard only

    // What another source found: who by its own name for them, since when, and when it last looked (copy, 2535 and 2565).
    since: ({ name, state }, when) => { const gap = /日$/.test(when) ? "" : " "; return state === undefined ? w(`${name} since ${when}`, `${name} ${when}${gap}起`) : w(`${state} since ${when}`, `${when}${gap}起${state}`); },
    nobody: () => w("No holder", "无人持有"), notHeld: () => w("Not held by you", "你未持有"), yours: () => w("Held by you", "由你持有"), whoKnows: () => w("Holder unknown", "持有情况未知"),
    looked: (when) => w(`Updated ${when}`, `更新于 ${when}`),
    sources: (n) => w(`${n} more data ${n === 1 ? "source" : "sources"}`, `另有 ${n} 个数据源`),
    storeWould: () => w("Connect your store to see Amazon's daily Buy Box percentage and let cx reprice as you ask.", "连接店铺后，可以看到亚马逊每天的 Buy Box 百分比，cx 也能按你的要求改价。"),
    strange: (id) => w(`Unknown marketplace · ${id}`, `未知站点 · ${id}`),
    days: (name, n, mean) => (mean === undefined ? w(`${name}: Buy Box percentage, last ${n} days, no data`, `${name}：最近 ${n} 天的 Buy Box 百分比，暂无数据`)
      : w(`${name}: Buy Box percentage, last ${n} days, ${mean}% on average`, `${name}：最近 ${n} 天的 Buy Box 百分比，平均 ${mean}%`)),
  };
  // What 开始 sends where nothing is typed (signed 12-08), and the example the box shows until something is (2565).
  const SAY = {
    start: () => w("Guard my Buy Box. ", "守住我的 Buy Box。"),
    rule: () => w("Guard my 3 best sellers in the US, and don't change prices by more than 10%", "守住美国站卖得最好的三个，改价不超过 10%"),
  };
  // The marketplaces' names, as main names a store's (guide.q1); any other is drawn as not known, with its identifier as the file has it.
  // Every marketplace on Amazon's list of Marketplace IDs, its country's code beside it, in the order the page draws them: the US and its
  // neighbours, then Europe, the Middle East, India and Africa, then the Far East. Amazon writes the UK's code as UK, the browser's is GB.
  const MARKETS = [["ATVPDKIKX0DER", "US"], ["A2EUQ1WTGCTBG2", "CA"], ["A1AM78C64UM0Y8", "MX"], ["A2Q3Y263D00KWC", "BR"],
    ["A28R8C7NBKEWEA", "IE"], ["A1RKKUPIHCS9HS", "ES"], ["A1F83G8C2ARO7P", "GB"], ["A13V1IB3VIYZZH", "FR"], ["AMEN7PMS3EDWL", "BE"], ["A1805IZSGTT6HS", "NL"],
    ["A1PA6795UKMFR9", "DE"], ["APJ6JRA9NG5V4", "IT"], ["A2NODRKZP88ZB9", "SE"], ["AE08WJ6YKNBMC", "ZA"], ["A1C3SOZRARQ6R3", "PL"], ["ARBP9OOSHTCHU", "EG"],
    ["A33AVAJ2PDY3EV", "TR"], ["A17E79C6D8DWNP", "SA"], ["A2VIGQ35RCS4UG", "AE"], ["A21TJRUUN4KGV", "IN"], ["A19VAU5U5O7RUS", "SG"], ["A39IBJ37TRP1C6", "AU"],
    ["A1VC38T7YXB528", "JP"]];
  // Amazon's own seller ids, as its sites' seller filter and seller profiles name them, read on 28 December 2026: the US and Canada, Mexico and Brazil, Germany, Italy, Spain, the Netherlands,
  // Sweden, Belgium and Ireland, Turkey, Saudi Arabia, Japan, the UK and France. The US one is the id of its marketplace too. Another's id is drawn as the line has it.
  const RETAIL = new Set(["ATVPDKIKX0DER", "A3DWYIK6Y9EEQB", "AVDBXBAVVSXLQ", "A1ZZFT5FULY4LN", "A3JWKAKR8XB7XF", "A11IL2PNWYJU7H", "A1AT7YVPFBWXBL", "A17D2BRD4YMT0X",
    "ANU9KP01APNAG", "A3Q3FYJVX702M2", "A2QHQAREJ10JUZ", "A1UNQM1SR2CHM", "A2XPWB6MYN7ZDK", "AN1VRQENFRJN5", "A3P5ROKL5A1OLE", "A1X6FK5RDHNB96"]);
  const holderName = (by) => (RETAIL.has(by) ? w("Amazon", "亚马逊自营") : by);
  // The country's name is the browser's in the reader's language; in Chinese, two a seller says shorter.
  const SHORT = { AE: "阿联酋", SA: "沙特" };
  const countryName = (code) => { try { return new Intl.DisplayNames([zh() ? "zh" : "en"], { type: "region" }).of(code); } catch { return undefined; } };
  const marketName = (id) => {
    const code = MARKETS.find(([key]) => key === id)?.[1];
    const name = code === undefined ? undefined : (zh() ? SHORT[code] : undefined) ?? countryName(code);
    return code === undefined ? W.strange(id) : name === undefined || name === code ? id : w(name, `${name}站`);
  };
  const CART = ["M2.6 4.2h2.1l2.6 11.2h11.6", "M5.3 6.6h16.2l-1.9 6.9H6.9z", "M7.3 19.3a1.9 1.9 0 1 1 3.8 0a1.9 1.9 0 1 1 -3.8 0zM15.7 19.3a1.9 1.9 0 1 1 3.8 0a1.9 1.9 0 1 1 -3.8 0z"];
  const ON = "M9.5 6l6 6l-6 6", BACK = "M14.5 6l-6 6l6 6";
  const QUOTE = ["M10 6.5C7 7.5 5 9.8 5 13v4.5h5V13H7.2", "M19 6.5c-3 1-5 3.3-5 6.5v4.5h5V13h-2.8"];

  // ---- The files ----
  const keyOf = (date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
  /** A card's time from its name, `YYYYMMDD-HHMMSS` in UTC. */
  const timeOf = (name) => { const m = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/.exec(name); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])) : undefined; };
  const DONE = new Set(["read", "answered", "dismissed"]);
  const text = (value) => (typeof value === "string" && value.trim() !== "" ? value.replace(/\s+/g, " ").trim() : undefined);
  /** The Inbox's tab, as cx-board-tasks declares it, and whether this page may read it: not where the Inbox is off. */
  const INBOX = "inbox";
  const inboxOn = () => board.context?.reaches?.includes(INBOX) === true;
  /** A problem's card by its file's name, as the skill has it named: when it was written, and its listing's marketplace and ASIN. */
  const CARD = /(?:^|\/)\d{8}-\d{6}-buybox-([a-z0-9]{9,14})-([a-z0-9]{10})\.md$/i;
  /** The problems' cards the Inbox's last list named, by file, each with its `modified`; none while that list is not read. The list holds the board's newest 2,000 files. */
  let inbox;
  /** Each of those cards as last read, by file: the `modified` it was read at, and its head. */
  const cards = new Map();
  /** A card's front matter by key, each value as the Inbox reads it, and its first heading as `heading`. */
  function headOf(raw) {
    const found = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw);
    const head = { heading: /^[ \t]*#{1,6}[ \t]+(.+?)[ \t#]*$/m.exec(raw.slice(found?.[0].length ?? 0))?.[1] };
    for (const [, key, given] of (found?.[1] ?? "").matchAll(/^([A-Za-z][\w-]*):[ \t]*(.*?)[ \t]*\r?$/gm)) {
      try { head[key] = given.startsWith('"') ? JSON.parse(given) : /^'.*'$/.test(given) ? given.slice(1, -1).replace(/''/g, "'") : given; } catch { head[key] = given; }
    }
    return head;
  }
  /** A problem as its Inbox card says it: the title, how urgent (`urgency`, 1 to 3), whether it is done, and `did`, what cx did to settle it. */
  function problemOf(file, head, before) {
    const at = timeOf(file.split("/").at(-1)), urgency = ["2", "3"].includes(head.level) ? Number(head.level) : 1;
    const done = DONE.has(head.done) ? head.done : undefined;
    const doneAt = done === undefined ? undefined : Date.parse(head.doneAt ?? "");
    const did = done === undefined ? undefined : text(head.did) ?? before?.did;
    return { file, at, hour: at.getHours(), urgency, level: urgency === 3 ? "now" : "warn", title: text(head.title) ?? text(head.heading) ?? file.replace(/\.md$/i, ""), done,
      doneAt: Number.isFinite(doneAt) ? new Date(doneAt) : undefined, byCx: did !== undefined || (done !== undefined && before?.byCx === true), did };
  }
  /** A listing's problems, weighed against what its checks found. A card that only says that the Buy Box came back is no problem, and is left to the Inbox: the check it was written at found it held, the one before that lost, and the last one finds it held
   * still. It has to be certain which check that is, or the card stays: no other within ten minutes before the card, nor within two after. The newest card, where cx closed it and none is open, stands open (`again`) while the last answered check, made then
   * or later, found the Buy Box lost; one that only came before the closing says nothing of what cx changed since. What the seller closed stays closed. */
  function weighed(problems, checks) {
    const answered = checks.filter((one) => one.won !== undefined), last = answered.at(-1);
    const told = checks.filter((one) => one.won !== undefined || one.failed), sec = (one) => Math.floor(+one.at / 1000) * 1000;
    const news = (one) => { const n = told.findLastIndex((check) => sec(check) <= +one.at), was = told[n - 1]; return one.done === undefined && told.at(-1)?.won === true && told[n]?.won === true && was?.won === false && one.at - was.at > 600_000 && !(sec(told[n + 1] ?? { at: Infinity }) <= +one.at + 120_000); };
    const left = problems.filter((one) => !news(one)), newest = [...left].sort((a, b) => a.at - b.at).at(-1);
    const again = newest?.done === "read" && newest.byCx && last?.won === false && last.at >= newest.doneAt && left.every((one) => one.done !== undefined);
    return again ? left.map((one) => (one === newest ? { ...one, done: undefined, doneAt: undefined, did: undefined, byCx: false, again } : one)) : left;
  }
  /** Whether the latest of these checks got no answer: what stands now is not known then, whatever one before it found. */
  const unanswered = (checks) => checks.at(-1)?.failed === true;
  /** Whether a listing may be said to be in order: every card read, none open, in the store still, its latest check answered and the Buy Box held at it, and each problem with no card here from before that check. A day not read since that check may hold a later one. */
  const inOrder = (L) => { if (G.off) return false; const last = L.checks.findLast((one) => one.won !== undefined); return !L.unread && !L.gone && !unanswered(L.checks) && last?.won === true && L.unsaid.every((at) => last.at > at) && openOf(L).length === 0 && ![...dayFiles].some(([date, files]) => date >= last.at.toISOString().slice(0, 10) && files.some((file) => !kept.has(file))); };
  const isShare = (share) => typeof share === "number" && share >= 0 && share <= 100;
  /** The facts of a file by listing: a line a fact, a check's finding or a day's share. A line that is not one, as a check cut off leaves, is passed over. */
  function factsOf(raw) {
    const found = new Map();
    for (const line of raw.split("\n")) {
      let one;
      try { one = JSON.parse(line); } catch { continue; }
      if (one === null || typeof one !== "object" || typeof one.marketplace !== "string" || typeof one.asin !== "string") continue;
      const store = text(one.store) ?? text(one.storeName), name = `${store === undefined ? "" : `${store}~`}${one.marketplace}-${one.asin}`;
      if (!found.has(name)) found.set(name, { asin: one.asin, market: one.marketplace, store, shares: [], checks: [], found: [] });
      const L = found.get(name), at = Date.parse(one.at);
      L.sku = text(one.sku) ?? L.sku;
      L.storeName = text(one.storeName) ?? L.storeName;
      // Another source's finding, under its name: never a check. With no `since` it speaks of the moment that source looked, and with no `looked` of no day.
      const source = text(one.source), looked = Date.parse(one.looked), since = Date.parse(one.since);
      if (source !== undefined) L.found.push({ source, at: new Date(at), looked, since, from: since <= looked ? since : looked, won: one.won, by: one.by === null ? null : text(one.by), failed: one.failed !== undefined });
      else if (typeof one.day === "string" && one.share !== undefined) { if (isShare(one.share)) L.shares.push([one.day, one.share]); }
      else if (Number.isFinite(at)) L.checks.push({ at: new Date(at), won: typeof one.won === "boolean" ? one.won : undefined, by: text(one.by), gone: one.gone === true, failed: one.failed !== undefined && typeof one.won !== "boolean" });
    }
    return found;
  }
  // ---- 0.9.0's files, read where they stand and never written: the days before the update, and what cx did about a problem settled then.
  // This piece, down to its end mark, and what asks `isOlder`, `placed` or `before`, goes in the first release 90 days after no computer
  // runs a version before 0.10.0. A marketplace's file is `<marketplaceId>.json`, or `<store>~<marketplaceId>.json`; before 0.7.1 a
  // listing had one of its own, `-<ASIN>` after that, with its checks in it. `checks/<YYYY-MM-DD>.json` is a UTC day's checks of every
  // listing, and `stores.json` Amazon's names for each store.
  const OLDER = /^(?:([^~/]+)~)?(A[A-Z0-9]{8,13})(?:-([A-Z0-9]{10}))?(?:\.json)?$/, OLDER_DAY = /^checks\/(\d{4}-\d{2}-\d{2})\.json$/, OLDER_STORES = "stores.json";
  const isOlder = (file) => file.endsWith(".json") && (OLDER.test(file) || OLDER_DAY.test(file) || file === OLDER_STORES);
  const objectOf = (value) => (value !== null && typeof value === "object" && !Array.isArray(value) ? value : {});
  let olderStores = {};
  /** A check's time from its key: to the second, or, in the oldest files, its hour alone. */
  const checkOf = (key) => { const at = Date.parse(/^\d{4}-\d{2}-\d{2}T\d{2}$/.test(key) ? `${key}:00:00Z` : key); return Number.isFinite(at) ? new Date(at) : undefined; };
  /** An older file as the facts new lines give; one that is no JSON holds none. A day's checks do not say whether a listing is gone. `names`: its problems' cards. */
  function olderOf(file, raw) {
    let held = {};
    try { held = objectOf(JSON.parse(raw)); } catch { /* it holds none */ }
    if (file === OLDER_STORES) { olderStores = held; return new Map(); }
    const checksIn = (all) => Object.entries(objectOf(all)).map(([key, one]) => ({ at: checkOf(key), won: typeof one?.won === "boolean" ? one.won : undefined, by: text(one?.by) })).filter((one) => one.at !== undefined);
    const facts = (name, one) => {
      const [, store, market, asin] = OLDER.exec(name) ?? [];
      if (asin === undefined || one === null || typeof one !== "object") return [];
      const did = Object.entries(objectOf(one.cards)).map(([card, was]) => [card, { did: text(was?.did), byCx: was?.by === "cx" }]);
      return [[name, { asin, market, store, sku: text(one.sku), gone: one.checksAlone ? undefined : one.gone === true, did, names: (Array.isArray(one.problems) ? one.problems : []).filter((card) => typeof card === "string" && timeOf(card) !== undefined), checks: checksIn(one.checks), shares: Object.entries(objectOf(one.shares)).filter(([, share]) => isShare(share)) }]];
    };
    const base = file.slice(0, -5);
    if (OLDER_DAY.test(file)) return new Map(Object.entries(held).flatMap(([name, checks]) => facts(name, { checks, checksAlone: true })));
    return new Map(OLDER.exec(file)[3] !== undefined ? facts(base, held) : Object.entries(objectOf(held.listings)).flatMap(([asin, one]) => facts(`${base}-${asin}`, one)));
  }
  /**
   * The older files' facts, each under the name its listing has now: the store its file names, else the one store Amazon's names put in its
   * marketplace; and where a new line has that listing under a store of the same Amazon name, that line's.
   */
  function placed(older, now) {
    const nameIn = (store, market) => text(olderStores[store]?.names?.[market]), key = (one) => `${one.storeName} ${one.market}-${one.asin}`;
    const holds = new Map([...new Set(older.map((one) => one.market))].map((market) => [market, Object.keys(olderStores).filter((store) => nameIn(store, market) !== undefined)]));
    const same = new Map(now.filter(([, one]) => one.storeName !== undefined).map(([name, one]) => [key(one), name]));
    return older.map((one) => {
      const store = one.store ?? (holds.get(one.market).length === 1 ? holds.get(one.market)[0] : undefined), fact = { ...one, store, storeName: store === undefined ? undefined : nameIn(store, one.market) };
      return [same.get(key(fact)) ?? `${store === undefined ? "" : `${store}~`}${one.market}-${one.asin}`, fact];
    });
  }
  // ---- the end of 0.9.0's files ----
  /** A file's facts, by listing. */
  const read = (file, raw) => (isOlder(file) ? olderOf(file, raw) : factsOf(raw));
  /** A UTC day's checks, and a month's shares. */
  const DAY = /^(\d{4}-\d{2}-\d{2})\.jsonl$/, MONTH = /^shares\/(\d{4}-\d{2})\.jsonl$/;
  /** The UTC dates a local day touches: the one of its start and the one of its end. */
  const utcDates = (d) => { const start = new Date(d); start.setHours(0, 0, 0, 0); const end = new Date(start); end.setDate(end.getDate() + 1); end.setTime(end.getTime() - 1); return [...new Set([start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)])]; };
  /** The 90 days drawn, the last today, each at noon. */
  const daysNow = () => Array.from({ length: 90 }, (_, n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (89 - n)); return d; });
  /** The files of each UTC day the last list named, by date; and those an opened day has asked for since. */
  let dayFiles = new Map();
  const dayAsked = new Set();
  /**
   * `listings`: each with a line of its own; `others`: listings a card alone names, as before the first check after an update, whose
   * problems are drawn and no strip. `whole`: every file the strips need is read, until when the board's card's figures stand at —; `said`:
   * every problem's card is. `waits`: the listings with a problem open when the cards were last all read.
   */
  const S = { listings: [], others: [], loaded: false, whole: false, said: false, waits: new Set() };
  // The board answers a page's asks out at once up to a bound (the proxy's 32) and refuses past it, so this page keeps few out.
  const MOST = 16;
  let out = 0;
  const waiting = [];
  async function ask(go) {
    if (out >= MOST) await new Promise((done) => waiting.push(done));
    out += 1;
    try { return await go(); } finally { out -= 1; waiting.shift()?.(); }
  }
  /**
   * Each file as last read, under its name, with the `modified` the list gave it then. A load reads a file again only where the list's
   * `modified` is not the one it was read at; 「重新加载」 reads them all. A file the board refused keeps what it last read, or is not
   * there yet, and is read at the next load.
   */
  const kept = new Map();
  /** The `modified` of each file the last list named. */
  let listed = new Map();
  /** A file read and kept; refused, the promise is refused and what was kept stands. */
  const keepFile = (file) => ask(() => board.read(elsewhere() ? { tab: HERE, file } : file)).then((raw) => { kept.set(file, { modified: listed.get(file), value: read(file, raw) }); behind = true; });
  /** Whether something was read since the listings were last assembled. */
  let behind = false;
  /** A listing as all that is read by now has it: what a card says of a day is asked here as it says it. One no longer there is in order nowhere. */
  const nowOf = (L) => { if (behind) assemble(); return S.listings.find((one) => one.file === L.file) ?? { ...L, unread: true }; };
  /** The files the strips and today need, as the last list named them. */
  let needed = [];
  const fresh = (file) => kept.has(file) && kept.get(file).modified === listed.get(file);
  /** The listings as read so far: their lines, a later one over an earlier, and their problems. `alone`: what is known of its Buy Box, other sources alone say. */
  function assemble() {
    behind = false;
    const byName = new Map();
    const at = (name, from) => { if (!byName.has(name)) byName.set(name, { file: name, asin: from.asin, market: from.market, store: from.store, shares: new Map(), seen: new Map(), found: [], problems: [], unsaid: [], unread: false }); return byName.get(name); };
    // The older files' facts first, so a new line stands over them.
    const files = [...kept].sort(([a], [b]) => isOlder(b) - isOlder(a) || (a < b ? -1 : 1)), now = files.flatMap(([file, { value }]) => (isOlder(file) ? [] : [...value]));
    const facts = [...placed(files.flatMap(([file, { value }]) => (isOlder(file) ? [...value.values()] : [])), now), ...now], before = new Map(), owners = new Map();
    // Lines from before the seller's second store name none: they are of the one store that has the listing, where one has.
    const keyed = new Map();
    for (const [name, one] of facts) if (one.store !== undefined) keyed.set(`${one.market}-${one.asin}`, (keyed.get(`${one.market}-${one.asin}`) ?? new Set()).add(name));
    const whose = (market, asin) => { const all = [...(keyed.get(`${market}-${asin}`) ?? [])]; return all.length === 1 ? all[0] : `${market}-${asin}`; };
    for (const [name, one] of facts) {
      const L = at(one.store === undefined ? whose(one.market, one.asin) : name, one);
      L.sku = one.sku ?? L.sku; L.storeName = one.storeName ?? L.storeName; L.store ??= one.store;
      for (const [day, share] of one.shares) L.shares.set(day, share);
      for (const check of one.checks) L.seen.set(+check.at, check);
      L.found.push(...(one.found ?? []));
      if (one.gone !== undefined) L.gone = one.gone;
      for (const [card, was] of one.did ?? []) before.set(card, was);
      for (const card of one.names ?? []) owners.set(card, [...(owners.get(card) ?? []), L]);
    }
    const lined = new Set(byName.keys()), on = inboxOn() && inbox !== undefined;
    // The Inbox's list holds the board's newest 2,000 files: a card past them is not drawn.
    for (const file of on ? inbox.keys() : []) {
      const card = file.split("/").at(-1), [, m, a] = CARD.exec(file), market = m.toUpperCase(), asin = a.toUpperCase(), head = cards.get(file)?.head, store = text(head?.store), key = `${market}-${asin}`;
      // A card that names no store is of the listing whose older file names it, or of each store's that has it: shown twice, not left out.
      const of = store !== undefined && byName.has(`${store}~${key}`) ? [byName.get(`${store}~${key}`)] : owners.get(card) ?? (keyed.has(key) ? [...keyed.get(key)].map((name) => byName.get(name)) : [at(key, { asin, market, store })]);
      owners.delete(card);
      for (const L of of) if (head === undefined) L.unread = true; else L.problems.push(problemOf(file, head, before.get(card)));
    }
    // A problem an older file names with no card here, one moved to the organisation's Inbox for one, stands unsaid. New lines name none, so
    // from 0.10.0 on a warning moved away leaves its listing at what its last check found.
    if (on) for (const [card, of] of owners) for (const L of of) L.unsaid.push(timeOf(card));
    const all = [...byName.values()].sort((a, b) => (a.file < b.file ? -1 : 1)).map(({ seen, ...L }) => {
      const checks = [...seen.values()].sort((a, b) => a.at - b.at);
      return { ...L, name: L.sku ?? L.asin, gone: checks.at(-1)?.gone ?? L.gone === true, checks, unread: !on || L.unread, alone: L.found.length > 0 && L.shares.size === 0 && !checks.some((one) => one.won !== undefined) };
    });
    // Who a store's won check names by its seller id is that store; two sellers can share a name, and one store's win says nothing of another's.
    // A check of the store's that finds this id in place of the offer it asked about found another offer of the store's own: the store holds the
    // Buy Box. A store with no check won yet has no id known here.
    const own = new Map();
    for (const L of all) for (const one of L.checks) if (one.won && /^A[0-9A-Z]{9,}$/.test(one.by)) own.set(L.store, (own.get(L.store) ?? new Set()).add(one.by));
    for (const L of all) L.checks = L.checks.map((one) => (one.won === false && own.get(L.store)?.has(one.by) ? { ...one, won: true, other: true } : one));
    for (const L of all) L.problems = weighed(L.problems, L.checks);
    S.listings = all.filter((L) => lined.has(L.file));
    S.others = all.filter((L) => !lined.has(L.file));
    S.whole = needed.every(fresh);
    S.said = on && all.every((L) => !L.unread);
    // The listings keep their places while cards are read, and take the new order once, when all are.
    if (S.said) S.waits = new Set(all.filter((L) => openOf(L).length > 0).map((L) => L.file));
    // Until one listing is read, or all there is to read is, the page draws nothing, as on a cold open.
    S.loaded = S.whole || S.listings.length > 0;
  }
  // A load draws when 8 of its files are read, again each time that number has doubled, and at its end. Each piece counts the page's
  // draws and its ended loads, `data-draws` and `data-loads`, so a reader of the page sees that a load has been drawn.
  let draws = 0, loads = 0;
  const count = (name, n) => { for (const one of pieces) one.dataset[name] = String(n); };
  const drawNow = () => { assemble(); draw(); count("draws", ++draws); };
  /**
   * Past days' files asked for by a day opened, each once until the next load, whose list starts them again. What they hold is more than the
   * opened day's: other listings' checks, their marks and their stores'. So the page is drawn when they are in, the keyboard staying on its
   * card: in the strip on the block the strip starts at, else on the same button.
   */
  function askDay(files) {
    const asked = files.filter((file) => !dayAsked.has(file));
    if (asked.length === 0) return;
    for (const file of asked) dayAsked.add(file);
    void Promise.all(asked.map((file) => keepFile(file).then(() => true, () => false))).then((read) => {
      // A problem's card open in place stays; the page behind it is drawn as it closes.
      if (!read.includes(true) || shown !== null) return;
      const on = document.activeElement, card = on?.closest("article.bb-card"), buttons = (one) => [...one.querySelectorAll("button")];
      const id = card?.getAttribute("aria-labelledby"), n = card ? buttons(card).indexOf(on) : -1, strip = on?.closest(".bb-track") != null, y = scrollY;
      drawNow();
      // The page is shorter while its strips are measured, which can move a page read near its end.
      scrollTo(0, y);
      const again = n < 0 ? undefined : document.getElementById(id)?.closest("article");
      (strip ? again?.querySelector('.bb-block[tabindex="0"]') : again && buttons(again)[n])?.focus({ preventScroll: true });
    });
  }
  /** How long after a load the board refused part of it the page loads again, one timer at a time. */
  const AGAIN_MS = 3000;
  let againTimer, changed = false;
  /** With cx's computer off nothing is asked by the clock: the board says that files changed when it comes on. Where that word comes before the computer is seen to be on, the page asks once more (`changed`). */
  const readAgain = (error) => { if (error?.message === "box_not_running" && !changed) return; changed = false; if (againTimer === undefined) againTimer = setTimeout(() => { againTimer = undefined; void load(); }, AGAIN_MS); };
  // ---- From 开始 to a standing guard: the step the page is at, read from the files that stand and from what the board says of cx ----
  const HERE = "buy-box", HELPERS = "helpers", TASKS = "background-tasks", AMAZON = "cx-amazon-sp-api";
  const reached = (tab) => Array.isArray(board.context?.reaches) && board.context.reaches.includes(tab);
  /** Whether the page is another tab's, which reaches the guard's as one of a plugin it names; a page is never told that it reaches its own. */
  const elsewhere = () => reached(HERE);
  /** A card of what cx asks as it sets a guard up, by its file's name, as the skill has it; a run of the helper's; and a task's card. */
  const SETUP = /(?:^|\/)\d{8}-\d{6}-buybox-setup-[a-z0-9-]+\.md$/i, RUN = /^\d{8}-\d{6}-buy-box-subagent-[\w-]+\.md$/, TASK = /^schedule-.+\.md$/;
  /**
   * `rules`: the helper's 指令 are written; `tasks`: its tasks, each by its file, name and schedule; `off`: none of them is switched on, so nobody checks; `run`: when its run under way began; `setups`: the cards cx still
   * asks on; `last`: the newest card the Inbox made of a run on this page's words, one that stopped (`ended`) or cx's answer, with those words.
   * `known` once they are read.
   */
  const G = { known: false, off: false, rules: false, tasks: [], run: undefined, setups: [], mine: new Set(), last: undefined };
  let inboxRows = [];
  /** What this page sent, while it is open: `begun` once the board said that cx is at work on it. */
  let sent;
  const heads = new Map();
  /** Each of a tab's files as last read: its head, and whether words stand under it. */
  const headsOf = (tab, rows) => Promise.all(rows.map(async ({ file, modified }) => {
    const key = `${tab}/${file}`;
    if (heads.get(key)?.modified !== modified) { const raw = await ask(() => board.read({ tab, file })); heads.set(key, { file, modified, head: headOf(raw), written: raw.replace(/^---\r?\n[\s\S]*?\n---[ \t]*/, "").trim() !== "" }); }
    return heads.get(key);
  }));
  const wordsIn = (value) => { try { const all = JSON.parse(value); return Array.isArray(all) ? all.filter((one) => typeof one === "string" && one.trim() !== "") : []; } catch { return []; } };
  /** A guard that stands, and nothing sent from here: its files and its tasks alone say the rest. */
  const stands = () => sent === undefined && !ours() && S.listings.some((L) => L.checks.length > 1);
  /** The files of a tab the page reaches, asked for as a load begins; one the board refused is told to whoever waits for it. */
  const listOf = (tab) => { const rows = reached(tab) ? ask(() => board.list({ tab })) : Promise.resolve([]); rows.catch(() => {}); return rows; };
  async function readSteps(lists) {
    const rows = inboxOn() ? inboxRows : [], none = S.listings.length === 0, newest = (some) => some.sort((a, b) => (a.file < b.file ? 1 : -1));
    // The questions of this page: by the file's name, or where `about` names this page or a card of it that was answered. The Inbox names every answer's card alike, so its newest are read; beside a guard that stands, one that cannot be read is passed over.
    const read = (await Promise.all(newest(rows.filter((row) => /\.md$/i.test(row.file) && !CARD.test(row.file))).filter((row, n) => n < 24 || SETUP.test(row.file)).map((row) => headsOf(INBOX, [row]).catch((error) => { if (none || SETUP.test(row.file)) throw error; return []; })))).flat();
    G.mine = [...read].reverse().reduce((mine, { file, head }) => { let from; try { from = JSON.parse(head.about); } catch { /* it names none */ } return SETUP.test(file) || from?.tab === HERE || (from?.tab === INBOX && mine.has(from.card)) ? mine.add(file) : mine; }, new Set());
    G.setups = read.filter(({ file, head }) => G.mine.has(file) && (SETUP.test(file) || head.asks === "true" || head.questions !== undefined) && !DONE.has(head.done)).map(({ file }) => file);
    const tasks = (await headsOf(TASKS, (await lists.tasks).filter((row) => TASK.test(row.file)))).filter(({ head }) => head.runner === HERE);
    G.tasks = tasks.map(({ file, head }) => `${file} ${head.name} ${head.schedule}`);
    G.off = reached(TASKS) && tasks.every(({ head }) => head.enabled === "false");
    if (stands()) { G.run = undefined; G.known = true; return; }
    const helpers = await (lists.helpers ?? listOf(HELPERS));
    const [rules, run] = await Promise.all([helpers.filter((row) => row.file === `agent-${HERE}.md`), newest(helpers.filter((row) => RUN.test(row.file))).slice(0, 1)].map((some) => headsOf(HELPERS, some)));
    G.rules = rules.some((one) => one.written);
    G.run = run.filter(({ head }) => head.state === "working" || head.state === "waiting").map(({ head }) => Date.parse(head.at))[0];
    if (none || sent !== undefined) {
      const said = read.filter(({ file }) => !SETUP.test(file)).map(({ file, head }) => ({ file, words: wordsIn(head.asked).at(-1)?.trim(), about: head.about, ended: head.ended !== undefined, done: DONE.has(head.done) }));
      // `about` names the page the words came from. Sent again from the Inbox they name it and no card, as nothing else sent there does.
      const own = said.find((one) => one.about === JSON.stringify({ tab: HERE }));
      G.last = own && said.find((one) => one === own || (one.words === own.words && one.about === JSON.stringify({ tab: INBOX })));
    }
    G.known = true;
  }
  /** Whether cx is at work on words from this page, on an answer to a card of the setup, or on a stopped run's words sent again from the Inbox. */
  const ours = () => (board.context?.work ?? []).some((one) => one.tab === HERE || (one.tab === INBOX && (one.card === undefined ? G.last?.ended === true && G.last.done : SETUP.test(one.card) || G.mine.has(one.card))));
  /** Whether what was sent from this box is still out: until cx has rested from it, or a card of a run since says how it went. */
  const pending = (where) => sent?.where === where && !(sent.begun && !ours()) && !(G.last !== undefined && +timeOf(G.last.file.split("/").at(-1)) >= sent.at);
  /** The card of a run on this page's words that stopped and still waits; none where the Inbox hands out no card to draw, so there the box is back at once. */
  const stopped = () => (carded() && G.last?.ended && !G.last.done && !ours() && !pending("first") ? G.last.file : undefined);
  /** Whether anything of a guard is on its way or stands, with no result yet. A board that does not say what cx works on names no `connected` either: there the 指令 alone say it. */
  const begun = () => ours() || pending("first") || G.run !== undefined || G.tasks.length > 0 || G.setups.length > 0 || stopped() !== undefined || (G.rules && board.context?.connected === undefined);
  /** Whether all there is comes from the helper's run under way, a guard's first: its results and the card of a lost Buy Box are drawn together, as it ends. */
  const firstRun = () => { const from = Math.floor(G.run / 1000) * 1000; return G.run !== undefined && [...S.listings, ...S.others].every((L) => [...L.checks, ...L.found, ...L.problems].every((one) => +one.at >= from)); };
  // One load at a time, each drawn as it ends; a notice that comes during one loads once more after it.
  let loading = null, again = false, readAll = false;
  function load(whole = false) {
    if (whole) readAll = true;
    if (loading !== null) { again = true; return loading; }
    loading = (async () => {
      // A load ends whatever its draws do: one that throws leaves the next notice a load of its own.
      try { do {
        again = false;
        const every = readAll;
        readAll = false;
        const lists = { tasks: listOf(TASKS), helpers: stands() ? undefined : listOf(HELPERS), inbox: inboxOn() ? listOf(INBOX) : undefined };
        let rows;
        try { rows = await ask(() => (elsewhere() ? board.list({ tab: HERE }) : board.list())); } catch (error) { readAgain(error); continue; }
        rows = rows.filter((row) => DAY.test(row.file) || MONTH.test(row.file) || isOlder(row.file));
        listed = new Map(rows.map((row) => [row.file, row.modified]));
        for (const file of [...kept.keys()]) if (!listed.has(file)) kept.delete(file);
        behind = true;
        dayAsked.clear();
        dayFiles = new Map();
        for (const { file } of rows) { const date = (DAY.exec(file) ?? OLDER_DAY.exec(file))?.[1]; if (date !== undefined) dayFiles.set(date, [...(dayFiles.get(date) ?? []), file]); }
        let refused;
        let taken = 0, drawAt = 8;
        const took = () => { taken += 1; if (taken === drawAt) { drawAt *= 2; drawNow(); } };
        const take = (file) => (!every && fresh(file) ? Promise.resolve() : keepFile(file).then(took, (error) => { refused = error; }));
        // The problems' cards, the newest first: the Inbox is listed once a load, and a card read again only where that list says it changed.
        const readCards = async () => {
          if (lists.inbox === undefined) return;
          try { inboxRows = await lists.inbox; inbox = new Map(inboxRows.filter((row) => CARD.test(row.file)).map((row) => [row.file, row.modified])); behind = true; } catch (error) { refused = error; return; }
          for (const file of [...cards.keys()]) if (!inbox.has(file)) cards.delete(file);
          await Promise.all([...inbox].sort(([a], [b]) => (a < b ? 1 : -1)).map(async ([file, modified]) => {
            if (!every && cards.get(file)?.modified === modified) return;
            try { cards.set(file, { modified, head: headOf(await ask(() => board.read({ tab: INBOX, file }))) }); behind = true; took(); } catch (error) { refused = error; }
          }));
        };
        // The strips' months, today, and the two newest days, whose checks name every listing guarded now.
        const days = daysNow().map((d) => ({ key: keyOf(d), dates: utcDates(d) })), months = new Set(days.map(({ key }) => key.slice(0, 7)));
        const newest = [...dayFiles.keys()].sort().slice(-2);
        needed = [...new Set([...rows.map((row) => row.file).filter((file) => months.has(MONTH.exec(file)?.[1]) || (isOlder(file) && !OLDER_DAY.test(file))), ...[...newest, ...days.at(-1).dates].flatMap((date) => dayFiles.get(date) ?? [])])];
        const reading = readCards();
        await Promise.all(needed.map(take));
        // A past day's checks, where a listing has no figure of Amazon's for a day they touch: they shade it. The newest first.
        assemble();
        const past = new Set(S.listings.flatMap((L) => days.filter(({ key }) => !L.shares.has(key)).flatMap(({ dates }) => dates)));
        await Promise.all([reading, ...[...past].sort().reverse().flatMap((date) => dayFiles.get(date) ?? []).filter((file) => !needed.includes(file)).map(take)]);
        try { await readSteps(lists); } catch (error) { refused = error; }
        if (refused) readAgain(refused); else { clearTimeout(againTimer); againTimer = undefined; changed = false; }
        drawNow();
        count("loads", ++loads);
      } while (again); } finally { loading = null; }
    })().catch((error) => console.error(error));
    return loading;
  }
  /**
   * A problem's card opened in place, read from the Inbox at the press and drawn in cx Helpers' view of a job (its part's
   * `.hc-all`), its way back on top.
   */
  let shown = null;
  async function showCard(problem, v) {
    const of = [...S.listings, ...S.others].find((L) => L.problems.some((one) => one.file === problem.file))?.file;
    const mine = shown = { problem, of, v, html: undefined };
    draw();
    let html = null;
    try { html = await board.markdown((await ask(() => board.read({ tab: INBOX, file: problem.file }))).replace(/^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/, "").replace(/^\s*#{1,6}[ \t].*(?:\r?\n|$)/, "")); } catch { html = null; }
    if (shown === mine) { mine.html = typeof html === "string" ? html : null; draw(); }
  }
  function cardView({ problem, html }) {
    const how = problem.done === undefined ? W.level(problem.urgency) : problem.done === "dismissed" ? W.dismissed() : W.how(problem.done);
    const words = html === undefined ? undefined : html === null ? h("p", { class: "hc-line" }, W.notDone()) : h("div", {});
    if (typeof html === "string") words.innerHTML = html;
    return h("div", { class: "hc-all", ...(html === null ? { "data-state": "failed" } : {}), onkeydown: (event) => { if (event.key === "Escape" && !event.defaultPrevented) { event.preventDefault(); leave(); } } },
      h("div", { class: "hc-back" }, h("button", { type: "button", class: "hc-quiet", "data-act": "back", onclick: leave }, `← Buy Box`)),
      h("div", { class: "hc-whole" }, h("h2", { class: "hc-name", tabindex: "-1", dir: "auto" }, problem.title), h("p", { class: "hc-line" }, discOf(kindOf(problem)), h("span", {}, how)), words));
  }
  /** Back to the page, the keyboard on the row the card was opened from. */
  function leave() {
    const file = shown?.problem.file;
    shown = null;
    draw();
    const row = [...pieces].map((one) => one.querySelector(`[data-card="${CSS.escape(file ?? "")}"]`)).find(Boolean);
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: "nearest" });
  }

  // ---- What a day shows ----
  const kindOf = (problem) => (problem.done === undefined ? problem.level : "done");
  const RANK = { now: 0, warn: 1, done: 2 };
  /** A day's foot: the worst kind still open, an urgent problem over a warning, and purple only where every problem of the day is handled. */
  const dayKind = (problems) => problems.map(kindOf).sort((a, b) => RANK[a] - RANK[b])[0];
  /** A day's problems as its label lists them: the open ones first, urgent before warnings, then the handled ones. */
  const order = (problems) => [...problems].sort((a, b) => RANK[kindOf(a)] - RANK[kindOf(b)]);
  /** The checks won of those made, in percent, rounded, but never 100% while one was lost. */
  const wonOf = (won, made) => Math.min(Math.round((won / made) * 100), won < made ? 99 : 100);
  /** The days' mean, rounded, but never 100% while a day of them is under it. */
  const meanOf = (values) => {
    const known = values.filter((v) => v !== null);
    if (known.length === 0) return undefined;
    const near = Math.round(known.reduce((a, b) => a + b, 0) / known.length);
    return near === 100 && known.some((v) => v < 100) ? 99 : near;
  };
  /** status.claude.com's days for a strip's width (30 up to 507 px, 60 up to 808, then 90), and 15 under 252 px. */
  const spanOf = (width) => (width < 252 ? 15 : width < 507 ? 30 : width < 808 ? 60 : 90);
  const tone = (v) => (v / 100) * 0.75;
  const dot = " · ";
  const clock = (hour) => `${two(hour)}:00`;
  const standing = (problem) => (problem.done === undefined ? W.open() : W.how(problem.done));
  const stood = (problem) => { const s = standing(problem); return s === undefined ? "" : w(` (${s})`, `（${s}）`); };
  const told = (problem) => `${w(". ", "。")}${problem.title}${stood(problem)}`;
  const foot = (kind) => h("i", { class: "bb-foot", "data-p": kind, "aria-hidden": "true" });
  // The sheet's state mark (its card.js `discOf`, 18 px): a disc in the state's colour, a tick for nothing open or handled, a sign for open.
  const SVG = "http://www.w3.org/2000/svg";
  const svgOf = (tag, attrs) => { const one = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) one.setAttribute(k, String(v)); return one; };
  /** The mark's place, empty: a store or a listing with no open problem read, and not all of them read. */
  const blankMark = () => svgOf("svg", { class: "bs-icon", viewBox: "0 0 18 18", width: 18, height: 18, "aria-hidden": "true", focusable: "false" });
  function discOf(kind) {
    const s = 18, c = s / 2;
    const mark = svgOf("svg", { class: "bs-icon", "data-k": kind, viewBox: `0 0 ${s} ${s}`, width: s, height: s, "aria-hidden": "true", focusable: "false" });
    mark.append(svgOf("circle", { cx: c, cy: c, r: 7.25, fill: "currentColor" }));
    const at = (x, y) => `${c + x} ${c + y}`;
    if (kind === "ok" || kind === "done") mark.append(svgOf("path", { class: "bs-glyph", d: `M${at(-3.1, 0.2)}L${at(-0.9, 2.4)}L${at(3.3, -2)}`, fill: "none", "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    else {
      mark.append(svgOf("path", { class: "bs-glyph", d: `M${at(0, -3.6)}L${at(0, 0.6)}`, fill: "none", "stroke-width": 1.6, "stroke-linecap": "round" }));
      mark.append(svgOf("circle", { class: "bs-dot", cx: c, cy: c + 3.3, r: 0.95 }));
    }
    return mark;
  }

  // The pointer's state, one for the page: the last press's pointer, whether a press is down on a block, and the card whose label is open.
  let pointer = "mouse", pressing = false, quiet = false, took = false, letGo, current;
  const release = () => { clearTimeout(letGo); pressing = false; took = false; };
  document.addEventListener("pointerup", (event) => { if (event.pointerType !== "touch") release(); else { clearTimeout(letGo); letGo = setTimeout(release, 700); } }, true);
  document.addEventListener("pointercancel", release, true);
  document.addEventListener("click", release);
  document.addEventListener("keydown", release, true);
  // A tap anywhere else closes the label; a touch anywhere on a strip is the strip's.
  document.addEventListener("pointerdown", (event) => {
    const mine = event.target.closest?.(event.pointerType === "touch" ? ".bb-blocks" : ".bb-block");
    if (current && !current.tip.hidden && !current.tip.contains(event.target) && !mine) current.hide(false);
  }, true);
  // Escape takes the label away wherever the keyboard is in the page, and does nothing else.
  addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.isComposing || !current || current.tip.hidden) return;
    event.preventDefault(); event.stopPropagation(); current.hide(true);
  }, true);
  addEventListener("scroll", () => current?.place(), { passive: true });
  addEventListener("resize", () => current?.place());

  // An icon's name over it under the pointer or the keyboard, as the kit labels its own icons.
  const label = h("div", { class: "cx-tip", hidden: true, "aria-hidden": "true" });
  function labelled(target, words) {
    const on = () => {
      label.textContent = words; label.hidden = false;
      const r = target.getBoundingClientRect(), top = r.top - 6 - label.offsetHeight;
      label.style.left = `${Math.max(8, Math.min(r.left, innerWidth - label.offsetWidth - 8))}px`;
      label.style.top = `${top < 6 ? r.bottom + 6 : top}px`;
    };
    const off = () => { label.hidden = true; };
    target.addEventListener("mouseenter", on);
    target.addEventListener("mouseleave", off);
    target.addEventListener("focus", () => { if (target.matches(":focus-visible")) on(); });
    target.addEventListener("blur", off);
    target.addEventListener("click", off);
    return target;
  }

  // ---- One listing's card ----
  /**
   * `where`: the marketplace on the card's own line. `opts.total`: the strip of every listing together on the board's card, its days not
   * pressed into hours, its mean handed to `opts.onMean` in place of a figure of its own. `view`: the view it stands in.
   */
  function cardOf(L, where, view, opts = {}) {
    // Reckoned at each draw: a card drawn before midnight and drawn again after it ends on the new day.
    let days = daysNow();
    const shareOf = (d) => L.shares.get(keyOf(d)) ?? null;
    /**
     * A day Amazon's report has no figure for, today or one before it: its checks that found the seller holding the Buy Box, in percent,
     * and how many it had; none where it had no check. A share of checks, not of page views, so no figure of the card's counts it, and
     * the report's figure takes the day's place once it comes.
     */
    const checksOf = (d) => {
      if (opts.total) return L.checked.get(keyOf(d)) ?? null;
      if (shareOf(d) !== null) return null;
      const day = byDay(L).won.get(keyOf(d));
      return day === undefined ? null : { v: wonOf(day.won, day.made), made: day.made };
    };
    /** The checks of a day, or of its `hour`. */
    const checksOn = (d, hour) => (byDay(L).on.get(keyOf(d)) ?? []).filter((one) => hour === undefined || one.at.getHours() === hour);
    const problemsOf = (d) => order(L.problems.filter((one) => keyOf(one.at) === keyOf(d)));
    /** The month's file of a day's share, where the board has it and it is not read. */
    const monthUnread = (d) => [`shares/${keyOf(d).slice(0, 7)}.jsonl`].filter((file) => listed.has(file) && !kept.has(file));
    /** A day's files not read yet: its checks' and its share's. */
    const unreadOn = (d) => [...utcDates(d).flatMap((date) => dayFiles.get(date) ?? []).filter((file) => !kept.has(file)), ...monthUnread(d)];
    /** Whether this day, or its `hour`, may not be said to be in order: its checks or the listing's cards are not all read, its latest check got no answer, one lost, or a problem of it has no card here. */
    const unsaidOn = (d, hour) => L.unread || unreadOn(d).length > 0 || unanswered(checksOn(d, hour)) || L.unsaid.some((one) => keyOf(one) === keyOf(d) && (hour === undefined || one.getHours() === hour)) || checksOn(d, hour).some((one) => one.won === false);
    let span = 30, at = days.findIndex((d) => keyOf(d) === view.openDays.get(L.file)), openFor = null, touchMode = false, hideTimer;
    if (at < 0) at = null;
    /** Opens a day by the hour, or folds it with none; it stays so when the page draws the listing again. */
    const openDay = (n, focus) => { at = n; if (n === null) view.openDays.delete(L.file); else view.openDays.set(L.file, keyOf(days[n])); draw(focus); };
    const wired = new WeakMap();
    const id = idOf(view, L.file);
    const card = h(opts.total ? "div" : "article", { class: `bb-card${opts.total ? " bb-total" : ""}${L.gone ? " bb-gone" : ""}`, ...(opts.total ? {} : { "aria-labelledby": id }) });
    const dayTag = h("div", { class: "bb-at" });
    const track = h("div", { class: "bb-track" });
    const pct = h("span", { class: "bb-pct", "aria-hidden": "true" });
    const tip = h("div", { class: "bb-tip2", "data-form": "bs", hidden: true });
    const self = { card, tip, hide, place: () => { if (!tip.hidden && openFor) place(openFor); } };

    function block(v, kind, said) {
      return h("button", { type: "button", class: "bb-block", tabindex: "-1", "data-v": v === null ? "none" : v >= 100 ? "full" : "part", "data-p": kind,
        style: v === null || v >= 100 ? undefined : `--t:${tone(v)}`, "aria-label": said });
    }
    function wire(one, content, press) {
      wired.set(one, { content, press });
      one.addEventListener("pointerdown", (event) => { clearTimeout(letGo); pointer = event.pointerType; pressing = true; });
      one.addEventListener("keydown", () => { pointer = "key"; });
      one.addEventListener("pointerenter", (event) => { if (event.pointerType === "touch" || (openFor === one && !tip.hidden)) return; show(one, content(), false); });
      one.addEventListener("focus", () => { if (!pressing && !quiet) show(one, content(), false); });
      one.addEventListener("blur", (event) => leaveFocus(event.relatedTarget));
      one.addEventListener("click", (event) => {
        const keys = event.detail === 0;
        if (took || event.pointerType === "touch") { if (took && openFor && openFor !== one && document.activeElement === one) refocus(openFor); return; }
        if (!keys && pointer === "touch" && openFor !== one) { show(one, content(), true); return; }
        if (press) press(keys); else if (openFor !== one) show(one, content(), !keys && pointer === "touch");
      });
    }
    const refocus = (one) => { quiet = true; one.focus(); quiet = false; };
    /** The day card: the date or hour; under a rule, a row a problem, its mark and title, with the Inbox's word at the right once it is over; a day with a figure and no problem, ✓ 正常. */
    function dayCard({ head, problems, v, unsaid, turns }) {
      if (turns !== undefined) return [h("p", { class: "bb-tip-head bs-tip-date" }, head), h("hr", { class: "bs-tip-rule" }), h("ol", { class: "bb-src-day" }, turns.map((one) => h("li", {}, one)))];
      if (opts.total) return [h("p", { class: "bb-tip-head bs-tip-date" }, head)];
      const rows = problems.map((problem) => {
        const over = problem.done !== undefined, end = over ? standing(problem) : undefined;
        return h("li", {}, h("button", { type: "button", class: "bb-tip-link bs-tip-row", "aria-label": `${problem.title}${over && end !== undefined ? w(` (${end})`, `（${end}）`) : stood(problem)}`, onclick: () => { hide(false); void showCard(problem, view); } },
          h("span", { class: "bs-tip-left" }, discOf(kindOf(problem)), h("span", { class: "bs-tip-name", dir: "auto" }, problem.title)),
          end === undefined || !over ? undefined : h("span", { class: "bs-tip-end" }, end)));
      });
      // A day at 0% was never held: its figure alone, no word.
      const body = rows.length ? h("ul", { class: "bb-tip-list bs-tip-list" }, rows) : !v || unsaid ? undefined : h("p", { class: "bs-tip-state" }, discOf("ok"), h("span", {}, W.ok()));
      return [h("p", { class: "bb-tip-head bs-tip-date" }, head), body ? h("hr", { class: "bs-tip-rule" }) : undefined, body].filter(Boolean);
    }
    function show(one, content, touch) {
      if (current && current !== self) current.hide(false);
      current = self;
      keep();
      openFor?.removeAttribute("data-open");
      openFor = one; touchMode = touch;
      one.setAttribute("data-open", "");
      tip.replaceChildren(...dayCard(content));
      tip.hidden = false;
      place(one);
    }
    // Under the block 16 px (--space-6), centred on it and 8 px (--space-4) from the window's edges; over it only where there is no room under.
    const GAP = 16, EDGE = 8;
    function place(one) {
      tip.style.left = "0px"; tip.style.top = "0px";
      const r = one.getBoundingClientRect(), t = tip.getBoundingClientRect();
      const under = r.bottom + GAP, over = r.top - GAP - t.height;
      tip.style.top = `${under + t.height <= innerHeight - 4 || over < 4 ? under : over}px`;
      tip.style.left = `${Math.max(EDGE, Math.min(innerWidth - t.width - EDGE, r.left + r.width / 2 - t.width / 2))}px`;
    }
    function hideSoon() { clearTimeout(hideTimer); hideTimer = setTimeout(() => { hideTimer = undefined; hide(false); }, 250); }
    function keep() { clearTimeout(hideTimer); hideTimer = undefined; }
    function hide(back) {
      keep();
      const was = openFor;
      if (back && was && tip.contains(document.activeElement)) refocus(was);
      was?.removeAttribute("data-open");
      tip.hidden = true; openFor = null; touchMode = false;
      if (current === self) current = undefined;
    }
    track.addEventListener("pointerleave", (event) => { if (event.pointerType === "touch" || touchMode) return; hideSoon(); });
    track.addEventListener("pointerenter", (event) => { if (event.pointerType !== "touch") keep(); });
    tip.addEventListener("pointerenter", () => keep());
    tip.addEventListener("pointerleave", () => { if (!touchMode && !tip.contains(document.activeElement)) hideSoon(); });
    function leaveFocus(to) {
      if (tip.hidden || tip.contains(to) || (to && to === openFor)) return;
      if (pressing && pointer === "touch") return;
      if (to) hide(false); else if (!tip.matches(":hover")) hideSoon();
    }
    tip.addEventListener("focusout", (event) => leaveFocus(event.relatedTarget));
    function tapped(one, was) {
      const { content, press } = wired.get(one);
      if (was !== one) { show(one, content(), true); return; }
      if (press) press(false);
    }

    function strip(blocks, said, n, start) {
      blocks[start].tabIndex = 0;
      const list = h("ol", { class: "bb-blocks", role: "group", "aria-label": said, style: `--n:${n}` }, blocks.map((one) => h("li", {}, one)));
      // By touch the strip takes the tap, and the day is the block whose centre is nearest the finger's x where it came down.
      const nearest = (x) => blocks.reduce((best, one, k) => { const r = one.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - x); return d < best[1] ? [k, d] : best; }, [0, Infinity])[0];
      let down = null;
      list.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "touch") return;
        clearTimeout(letGo); pointer = "touch"; pressing = true;
        down = { id: event.pointerId, x: event.clientX, was: tip.hidden ? null : openFor };
      });
      list.addEventListener("pointercancel", () => { down = null; });
      list.addEventListener("pointerup", (event) => {
        if (!down || event.pointerId !== down.id) return;
        const { x, was } = down;
        down = null; took = true;
        tapped(blocks[nearest(x)], was);
      });
      list.addEventListener("touchend", (event) => { if ((took || down) && event.cancelable) event.preventDefault(); }, { passive: false });
      list.addEventListener("keydown", (event) => {
        const from = blocks.indexOf(document.activeElement);
        const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: blocks.length - 1 }[event.key];
        if (from === -1 || to === undefined || to < 0 || to >= blocks.length) return;
        event.preventDefault();
        for (const one of blocks) one.tabIndex = -1;
        blocks[to].tabIndex = 0; blocks[to].focus();
      });
      return list;
    }
    const spanLine = (left, right) => h("div", { class: "bb-span", "aria-hidden": "true" }, h("span", {}, left), h("span", {}, right));
    /** What a block's head says after its day or hour: a percentage, and how many checks where it is theirs; with none, 暂无数据, or nothing over problems or where a file of it is not read. */
    const says = (v, made, blank) => (v !== null ? `${dot}${v}%${made === undefined ? "" : W.checks(made)}` : blank ? "" : `${dot}${W.noData()}`);

    /** What a day's block, and its card, say: at the draw, and again as the card opens. */
    const dayNow = (d) => { const c = checksOf(d), v = c === null ? shareOf(d) : c.v, problems = problemsOf(d); return { v, problems, unsaid: unsaidOn(d), head: `${md(d)}${says(v, c?.made, problems.length > 0 || unreadOn(d).length > 0)}` }; };
    /** The same of an hour: the share of its checks that found the seller holding the Buy Box, and who held it at its last check, by name, another offer of the seller's own said as that; where nobody is named, that share. */
    const hourNow = (d, hour) => {
      const made = checksOn(d, hour).filter((one) => typeof one.won === "boolean"), found = made.at(-1);
      const v = found === undefined ? null : wonOf(made.filter((one) => one.won).length, made.length), problems = problemsOf(d).filter((one) => one.hour === hour);
      const held = found?.other ? W.mine() : holderName(found?.by) ?? (found?.won ? L.storeName : undefined);
      return { v, problems, unsaid: unsaidOn(d, hour), head: `${clock(hour)}${held === undefined ? says(v, made.length, problems.length > 0 || unreadOn(d).length > 0) : `${dot}${held}`}` };
    };
    /** A block of `said`, which says it again, of the listing as it is by then, under the pointer or the keyboard. */
    const blockOf = (said, press) => {
      const { v, problems, head } = said(), one = block(v, problems.length ? dayKind(problems) : undefined, `${head}${problems.map(told).join("")}`);
      wire(one, () => { if (!opts.total) L = nowOf(L); return said(); }, press);
      return one;
    };

    /** What the listing's other sources say, each in a line of its own under its name; the first of them named by its latest line. */
    const sourcesOf = () => { const by = new Map(); for (const one of [...L.found].sort((a, b) => a.from - b.from || a.looked - b.looked)) { const key = one.source.toLowerCase(); by.set(key, [...(by.get(key) ?? []), one]); } return [...by].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, all]) => all); };
    /** A source's line over the days drawn: who holds the Buy Box since when, at its last look with a finding, and each day's share of the time it saw the seller hold it. A time between two looks that no line speaks of is no data. */
    function sourceLine(all, shown) {
      const newest = all.reduce((a, b) => ((a.failed && !b.failed) || (a.failed === b.failed && (b.looked || +b.at) >= (a.looked || +a.at)) ? b : a)), source = newest.source;
      const when = (ms, d = new Date()) => { const at = new Date(ms); return keyOf(at) === keyOf(d) ? `${two(at.getHours())}:${two(at.getMinutes())}` : md(at); };
      const who = ({ won, by }) => (won === true ? { state: W.yours() } : by != null ? { name: holderName(by) } : { state: won !== false ? W.whoKnows() : by === null ? W.nobody() : W.notHeld() });
      const say = (one, d) => (Number.isFinite(one.since) ? W.since(who(one), when(one.since, d)) : who(one).name ?? who(one).state);
      const dayOf = (d) => {
        const from = new Date(d).setHours(0, 0, 0, 0), to = new Date(d).setHours(24, 0, 0, 0);
        const cuts = [...new Set([from, to, ...all.flatMap((one) => [one.from, one.looked]).filter((t) => t > from && t < to)])].sort((a, b) => a - b);
        // Between two moments the holder is the latest turn's that speaks of all the time between; a look with no time before it counts as a moment.
        const parts = [...cuts.slice(1).map((end, n) => [end - cuts[n], all.findLast((one) => one.from <= cuts[n] && one.looked >= end)]), ...all.filter((one, n) => one.from === one.looked && one.from >= from && one.from < to && !all.slice(0, n).some((was) => was.looked === one.looked && was.won === one.won && was.by === one.by)).map((one) => [1, one])].filter(([, one]) => typeof one?.won === "boolean");
        const sum = (some) => some.reduce((n, [ms]) => n + ms, 0), seen = sum(parts);
        if (seen === 0) return { v: null, problems: [], unsaid: true, head: `${md(d)}${unreadOn(d).length > 0 ? "" : `${dot}${W.noData()}`}` };
        const held = parts.map(([, one]) => one).sort((a, b) => a.from - b.from), turns = [...new Set(held.filter((one) => one.from >= from).map((one) => say(one, d)))];
        return { v: wonOf(sum(parts.filter(([, one]) => one.won)), seen), problems: [], unsaid: true, ...(turns.length > 1 ? { turns, head: `${md(d)}${dot}${source}` } : { head: `${md(d)}${dot}${source}${w(": ", "：")}${say(held.at(-1), d)}` }) };
      };
      const blocks = shown.map((d) => blockOf(() => dayOf(d), null));
      return h("div", { class: "bb-src" }, h("p", { class: "bb-src-head" }, h("span", { dir: "auto" }, source), h("span", { dir: "auto" }, say(newest)), Number.isFinite(newest.looked) ? h("span", { class: "bb-src-when" }, W.looked(when(newest.looked))) : undefined),
        strip(blocks, `${source}${w(": ", "：")}${L.name}`, shown.length, blocks.length - 1));
    }
    /** The sources past the first line, folded to one line that opens in place. */
    function folded(rest, shown) {
      const key = `src:${L.file}`, isOpen = view.opened.has(key);
      return rest.length === 0 ? [] : [h("button", { type: "button", class: "bb-add bb-more-src", "aria-expanded": String(isOpen), onclick: () => { if (isOpen) view.opened.delete(key); else view.opened.add(key); draw(); track.querySelector(".bb-more-src")?.focus({ preventScroll: true }); } }, icon(isOpen ? "M6 9.5l6 6l6 -6" : ON), W.sources(rest.length)),
        ...(isOpen ? [h("div", { class: "bb-src-all" }, rest.map((one) => sourceLine(one, shown)))] : [])];
    }

    function draw(focus) {
      hide(false);
      track.replaceChildren();
      if (!opts.total) L = nowOf(L);
      const shown = at === null ? null : keyOf(days[at]);
      days = daysNow();
      if (shown !== null) { at = days.findIndex((d) => keyOf(d) === shown); if (at < 0) at = null; }
      if (at === null) {
        dayTag.replaceChildren();
        const first = days.length - span, shownDays = days.slice(first), sources = sourcesOf();
        if (L.alone) { track.append(sourceLine(sources[0], shownDays), spanLine(W.ago(span), W.today()), ...folded(sources.slice(1), shownDays)); pct.textContent = ""; return; }
        const blocks = days.slice(first).map((d, k) => blockOf(() => dayNow(d), opts.total ? null : (keys) => openDay(first + k, keys ? first + k : undefined)));
        // A month not read leaves the days' mean unknown, not the mean of the others.
        const mean = days.slice(first).some((d) => monthUnread(d).length > 0) ? undefined : meanOf(days.slice(first).map(shareOf));
        const start = focus === undefined ? blocks.length - 1 : Math.max(0, focus - first);
        track.append(strip(blocks, W.days(L.name, span, mean), span, start), spanLine(W.ago(span), W.today()), ...folded(sources, shownDays));
        pct.textContent = mean === undefined ? "—" : `${mean}%`;
        opts.onMean?.(mean, span);
        if (focus !== undefined) blocks[start].focus();
        return;
      }
      // A day by the hour, in the seller's own time: an hour's block is the share of its checks that found the seller holding the Buy Box,
      // on the ramp, and names who held it at the hour's last check; an hour with no check is no data.
      const d = days[at], problems = problemsOf(d);
      askDay(unreadOn(d));
      const backButton = labelled(h("button", { type: "button", class: "bb-icon", "aria-label": W.back(), onclick: (event) => close(event.detail === 0) }, icon(BACK)), W.back());
      dayTag.replaceChildren(backButton, h("span", {}, md(d)));
      const blocks = Array.from({ length: 24 }, (_, hour) => blockOf(() => hourNow(d, hour), null));
      const last = blocks.findLastIndex((one) => one.dataset.v !== "none");
      const start = problems[0] !== undefined ? problems[0].hour : Math.max(0, last);
      track.append(strip(blocks, `${L.name}${w(": ", "：")}${md(d)}`, 24, start), spanLine(clock(0), clock(23)));
      const v = shareOf(d);
      pct.textContent = v === null ? "—" : `${v}%`;
      if (focus !== undefined) blocks[start].focus();
    }
    const close = (keys) => openDay(null, keys ? at : undefined);
    card.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !tip.hidden || at === null) return;
      event.preventDefault(); close(true);
    });

    const waits = openOf(L), open = dayKind(waits);
    const said = [L.name, where, open === undefined ? undefined : W.level(urgencyOf([L]))].filter(Boolean).join(w(", ", "，"));
    const name = h("h3", { class: "bb-name", id, "aria-label": said === L.name ? undefined : said }, L.name);
    const title = h("div", { class: "bs-name" }, open !== undefined || inOrder(L) ? discOf(open ?? "ok") : blankMark(), h("div", { class: "bb-title" }, name, where ? h("span", { class: "bb-where", "aria-hidden": "true" }, where) : undefined));
    // The quote key at the head's end: what the seller asks cx about this listing goes over the chat's box as the chat's quote card.
    // Its source reads 「Buy Box · ‹SKU› · ‹marketplace›」: the board names the tab, the title the listing; the text is what lets cx find its file.
    const titled = `${L.name}${dot}${marketName(L.market)}`;
    const quote = labelled(h("button", { type: "button", class: "bb-icon bb-key", "aria-label": W.named(W.quote(), titled),
      onclick: () => void board.quote?.({ text: [L.name, L.asin, marketName(L.market)].filter((one, k, all) => all.indexOf(one) === k).join(dot), title: titled })?.catch?.(() => {}) }, icon(...QUOTE)), W.quote());
    if (opts.total) card.append(track, tip);
    else card.append(...[h("div", { class: "bb-top" }, title, h("div", { class: "bb-end" }, dayTag, pct, quote)), L.gone ? h("p", { class: "bb-line" }, W.gone()) : neverHeld(L), h("div", { class: "bb-days" }, track), tip].filter(Boolean));
    // The strip of every listing is reckoned also where the page has no `days`: over the days a strip as wide as the view's first piece shows.
    const sized = () => (opts.total && !track.isConnected ? view.first : track);
    const spanNow = () => view.days ?? spanOf(sized().clientWidth);
    // The rows of one list are one width: it is read once, before any of them draws, so a page of rows lays out once, not once a row.
    self.measure = (shared) => { span = view.days ?? spanOf(shared.width ??= sized().clientWidth); };
    self.start = () => {
      draw();
      new ResizeObserver(() => { const next = spanNow(); if (next !== span) { span = next; if (at === null) draw(); } }).observe(sized());
    };
    return self;
  }

  // ---- Rows that open in place ----
  const SHOWN = 3;
  /**
   * Rows, three of them and then 「查看其余 N 项」, which opens the rest in place with the keyboard on the first row that was hidden, as the
   * 指令 fold on the helper's card does. 「收起」 then stands in its place and folds them, the keyboard on the press, which is brought into
   * view: the board scrolls, not this page, whose frame is as tall as it is, and only an element's own ask reaches the board.
   */
  function rowsInPlace(items, row, name, v) {
    const list = h("ul", { class: "bb-lines" });
    const fill = () => {
      const all = v.opened.has(name);
      list.replaceChildren(...(all ? items : items.slice(0, SHOWN)).map(row));
      if (items.length > SHOWN) list.append(h("li", {}, h("button", { type: "button", class: "bb-prob bb-more", onclick: () => {
        if (all) v.opened.delete(name); else v.opened.add(name);
        fill();
        if (!all) { list.children[SHOWN].querySelector("button").focus(); return; }
        const press = list.lastElementChild.querySelector("button");
        press.focus({ preventScroll: true });
        press.scrollIntoView({ block: "nearest" });
      } }, h("span", { class: "bb-line-words" }, all ? W.less() : W.more(items.length - SHOWN)))));
    };
    fill();
    return list;
  }

  // ---- Who settled a problem: cx's small head, the figure the board hands a page, standing still without its hands ----
  let still, marks = 0;
  function cxMark() {
    const Cx = window.CxCharacter;
    if (Cx === undefined || typeof Cx.mount !== "function") return undefined;
    still ??= Cx.mount(document.createElement("div"), { size: Cx.MARK_W, state: "ready", motion: "still" }).element;
    const drawn = still.cloneNode(true);
    drawn.querySelector(".cx-hands")?.remove();
    const own = `-who${++marks}`;
    for (const named of drawn.querySelectorAll("[id]")) named.id += own;
    for (const user of drawn.querySelectorAll("[mask], [clip-path]")) for (const key of ["mask", "clip-path"]) {
      const ref = user.getAttribute(key);
      if (ref !== null) user.setAttribute(key, ref.replace(/url\(#([^)]+)\)/, `url(#$1${own})`));
    }
    const box = Cx.BODY_BOX;
    if (box) drawn.setAttribute("viewBox", `${box.x} ${box.y} ${box.w} ${box.h}`);
    for (const one of ["width", "height", "style"]) drawn.removeAttribute(one);
    drawn.setAttribute("aria-hidden", "true"); drawn.setAttribute("focusable", "false");
    return h("span", { class: "bb-who", role: "img", "aria-label": "cx", title: "cx" }, drawn);
  }

  // ---- The pieces ----
  // The helper's card is cx Helpers' part, which the board puts on the page and which draws the helper's 定时任务 with cx-schedule's rows;
  // the page's redraws never touch what is in it. Where the board puts one of the two on the page and not the other, or neither, or lets
  // this page read no 帮手 tab, the page draws as it does without the card. Asked when a piece is placed: the parts come in their packages' order.
  const PART = "cx-subagents-helper-card";
  let helped = false, helper;
  /** The pieces on the page, and what each view keeps through its redraws, by its scope. */
  const pieces = new Set(), views = new Map();
  /** What a piece draws as, where it is not a card of the page's own: the class its blocks are laid out by, and its name heard. */
  const BLOCKS = { open: ["bb-waits", () => W.todo()], helper: ["bb-helper", () => W.helpers()], listings: ["bb-list"], listing: ["bb-list"], done: ["bb-done", () => W.done()] };
  const idOf = (v, name) => `${v.id}-${name.replace(/[^A-Za-z0-9]/g, "-")}`;
  /** An element's children in this order, one that stays left where it stands, so a redraw keeps what is in it. */
  function arrange(order, into) {
    const kept = into.contains(document.activeElement) ? document.activeElement : null;
    for (const one of [...into.children]) if (!order.includes(one)) one.remove();
    let before = null;
    for (const one of order) {
      const next = before === null ? into.firstChild : before.nextSibling;
      if (next !== one) into.insertBefore(one, next);
      before = one;
    }
    if (kept?.isConnected && document.activeElement !== kept) kept.focus({ preventScroll: true });
  }
  /** A view's piece of this name with these in it, laid out as its block; with none it takes no room. */
  function fill(v, show, nodes = [], block = true) {
    const el = v.at.get(show), some = nodes.filter(Boolean), [cls, name] = BLOCKS[show] ?? [];
    if (el === undefined) return;
    if (cls) el.classList.toggle(cls, block && some.length > 0);
    if (name) for (const [key, value] of [["role", "region"], ["aria-label", name()]]) if (block && some.length > 0) el.setAttribute(key, value); else el.removeAttribute(key);
    arrange(some, el);
  }
  /**
   * The views of the page: the pieces of one scope, in the page's order, are one view and are reckoned together. A scope is `marketplace`, a
   * country's code or Amazon's id, `store`, as a line names it by id or name, and `days`, 1 to 90; for one listing's card its `asin` too.
   * A second piece of one name in one scope is a view of its own.
   */
  function viewsNow() {
    const now = new Map();
    for (const el of [...pieces].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))) {
      const show = el.getAttribute("show"), [market, store, days, asin] = ["marketplace", "store", "days", "asin"].map((name) => el.getAttribute(name)?.trim() || undefined);
      const scope = JSON.stringify([market, store, days, ...(show === "listing" ? [asin ?? ""] : [])]);
      let n = 0;
      while (now.get(scope + n)?.at.has(show)) n += 1;
      const key = scope + n;
      if (!views.has(key)) views.set(key, { id: views.size === 0 ? "bb" : `bb${views.size + 1}`, openDays: new Map(), opened: new Set(), asks: h("ul", { class: "bb-asks" }), asked: new Map() });
      const v = views.get(key);
      if (!now.has(key)) {
        const code = market?.toUpperCase(), id = MARKETS.find(([one, two]) => two === (code === "UK" ? "GB" : code))?.[0] ?? code, span = Math.round(Number(days));
        Object.assign(v, { at: new Map(), first: el, all: market === undefined && store === undefined && show !== "listing", store, days: span >= 1 ? Math.min(90, span) : undefined,
          has: (L) => (id === undefined || L.market === id) && (store === undefined || L.store === store || L.storeName === store) && (show !== "listing" || L.asin === asin?.toUpperCase()) });
        now.set(key, v);
      }
      v.at.set(show, el);
    }
    return [...now.values()];
  }
  /** What stands under the helper's card: its outline, or 添加守护. Where the page draws no helper's card, it alone stands in that piece. */
  const under = h("div", { class: "bb-adding" });
  const boxes = new Map();
  /** 连接店铺, which opens the settings of the store's plugin, installed or not. Only a board that says the store is not connected draws it; it goes by itself once one is. */
  const unlinked = () => board.context?.connected?.[AMAZON] === false && typeof board.settings === "function", toStore = () => h("button", { type: "button", onclick: () => void board.settings(AMAZON).catch(() => {}) });
  /** Whether the box under 添加守护 is open, and whose words each box was last given back. */
  let adding = false;
  /**
   * The box the seller says it in, one element for as long as the page lives: on the empty page (`first`) and under 添加守护 (`add`). 开始 sends
   * the words, or the signed sentence where none are typed, and the board stays open. Words put in the chat's box, not sent, stay here too.
   */
  function boxOf(where, back) {
    const one = boxes.get(where) ?? {};
    if (one.el === undefined) {
      boxes.set(where, one);
      one.field = h("textarea", { rows: "2", "aria-labelledby": where === "first" ? "bb-first" : "bb-add" });
      one.connect = toStore();
      one.go = h("button", { type: "button", class: "primary", onclick: async () => {
        const typed = one.field.value, words = typed.trim() || SAY.start().trim();
        let answer;
        one.go.disabled = true;
        try { answer = await board.send(words, { stay: true }); } catch { answer = undefined; }
        one.go.disabled = false;
        // Neither the board nor the Inbox would say how the run ends: the box and its words stay.
        if (answer !== "sent" || (!carded() && board.context?.connected === undefined)) return;
        sent = { where, words, tasks: G.tasks, at: Math.floor(Date.now() / 1000) * 1000, begun: ours() };
        // What was typed since the press is not what went: it stays.
        if (one.field.value === typed) one.field.value = "";
        adding = false;
        drawNow();
      } });
      one.el = h("div", { class: "bb-ask" }, h("div", { class: "cx-box" }, one.field), h("div", { class: "bb-keys" }, one.connect, one.go));
    }
    // cx rests and no guard came of it: the seller's words are back, once, where nothing else is typed.
    if (back !== undefined && one.back !== back.of) { one.back = back.of; if (one.field.value === "") one.field.value = back.words ?? ""; }
    one.field.placeholder = W.example(SAY.rule()); one.go.textContent = W.start(); one.connect.textContent = W.connect();
    one.connect.hidden = where !== "first" || !unlinked();
    return one.el;
  }
  let first;
  function empty() {
    const cart = icon(...CART); cart.setAttribute("fill", "currentColor");
    first ??= h("div", { class: "entry" }, h("div", { class: "bb-empty" }, cart, h("h2", { id: "bb-first" }))).firstChild;
    first.querySelector("h2").textContent = W.firstTitle();
    // Where the board's window has no message box to send from, 开始 would do nothing, so the box is not drawn.
    const box = board?.context?.draft === false ? undefined : boxOf("first", sent?.where === "first" ? { of: sent, words: sent.words } : G.last && { of: G.last.file, words: G.last.words });
    if (box !== undefined && box.parentNode !== first) first.append(box);
    return first.parentNode;
  }

  // The Inbox's own cards, by its part: what cx asks as it sets a guard up, a run that stopped, and a listing's problem still open.
  const ASKS = "cx-board-tasks-card", carded = () => customElements.get(ASKS) !== undefined && inboxOn();
  /** The list of these files' cards, the first few until the rest are asked for; none where there is none. One dismissed stays in its place while its 撤销 stands. */
  function asksOf(files, v) {
    if (!carded()) return undefined;
    const { asks, asked, opened } = v, all = opened.has("asks"), order = all ? [...files] : files.slice(0, SHOWN);
    for (const [n, [file, row]] of [...asked].entries()) if (!order.includes(file)) { if (!files.includes(file) && row.firstChild.dataset.state === "undo") order.splice(n, 0, file); else asked.delete(file); }
    const rows = order.map((file) => [file, asked.get(file) ?? h("li", { "data-card": file }, h(ASKS, { tab: INBOX, file, as: "card" }))]);
    asked.clear();
    for (const [file, row] of rows) asked.set(file, row);
    const more = files.length > SHOWN ? [h("li", {}, h("button", { type: "button", class: "bb-prob bb-more", onclick: () => { if (all) opened.delete("asks"); else opened.add("asks"); draw(); asks.querySelector(".bb-more").focus({ preventScroll: true }); } }, h("span", { class: "bb-line-words" }, all ? W.less() : W.more(files.length - SHOWN))))] : [];
    arrange([...rows.map(([, row]) => row), ...more], asks);
    return rows.length > 0 ? asks : undefined;
  }

  // The outline: it stands where the page will, and breathes in step while cx works on this page's words or the helper runs, never while the seller is waited for.
  const sk = (cls) => h("span", { class: `bb-sk${cls ? ` ${cls}` : ""}` });
  const outline = (el, still) => { el.classList.toggle("bb-moving", !still && (ours() || G.run !== undefined)); el.style.setProperty("--bb-at", `${-(Math.round(performance.now()) % 1600)}ms`); el.setAttribute("aria-hidden", "true"); return el; };
  const skTask = () => h("div", { class: "bb-sk-task" }, sk("bb-sk-line"), sk("bb-sk-line"));
  const heard = (still) => h("p", { class: "bb-unseen", role: "status" }, !still && (ours() || G.run !== undefined) ? W.working() : W.handed());
  /** From the press until a first result: what has a file is real, what has none is outlined in its place. */
  function grow(v) {
    const stop = stopped(), files = stop === undefined ? G.setups : [...G.setups, stop], still = files.length > 0;
    fill(v, "figures", [still ? undefined : heard(false), outline(h("div", { class: "bb-sk-figs" }, ...[0, 1, 2].map(() => h("div", {}, sk(), sk()))), still)]);
    fill(v, "days", [outline(h("div", {}, sk("bb-sk-strip"), h("div", { class: "bb-sk-ends" }, sk(), sk())), still)]);
    fill(v, "open", v.all ? [asksOf(files, v)] : []);
    if (helped) {
      helper.hidden = !G.rules;
      under.replaceChildren(...(G.tasks.length > 0 ? [] : [outline(G.rules ? skTask() : h("div", { class: "bb-card bb-sk-card" }, h("div", { class: "bb-sk-top" }, sk("bb-sk-face"), sk()), sk("bb-sk-line"), sk("bb-sk-line"), skTask()), still)]));
      fill(v, "helper", [helper, under]);
    }
    fill(v, "listings", [h("ul", { class: "bb-rows" }, ...[0, 1, 2].map(() => h("li", {}, outline(h("div", { class: "bb-card bb-sk-card" }, h("div", { class: "bb-sk-top" }, sk(), sk()), sk("bb-sk-strip")), still))))]);
  }
  /** 添加守护 beside a guard that stands: the box it opens, and after its 开始 the outline of the new task until that task stands. */
  function drawAdd() {
    if (helped) helper.hidden = false;
    const made = sent?.where === "add" && G.tasks.some((one) => !sent.tasks.includes(one)), box = boxes.get("add");
    // The words given back while cx had only asked go as the guard is added; what the seller typed since stays.
    if (made && box?.back === sent && box.field.value === sent.words) { box.field.value = ""; adding = false; }
    if (made) sent = undefined;
    const still = G.setups.length > 0, out = sent === undefined ? ours() : pending("add");
    const back = sent?.where === "add" && !out && !still ? { of: sent, words: sent.words } : undefined;
    if (back !== undefined && boxes.get("add")?.back !== sent) adding = true;
    const key = h("button", { type: "button", class: "bb-add", id: "bb-add", "aria-expanded": String(adding), onclick: () => { adding = !adding; drawAdd(); (adding ? boxes.get("add").field : under.firstChild).focus(); } }, icon("M12 5.5v13", "M5.5 12h13"), W.add());
    const had = under.contains(document.activeElement) && document.activeElement.id === "bb-add";
    arrange(board.context?.draft === false || !G.known ? [] : [key, ...(adding ? [boxOf("add", back)] : out ? [heard(still), outline(skTask(), still)] : [])], under);
    if (had) key.focus({ preventScroll: true });
  }

  // ---- Stores: one connected Amazon account each, as a line names it; a listing whose lines name none stands under no store.
  // A store that sells in several marketplaces has a fold for each ----
  const storeOf = (L) => (L.store === undefined ? undefined : `${L.store}~${L.market}`);
  const marketsOf = (listings) => [...new Set(listings.map((one) => one.market))];
  const byMarket = (a, b) => { const rank = (id) => { const k = MARKETS.findIndex(([key]) => key === id); return k < 0 ? MARKETS.length : k; }; return rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0); };
  /** A store's name: Amazon's name in each of its marketplaces, side by side where they differ; where no line gives one, its marketplaces'. */
  const storeName = (listings) => {
    const markets = marketsOf(listings).sort(byMarket);
    const amazon = [...new Set(markets.map((one) => listings.find((L) => L.market === one && L.storeName !== undefined)?.storeName).filter(Boolean))];
    return (amazon.length > 0 ? amazon : markets.map(marketName)).join(w(", ", "、"));
  };
  const openOf = (L) => (L.gone ? [] : L.problems.filter((one) => one.done === undefined));
  /** A listing held on none of its days on record, Amazon's and the guard's own each counted once: how many, and whether another seller holds it at the last check. One day alone says nothing, nor does a listing one of whose days is not read as it stands now. */
  function neverHeld(L) {
    if (!S.whole || !daysNow().every((d) => L.shares.has(keyOf(d)) || utcDates(d).flatMap((date) => dayFiles.get(date) ?? []).every(fresh))) return undefined;
    const days = new Map([...L.shares].map(([key, share]) => [key, share > 0]));
    for (const [key, { won }] of byDay(L).won) days.set(key, days.get(key) === true || won > 0);
    const last = L.checks.at(-1);
    return days.size < 2 || [...days.values()].includes(true) ? undefined : h("p", { class: "bb-line" }, W.never(days.size, last?.won === false && last.by !== undefined));
  }
  const worstOf = (listings) => dayKind(listings.flatMap(openOf));
  const urgencyOf = (listings) => Math.max(...listings.flatMap(openOf).map((one) => one.urgency));
  const waitsFirst = (listings) => [...listings.filter((one) => S.waits.has(one.file)), ...listings.filter((one) => !S.waits.has(one.file))];

  /** The days' figures of a set of listings: a day's figure is the mean of theirs that day, never 100 while one of them is under it. */
  function totalOf(listings) {
    const days = new Set(listings.flatMap((one) => [...one.shares.keys()]));
    const shares = new Map([...days].map((key) => [key, meanOf(listings.map((one) => one.shares.get(key) ?? null)) ?? null]).filter(([, v]) => v !== null));
    return { file: "all", asin: "", market: "", name: W.all(), gone: false, shares, problems: [], unsaid: [], checks: [], found: [], checked: checkedOf(listings, (day) => (days.has(day) ? undefined : day)) };
  }
  /** A listing's checks by day, `on`, and those won and made of a day that has a finding, `won`: sorted once for each reading of its files. They stand in order of time, so a day is asked for only where the one before has ended. */
  const sorted = new WeakMap();
  function byDay({ checks }) {
    let days = sorted.get(checks), end = 0, key;
    if (days !== undefined) return days;
    sorted.set(checks, (days = { on: new Map(), won: new Map() }));
    for (const one of checks) {
      if (+one.at >= end) { end = new Date(one.at).setHours(24, 0, 0, 0); days.on.set((key = keyOf(one.at)), []); }
      days.on.get(key).push(one);
      if (typeof one.won !== "boolean") continue;
      const day = days.won.get(key) ?? { won: 0, made: 0 };
      days.won.set(key, { won: day.won + one.won, made: day.made + 1 });
    }
    return days;
  }
  /** The guard's own checks of a set of listings, by what `of` calls their day, none left out: the mean of the listings' shares of checks won, and the most checks one listing had. */
  function checkedOf(listings, of) {
    const found = new Map();
    for (const one of listings) {
      const own = new Map();
      for (const [day, { won, made }] of byDay(one).won) { const key = of(day), was = own.get(key); if (key !== undefined) own.set(key, { won: won + (was?.won ?? 0), made: made + (was?.made ?? 0) }); }
      for (const [key, { won, made }] of own) { const all = found.get(key) ?? { v: [], made: 0 }; found.set(key, all); all.v.push(wonOf(won, made)); all.made = Math.max(all.made, made); }
    }
    return new Map([...found].map(([key, { v, made }]) => [key, { v: meanOf(v), made }]));
  }
  /** A store's figure over the last `span` days, beside the other stores'; a piece of one store alone has none: Amazon's mean, never 100 while one figure in it is under it; with none of Amazon's, the guard's own checks and how many; else —. */
  function spanFigure(listings, span) {
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const keys = Array.from({ length: span }, (_, n) => { const d = new Date(today); d.setDate(d.getDate() - n); return keyOf(d); });
    const mean = meanOf(listings.flatMap((one) => keys.map((key) => one.shares.get(key) ?? null)));
    const own = mean === undefined ? checkedOf(listings, (day) => (keys.includes(day) ? "span" : undefined)).get("span") : undefined;
    return own ? `${own.v}%${W.checks(own.made)}` : mean === undefined ? "—" : `${mean}%`;
  }

  /** A problem's row, open or handled: its mark, its name, cx's line where cx settled it, where it is and when; a press opens its card in the Inbox. */
  function line(problem, where, v) {
    const handled = problem.done !== undefined;
    const how = !handled ? undefined : problem.done === "dismissed" ? W.dismissed() : W.how(problem.done);
    const when = !handled ? undefined : problem.doneAt === undefined ? how : W.at(how, md(problem.doneAt));
    const by = problem.byCx ? cxMark() : undefined;
    const under = [where, when].filter(Boolean);
    return h("li", {}, h("button", { type: "button", class: "bb-prob", "data-card": problem.file, onclick: () => void showCard(problem, v) },
      discOf(kindOf(problem)),
      h("span", { class: "bb-line-words" },
        h("span", { dir: "auto" }, problem.title),
        problem.did ? h("span", { class: "bb-did", dir: "auto" }, problem.did) : undefined,
        under.length ? h("span", { class: "bb-under" }, ...[where, when ? h("span", { class: "bb-when" }, by, when) : undefined].filter(Boolean).flatMap((part, n) => (n === 0 ? [part] : [dot, part]))) : undefined),
      icon(ON)));
  }

  function draw() {
    if (behind) assemble();
    current?.hide(false);
    current = undefined;
    const now = viewsNow(), every = [...S.listings, ...S.others], none = every.length === 0;
    const growing = none ? begun() : firstRun();
    // A card opened in place stands as the Inbox has it now; one the Inbox no longer has, or an Inbox that is off, closes it to its listing.
    let closed;
    if (shown !== null) {
      const at = every.flatMap((L) => L.problems).find((one) => one.file === shown.problem.file);
      if (at === undefined) { closed = shown; shown = null; } else shown.problem = at;
    }
    // One piece has the opened card, and the others give way to it.
    const over = shown === null ? undefined : ["start", "open", "listings", "listing", "done"].flatMap((show) => now.filter((v) => v.at.has(show)).map((v) => [v, show]))[0];
    for (const v of now) {
      const clear = () => { for (const show of v.at.keys()) fill(v, show); };
      v.at.get("start")?.toggleAttribute("data-beside", none && helped);
      if (!S.loaded || (none && !G.known)) clear();
      else if (growing) { fill(v, "start"); fill(v, "done"); grow(v); }
      else if (none) { clear(); if (!elsewhere()) fill(v, "start", [empty()]); }
      else if (over !== undefined) { clear(); if (v === over[0]) { fill(v, over[1], [cardView(shown)], false); v.at.get(over[1]).querySelector(".hc-all h2")?.focus({ preventScroll: true }); } }
      else drawView(v);
    }
    if (closed !== undefined && !none) {
      // Its listing's card, or where its store is folded, the store's head.
      const L = S.listings.find((one) => one.file === closed.of), v = closed.v;
      const at = document.getElementById(idOf(v, closed.of ?? ""))?.closest("article") ?? (L && v.at.get("listings")?.querySelectorAll(".bb-store")[v.stores.indexOf(storeOf(L))]);
      at?.querySelector("button")?.focus({ preventScroll: true });
      at?.scrollIntoView({ block: "nearest" });
    }
  }
  function drawView(v) {
    const every = [...S.listings, ...S.others].filter(v.has);
    const made = [];
    fill(v, "start");
    const all = S.listings.filter(v.has), setups = v.all ? G.setups : [];
    const keys = [...new Set(all.map(storeOf).filter(Boolean))];
    const many = keys.length >= 2;
    const nameOf = new Map(keys.map((key) => [key, storeName(all.filter((one) => storeOf(one) === key))]));
    // Two stores whose names read the same (one brand in two regions): each adds the marketplaces of its own listings, as its cards name them.
    // So does each fold of a store that has several, unless the marketplace is all its name.
    const plain = new Map(nameOf);
    for (const key of keys) if (keys.some((other) => other !== key && plain.get(other) === plain.get(key)) || (keys.some((other) => other !== key && other.split("~")[0] === key.split("~")[0]) && plain.get(key) !== marketName(key.split("~")[1])))
      nameOf.set(key, `${nameOf.get(key)}${dot}${marketsOf(all.filter((one) => storeOf(one) === key)).sort(byMarket).map(marketName).join(w(", ", "、"))}`);
    const apart = (L) => !MARKETS.some(([key]) => key === L.market) || marketsOf(all.filter((one) => (many ? storeOf(one) === storeOf(L) : true))).length > 1;
    const whereOf = (L) => [many && storeOf(L) !== undefined ? nameOf.get(storeOf(L)) : undefined, apart(L) || (many && storeOf(L) === undefined) ? marketName(L.market) : undefined].filter(Boolean).join(dot) || undefined;

    // The board's own card: the three figures, the strip of every listing together, and the problems still open.
    const shareFigure = h("dd", {}, "—");
    const figure = (name, value) => h("div", { class: "bp-figure" }, h("dt", {}, name), value);
    // A card that names no store stands on each store's listing it may be of, and is one card here: counted once, under its marketplace alone.
    const once = (rows) => { const seen = new Map(); for (const row of rows) { const was = seen.get(row.problem.file); seen.set(row.problem.file, was === undefined ? row : { ...was, L: { ...was.L, store: undefined } }); } return [...seen.values()]; };
    const openOnes = once(every.flatMap((L) => openOf(L).map((problem) => ({ problem, L })))).sort((a, b) => b.problem.urgency - a.problem.urgency || b.problem.at - a.problem.at);
    const pcts = [];
    const total = cardOf(totalOf(all), undefined, v, { total: true, onMean: (mean, span) => {
      // Until every listings' file named is read, the figure stands as it does before any is known.
      shareFigure.textContent = mean === undefined || !S.whole ? "—" : `${mean}%`;
      for (const [listings, pct, said, whole = true] of pcts) { pct.textContent = whole ? spanFigure(listings, span) : "—"; said?.(); }
    } });
    made.push(total);
    // With no store nothing of Amazon's percentage can come: its figure and strip give way to what a store would bring.
    const noStore = all.length > 0 && all.every((L) => L.alone) && board.context?.connected?.[AMAZON] !== true;
    fill(v, "figures", [h("dl", { class: "bp-figures" }, noStore || v.store !== undefined ? undefined : figure(W.share(), shareFigure), figure(W.guarded(), h("dd", {}, S.whole && (all.length > 0 || !v.all) ? String(G.off ? 0 : all.filter((one) => !one.gone).length) : "—")), figure(W.todo(), h("dd", {}, S.said ? String(openOnes.length + setups.length) : "—")))]);
    // One key for as long as the view lives, so the keyboard stays on it over a draw.
    const way = noStore && unlinked() ? (v.way ??= toStore()) : undefined;
    if (way) way.textContent = W.connect();
    fill(v, "days", noStore ? [h("p", { class: "bb-quiet" }, W.storeWould()), way] : [all.length > 0 || v.all ? total.card : undefined]);
    // On a page of another tab that names no part of the Inbox's, no problem can be read, and none is said to be handled.
    const unread = elsewhere() && !inboxOn();
    // One that stands open `again` is closed in the Inbox, whose own card would say so: it is a row here.
    const inRows = carded() ? openOnes.filter(({ problem }) => problem.again) : openOnes, openRows = inRows.length > 0 ? h("div", { class: "entry bb-open" }, rowsInPlace(inRows, ({ problem, L }) => line(problem, whereOf(L), v), "sum", v)) : undefined;
    if (carded()) fill(v, "open", [asksOf([...setups, ...openOnes.filter(({ problem }) => !problem.again).map(({ problem }) => problem.file)], v), openRows]);
    else fill(v, "open", [openRows ?? (unread ? h("p", { class: "board-empty" }, "—") : undefined)], false);

    // The listings: past one store, each store's under its head, folded; a file not yet under a store under its marketplace's name.
    const cards = (listings, where, box) => { box.replaceChildren(...waitsFirst([...listings].sort((a, b) => byMarket(a.market, b.market))).map((one) => { const c = cardOf(one, where(one), v); made.push(c); return h("li", {}, c.card); })); };
    const market = (L) => (apart(L) ? marketName(L.market) : undefined);
    const parts = [];
    v.stores = [];
    if (!many || v.at.has("listing")) {
      const box = h("ul", { class: "bb-rows" });
      cards(all, market, box);
      parts.push(box);
    } else {
      const stores = keys.map((key) => ({ key, name: nameOf.get(key), listings: all.filter((one) => storeOf(one) === key) }))
        // Trouble first: an unhurried card is still before none.
        .sort((a, b) => Math.max(0, urgencyOf(b.listings)) - Math.max(0, urgencyOf(a.listings)) || a.name.localeCompare(b.name));
      v.stores = stores.map((store) => store.key);
      const section = h("section", { class: "bb-stores", "aria-label": W.stores() });
      for (const [k, store] of stores.entries()) {
        const id = idOf(v, `store-${k}`), isOpen = v.opened.has(`store:${store.key}`);
        const box = h("ul", { class: "bb-rows", id, hidden: !isOpen });
        const pct = h("span", { class: "bb-fold-pct" }, "—");
        const worst = worstOf(store.listings);
        const whole = S.whole, fine = whole && store.listings.some((L) => !L.gone) && store.listings.every((L) => L.gone || inOrder(L));
        const heard = () => [store.name, worst ? W.level(urgencyOf(store.listings)) : fine ? W.ok() : undefined, pct.textContent === "—" ? undefined : pct.textContent].filter(Boolean).join(w(", ", "，"));
        const toggle = h("button", { type: "button", class: "bb-fold", "aria-expanded": String(isOpen), "aria-controls": id },
          h("span", { class: "bb-fold-name" }, worst !== undefined ? discOf(worst) : fine ? discOf("ok") : blankMark(), h("span", { dir: "auto" }, store.name)), v.store === undefined ? pct : undefined);
        const named = () => toggle.setAttribute("aria-label", heard());
        named();
        if (v.store === undefined) pcts.push([store.listings, pct, named, whole]);
        let filled = false;
        const unfold = () => { if (filled) return; filled = true; const before = made.length; cards(store.listings, market, box); const fresh = made.slice(before), shared = {}; for (const one of fresh) one.measure(shared); for (const one of fresh) one.start(); };
        toggle.addEventListener("click", () => {
          const opening = box.hidden;
          box.hidden = !opening;
          toggle.setAttribute("aria-expanded", String(opening));
          if (opening) { v.opened.add(`store:${store.key}`); unfold(); } else v.opened.delete(`store:${store.key}`);
        });
        section.append(h("div", { class: "bb-store" }, h("h2", { class: "bb-fold-head" }, toggle), box));
        if (isOpen) { filled = true; cards(store.listings, market, box); }
      }
      parts.push(section);
      const loose = all.filter((one) => storeOf(one) === undefined);
      for (const key of marketsOf(loose).sort(byMarket)) {
        const box = h("ul", { class: "bb-rows" });
        cards(loose.filter((one) => one.market === key), () => undefined, box);
        parts.push(h("h2", { class: "bb-group" }, marketName(key)), box);
      }
    }

    // What was handled, by cx or by the seller, the newest first.
    const doneOnes = once(every.flatMap((L) => L.problems.filter((one) => one.done !== undefined).map((problem) => ({ problem, L }))))
      .sort((a, b) => (b.problem.doneAt ?? b.problem.at) - (a.problem.doneAt ?? a.problem.at));
    const some = v.all || every.length > 0;
    for (const show of ["listings", "listing"]) fill(v, show, some ? parts : []);
    if (v.at.has("helper") && !elsewhere()) { drawAdd(); if (helped) fill(v, "helper", [helper, under]); else fill(v, "helper", [under.firstChild && under], false); }
    fill(v, "done", some ? [h("h2", { class: "bp-head" }, W.done()),
      doneOnes.length ? h("div", { class: "entry" }, rowsInPlace(doneOnes, ({ problem, L }) => line(problem, whereOf(L), v), "done", v)) : h("p", { class: "board-empty" }, S.said ? W.noneDone() : "—")] : []);
    const shared = {};
    for (const one of made) one.measure(shared);
    for (const one of made) one.start();
  }
  // Drawn again once, however many pieces or settings of theirs change together.
  let soon = false;
  const drawSoon = () => { if (soon || loads === 0) return; soon = true; queueMicrotask(() => { soon = false; drawNow(); }); };
  let busy = false, begunAt = false;
  /** What needs the page to be there, once, as the first piece is placed. */
  function begin() {
    if (begunAt) return;
    begunAt = true;
    document.head.append(h("style", { id: PIECE }, STYLE));
    document.body.append(label);
    helped = customElements.get(PART) !== undefined && window.cxTaskRow !== undefined && reached("helpers") && !elsewhere();
    if (helped) helper = h(PART, { agent: "buy-box" });
    board.on("files", () => { changed = true; void load(); });
    // The context names the tabs the page reaches: with the Inbox gone from them no problem is said, and with it back its cards are read.
    // As cx comes to rest from this page's words, what it left is read.
    board.on("context", () => {
      const was = busy;
      busy = ours();
      if (busy && sent !== undefined) sent.begun = true;
      if (loads > 0) drawNow();
      if ((inboxOn() && !S.said) || (was && !busy)) void load();
    });
    void load();
  }
  customElements.define(PIECE, class extends HTMLElement {
    static observedAttributes = ["show", "marketplace", "store", "days", "asin"];
    connectedCallback() { pieces.add(this); begin(); drawSoon(); }
    disconnectedCallback() { pieces.delete(this); }
    attributeChangedCallback() { if (this.isConnected) drawSoon(); }
  });
})();
