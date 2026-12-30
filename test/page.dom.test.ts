// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, onTestFinished, vi } from "vitest";


const ROOT = process.cwd();
const PAGE = readFileSync(join(ROOT, "page", "buybox.html"), "utf8");
const KIT = readFileSync(join(ROOT, "node_modules", "@comchatx", "cx-board", "kit", "kit.js"), "utf8");
/** The parts' modules the board puts in the page before its own script, of the pinned packages: cx-schedule's rows and cx Helpers' card. */
const PARTS = [["cx-schedule", "task-row.js"], ["cx-subagents", "helper-card.js"]].map(([name, file]) => readFileSync(join(ROOT, "node_modules", "@comchatx", name!, "page", file!), "utf8"));
const GUARD = readFileSync(join(ROOT, "page", "guard.js"), "utf8");
/** What draws a page and what it places: before 0.13.0 the page's own script on its wrapper, since then the part's on the pieces it names. */
const drawnBy = (page: string): { SCRIPT: string; BODY: string } => { const own = /<script>([\s\S]*)<\/script>/.exec(page)?.[1]; return { SCRIPT: own ?? GUARD, BODY: /<body[^>]*>([\s\S]*?)(?:<script>|<\/body>)/.exec(page)![1]! }; };
/** A window defines an element's name once, and every page here is opened in one window: each has the part under a name of its own. */
let opens = 0;
let { SCRIPT, BODY } = drawnBy(PAGE);
/** Draws what `go` opens by the page 0.9.0 published, which goes from here with the page's reader of its files. */
const by090 = async <T,>(go: () => Promise<T>): Promise<T> => { ({ SCRIPT, BODY } = drawnBy(readFileSync(join(ROOT, "node_modules", "cx-featured-offer-0.9.0", "page", "buybox.html"), "utf8"))); try { return await go(); } finally { ({ SCRIPT, BODY } = drawnBy(PAGE)); } };
const US = "ATVPDKIKX0DER", CA = "A2EUQ1WTGCTBG2";

/** The loads the page has ended and the draws it has made, as its pieces count them; before 0.13.0 the page's element. */
const counts = (): { loads: number; draws: number } => { const at = (document.querySelector<HTMLElement>("#page > [show]") ?? document.getElementById("page")!).dataset; return { loads: Number(at["loads"] ?? 0), draws: Number(at["draws"] ?? 0) }; };
/** How often the page has asked for its own tab's list. */
const ownLists = (list: { mock: { calls: unknown[] } }): number => list.mock.calls.filter((call) => (call as unknown[])[0] === undefined).length;
/** Until every load the page began has ended: each load asks for its own tab's list once. */
const loadsEnded = async (list: { mock: { calls: unknown[] } }, each?: () => void): Promise<void> => {
  do { each?.(); await new Promise((done) => setTimeout(done, 5)); } while (counts().loads === 0 || counts().loads < ownLists(list));
};

/** The Inbox's tab, as cx-board-tasks declares it. */
const INBOX = "inbox";
/** What a test says of one listing: its lines, by the file they stand in, and its problems' cards, by name. */
type Listed = { lines: Record<string, object[]>; cards: Record<string, string> };
type Made = { files: Record<string, string>; cards: Record<string, string> };
/** A board: the listings' lines file by file, a line a fact, as the skill has them written, and the Inbox's cards of their problems. */
const boardOf = (given: Listed[]): Made => {
  const made: Made = { files: {}, cards: {} };
  for (const one of given) {
    for (const [file, facts] of Object.entries(one.lines)) made.files[file] = (made.files[file] ?? "") + facts.map((fact) => `${JSON.stringify(fact)}\n`).join("");
    Object.assign(made.cards, one.cards);
  }
  return made;
};
/** A file's time, another for other words. */
const stamp = (raw: string): number => [...raw].reduce((sum, one) => (sum * 31 + one.codePointAt(0)!) % 1_000_003, 7);
/** The proxy's bound on asks out at once (`pages-proxy.ts` `MOST_ASKS`): an ask past it is refused `busy`. */
const CAP = 32;
/**
 * `reach`: the board as one that lets the page reach the 帮手 tab, with that tab's files, as the platform's reach rule gives a page whose
 * package requires cx Helpers; absent, a board that names the Inbox alone. `reaches` in place of both is what the board names.
 * The Inbox holds a card for each problem of the listings given, unless `inbox` holds that card itself; `bare` is an Inbox that holds what
 * `inbox` says and nothing else.
 */
function open(given: Made | Record<string, never>, inbox: Record<string, string> = {}, locale = "en", width = 400, refuse = 0, reach?: { helpers: Record<string, string>; reaches?: unknown; wide?: boolean }, bare = false) {
  const { files: own, cards: said } = "files" in given ? given as Made : { files: {} as Record<string, string>, cards: {} };
  document.documentElement.dataset["locale"] = locale;
  document.body.className = "kit";
  const named = (text: string): string => text.replaceAll("cx-featured-offer-guard", `cx-featured-offer-guard-${opens}`);
  opens += 1;
  document.body.innerHTML = named(BODY);
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get(this: HTMLElement) { return this.classList.contains("bb-track") ? width : 0; } });
  const hearing: Record<string, ((value?: unknown) => void)[]> = {};
  let out = 0, most = 0;
  /** Each answer comes a moment later, as the frame's do, and an ask past the bound is refused. */
  const answer = async <T,>(value: () => T): Promise<T> => {
    if (out >= CAP) throw new Error("busy");
    out += 1; most = Math.max(most, out);
    try { await new Promise((done) => setTimeout(done, 1)); return value(); } finally { out -= 1; }
  };
  const helpers = new Map(Object.entries(reach?.helpers ?? {}));
  const cardsNow = (): Record<string, string> => ({ ...(bare ? {} : said), ...inbox });
  const board = {
    // `reaches: null` is a board without the reach rule, which names no `reaches` at all.
    context: { locale, ...(reach?.reaches === null ? {} : { reaches: reach === undefined ? [INBOX] : "reaches" in reach ? reach.reaches : ["helpers", INBOX] }) } as Record<string, unknown>,
    on: (name: string, listener: (value?: unknown) => void) => { (hearing[name] ??= []).push(listener); },
    list: vi.fn((given?: { tab?: string }) => answer(() => {
      if (given?.tab === "helpers") return [...helpers.keys()].map((file) => ({ file, modified: 1, size: 1 }));
      if (given?.tab === INBOX) return Object.entries(cardsNow()).map(([file, raw]) => ({ file, modified: stamp(raw), size: raw.length }));
      if (refuse > 0) { refuse -= 1; throw new Error("unreadable"); }
      return Object.entries(own).map(([file, raw]) => ({ file, modified: stamp(raw), size: raw.length }));
    })),
    read: vi.fn((file: string | { tab: string; file: string }) => answer(() => {
      const text = typeof file === "string" ? own[file] : file.tab === INBOX ? cardsNow()[file.file] : file.tab === "helpers" ? helpers.get(file.file) : undefined;
      if (text === undefined) throw new Error("no_file");
      return text;
    })),
    draft: vi.fn(async () => undefined),
    show: vi.fn(async () => undefined),
    quote: vi.fn(async () => "quoted"),
    write: vi.fn(async (at: { tab: string; file: string }, text: string) => { helpers.set(at.file, text); return { file: at.file, modified: 2, size: text.length }; }),
    send: vi.fn(async () => "sent"),
    markdown: vi.fn(async (text: string) => text.trim().split(/\n\s*\n/).map((one) => `<p>${one.trim()}</p>`).join("")),
    command: vi.fn(async (_name: string, _args: string) => "handled"),
  };
  // A page an earlier test opened still listens on this window: a press outside closes any day's card it left open, so its Escape does not take this page's.
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  Object.defineProperty(window, "cxBoard", { configurable: true, value: board });
  // The board's frame as narrow as its first width, or 全屏 past 63rem where `wide`.
  Object.defineProperty(window, "matchMedia", { configurable: true, value: (query: string) => ({ media: query, matches: reach?.wide === true, addEventListener: () => {}, removeEventListener: () => {} }) });
  new Function(KIT)();
  for (const part of PARTS) new Function(part)();
  new Function(named(SCRIPT))();
  return { board, most: () => most, tell: (name: string) => { for (const one of hearing[name] ?? []) one(); } };
}
afterEach(() => { document.body.replaceChildren(); vi.useRealTimers(); });
const settle = async (): Promise<void> => { for (let n = 0; n < 40; n += 1) await new Promise((done) => setTimeout(done, 2)); };

const pad = (n: number): string => String(n).padStart(2, "0");
/** The local day `n` days before today at `hour`. */
const day = (n: number, hour = 12): Date => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(hour, 0, 0, 0); return d; };
const dateKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const cardName = (d: Date, market: string, asin: string): string =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}-${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00-buybox-${market.toLowerCase()}-${asin.toLowerCase()}.md`;
const hourKey = (d: Date): string => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}`;
/** A check's own time as the skill now keys it: `YYYY-MM-DDTHH:MM:SSZ` in UTC. */
const checkKey = (d: Date): string => `${hourKey(d)}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}Z`;
const atMinute = (n: number, hour: number, minute: number): Date => { const d = day(n, hour); d.setMinutes(minute); return d; };
type Problem = { at: Date; level: number; title: string; done?: string; doneAt?: Date; did?: string };
/** A listing's lines and cards. A line that says nothing found, at the day's start, stands for each, since a listing is there by its lines alone. */
function listing(asin: string, marketplace: string, given: { sku?: string; store?: string; storeName?: string; shares?: Record<number, number>; problems?: Problem[]; checks?: [Date, boolean, string?][]; gone?: boolean } = {}): Listed {
  const who = { marketplace, asin, ...(given.sku ? { sku: given.sku } : {}), ...(given.store ? { store: given.store } : {}), ...(given.storeName ? { storeName: given.storeName } : {}) };
  const lines: Record<string, object[]> = {};
  const put = (file: string, fact: object): void => { (lines[file] ??= []).push({ ...who, ...fact }); };
  const check = (at: Date, found: object): void => put(`${checkKey(at).slice(0, 10)}.jsonl`, { at: checkKey(at), ...found });
  check(day(0, 0), {});
  for (const [at, won, by] of given.checks ?? []) check(at, { won, ...(by ? { by } : {}) });
  if (given.gone) check(atMinute(0, 0, 1), { gone: true });
  for (const [n, share] of Object.entries(given.shares ?? {})) put(`shares/${dateKey(day(Number(n))).slice(0, 7)}.jsonl`, { day: dateKey(day(Number(n))), share });
  const cards = Object.fromEntries((given.problems ?? []).map((one) => [cardName(one.at, marketplace, asin),
    `---\ntitle: ${JSON.stringify(one.title)}\nlevel: ${one.level}\n${given.store ? `store: ${JSON.stringify(given.store)}\n` : ""}${one.done ? `done: ${one.done}\n` : ""}${one.doneAt ? `doneAt: ${one.doneAt.toISOString()}\n` : ""}${one.did ? `did: ${JSON.stringify(one.did)}\n` : ""}---\nWhy.\n`]));
  return { lines, cards };
}
/** The listings' cards; the strip of every listing together on the board's card is not one. */
const cards = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>("article.bb-card")];
const blocks = (card: HTMLElement): HTMLButtonElement[] => [...card.querySelectorAll<HTMLButtonElement>(".bb-block")];
const feet = (card: HTMLElement): (string | null)[] => blocks(card).map((one) => one.getAttribute("data-p"));
/** The listing's head as drawn and heard: the state's mark before the SKU, and the heading's name for a screen reader. */
const head = (card: HTMLElement): string[] => [card.querySelector(".bb-top .bs-name > .bs-icon")!.getAttribute("data-k")!, card.querySelector(".bb-name")!.getAttribute("aria-label") ?? card.querySelector(".bb-name")!.textContent!];
/** The day card as drawn: its date, whether a rule stands under it, and a row a problem, its mark, title and, once over, the Inbox's word. */
const dayCard = (): (string | boolean)[] => { const tip = document.querySelector<HTMLElement>(".bb-tip2:not([hidden])")!; return [tip.querySelector(".bs-tip-date")!.textContent!, tip.querySelector(".bs-tip-rule") !== null, ...[...tip.querySelectorAll(".bs-tip-row, .bs-tip-state")].map((one) => [one.querySelector(".bs-icon")!.getAttribute("data-k"), ...[...one.querySelectorAll(".bs-tip-name, .bs-tip-end, .bs-tip-state > span")].map((part) => part.textContent)].join(" "))]; };

it("with no guarded listing, draws the start: a box with an example, and 开始, which sends the signed sentence where nothing is typed", async () => {
  const { board } = open({}, {}, "zh");
  await settle();
  expect([document.querySelector(".entry > .bb-empty > h2")!.textContent, document.querySelector<HTMLTextAreaElement>(".bb-empty textarea")!.placeholder]).toEqual(["还没有守护中的 listing", "例如：守住美国站卖得最好的三个，改价不超过 10%"]);
  document.querySelector<HTMLButtonElement>(".bb-empty button.primary")!.click();
  expect(board.send).toHaveBeenCalledWith("守住我的 Buy Box。", { stay: true });
  expect(document.querySelector(".bb-card")).toBeNull();
});

it("the page draws no head of its own: no last check's time and no 编辑, with the helper's card or without it", async () => {
  const L = listing("B000000001", US, { checks: [[day(1, 18), true, "Me"]] });
  for (const reach of [undefined, { helpers: Object.fromEntries([helperFile(["Check daily"])]) }]) {
    open(boardOf([L]), {}, "zh", 400, 0, reach);
    await settle();
    expect([document.body.textContent!.includes("上次检查"), document.body.textContent!.includes("编辑"), document.querySelector("#page > .bp-row")]).toEqual([false, false, null]);
  }
});

it("a day whose share is `null`, for which Amazon has no figure, is drawn as no data and counts in no mean; a figure that comes later takes its place", async () => {
  const L = listing("B000000001", US, { shares: { 1: 80, 2: 60 } });
  const [file] = Object.keys(L.lines).filter((name) => name === `shares/${dateKey(day(2)).slice(0, 7)}.jsonl`), of = { marketplace: US, asin: "B000000001", day: dateKey(day(2)) };
  L.lines[file!] = [{ ...of, share: null }, ...L.lines[file!]!.filter((line) => (line as { day: string }).day !== of.day)];
  open(boardOf([L]));
  await settle();
  expect([blocks(cards()[0]!).at(-3)!.getAttribute("data-v"), cards()[0]!.querySelector(".bb-pct")!.textContent]).toEqual(["none", "80%"]);
  document.body.replaceChildren();
  L.lines[file!]!.push({ ...of, share: 60 });
  open(boardOf([L]));
  await settle();
  expect([blocks(cards()[0]!).at(-3)!.getAttribute("data-v"), cards()[0]!.querySelector(".bb-pct")!.textContent]).toEqual(["part", "70%"]);
});

it("draws each day's foot from the problems' cards in the Inbox: the worst kind still open decides, purple only where every problem is handled; each card is read once, and none at a press", async () => {
  const L = listing("B000000001", US, { sku: "SKU-ONE", shares: { 1: 81.5, 2: 100, 3: 40 }, problems: [
    { at: day(1, 9), level: 2, title: "Warning yesterday" }, { at: day(1, 10), level: 3, title: "Urgent yesterday" },
    { at: day(2, 9), level: 2, title: "Warning two days ago" },
    { at: day(3, 9), level: 3, title: "Handled", done: "answered" }, { at: day(3, 10), level: 2, title: "Also handled", done: "read" },
  ] });
  const { board } = open(boardOf([L]));
  await settle();
  const [card] = cards();
  expect(card!.querySelector(".bb-name")!.textContent).toBe("SKU-ONE");
  expect(feet(card!).slice(-4)).toEqual(["done", "warn", "now", null]);
  // No problem lines under the strip: the worst open kind is the mark before the SKU, and the heading says it.
  expect([head(card!), card!.querySelectorAll(".bb-days ~ ul, .bb-asks, .bb-ask").length]).toEqual([["now", "SKU-ONE, Very urgent"], 0]);
  const inboxReads = (): number => board.read.mock.calls.filter(([file]) => typeof file !== "string").length;
  expect(inboxReads()).toBe(5);
  // The share of a day is its block's shade; a day with none is no data; the figure is the days' mean, never 100% with a day under it.
  expect(blocks(card!).slice(-4).map((one) => one.getAttribute("data-v"))).toEqual(["part", "full", "part", "none"]);
  expect(card!.querySelector(".bb-pct")!.textContent).toBe("74%");
  // A press in the page reads nothing of the Inbox: a problem handled there turns purple here at the Inbox's notice.
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  blocks(card!).at(-2)!.click();
  await settle();
  expect(inboxReads()).toBe(5);
});

it("a past day at 0% has its figure alone, no ✓ and no 正常; a day held in part says them as before", async () => {
  open(boardOf([listing("B000000001", US, { shares: { 1: 0, 2: 100, 3: 10 }, problems: [] })]), {}, "en");
  await settle();
  const card = (n: number) => { blocks(cards()[0]!).at(-1 - n)!.focus(); return dayCard(); };
  expect([card(1), card(2), card(3)].map(([head, ...rest]) => [String(head).split(" · ")[1], ...rest])).toEqual([["0%", false], ["100%", true, "ok Operational"], ["10%", true, "ok Operational"]]);
});

it("a day's card: its date over a rule, a row a problem with its mark, the Inbox's word at the right once it is over; a row opens its card in place; a quiet day says ✓ 正常; no arrow and no ×", async () => {
  const { board } = open(boardOf([listing("B000000001", US, { shares: { 1: 80, 2: 100 }, problems: [
    { at: day(1, 9), level: 2, title: "Lost at nine" }, { at: day(1, 10), level: 3, title: "Lost at ten" }, { at: day(1, 11), level: 2, title: "Read at eleven", done: "read" },
  ] })]), {}, "en");
  const md = (d: Date): string => `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]} ${d.getDate()}`;
  await settle();
  const card = cards()[0]!;
  const [quiet, busy] = blocks(card).slice(-3, -1);
  busy!.focus();
  expect(dayCard()).toEqual([`${md(day(1))} · 80%`, true, "now Lost at ten", "warn Lost at nine", "done Read at eleven Done"]);
  expect([document.querySelector(".bb-tip2:not([hidden])")!.hasAttribute("data-side"), document.querySelector(".bb-tip2 .bb-icon")]).toEqual([false, null]);
  document.querySelectorAll<HTMLButtonElement>(".bs-tip-row")[1]!.click();
  await settle();
  expect([board.show.mock.calls, board.read.mock.calls.at(-1)![0], document.querySelector(".hc-all h2")!.textContent]).toEqual([[], { tab: INBOX, file: cardName(day(1, 9), US, "B000000001") }, "Lost at nine"]);
  document.querySelector<HTMLButtonElement>('.hc-all [data-act="back"]')!.click();
  await settle();
  const [quiet2] = blocks(cards()[0]!).slice(-3, -1);
  quiet2!.focus();
  expect(dayCard()).toEqual([`${md(day(2))} · 100%`, true, "ok Operational"]);
  void quiet;
  // By touch the card opens with no ×: a tap elsewhere closes it.
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  busy!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
  expect(document.querySelector(".bb-tip2 .bb-icon, .bb-tip-x")).toBeNull();
});

it("a day pressed shows it by the hour in the seller's own time: held, lost, nobody's, or not checked; ✓ 正常 on an hour held alone; ‹ goes back", async () => {
  const L = listing("B000000001", US, { shares: { 1: 50 }, checks: [[day(1, 9), true, "My Store"], [day(1, 10), false, "Example Outlet"], [day(1, 11), false, "Example Outlet"], [day(1, 12), false], [day(1, 14), true]], problems: [{ at: day(1, 10), level: 3, title: "Lost at ten" }] });
  const file = `${checkKey(day(1, 13)).slice(0, 10)}.jsonl`;
  (L.lines[file] ??= []).push({ at: checkKey(day(1, 13)), marketplace: US, asin: "B000000001", failed: "no reply" });
  open(boardOf([L]));
  await settle();
  const card = cards()[0]!;
  blocks(card).at(-2)!.click();
  const hours = blocks(card);
  expect(hours).toHaveLength(24);
  expect(hours.slice(9, 16).map((one) => one.getAttribute("aria-label"))).toEqual(["09:00 · My Store", "10:00 · Example Outlet. Lost at ten (to do)", "11:00 · Example Outlet", "12:00 · 0% (1 check)", "13:00 · No data", "14:00 · 100% (1 check)", "15:00 · No data"]);
  expect([hours[9]!.dataset["v"], hours[10]!.dataset["v"], hours[10]!.dataset["p"], hours[13]!.dataset["v"], card.querySelector(".bb-pct")!.textContent]).toEqual(["full", "part", "now", "none", "50%"]);
  expect([9, 10, 11, 12, 13].map((n) => { hours[n]!.focus(); return dayCard().slice(2); })).toEqual([["ok Operational"], ["now Lost at ten"], [], [], []]);
  card.querySelector<HTMLButtonElement>(".bb-at button")!.click();
  expect(blocks(card)).toHaveLength(30);
});

it("an hour another offer of the seller's own won says so, not the seller's code a second time", async () => {
  for (const [locale, words] of [["en", "Another offer of yours"], ["zh", "你的另一个报价"]] as const) {
    open(boardOf([listing("B000000001", US, { shares: { 1: 50 }, checks: [[day(1, 9), true, "A2SELLER00001"], [day(1, 10), false, "A2SELLER00001"], [day(1, 11), false, "A3OTHER000001"]] })]), {}, locale);
    await settle();
    blocks(cards()[0]!).at(-2)!.click();
    expect(blocks(cards()[0]!).slice(9, 12).map((one) => one.getAttribute("aria-label"))).toEqual(["09:00 · A2SELLER00001", `10:00 · ${words}`, "11:00 · A3OTHER000001"]);
  }
});

it("a check that found another offer of the seller's own counts as held, in the day, the hour and the mark; one another seller won does not", async () => {
  const me = "A2SELLER00001", at = (hour: number, asin: string, sku: string, won: boolean, by: string) => ({ at: day(1, hour).toISOString(), marketplace: US, asin, sku, won, by });
  const lines = [at(9, "B000000001", "JARS", true, me), at(10, "B000000001", "JARS-MF", false, me), at(9, "B000000002", "BOWLS-MF", false, me), at(9, "B000000003", "TRAY", false, "A3OTHER000001")];
  const files: Record<string, string> = {};
  for (const line of lines) { const file = `${line.at.slice(0, 10)}.jsonl`; files[file] = `${files[file] ?? ""}${JSON.stringify(line)}\n`; }
  open({ files, cards: {} });
  await settle();
  const card = (sku: string) => cards().find((one) => one.textContent!.includes(sku))!;
  const said = (sku: string) => blocks(card(sku)).at(-2)!.getAttribute("aria-label")!.replace(/^.*? · /, "");
  expect(["JARS-MF", "BOWLS-MF", "TRAY"].map(said)).toEqual(["100% (2 checks)", "100% (1 check)", "0% (1 check)"]);
  expect(["JARS-MF", "BOWLS-MF", "TRAY"].map((sku) => card(sku).querySelector('.bs-name .bs-icon[data-k="ok"]') !== null)).toEqual([true, true, false]);
  blocks(card("BOWLS-MF")).at(-2)!.click();
  const hour = blocks(card("BOWLS-MF"))[9]!;
  expect([hour.getAttribute("aria-label"), hour.dataset["v"]]).toEqual(["09:00 · Another offer of yours", "full"]);
});

it("a store's own id is learnt from that store's wins alone: a win of one store does not turn another's loss into a held Buy Box", async () => {
  const A = "A2SELLER00001", B = "A4SELLER00002", at = (store: string, asin: string, sku: string, won: boolean, by: string) => ({ at: day(1, 9).toISOString(), marketplace: US, asin, sku, won, by, store, storeName: `Store ${store}` });
  const lines = [at("a", "B000000001", "A-ONE", true, A), at("a", "B000000002", "A-TWO", false, A), at("b", "B000000001", "B-ONE", false, A), at("b", "B000000003", "B-THREE", true, B), at("b", "B000000004", "B-FOUR", false, B)];
  open({ files: { [`${lines[0]!.at.slice(0, 10)}.jsonl`]: lines.map((one) => `${JSON.stringify(one)}\n`).join("") }, cards: {} });
  await settle();
  for (const head of document.querySelectorAll<HTMLElement>('.bb-store[aria-expanded="false"], .bb-store [aria-expanded="false"]')) head.click();
  const card = (sku: string) => cards().find((one) => one.querySelector(".bb-name")?.textContent === sku)!;
  const stands = (sku: string) => [blocks(card(sku)).at(-2)!.getAttribute("aria-label")!.replace(/^.*? · /, ""), card(sku).querySelector('.bs-name .bs-icon[data-k="ok"]') !== null];
  expect(["A-ONE", "A-TWO", "B-ONE", "B-THREE", "B-FOUR"].map(stands)).toEqual([["100% (1 check)", true], ["100% (1 check)", true], ["0% (1 check)", false], ["100% (1 check)", true], ["100% (1 check)", true]]);
});

it("a month's file the board refuses leaves its days without a figure and without the word for none; read, they have both", async () => {
  const month = `shares/${checkKey(day(1)).slice(0, 7)}.jsonl`, page = open(boardOf([listing("B000000001", US, { shares: { 1: 50 }, checks: [[day(0, 0), true, "My Store"]] })]));
  const read = page.board.read.getMockImplementation()!;
  let refuse = true;
  const md = (d: Date): string => d.toLocaleDateString("en", { month: "short", day: "numeric" });
  page.board.read.mockImplementation((file: string | { tab: string; file: string }) => (refuse && file === month ? Promise.reject(new Error("unavailable")) : read(file)));
  await settle();
  const one = (): [string | null, string | null] => [blocks(cards()[0]!).at(-2)!.getAttribute("aria-label"), cards()[0]!.querySelector(".bb-pct")!.textContent];
  expect(one()).toEqual([md(day(1)), "—"]);
  refuse = false;
  await noticed(page.tell);
  expect(one()).toEqual([`${md(day(1))} · 50%`, "50%"]);
});

it("a check half written: a listing whose latest check got no answer has no ✓, nor its day, hour or store, before any card; one lost and one with no line yet stand as they are; the answer that comes later brings the ✓ back", async () => {
  const [a, b, c] = [listing("B000000001", US, { sku: "ONE", shares: { 1: 90 }, checks: [[atMinute(0, 0, 1), true, "Me"]] }), listing("B000000002", US, { sku: "TWO", shares: { 1: 90 }, checks: [[atMinute(0, 0, 1), true, "Me"], [atMinute(0, 0, 3), false, "Other"]] }), listing("B000000003", US, { sku: "THREE", shares: { 1: 90 }, checks: [[atMinute(0, 0, 1), true, "Me"]] })];
  const own = boardOf([a!, b!, c!]), file = `${checkKey(atMinute(0, 0, 3)).slice(0, 10)}.jsonl`, add = (minute: number, more: Record<string, unknown>): void => { own.files[file] += `${JSON.stringify({ at: checkKey(atMinute(0, 0, minute)), marketplace: US, asin: "B000000001", sku: "ONE", ...more })}\n`; };
  add(3, { failed: "no answer" });
  const { tell } = open(own);
  await settle();
  const card = (name: string): HTMLElement => cards().find((one) => one.textContent!.includes(name))!;
  const ticks = (): boolean[] => ["ONE", "TWO", "THREE"].map((name) => card(name).querySelector('.bs-name .bs-icon[data-k="ok"]') !== null);
  const today = (): (string | boolean)[] => { blocks(card("ONE")).at(-1)!.focus(); return dayCard(); };
  expect([ticks(), today()]).toEqual([[false, false, true], [`${today()[0]}`, false]]);
  expect(today()[0]).toContain("100% (1 check)");
  add(4, { won: true, by: "Me" });
  await noticed(tell);
  expect([ticks(), today().slice(1)]).toEqual([[true, false, true], [true, "ok Operational"]]);
  // Its hour and its store's head, on a store of one listing beside another.
  for (const answered of [false, true]) {
    const two = boardOf([listing("B000000001", US, { store: "na", storeName: "Home", shares: { 1: 80 }, checks: [[atMinute(0, 0, 1), true, "Me"]] }), listing("B000000002", "A1PA6795UKMFR9", { store: "eu", storeName: "Euro", shares: { 1: 70 } })]);
    for (const [minute, found] of [[3, { failed: "no answer" }], ...(answered ? [[4, { won: true, by: "Me" }]] : [])] as [number, object][]) two.files[file] += `${JSON.stringify({ at: checkKey(atMinute(0, 0, minute)), marketplace: US, asin: "B000000001", store: "na", storeName: "Home", ...found })}\n`;
    const { board } = open(two);
    await loadsEnded(board.list);
    const store = [...document.querySelectorAll<HTMLButtonElement>(".bb-fold")].find((one) => one.textContent!.includes("Home"))!;
    expect(store.getAttribute("aria-label")).toBe(answered ? "Home, Operational, 80%" : "Home, 80%");
    store.click();
    blocks(cards()[0]!).at(-1)!.click();
    blocks(cards()[0]!)[0]!.focus();
    expect(dayCard().includes("ok Operational")).toBe(answered);
  }
});

it("a day opened stays open when the board's files change and the page draws again; ‹ closes it for good", async () => {
  const own = boardOf([listing("B000000001", US, { shares: { 1: 50 }, checks: [[day(1, 9), true, "My Store"]] })]);
  const { tell } = open(own);
  await settle();
  blocks(cards()[0]!).at(-2)!.click();
  const file = `${checkKey(day(1, 10)).slice(0, 10)}.jsonl`;
  own.files[file] += `${JSON.stringify({ at: checkKey(day(1, 10)), marketplace: US, asin: "B000000001", won: false, by: "Other" })}\n`;
  await noticed(tell);
  const card = cards()[0]!;
  expect([blocks(card).length, blocks(card)[9]!.getAttribute("aria-label"), blocks(card)[10]!.getAttribute("aria-label"), card.querySelector(".bb-at button") !== null]).toEqual([24, "09:00 · My Store", "10:00 · Other", true]);
  card.querySelector<HTMLButtonElement>(".bb-at button")!.click();
  await noticed(tell);
  expect(blocks(cards()[0]!)).toHaveLength(30);
});

it("the strip shows 15, 30, 60 or 90 days by its width, as status.claude.com does, with 15 under its thinnest bar", async () => {
  const L = boardOf([listing("B000000001", US)]);
  const seen: number[] = [];
  for (const width of [200, 400, 600, 900]) { open(L, {}, "en", width); await settle(); seen.push(blocks(cards()[0]!).length); }
  expect(seen).toEqual([15, 30, 60, 90]);
  expect(cards()[0]!.querySelector(".bb-span")!.textContent).toBe("90 days agoToday");
});

it("a listing no longer in the store says so and lists no problem; past one marketplace, each card names its own on its line, those with a problem open first, under no group", async () => {
  open(boardOf([
    listing("B000000001", US, { sku: "US-ONE" }),
    listing("B000000002", US, { sku: "US-GONE", gone: true, problems: [{ at: day(1), level: 3, title: "Old" }] }),
    listing("B000000001", CA, { sku: "CA-ONE", problems: [{ at: day(1), level: 2, title: "Lost in Canada" }] }),
  ]), {}, "zh");
  await settle();
  const page = document.getElementById("page")!;
  expect([...page.querySelectorAll(".bb-group, article .bb-name, article .bb-where, article .bb-line")].map((one) => one.textContent)).toEqual(["CA-ONE", "加拿大站", "US-ONE", "美国站", "US-GONE", "美国站", "已不在店铺中"]);
  expect(head(cards().find((one) => one.textContent!.includes("US-GONE"))!)).toEqual([null, "US-GONE，美国站"]);
});

it("draws every one of 300 listings in three marketplaces with the board's bound on asks out at once enforced, and keeps fewer out than it", async () => {
  const many = boardOf([US, CA, "A1AM78C64UM0Y8"].flatMap((market) => Array.from({ length: 100 }, (_, n) => listing(`B${String(n).padStart(9, "0")}`, market, { sku: `${market.slice(0, 2)}-${n}` }))));
  const { most } = open(many, {}, "en", 200);
  await vi.waitFor(() => expect(cards()).toHaveLength(300), { timeout: 20_000 });
  expect(document.querySelectorAll(".bb-group, .bb-fold")).toHaveLength(0);
  expect(most()).toBeLessThan(CAP);
}, 60_000);


/** Until the load a notice begins has ended. */
const noticed = async (tell: (name: string) => void, name = "files"): Promise<void> => { const before = counts().loads; tell(name); while (counts().loads === before) await new Promise((done) => setTimeout(done, 5)); };
/** The board's card's problems, or the done ones: each its mark, title and what cx did. */
const rows = (where: string): (string | undefined)[][] => [...document.querySelectorAll<HTMLElement>(`${where} .bb-prob[data-card]`)].map((one) => [one.querySelector(".bs-icon")!.getAttribute("data-k")!, one.querySelector(".bb-line-words > span")!.textContent!, one.querySelector(".bb-did")?.textContent ?? undefined]);

/** The board's card's three figures. */
const sums = (): string[] => [...document.querySelectorAll(".bp-figures dd")].map((one) => one.textContent!);

it("a problem's title, urgency and whether it is done are its Inbox card's; a mark made in the Inbox shows at its notice, that card alone read again", async () => {
  const at = [day(1, 9), day(1, 10), day(2, 9), day(3, 9)] as const, name = (n: number): string => cardName(at[n]!, US, "B000000001");
  const inbox: Record<string, string> = {
    [name(0)]: '---\ntitle: "The title now: \\"1\\""\nlevel: 3\n---\nWhy.\n',
    [name(1)]: '---\ntitle: \'Ticked in the seller\'\'s Inbox\'\nlevel: 3\ndone: read\ndoneAt: 2026-12-01T00:00:00.000Z\nby: "person-1"\n---\nWhy.\n',
    [name(2)]: "---\nlevel: 2\ndone: read\ndoneAt: 2026-12-02T00:00:00.000Z\ndid: Price to $18.99, held again at 09:10\n---\n# Settled now\n\nWhy.\n",
    "20261201-000000-something-else.md": "---\ntitle: Not the guard's\nlevel: 3\n---\n",
  };
  const { board, tell } = open(boardOf([listing("B000000001", US)]), inbox);
  await loadsEnded(board.list);
  expect(rows(".bb-open")).toEqual([["now", 'The title now: "1"', undefined]]);
  expect(rows(".bb-done")).toEqual([["done", "Settled now", "Price to $18.99, held again at 09:10"], ["done", "Ticked in the seller's Inbox", undefined]]);
  board.read.mockClear();
  inbox[name(0)] = inbox[name(0)]!.replace("level: 3", "level: 3\ndone: read\ndoneAt: 2026-12-03T00:00:00.000Z");
  await noticed(tell);
  expect([rows(".bb-open"), rows(".bb-done")[0], sums()[2]]).toEqual([[], ["done", 'The title now: "1"', undefined], "0"]);
  expect(board.read.mock.calls.map(([file]) => file)).toEqual([{ tab: INBOX, file: name(0) }]);
});

it("a level the seller changed in 收件箱 reaches the page at its notice, no check between; 常规 keeps the gold mark, is still open, and is heard by the Inbox's word", async () => {
  const at = day(1, 9), name = cardName(at, US, "B000000001");
  const inbox: Record<string, string> = { [name]: "---\ntitle: Lost at nine\nlevel: 3\n---\nWhy.\n" };
  const { board, tell } = open(boardOf([listing("B000000001", US, { problems: [{ at, level: 3, title: "Lost at nine" }] })]), inbox);
  await loadsEnded(board.list);
  const now = (): unknown[] => [feet(cards()[0]!).at(-2), head(cards()[0]!), sums()[2]];
  expect(now()).toEqual(["now", ["now", "B000000001, Very urgent"], "1"]);
  for (const [level, word] of [["2", "Urgent"], ["1", "Routine"]] as const) {
    inbox[name] = `---\ntitle: Lost at nine\nlevel: ${level}\n---\nWhy.\n`;
    await noticed(tell);
    expect(now()).toEqual(["warn", ["warn", `B000000001, ${word}`], "1"]);
  }
  document.querySelector<HTMLButtonElement>(".bb-open .bb-prob")!.click();
  await settle();
  expect(view().slice(0, 3)).toEqual(["", "Lost at nine", "Routine"]);
  // The card opened in place says it is done once it is ticked in the Inbox.
  inbox[name] = `---\ntitle: Lost at nine\nlevel: 1\ndone: read\n---\nWhy.\n`;
  await noticed(tell);
  expect(view().slice(0, 3)).toEqual(["", "Lost at nine", "Done"]);
});

it("where the Inbox is off, the page says no problem and nothing in its place: no foot, no ✓ on a listing, a store or a day, and — for the counts; with the Inbox back, its cards are read", async () => {
  const own = boardOf([
    listing("B000000001", US, { store: "na", storeName: "Home", shares: { 1: 80, 2: 90 }, problems: [{ at: day(1, 9), level: 3, title: "Lost" }, { at: day(2, 9), level: 2, title: "Done one", done: "read" }], checks: [[day(1, 18), true, "Me"]] }),
    listing("B000000002", "A1PA6795UKMFR9", { store: "eu", storeName: "Euro", shares: { 1: 70 } })]);
  const { board, tell } = open(own, {}, "en", 400, 0, { helpers: {}, reaches: ["helpers"] });
  await loadsEnded(board.list);
  expect([sums()[1], sums()[2], rows(".bb-open"), document.querySelector(".bb-done")!.textContent]).toEqual(["2", "—", [], "Done—"]);
  expect([...document.querySelectorAll(".bb-fold")].map((one) => [one.getAttribute("aria-label"), one.querySelector(".bs-icon")!.getAttribute("data-k")])).toEqual([["Euro, 70%", null], ["Home, 85%", null]]);
  document.querySelectorAll<HTMLButtonElement>(".bb-fold")[1]!.click();
  expect([feet(cards()[0]!).filter(Boolean), head(cards()[0]!)]).toEqual([[], [null, "B000000001"]]);
  blocks(cards()[0]!).at(-2)!.focus();
  expect(dayCard().slice(1)).toEqual([false]);
  expect(document.body.textContent).not.toMatch(/Lost|Done one/);
  expect(board.list.mock.calls.some(([given]) => given?.tab === INBOX)).toBe(false);
  board.context["reaches"] = [INBOX];
  await noticed(tell, "context");
  expect([sums()[2], rows(".bb-open"), rows(".bb-done").length]).toEqual(["1", [["now", "Lost", undefined]], 1]);
  board.context["reaches"] = [];
  tell("context");
  expect([sums()[2], rows(".bb-open")]).toEqual(["—", []]);
});

it("a listing, and its store, has ✓ only while the Buy Box is held: a card dismissed or read with it still at somebody else lights none, nor does a listing never checked; a day with a lost check says no ✓", async () => {
  const lost = (at: Date, done?: string): Problem => ({ at, level: 3, title: "Lost", ...(done ? { done } : {}) });
  // Each: the listing's checks, its problems, and whether the ✓ is lit.
  for (const [checks, problems, lit] of [
    [[[day(0, 0), true, "Me"]], [], true], [[], [], false],
    [[[day(1, 8), true, "Me"], [day(1, 9), false, "Other"]], [], false],
    [[[day(1, 8), true, "Me"], [day(1, 9), false, "Other"]], [lost(day(1, 10), "dismissed")], false],
    [[[day(2, 8), false, "Other"], [day(1, 9), true, "Me"]], [lost(day(2, 10), "dismissed")], true],
    [[[day(2, 9), false, "Other"], [day(2, 12), true, "Me"], [day(1, 9), false, "Other"]], [lost(day(2, 10), "read")], false],
  ] as [[Date, boolean, string][], Problem[], boolean][]) {
    const own = boardOf([listing("B000000001", US, { store: "na", storeName: "Home", shares: { 1: 80 }, checks, problems }), listing("B000000002", "A1PA6795UKMFR9", { store: "eu", storeName: "Euro", shares: { 1: 70 } })]);
    const { board } = open(own);
    await loadsEnded(board.list);
    const store = [...document.querySelectorAll<HTMLButtonElement>(".bb-fold")].find((one) => one.textContent!.includes("Home"))!;
    expect([store.getAttribute("aria-label"), store.querySelector(".bs-icon")!.getAttribute("data-k")]).toEqual(lit ? ["Home, Operational, 80%", "ok"] : ["Home, 80%", null]);
    store.click();
    expect([sums()[2], head(cards()[0]!)[0]]).toEqual(["0", lit ? "ok" : null]);
    blocks(cards()[0]!).at(-2)!.focus();
    const lostThatDay = checks.some(([at, won]) => !won && at.getDate() === day(1).getDate());
    expect(dayCard().includes("ok Operational"), JSON.stringify(checks)).toBe(!lostThatDay);
    document.body.replaceChildren();
  }
});

it("a card open in place closes to its listing, the keyboard on it, when its file goes from the Inbox or the Inbox is switched off; where its store is folded, to that store's head", async () => {
  for (const how of ["gone", "off"]) for (const folded of [false, true]) {
    const at = day(1, 9), name = cardName(at, US, "B000000001"), inbox: Record<string, string> = { [name]: `---\ntitle: Lost at nine\nlevel: 3\n${folded ? "store: two\n" : ""}---\nWhy.\n` };
    const { board, tell } = open(boardOf([listing("B000000001", US, folded ? { store: "two", storeName: "Two" } : {}), listing("B000000002", US, folded ? { store: "one", storeName: "One" } : {})]), inbox, "en", 400, 0, undefined, true);
    await loadsEnded(board.list);
    document.querySelector<HTMLButtonElement>(".bb-open .bb-prob")!.click();
    await settle();
    expect(view()).toEqual(["", "Lost at nine", "Very urgent", "Why."]);
    if (how === "gone") { delete inbox[name]; await noticed(tell); } else { board.context["reaches"] = []; tell("context"); }
    expect([view(), document.body.textContent!.includes("Lost at nine"), sums()[2]]).toEqual([[], false, how === "gone" ? "0" : "—"]);
    if (folded) expect(document.activeElement!.textContent).toContain("Two");
    else expect(document.activeElement!.closest("article")!.querySelector(".bb-name")!.textContent).toBe("B000000001");
    document.body.replaceChildren();
  }
});

it("while the cards are being read the listings stand, the counts are — and no ✓ is lit for a listing whose card is not in; a card the board refuses is asked for again 3 s later", async () => {
  const at = day(1, 9), own = boardOf([listing("B000000001", US, { shares: { 1: 80 }, problems: [{ at, level: 2, title: "Lost" }] })]);
  const page = open(own);
  const read = page.board.read.getMockImplementation()!;
  let refuse = true;
  page.board.read.mockImplementation((file: string | { tab: string; file: string }) => (refuse && typeof file !== "string" ? Promise.reject(new Error("unreadable")) : read(file)));
  await loadsEnded(page.board.list);
  expect([sums()[1], sums()[2], head(cards()[0]!)[0], document.querySelector(".bb-done .board-empty")!.textContent]).toEqual(["1", "—", null, "—"]);
  refuse = false;
  while (counts().loads < 2) await new Promise((done) => setTimeout(done, 20));
  expect([sums()[2], head(cards()[0]!)[0]]).toEqual(["1", "warn"]);
}, 10_000);

it("the listings keep their places while the cards are read, and take the new order once, when all are", async () => {
  const own = boardOf([1, 2, 3, 4].map((n) => listing(`B00000000${n}`, US, { sku: `S${n}`, problems: n < 3 ? [] : [{ at: day(1, 9 + n), level: 2, title: `Lost ${n}` }] })));
  const page = open(own);
  const read = page.board.read.getMockImplementation()!;
  let hold = true;
  page.board.read.mockImplementation(async (file: string | { tab: string; file: string }) => {
    while (hold && typeof file !== "string" && file.file.includes("b000000004")) await new Promise((done) => setTimeout(done, 5));
    return read(file);
  });
  const names = (): string[] => cards().map((one) => one.querySelector(".bb-name")!.textContent!);
  await settle();
  page.tell("context");
  hold = false;
  await loadsEnded(page.board.list);
  expect(names()).toEqual(["S3", "S4", "S1", "S2"]);
  // A tick in the Inbox: the row stands where it was until the card is read, and moves once.
  const seen: string[] = [];
  const watch = new MutationObserver(() => { const now = names().join(); if (now !== "" && seen.at(-1) !== now) seen.push(now); });
  watch.observe(document.getElementById("page")!, { childList: true, subtree: true });
  const card = Object.keys(own.cards).find((one) => one.includes("b000000003"))!;
  own.cards[card] = own.cards[card]!.replace("level: 2", "level: 2\ndone: read");
  await noticed(page.tell);
  await settle();
  watch.disconnect();
  expect([names(), new Set(seen).size]).toEqual([["S4", "S1", "S2", "S3"], 1]);
});

it("a day or an hour with a problem and no percentage is headed by its date or hour alone; one with neither says no data", async () => {
  for (const [locale, none, stop] of [["en", "No data", ". "], ["zh", "暂无数据", "。"]] as const) {
    open(boardOf([listing("B000000001", US, { shares: { 1: 50 }, problems: [{ at: day(0, 9), level: 3, title: "Lost at nine" }] })]), {}, locale);
    await settle();
    const card = cards()[0]!;
    const [before, yesterday, today] = blocks(card).slice(-3);
    expect(before!.getAttribute("aria-label")).toMatch(new RegExp(` · ${none}$`));
    expect(yesterday!.getAttribute("aria-label")).toMatch(/ · 50%$/);
    today!.focus();
    const head = document.querySelector(".bb-tip-head")!.textContent!;
    expect(head).not.toContain(" · ");
    expect(today!.getAttribute("aria-label")).toBe(`${head}${stop}Lost at nine${locale === "en" ? " (to do)" : "（待处理）"}`);
    today!.blur();
    today!.click();
    const hours = blocks(card);
    expect(hours[9]!.getAttribute("aria-label")).toMatch(new RegExp(`^09:00${stop}Lost at nine`));
    expect(hours[8]!.getAttribute("aria-label")).toBe(`08:00 · ${none}`);
    hours[9]!.focus();
    expect(document.querySelector(".bb-tip-head")!.textContent).toBe("09:00");
    document.body.replaceChildren();
  }
});

const figures = (): string[] => [...document.querySelectorAll(".bb-sum .bp-figure")].map((one) => `${one.querySelector("dt")!.textContent} ${one.querySelector("dd")!.textContent}`);
const sumLines = (): string[] => [...document.querySelectorAll(".bb-open .bb-lines > li")].map((one) => one.textContent!);

it("the board's card: the Buy Box percentage of every listing together, how many are guarded and how many problems are open, over one strip of all", async () => {
  for (const [locale, words] of [["en", ["Buy Box percentage 74%", "Guarded listings 2", "To do 2"]], ["zh", ["Buy Box 百分比 74%", "守护中的 listing 2", "待处理 2"]]] as const) {
    open(boardOf([
      listing("B000000001", US, { shares: { 1: 100, 2: 100, 3: 40 }, problems: [{ at: day(1, 9), level: 2, title: "One" }, { at: day(2, 9), level: 3, title: "Two" }, { at: day(3, 9), level: 3, title: "Old", done: "read" }] }),
      listing("B000000002", US, { shares: { 1: 63, 3: 40 } }),
      listing("B000000003", US, { gone: true, shares: { 2: 100 }, problems: [{ at: day(1, 9), level: 3, title: "Gone" }] }),
    ]), {}, locale);
    await settle();
    expect(figures()).toEqual(words);
    // A day's figure is the mean of that day's: (100 + 63) / 2 rounds to 82, and never 100 while one of them is under it.
    const all = [...document.querySelectorAll<HTMLButtonElement>(".bb-sum .bb-block")];
    expect(all).toHaveLength(30);
    expect(all.slice(-4).map((one) => one.getAttribute("aria-label")!.split(" · ")[1])).toEqual(["40%", "100%", locale === "en" ? "82%" : "82%", locale === "en" ? "No data" : "暂无数据"]);
    expect(sumLines()).toEqual(locale === "en" ? ["Two", "One"] : ["Two", "One"]);
    document.body.replaceChildren();
  }
});

it("a day of the strip of all is not pressed into hours, and an open problem of the board's card opens its card in place", async () => {
  const { board } = open(boardOf([listing("B000000001", US, { shares: { 1: 50 }, problems: [{ at: day(1, 9), level: 3, title: "Lost" }] })]));
  await settle();
  const strip = [...document.querySelectorAll<HTMLButtonElement>(".bb-sum .bb-block")];
  strip.at(-2)!.click();
  expect(document.querySelectorAll(".bb-sum .bb-block")).toHaveLength(30);
  // Its day card says the date and the figure alone, as the sheet's does: no rule and no rows.
  strip.at(-2)!.focus();
  const tip = document.querySelector(".bb-sum .bb-tip2:not([hidden])")!;
  expect([tip.children.length, tip.querySelector(".bs-tip-date")!.textContent!.endsWith("50%")]).toEqual([1, true]);
  document.querySelector<HTMLButtonElement>(".bb-open .bb-lines .bb-prob")!.click();
  await settle();
  expect([board.show.mock.calls, board.read.mock.calls.at(-1)![0], document.querySelector(".hc-all h2")!.textContent]).toEqual([[], { tab: INBOX, file: cardName(day(1, 9), US, "B000000001") }, "Lost"]);
});

it("past three open problems, the board's card's 查看其余 opens the rest in place, the keyboard on the first of them, and stays open through a redraw", async () => {
  const problems = [1, 2, 3, 4, 5].map((n) => ({ at: day(n, 9), level: 2, title: `Warning ${n}` }));
  const { board, tell } = open(boardOf([listing("B000000001", US, { problems })]), {}, "zh");
  await settle();
  expect(sumLines()).toEqual(["Warning 1", "Warning 2", "Warning 3", "查看其余 2 项"]);
  document.querySelector<HTMLButtonElement>(".bb-open .bb-more")!.click();
  expect(sumLines()).toEqual(["Warning 1", "Warning 2", "Warning 3", "Warning 4", "Warning 5", "收起"]);
  expect(document.activeElement!.textContent).toBe("Warning 4");
  expect(board.show).not.toHaveBeenCalled();
  tell("files");
  await settle();
  expect(sumLines()).toHaveLength(6);
});

it("收起 / Show less folds each list back to its three rows, the keyboard on 查看其余, which asks to be in view; a redraw keeps it folded, and it opens again", async () => {
  const problems = (done: boolean) => [1, 2, 3, 4, 5].map((n) => ({ at: day(n + (done ? 10 : 0), 9), level: 2, title: `P${n}`, ...(done ? { done: "read", doneAt: day(n + 10, 10) } : {}) }));
  const { tell } = open(boardOf([listing("B000000001", US, { problems: [...problems(false), ...problems(true)] })]));
  await settle();
  const asked: unknown[] = [];
  vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(function (this: HTMLElement, how) { asked.push([this, how]); });
  onTestFinished(() => { vi.restoreAllMocks(); });
  for (const box of [".bb-open", ".bb-done"]) {
    const lines = (): string[] => [...document.querySelectorAll(`${box} .bb-lines > li`)].map((one) => one.textContent!), press = (): HTMLButtonElement => document.querySelector<HTMLButtonElement>(`${box} .bb-more`)!;
    press().click();
    expect([lines().length, press().textContent], box).toEqual([6, "Show less"]);
    press().click();
    expect([lines().length, press().textContent, document.activeElement === press(), asked.at(-1)], box).toEqual([4, "View 2 more", true, [press(), { block: "nearest" }]]);
    tell("files");
    await settle();
    expect(lines().length, box).toBe(4);
    press().click();
    expect(lines().length, box).toBe(6);
  }
  expect(asked).toHaveLength(2);
});

const doneLines = (): string[] => [...document.querySelectorAll(".bb-done .bb-lines > li")].map((one) => one.textContent!);

it("已处理: what cx settled carries cx's line of what it did and cx's mark before the day, the seller's the day alone, the newest first; none says so", async () => {
  Object.defineProperty(window, "CxCharacter", { configurable: true, value: undefined });
  const settledAt = day(1, 16), sellerAt = day(2, 10);
  open(boardOf([listing("B000000001", US, { sku: "SKU-ONE", problems: [
    { at: day(1, 15), level: 2, title: "Lost to a lower price", done: "read", doneAt: settledAt, did: "Price changed from $26.99 to $25.79; Buy Box back at 16:00." },
    { at: day(2, 9), level: 3, title: "Asked about the floor", done: "answered", doneAt: sellerAt },
    { at: day(3, 9), level: 2, title: "Dismissed one", done: "dismissed" },
    { at: day(0, 9), level: 2, title: "Still open" },
  ] })]), {}, "en");
  await settle();
  const md = (d: Date): string => `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]} ${d.getDate()}`;
  expect(document.querySelector(".bb-done h2")!.textContent).toBe("Done");
  expect(doneLines()).toEqual([
    `Lost to a lower pricePrice changed from $26.99 to $25.79; Buy Box back at 16:00.Done · ${md(settledAt)}`,
    `Asked about the floorAnswered · ${md(sellerAt)}`,
    "Dismissed oneDismissed",
  ]);
  expect([...document.querySelectorAll(".bb-done .bs-icon")].map((one) => one.getAttribute("data-k"))).toEqual(["done", "done", "done"]);
  open(boardOf([listing("B000000001", US, { problems: [{ at: day(0, 9), level: 2, title: "Open" }] })]), {}, "zh");
  await settle();
  expect([document.querySelector(".bb-done h2")!.textContent, document.querySelector(".bb-done .board-empty")!.textContent]).toEqual(["已处理", "暂无已处理"]);
});

const NEWS = (at: Date, more: Partial<Problem> = {}): Problem => ({ at, level: 2, title: "Card", ...more });
it("a card cx closed itself counts as open where a check made then or later found the Buy Box lost still and no other card of the listing's is open; what the seller closed stays closed, and so does a repair", async () => {
  const lost = atMinute(1, 9, 0), found = atMinute(1, 10, 0), later = atMinute(1, 10, 5), did = "Nothing changed; another seller holds it still.";
  const closed = (more: Partial<Problem>): Problem => NEWS(lost, { done: "read", doneAt: found, did, ...more }), seller = (done: string): Problem => NEWS(lost, { done, doneAt: found });
  const said: [string, [Date, boolean, string?][], Problem[], string, number][] = [
    ["closed at the check that found it lost still", [[lost, false, "Other"], [found, false, "Other"]], [closed({})], "1", 0],
    ["closed before that check", [[lost, false, "Other"], [later, false, "Other"]], [closed({})], "1", 0],
    ["the price changed after the check, and no check since", [[lost, false, "Other"]], [closed({ did: "Price to $18.99" })], "0", 1],
    ["held at the last check", [[found, false, "Other"], [later, true, "Me"]], [closed({})], "0", 1],
    ["marked as done by the seller", [[lost, false, "Other"], [later, false, "Other"]], [seller("read")], "0", 1],
    ["dismissed by the seller", [[lost, false, "Other"], [later, false, "Other"]], [seller("dismissed")], "0", 1],
    ["a newer card stands open", [[lost, false, "Other"], [later, false, "Other"]], [closed({}), NEWS(later)], "1", 1],
    ["the seller closed the newest", [[lost, false, "Other"], [later, false, "Other"]], [closed({}), NEWS(found, { done: "read", doneAt: later })], "0", 2],
  ];
  for (const [what, checks, problems, open_, done] of said) {
    open(boardOf([listing("B000000001", US, { checks, problems })]));
    await settle();
    expect([sums()[2], rows(".bb-open").length, rows(".bb-done").length], what).toEqual([open_, Number(open_), done]);
    document.body.replaceChildren();
  }
});

it("a card written at the check that found the Buy Box come back is no problem: it is not counted, marks no day, and the listing is in order; one whose own check is a loss, or not certain, stays, and so does any while the last check does not find it held", async () => {
  type Check = [Date, boolean | "failed", string?];
  const at = (hour: number, minute = 0, second = 0): Date => { const d = atMinute(1, hour, minute); d.setSeconds(second); return d; };
  const L = (hour: number, minute = 0, second = 0): Check => [at(hour, minute, second), false, "Other"], H = (hour: number, minute = 0, second = 0): Check => [at(hour, minute, second), true, "Me"], F = (hour: number): Check => [at(hour), "failed"];
  const said: [string, Check[], Date, "0" | "1"][] = [
    ["back at this check", [L(9), H(10)], at(10), "0"],
    ["written half a minute after it", [L(9), H(10)], at(10, 0, 30), "0"],
    ["lost at this check", [H(9), L(10)], at(10), "1"],
    ["held before and now", [H(9), H(10)], at(10), "1"],
    ["the loss an hour before it, still open", [L(9), H(10)], at(9), "1"],
    ["a loss, held again a minute and a half later", [L(9), H(9, 1, 30)], at(9), "1"],
    ["the same, and lost again since", [L(9), H(9, 1, 30), L(10)], at(9), "1"],
    ["a loss whose card came after the quick check that found it held", [L(9), H(9, 1, 30)], at(9, 2), "1"],
    ["named some seconds before the check that found the loss, after an older recovery", [L(8), H(9), L(10, 0, 20), H(11)], at(10), "1"],
    ["a check with no answer after a recovery", [L(8), H(9), F(10)], at(10), "1"],
    ["no answer between the loss and this check", [L(8), F(9), H(10)], at(10), "1"],
    ["back, and lost again since", [L(9), H(10), L(11)], at(10), "1"],
    ["back, and no answer since", [L(9), H(10), F(11)], at(10), "1"],
  ];
  for (const [what, checks, written, open_] of said) {
    const one = listing("B000000001", US, { checks: checks.filter((each): each is [Date, boolean, string?] => each[1] !== "failed"), problems: [NEWS(written)] });
    for (const [when] of checks.filter((each) => each[1] === "failed")) (one.lines[`${checkKey(when).slice(0, 10)}.jsonl`] ??= []).push({ marketplace: US, asin: "B000000001", at: checkKey(when), failed: "No answer" });
    // The card under its own second, which `cardName` leaves out.
    const [name, words] = Object.entries(one.cards)[0]!;
    one.cards = { [name.replace(/00(?=-buybox-)/, pad(written.getUTCSeconds()))]: words };
    open(boardOf([one]));
    await settle();
    expect([sums()[2], rows(".bb-open").length, rows(".bb-done").length], what).toEqual([open_, Number(open_), 0]);
    if (open_ === "1") expect(head(cards()[0]!)[0], what).toBe("warn"); else if (what === "back at this check") expect(head(cards()[0]!)[0]).toBe("ok");
    document.body.replaceChildren();
  }
});

it("已处理 draws cx's own figure as its mark where the board hands one, named cx", async () => {
  const figure = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  figure.append(document.createElementNS("http://www.w3.org/2000/svg", "g"));
  (figure.firstChild as Element).setAttribute("class", "cx-hands");
  Object.defineProperty(window, "CxCharacter", { configurable: true, value: { MARK_W: 22, BODY_BOX: { x: 0, y: 0, w: 113, h: 77 }, mount: () => ({ element: figure }) } });
  open(boardOf([listing("B000000001", US, { problems: [{ at: day(1, 9), level: 2, title: "Fixed", done: "read", doneAt: day(1, 10), did: "Lowered the price." }, { at: day(2, 9), level: 2, title: "Mine", done: "read", doneAt: day(2, 10) }] })]));
  await settle();
  const marks = [...document.querySelectorAll(".bb-done .bb-who")];
  expect(marks).toHaveLength(1);
  expect([marks[0]!.getAttribute("aria-label"), marks[0]!.querySelector(".cx-hands"), marks[0]!.querySelector("svg")!.getAttribute("viewBox")]).toEqual(["cx", null, "0 0 113 77"]);
  Object.defineProperty(window, "CxCharacter", { configurable: true, value: undefined });
});

it("past three settled, 已处理's 查看其余 opens the rest in place and the problem's line opens its card in place", async () => {
  const problems = [1, 2, 3, 4].map((n) => ({ at: day(n, 9), level: 2, title: `Done ${n}`, done: "read", doneAt: day(n, 10) }));
  const { board } = open(boardOf([listing("B000000001", US, { problems })]));
  await settle();
  expect(doneLines().at(-1)).toBe("View 1 more");
  document.querySelector<HTMLButtonElement>(".bb-done .bb-more")!.click();
  expect(doneLines()).toHaveLength(5);
  expect(document.activeElement!.textContent).toContain("Done 4");
  (document.activeElement as HTMLButtonElement).click();
  await settle();
  expect([board.show.mock.calls, board.read.mock.calls.at(-1)![0], document.querySelector(".hc-all h2")!.textContent]).toEqual([[], { tab: INBOX, file: cardName(day(4, 9), US, "B000000001") }, "Done 4"]);
});

const heads = (): string[] => [...document.querySelectorAll(".bb-fold")].map((one) => `${one.querySelector(".bs-icon")!.getAttribute("data-k")} ${one.textContent} ${one.getAttribute("aria-expanded")}`);

it("one store in one marketplace draws no head; every listing stands in one list", async () => {
  open(boardOf([listing("B000000001", US, { sku: "US-ONE", storeName: "Example Shop" }), listing("B000000002", US, { sku: "US-TWO", storeName: "Example Shop" })]));
  await settle();
  expect(heads()).toEqual([]);
  expect(cards().map((one) => one.querySelector(".bb-name")!.textContent)).toEqual(["US-ONE", "US-TWO"]);
});

it("two stores or more: a head for each store and marketplace, folded, the one in most trouble first, with Amazon's name, the colour of its worst open problem and its percentage; a press unfolds and folds it", async () => {
  open(boardOf([
    listing("B000000001", US, { store: "c-aaaaaaaa", storeName: "North Shop", sku: "N-US", shares: { 1: 100 }, problems: [{ at: day(1, 9), level: 2, title: "Warn" }] }),
    listing("B000000002", CA, { store: "c-aaaaaaaa", storeName: "North Shop CA", sku: "N-CA", shares: { 1: 50 } }),
    listing("B000000001", US, { store: "c-bbbbbbbb", storeName: "South Shop", sku: "S-US", shares: { 1: 80 }, problems: [{ at: day(1, 10), level: 3, title: "Urgent" }] }),
  ]), {}, "zh");
  await settle();
  expect(heads()).toEqual(["now South Shop80% false", "warn North Shop · 美国站100% false", "null North Shop CA · 加拿大站50% false"]);
  expect(cards()).toHaveLength(0);
  expect([document.querySelector(".bb-stores")!.getAttribute("aria-label"), ...[...document.querySelectorAll(".bb-fold")].map((one) => one.getAttribute("aria-label"))])
    .toEqual(["店铺", "South Shop，特急，80%", "North Shop · 美国站，加急，100%", "North Shop CA · 加拿大站，50%"]);
  const [, north] = [...document.querySelectorAll<HTMLButtonElement>(".bb-fold")];
  north!.click();
  expect(cards().map((one) => `${one.querySelector(".bb-name")!.textContent} ${one.querySelector(".bb-where")?.textContent}`)).toEqual(["N-US undefined"]);
  expect(north!.getAttribute("aria-expanded")).toBe("true");
  north!.click();
  expect(document.getElementById(north!.getAttribute("aria-controls")!)!.hidden).toBe(true);
  // The open problems on the board's card say whose store they are in.
  expect(sumLines()).toEqual(["UrgentSouth Shop", "WarnNorth Shop · 美国站"]);
});

it("lines from before the seller's second store name none: they are of the one store that has the listing; with two such stores, or none, they stand under no head, by the marketplace's name", async () => {
  open(boardOf([
    listing("B000000001", US, { sku: "ONE", shares: { 2: 90 } }), listing("B000000001", US, { store: "a", storeName: "North", shares: { 1: 80 } }),
    listing("B000000002", US, { store: "b", storeName: "South", sku: "TWO" }),
  ]));
  await settle();
  expect([heads().map((one) => one.split(" ")[1]), document.querySelectorAll(".bb-group").length, sums()[1]]).toEqual([["North85%", "South—"], 0, "2"]);
  open(boardOf([
    listing("B000000001", US, { sku: "OLD" }), listing("B000000001", US, { store: "a", storeName: "North" }), listing("B000000001", US, { store: "b", storeName: "South" }),
  ]));
  await settle();
  expect([heads().map((one) => one.split(" ")[1]), [...document.querySelectorAll(".bb-group")].map((one) => one.textContent), cards().map((one) => one.querySelector(".bb-name")!.textContent)]).toEqual([["North—", "South—"], ["United States"], ["OLD"]]);
});

it("two heads that read the same words each add the marketplaces of their own listings", async () => {
  open(boardOf([
    listing("B000000001", US, { store: "na", storeName: "Brand", sku: "US" }),
    listing("B000000001", "A1PA6795UKMFR9", { store: "eu", storeName: "Brand", sku: "DE" }),
  ]), {}, "zh");
  await settle();
  expect(heads().map((one) => one.replace(/—|\d+%/g, "").trim())).toEqual(["null Brand · 德国站 false", "null Brand · 美国站 false"]);
});

it("a store whose names are not read yet is headed by its marketplaces", async () => {
  open(boardOf([listing("B000000001", US, { store: "c-aaaaaaaa", sku: "A" }), listing("B000000002", CA, { store: "c-bbbbbbbb", sku: "B" })]), {}, "en");
  await settle();
  expect(heads().map((one) => one.split("—")[0]!.replace(/^null /, ""))).toEqual(["Canada", "United States"]);
});

it("a list the board refuses is not an empty tab: nothing is drawn, the start is not shown, and the tab is read again 3 s later", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const { board } = open(boardOf([listing("B000000001", US, { sku: "KEPT" })]), {}, "en", 400, 1);
  await vi.advanceTimersByTimeAsync(100);
  expect([document.querySelector(".bb-empty"), cards()]).toEqual([null, []]);
  const lists = (): number => board.list.mock.calls.filter(([given]) => given === undefined).length;
  expect(lists()).toBe(1);
  await vi.advanceTimersByTimeAsync(3000);
  await vi.advanceTimersByTimeAsync(100);
  expect(lists()).toBe(2);
  expect(cards().map((one) => one.querySelector(".bb-name")!.textContent)).toEqual(["KEPT"]);
});

it("a refused list after a drawn one keeps what was drawn", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const own = boardOf([listing("B000000001", US, { sku: "KEPT" })]);
  const { board, tell } = open(own);
  await vi.advanceTimersByTimeAsync(100);
  board.list.mockImplementationOnce(() => Promise.reject(new Error("unreadable")));
  tell("files");
  await vi.advanceTimersByTimeAsync(100);
  expect([document.querySelector(".bb-empty"), cards().map((one) => one.querySelector(".bb-name")!.textContent)]).toEqual([null, ["KEPT"]]);
  await vi.advanceTimersByTimeAsync(3100);
  expect(board.list.mock.calls.filter(([given]) => given === undefined).length).toBe(3);
});

it("a file the board refuses on a fresh open is not an empty store: no 开始 and no empty words, and the listing once the retry reads it", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const own = boardOf([listing("B000000001", US, { sku: "KEPT" })]);
  const { board } = open(own);
  const [file] = Object.keys(own.files);
  board.read.mockImplementationOnce(() => Promise.reject(new Error("board_unreadable")));
  await vi.advanceTimersByTimeAsync(100);
  expect([document.querySelector(".bb-empty"), document.body.textContent!.includes("Start"), cards()]).toEqual([null, false, []]);
  expect(board.read.mock.calls[0]![0]).toBe(file);
  await vi.advanceTimersByTimeAsync(3100);
  expect(cards().map((one) => one.querySelector(".bb-name")!.textContent)).toEqual(["KEPT"]);
});

it("a refused file after a drawn load keeps every listing it drew until the retry reads them all", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const own = boardOf([listing("B000000001", US, { sku: "ONE" }), listing("B000000002", US, { sku: "TWO" })]);
  const { board, tell } = open(own);
  await vi.advanceTimersByTimeAsync(100);
  const [file] = Object.keys(own.files);
  own.files[file!] += `${JSON.stringify({ at: checkKey(atMinute(0, 0, 2)), marketplace: US, asin: "B000000003", sku: "THREE", won: true })}\n`;
  board.read.mockImplementationOnce(() => Promise.reject(new Error("board_unreadable")));
  tell("files");
  await vi.advanceTimersByTimeAsync(100);
  expect(cards().map((one) => one.querySelector(".bb-name")!.textContent).sort()).toEqual(["ONE", "TWO"]);
  await vi.advanceTimersByTimeAsync(3100);
  expect(cards().map((one) => one.querySelector(".bb-name")!.textContent).sort()).toEqual(["ONE", "THREE", "TWO"]);
});

it("a list that answers empty draws the start at once", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  open({});
  await vi.advanceTimersByTimeAsync(100);
  expect(document.querySelector(".bb-empty")).not.toBeNull();
});

it("引用 at the end of a listing's head quotes its SKU, ASIN and marketplace, titled by its SKU and marketplace, and sends nothing", async () => {
  const { board } = open(boardOf([listing("B000000001", US, { sku: "SKU-ONE" })]), {}, "zh");
  await settle();
  const key = cards()[0]!.querySelector<HTMLButtonElement>(".bb-key")!;
  expect(key.getAttribute("aria-label")).toBe("引用“SKU-ONE · 美国站”");
  key.click();
  expect(board.quote).toHaveBeenCalledWith({ text: "SKU-ONE · B000000001 · 美国站", title: "SKU-ONE · 美国站" });
  expect(board.draft).not.toHaveBeenCalled();
});

it("draws today from today's own checks, which Amazon's report does not have yet: held at each, at some or at none, and nothing before the first; the figure stays the report's", async () => {
  const today = (won: boolean[]) => listing("B000000001", US, { shares: { 1: 80, 2: 100 }, checks: won.map((one, k): [Date, boolean, string] => [day(0, 9 + k), one, one ? "Me" : "Example Outlet"]) });
  for (const [won, v] of [[[true, true, true], "full"], [[true, false, true], "part"], [[false, false], "part"], [[], "none"]] as const) {
    open(boardOf([today([...won])]), {}, "zh");
    await settle();
    const [card] = cards();
    const last = blocks(card!).at(-1)!;
    expect([won.length, last.getAttribute("data-v")], JSON.stringify(won)).toEqual([won.length, v]);
    if (v === "part") expect(last.getAttribute("style")).toMatch(/--t:/);
    // Today is the checks' count, not a share: the card's figure is the report's days alone.
    expect(card!.querySelector(".bb-pct")!.textContent).toBe("90%");
  }
});

it("says a day of the guard's own checks as a percentage with the number of checks in brackets, one check in the singular, and never 100% with one lost", async () => {
  const one = (won: boolean[], locale: "zh" | "en") => { open(boardOf([listing("B000000001", US, { checks: won.map((each, k): [Date, boolean, string] => [atMinute(0, 9 + Math.floor(k / 60), k % 60), each, "Me"]) })]), {}, locale); };
  for (const [won, locale, line] of [[[true, false, true], "zh", "67%（3 次检查）"], [[true, false, true], "en", "67% (3 checks)"], [[true], "en", "100% (1 check)"], [[false], "en", "0% (1 check)"], [[false], "zh", "0%（1 次检查）"], [[false, ...Array<boolean>(299).fill(true)], "zh", "99%（300 次检查）"]] as const) {
    one([...won], locale);
    await settle();
    expect(blocks(cards()[0]!).at(-1)!.getAttribute("aria-label"), line).toContain(line);
  }
});

/** The 帮手 tab's files for the Buy Box helper: its own file with its instructions, a task copy, a job, each as cx Helpers writes them. */
const T0 = Date.now() - 3_600_000;
const iso = (ms: number): string => new Date(ms).toISOString();
function helperFile(rules: string[]): [string, string] {
  return ["agent-buy-box.md", `---\nkind: "agent"\nagent: "buy-box"\ntitle: ${JSON.stringify({ zh: "Buy Box 帮手", en: "Buy Box helper" })}\nface: 3\nsince: ${JSON.stringify(iso(T0))}\n---\n${rules.map((one) => `${one}\n`).join("")}`];
}
function taskCopy(id: string, name: string, more: Record<string, unknown> = {}): [string, string] {
  const facts = { kind: "task", type: "schedule", id, name, schedule: { type: "interval", every: "1h" }, enabled: true, runner: "buy-box", next: iso(Date.now() + 1_800_000), runs: [], ...more };
  return [`task-${id}.md`, `---\n${Object.entries(facts).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join("\n")}\n---\n`];
}
function job(run: string, title: string, state: string, at: number, ended?: number): [string, string] {
  const facts: [string, unknown][] = [["kind", "helper"], ["agent", "buy-box"], ["title", title], ["face", 3], ["state", state], ["at", iso(at)], ...(ended === undefined ? [] : [["ended", iso(ended)], ["took", 60]] as [string, unknown][]), ["run", run]];
  return [`20261215-0${run}-subagent-${run}.md`, `---\n${facts.map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join("\n")}\n---\n\nBuy Box check of every guarded listing\n`];
}
const GUARDED = boardOf([listing("B000000001", US, { sku: "ONE", problems: [{ at: day(0, 9), level: 2, title: "Open" }] }), listing("B000000002", US, { sku: "TWO" })]);
const helperCard = (): HTMLElement | null => document.querySelector(".bb-helper .hc-helper");
const order = (): string[] => [...document.getElementById("page")!.children].filter((one) => one.querySelector(":scope > .bb-open") === null && (one.matches("section") ? one.querySelector(":scope > :not(:empty)") !== null : one.childElementCount > 0)).map((one) => one.className.split(" ")[0]! || one.firstElementChild!.className.split(" ")[0]!);

it("the Buy Box helper's own card stands under the board's card, drawn by cx Helpers from the 帮手 tab it reaches, named for a screen reader as 帮手", async () => {
  const { board } = open(GUARDED, {}, "zh", 400, 0, { helpers: Object.fromEntries([helperFile(["降价超过 10% 先问我", "Buy Box 丢了马上告诉我"]), taskCopy("t1", "每小时检查 Buy Box")]) });
  await settle();
  expect(order()).toEqual(["entry", "bb-helper", "bb-list", "bb-done"]);
  expect(document.querySelector(".bb-helper")!.getAttribute("aria-label")).toBe("帮手");
  expect(helperCard()!.querySelector(".hc-name")!.textContent).toBe("Buy Box 帮手");
  expect([...document.querySelectorAll(".bb-helper .tk-row .tk-name")].map((one) => one.textContent)).toEqual(["每小时检查 Buy Box"]);
  // Every ask of the card named the 帮手 tab, the page's own the Inbox; the page wrote nothing there of its own.
  const named = board.list.mock.calls.filter(([given]) => given !== undefined).map(([given]) => given);
  expect([named.length > 0, named.every((given) => given!.tab === "helpers" || given!.tab === INBOX)]).toEqual([true, true]);
  expect(board.write).not.toHaveBeenCalled();
});

it("under 定时任务 the card prints the signed sentence, word for word, in each language", async () => {
  for (const [locale, words] of [["zh", "定时任务只在 cx 的电脑开机时运行，即你正在使用 cx 时，或在「cx 的电脑」卡片里把「自动关机」设为「永不」之后。"], ["en", "Scheduled tasks run only while cx's computer is on, that is, while you use cx or after you set Switch off when idle to Never on cx's computer card."]] as const) {
    open(GUARDED, {}, locale, 400, 0, { helpers: Object.fromEntries([helperFile([]), taskCopy("t1", "Hourly")]) });
    await settle();
    expect(document.querySelector(".bb-helper .hc-tasks .hc-note")!.textContent).toBe(words);
  }
});

it("the card with no instructions, with three and with eight; a task running, one switched off and one not yet run", async () => {
  for (const rules of [[], ["A", "B", "C"], ["1", "2", "3", "4", "5", "6", "7", "8"]]) {
    open(GUARDED, {}, "en", 400, 0, { helpers: Object.fromEntries([helperFile(rules), taskCopy("t1", "Hourly")]) });
    await settle();
    const said = [...helperCard()!.querySelectorAll(".hc-rules [data-rule], .hc-rules li, .hc-rules p")].map((one) => one.textContent);
    if (rules.length === 0) expect(helperCard()!.textContent).toContain("No instructions set.");
    else expect(said.join("|")).toContain(rules[0]!);
    if (rules.length === 8) expect(helperCard()!.textContent).toMatch(/View \d+ more/);
  }
  open(GUARDED, {}, "en", 400, 0, { helpers: Object.fromEntries([helperFile(["A"]),
    taskCopy("run", "Running", { runs: [{ status: "running", at: iso(Date.now() - 60_000) }] }),
    taskCopy("off", "Switched off", { enabled: false, next: undefined }),
    taskCopy("new", "Not yet run"),
    job("1", "Buy Box check", "working", Date.now() - 60_000)]) });
  await settle();
  const rows = [...document.querySelectorAll<HTMLElement>(".bb-helper .tk-row")];
  expect(rows.map((one) => one.querySelector(".tk-name")!.textContent).sort()).toEqual(["Not yet run", "Running", "Switched off"]);
  const off = rows.find((one) => one.querySelector(".tk-name")!.textContent === "Switched off")!;
  expect(off.querySelector('[data-act="tk-switch"]')!.getAttribute("aria-checked")).toBe("false");
});

it("a task row's ▶, switch and × each send the scheduler's cron once, through the board", async () => {
  const { board } = open(GUARDED, {}, "en", 400, 0, { helpers: Object.fromEntries([helperFile([]), taskCopy("t1", "Hourly")]) });
  await settle();
  const press = async (act: string) => { document.querySelector<HTMLButtonElement>(`.bb-helper [data-act="${act}"]`)!.click(); await settle(); };
  await press("tk-run");
  await press("tk-switch");
  await press("tk-delete");
  await press("tk-delete-yes");
  expect(board.command.mock.calls.filter(([name]) => name === "cron").map(([, args]) => args)).toEqual(["run t1", "disable t1", "delete t1"]);
});

it("a load asks for its tab, the Inbox, 定时任务 and 帮手 together, before any of them has answered, each once", async () => {
  const { board } = open({}, {}, "zh", 400, 0, { helpers: {}, reaches: [INBOX, "background-tasks", "helpers"] });
  expect(board.read).not.toHaveBeenCalled();
  expect(board.list.mock.calls.map(([given]) => given?.tab ?? "own").sort()).toEqual(["background-tasks", "helpers", INBOX, "own"].sort());
  await settle();
  expect(board.list.mock.calls.filter(([given]) => given?.tab === "background-tasks")).toHaveLength(1);
});

it("where the board lets the page reach no 帮手 tab, the page draws as it does without the card: no place kept, 添加守护 alone in its piece, nothing asked of 帮手", async () => {
  for (const reaches of [[], ["inbox"], "helpers", null]) {
    const { board } = open(GUARDED, {}, "zh", 400, 0, { helpers: Object.fromEntries([helperFile(["A"])]), reaches });
    await settle();
    expect([order(), document.querySelector(".bb-helper")]).toEqual([["entry", "bb-adding", "bb-list", "bb-done"], null]);
    expect(board.list.mock.calls.some(([given]) => given?.tab === "helpers")).toBe(false);
  }
  open(GUARDED, {}, "zh");
  await settle();
  expect(document.querySelector(".bb-helper")).toBeNull();
});

it("where the board puts one of the parts' modules on the page and not the other, the page draws without the card", async () => {
  const kept = (window as unknown as { cxTaskRow: unknown }).cxTaskRow;
  const last = PARTS.shift()!;
  delete (window as unknown as { cxTaskRow?: unknown }).cxTaskRow;
  try {
    open(GUARDED, {}, "zh", 400, 0, { helpers: Object.fromEntries([helperFile(["每天查一次"])]) });
    await settle();
    expect([order(), document.querySelector(".bb-helper")]).toEqual([["entry", "bb-adding", "bb-list", "bb-done"], null]);
  } finally { PARTS.unshift(last); (window as unknown as { cxTaskRow: unknown }).cxTaskRow = kept; }
});

it("「已完成 N 项」 and a finished job open inside the card on this page, nothing asks the board to turn, and Escape brings the keyboard back to the press", async () => {
  const { board } = open(GUARDED, {}, "en", 400, 0, { helpers: Object.fromEntries([helperFile([]), job("1", "Morning check", "done", T0, T0 + 60_000), job("2", "Noon check", "done", T0 + 120_000, T0 + 180_000)]) });
  await settle();
  const jobs = document.querySelector<HTMLButtonElement>('.bb-helper [data-act="jobs"]')!;
  jobs.focus();
  jobs.click();
  await settle();
  expect(document.querySelector(".bb-helper")!.textContent).toContain("Noon check");
  const row = document.querySelector<HTMLButtonElement>(".bb-helper .hc-runs button")!;
  row.focus();
  row.click();
  await settle();
  expect(board.show).not.toHaveBeenCalled();
  // Where the keyboard is at each step: the job opened, then each Escape, which the card's module takes back a view at a time.
  const at = (): string => `${document.activeElement?.closest(".hc-all")?.id.split("-")[0] ?? "card"} ${document.activeElement?.getAttribute("data-act") ?? document.activeElement?.id ?? document.activeElement?.tagName}`;
  const trail = [at()];
  for (let n = 0; n < 2; n++) {
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    trail.push(at());
  }
  expect(trail).toEqual([trail[0], "list open", "card jobs"]);
  expect(board.show).not.toHaveBeenCalled();
});

it("the page's ids take none the card's module keeps for itself", async () => {
  open(GUARDED, {}, "en", 400, 0, { helpers: Object.fromEntries([helperFile([])]) });
  await settle();
  const own = [...document.querySelectorAll("[id]")].filter((one) => !one.closest(".bb-helper")).map((one) => one.id);
  expect(own.length).toBeGreaterThan(0);
  expect(own.filter((id) => id === "said" || id === "whole-name" || /^(helper|tasks|rules|list|view|part|whole|ended|schedule)-/.test(id) || id.endsWith(".md"))).toEqual([]);
});

it("the helper's card keeps its place in the page at every width, so the keyboard reaches it after the board's card", async () => {
  open(GUARDED, {}, "en", 400, 0, { helpers: Object.fromEntries([helperFile([])]), wide: true });
  await settle();
  expect(order()).toEqual(["entry", "bb-helper", "bb-list", "bb-done"]);
});

it("reckons today again at each draw of a card: after midnight yesterday's checks are yesterday's count, and today has none, once the strip is drawn again", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const late = new Date(); late.setHours(23, 30, 0, 0);
  vi.setSystemTime(late);
  try {
    const at = (hour: number): Date => { const d = new Date(late); d.setHours(hour, 0, 0, 0); return d; };
    open(boardOf([listing("B000000001", US, { checks: [[at(9), true, "Me"], [at(10), false, "Example Outlet"], [at(11), true, "Me"]] })]), {}, "zh");
    await settle();
    expect(blocks(cards()[0]!).at(-1)!.getAttribute("aria-label")).toContain("67%（3 次检查）");
    // An hour on, past midnight: a day is opened and closed, and the strip is drawn again.
    vi.setSystemTime(new Date(late.getTime() + 3_600_000));
    blocks(cards()[0]!).at(-2)!.click();
    await settle();
    cards()[0]!.querySelector<HTMLButtonElement>(".bb-at button")!.click();
    await settle();
    const strip = blocks(cards()[0]!);
    expect([strip.at(-1)!.getAttribute("data-v"), strip.at(-1)!.getAttribute("aria-label")!.includes("次检查"), strip.at(-2)!.getAttribute("aria-label")!.includes("67%（3 次检查）")]).toEqual(["none", false, true]);
  } finally {
    vi.useRealTimers();
  }
});

it("counts every check of today, several in one hour, beside a check of before kept under its hour", async () => {
  open(boardOf([listing("B000000001", US, { checks: [...[[day(0, 8), true, "Me"]], ...[[atMinute(0, 9, 5), true, "Me"], [atMinute(0, 9, 25), false, "Example Outlet"], [atMinute(0, 9, 45), true, "Me"]]] as [Date, boolean, string][] })]), {}, "en");
  await settle();
  expect(blocks(cards()[0]!).at(-1)!.getAttribute("aria-label")).toContain("75% (4 checks)");
});

it("an hour of a day pressed is the share of its checks held, naming who held it at the hour's last check; an hour of before is its one check", async () => {
  open(boardOf([listing("B000000001", US, { checks: [...[[day(1, 10), true, "My Store"]], ...[[atMinute(1, 9, 5), true, "My Store"], [atMinute(1, 9, 25), false, "Example Outlet"], [atMinute(1, 9, 45), false, "Example Outlet"]]] as [Date, boolean, string][] })]));
  await settle();
  const card = cards()[0]!;
  blocks(card).at(-2)!.click();
  const hours = blocks(card);
  expect([hours[9]!.getAttribute("aria-label"), hours[9]!.dataset["v"]]).toEqual(["09:00 · Example Outlet", "part"]);
  expect(hours[9]!.getAttribute("style")).toMatch(/--t:/);
  expect([hours[10]!.getAttribute("aria-label"), hours[10]!.dataset["v"]]).toEqual(["10:00 · My Store", "full"]);
});


it("ten listings open with one read of the day's file for them all, and one of the month's shares", async () => {
  const { board } = open(boardOf(Array.from({ length: 10 }, (_, n) => listing(`B00000001${n}`, US, { shares: { 0: 90 }, checks: [[atMinute(0, 0, 5), n % 2 === 0, "Me"]] }))), {}, "en");
  await settle();
  expect(board.read.mock.calls.map(([file]) => String(file)).sort()).toEqual([`${checkKey(day(0, 0)).slice(0, 10)}.jsonl`, `shares/${dateKey(day(0)).slice(0, 7)}.jsonl`].sort());
  expect([cards().length, board.list.mock.calls.filter(([given]) => given === undefined).length]).toEqual([10, 1]);
});

it("a day Amazon's report has a figure for has its checks read when the day is opened and not before; days not drawn are never read", async () => {
  const shares = Object.fromEntries(Array.from({ length: 90 }, (_, n) => [n, 90]));
  const { board } = open(boardOf([listing("B000000001", US, { shares, checks: [[atMinute(1, 12, 0), true, "My Store"], [atMinute(2, 12, 0), true, "My Store"], [atMinute(5, 9, 5), true, "My Store"], [atMinute(5, 9, 45), false, "Example Outlet"], [atMinute(40, 9, 0), true, "My Store"], [atMinute(120, 9, 0), true, "My Store"]] })]));
  await settle();
  const read = (): string[] => board.read.mock.calls.map(([file]) => String(file)), fileOf = (at: Date): string => `${checkKey(at).slice(0, 10)}.jsonl`;
  for (const n of [5, 40, 120]) expect(read(), String(n)).not.toContain(fileOf(atMinute(n, 9, 5)));
  blocks(cards()[0]!).at(-6)!.click();
  await settle();
  const hours = blocks(cards()[0]!);
  expect([hours[9]!.getAttribute("aria-label"), hours[9]!.dataset["v"]]).toEqual(["09:00 · Example Outlet", "part"]);
  expect(read()).toContain(fileOf(atMinute(5, 9, 5)));
  for (const n of [40, 120]) expect(read(), String(n)).not.toContain(fileOf(atMinute(n, 9, 0)));
});

it("a past day opened on one listing, then on another: each names its own holder from the one day's file, read once", async () => {
  const shares = Object.fromEntries(Array.from({ length: 90 }, (_, n) => [n, 90])), at = atMinute(5, 9, 45);
  const { board } = open(boardOf([listing("B000000001", US, { sku: "A-ONE", shares, checks: [[at, false, "Outlet A"], [day(2), true, "Me"], [day(1), true, "Me"]] }), listing("B000000002", US, { sku: "B-TWO", shares, checks: [[at, false, "Outlet B"]] })]));
  await settle();
  const named = async (sku: string): Promise<string> => {
    const card = (): HTMLElement => cards().find((one) => one.querySelector(".bb-name")!.textContent === sku)!;
    blocks(card()).at(-6)!.click();
    await settle();
    return blocks(card())[9]!.getAttribute("aria-label")!;
  };
  // Once A's day has had the file read, B's same day, not opened, says no more than its own check in it: a loss.
  const word = (): boolean => { blocks(cards().find((one) => one.querySelector(".bb-name")!.textContent === "B-TWO")!).at(-6)!.focus(); return dayCard().includes("ok Operational"); };
  const before = word(), first = await named("A-ONE");
  expect([before, word()]).toEqual([false, false]);
  expect([first, await named("B-TWO")]).toEqual(["09:00 · Outlet A", "09:00 · Outlet B"]);
  expect(board.read.mock.calls.filter(([file]) => file === `${checkKey(at).slice(0, 10)}.jsonl`)).toHaveLength(1);
});

it("a day opened and closed again before its file is in says what the file holds once it is, with no press more", async () => {
  const shares = Object.fromEntries(Array.from({ length: 90 }, (_, n) => [n, 90])), at = atMinute(5, 9, 45);
  const { board } = open(boardOf([listing("B000000001", US, { shares, checks: [[at, false, "Outlet"], [day(2), true, "Me"], [day(1), true, "Me"]] })])), read = board.read.getMockImplementation()!;
  await loadsEnded(board.list);
  let goOn = (): void => {};
  const held = new Promise<void>((done) => { goOn = done; });
  board.read.mockImplementation(async (file: string | { tab: string; file: string }) => { await held; return read(file); });
  blocks(cards()[0]!).at(-6)!.click();
  document.querySelector<HTMLButtonElement>(".bb-at .bb-icon")!.click();
  goOn();
  await settle();
  blocks(cards()[0]!).at(-5)!.focus();
  blocks(cards()[0]!).at(-6)!.focus();
  expect(dayCard()).toEqual([expect.stringContaining("90%"), false]);
});

it("while a load goes on, a day has no word once a new loss's file is in, or its card is listed, though a day's card was opened a moment before", async () => {
  const shares = Object.fromEntries(Array.from({ length: 90 }, (_, n) => [n, 90])), then = `${checkKey(day(2)).slice(0, 10)}.jsonl`, month = `shares/${dateKey(day(0)).slice(0, 7)}.jsonl`;
  const now = checkKey(new Date()), today = `${now.slice(0, 10)}.jsonl`;
  for (const kind of ["file", "card"]) {
    const { files } = boardOf([listing("B000000001", US, { shares, checks: [[day(2), true, "Me"]] })]), cards_: Record<string, string> = {};
    for (const file of Object.keys(files)) if (!file.startsWith("shares/") && file !== then) delete files[file];
    // Today's file is there from the start and holds a win; its loss is written over it.
    files[today] = `${JSON.stringify({ at: now, marketplace: US, asin: "B000000001", won: true })}\n`;
    const { board, tell } = open({ files, cards: {} }, cards_), read = board.read.getMockImplementation()!, list = board.list.getMockImplementation()!;
    await loadsEnded(board.list);
    const word = (): boolean => { blocks(cards()[0]!).at(-2)!.focus(); blocks(cards()[0]!).at(-1)!.focus(); return dayCard().includes("ok Operational"); };
    const gate = (): { open: () => void; shut: Promise<void> } => { let go = (): void => {}; const shut = new Promise<void>((done) => { go = done; }); return { open: () => go(), shut }; };
    const first = gate(), last = gate();
    if (kind === "file") files[today] = `${JSON.stringify({ at: now, marketplace: US, asin: "B000000001", won: false, by: "Outlet" })}\n`;
    else cards_[`${now.slice(0, 19).replace(/[-:]/g, "").replace("T", "-")}-buybox-${US.toLowerCase()}-b000000001.md`] = "---\nlevel: 3\n---\n# Lost\n";
    files[month] += "\n";
    board.list.mockImplementation(async (given?: { tab?: string }) => { if (kind === "card" && given?.tab === INBOX) await first.shut; return list(given); });
    board.read.mockImplementation(async (one: string | { tab: string; file: string }) => { await (one === today ? first : last).shut; return read(one); });
    tell("files");
    await settle();
    // Not in yet, and asked: what is read says ✓.
    expect(word(), kind).toBe(true);
    first.open();
    await settle();
    expect(word(), kind).toBe(false);
    last.open();
    await loadsEnded(board.list);
    expect(word(), kind).toBe(false);
  }
});

it("a listing whose last check is in a day not read has no ✓, nor has its store; the day opened shows a loss and lights none, the keyboard staying in the day", async () => {
  const shares = Object.fromEntries(Array.from({ length: 90 }, (_, n) => [n, 90])), files = boardOf([
    listing("B000000001", US, { sku: "GUARDED", store: "two", storeName: "Two", shares, checks: [[day(2), true, "Me"], [day(1), true, "Me"]] }),
    listing("B000000002", CA, { sku: "STOPPED", store: "one", storeName: "One", shares, checks: [[day(5), false, "Outlet"]] }),
  ]).files;
  const { board } = open({ files, cards: {} });
  await loadsEnded(board.list);
  const store = (): string | null => [...document.querySelectorAll(".bb-fold")].find((one) => one.textContent!.includes("One"))!.getAttribute("aria-label"), stopped = (): HTMLElement => cards().find((one) => one.textContent!.includes("STOPPED"))!;
  document.querySelectorAll<HTMLButtonElement>('.bb-fold[aria-expanded="false"]').forEach((one) => one.click());
  expect([store(), head(stopped())[0]]).toEqual(["One, 90%", null]);
  blocks(stopped()).at(-6)!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
  await settle();
  expect([store(), head(stopped())[0], blocks(stopped()).length, stopped().contains(document.activeElement)]).toEqual(["One, 90%", null, 24, true]);
});

it("a store with only listings that are gone has no ✓ and no word; one with a listing still there goes by that one", async () => {
  const held: [Date, boolean, string][] = [[day(1), true, "Me"]], home = { store: "na", storeName: "Home", checks: held }, euro = { store: "eu", storeName: "Euro", checks: held };
  const { board } = open(boardOf([listing("B000000001", US, { ...home, gone: true }), listing("B000000002", "A1PA6795UKMFR9", euro), listing("B000000003", "A1PA6795UKMFR9", { ...euro, gone: true })]));
  await loadsEnded(board.list);
  expect([...document.querySelectorAll(".bb-fold")].map((one) => [one.querySelector("[dir]")!.textContent, one.querySelector(".bs-icon")!.getAttribute("data-k"), one.getAttribute("aria-label")!.includes("Operational")]).sort()).toEqual([["Euro", "ok", true], ["Home", null, false]]);
});

it("a day opened on a held check lights a ✓ only where every later day is read, and none where one of those shows a loss", async () => {
  const shares = Object.fromEntries(Array.from({ length: 90 }, (_, n) => [n, 90])), { board } = open(boardOf([
    listing("B000000001", US, { sku: "GUARDED", shares, checks: [[day(1), true, "Me"]] }),
    listing("B000000002", US, { sku: "STOPPED", shares, checks: [[day(8), true, "Me"], [day(5), false, "Outlet"]] }),
    listing("B000000003", US, { sku: "ENDED", shares, checks: [[day(4), true, "Me"]] }),
  ]));
  await loadsEnded(board.list);
  const card = (name: string): HTMLElement => cards().find((one) => one.textContent!.includes(name))!, marks = (): (string | null)[] => ["GUARDED", "STOPPED", "ENDED"].map((name) => head(card(name))[0] as string | null);
  const press = async (name: string, back: number): Promise<void> => { blocks(card(name)).at(-1 - back)!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })); await settle(); };
  expect(marks()).toEqual(["ok", null, null]);
  await press("STOPPED", 8);
  expect(marks()).toEqual(["ok", null, null]);
  await press("ENDED", 4);
  expect(marks()).toEqual(["ok", null, "ok"]);
  await press("STOPPED", 5);
  expect(marks()).toEqual(["ok", null, "ok"]);
});

it("a day whose file the board refuses is asked for once when opened, and again only at the next load, never at each draw", async () => {
  const shares = Object.fromEntries(Array.from({ length: 90 }, (_, n) => [n, 90])), at = atMinute(5, 9, 5), refused = `${checkKey(at).slice(0, 10)}.jsonl`;
  const { board, tell } = open(boardOf([listing("B000000001", US, { shares, checks: [[at, true, "My Store"], [day(2), true, "Me"], [day(1), true, "Me"]] })]));
  const read = board.read.getMockImplementation()!;
  board.read.mockImplementation(async (file: string | { tab: string; file: string }) => { if (file === refused) throw new Error("unavailable"); return read(file); });
  await settle();
  const asked = (): number => board.read.mock.calls.filter(([file]) => file === refused).length;
  blocks(cards()[0]!).at(-6)!.click();
  await settle();
  await new Promise((done) => setTimeout(done, 300));
  expect(asked()).toBe(1);
  tell("files");
  await settle();
  await new Promise((done) => setTimeout(done, 300));
  expect(asked()).toBeLessThanOrEqual(2);
});

/**
 * The same listings as 0.9.0 kept them, to be drawn the same: a marketplace's file with each listing's shares and its problems' cards by
 * name, the days' checks, Amazon's names of the stores. `own` is each listing in a file of its own with its checks in it, by the hour, as
 * before 0.7.1. `named` puts the store in the file's name.
 */
function older(given: Listed[], { stores, own = false, named = false }: { stores?: object; own?: boolean; named?: boolean } = {}): Record<string, string> {
  type Fact = { marketplace: string; asin: string; sku?: string; store?: string; at?: string; day?: string; share?: number; won?: boolean; by?: string; gone?: boolean };
  const markets: Record<string, { marketplace: string; store?: string; listings: Record<string, Record<string, any>> }> = {}, days: Record<string, Record<string, Record<string, object>>> = {};
  for (const { lines, cards } of given) for (const one of Object.values(lines).flat() as Fact[]) {
    const market = `${named && one.store ? `${one.store}~` : ""}${one.marketplace}`, L = ((markets[market] ??= { marketplace: one.marketplace, ...(named && one.store ? { store: one.store } : {}), listings: {} }).listings[one.asin] ??= { asin: one.asin, sku: one.sku, shares: {}, checks: {}, problems: Object.keys(cards) });
    if (one.share !== undefined) L["shares"][one.day!] = one.share;
    else if (one.gone) L["gone"] = true;
    else if (one.won !== undefined) { if (own) L["checks"][one.at!.slice(0, 13)] = { won: one.won, by: one.by }; else ((days[one.at!.slice(0, 10)] ??= {})[`${market}-${one.asin}`] ??= {})[one.at!] = { won: one.won, by: one.by }; }
  }
  return { ...Object.fromEntries(Object.entries(markets).flatMap(([market, { listings, ...of }]) => (own ? Object.entries(listings).map(([asin, L]) => [`${market}-${asin}.json`, JSON.stringify({ ...L, ...of, inbox: INBOX })]) : [[`${market}.json`, JSON.stringify({ ...of, inbox: INBOX, listings })]]))),
    ...Object.fromEntries(Object.entries(days).map(([date, held]) => [`checks/${date}.json`, JSON.stringify(held)])), ...(stores ? { "stores.json": JSON.stringify(stores) } : {}) };
}
/** What the page shows of the listings: the figures, and each listing's strip as heard, with its first checked day by the hour. */
const drawnAll = async (): Promise<unknown> => {
  document.querySelectorAll<HTMLButtonElement>('.bb-fold[aria-expanded="false"]').forEach((one) => one.click());
  const said = [];
  for (const card of cards()) {
    const strip = blocks(card).map((one) => one.getAttribute("aria-label"));
    blocks(card).at(-2)!.click();
    await settle();
    said.push([head(card), strip, blocks(card).map((one) => one.getAttribute("aria-label"))]);
  }
  return [sums(), heads().map((one) => one.replace(/ (true|false)$/, "")), rows(":is(.bb-open, .bb-sum)"), rows(".bb-done"), said];
};

it("a seller who comes from an earlier version sees the days before the update as they were, from the first opening on, by the older files alone: from 0.9.0, and from before 0.7.1", async () => {
  const given = [
    listing("B000000001", US, { sku: "ONE", shares: { 2: 80, 3: 100, 40: 70 }, checks: [[day(1, 9), true, "Me"], [day(1, 10), false, "Other"], [day(5, 9), true, "Me"]], problems: [{ at: day(1, 10), level: 3, title: "Lost at ten" }] }),
    listing("B000000002", US, { sku: "TWO", shares: { 2: 90 }, checks: [[day(1, 9), true, "Me"]], problems: [{ at: day(4, 9), level: 2, title: "Settled", done: "read", did: "Price to $18.99" }] }),
    listing("B000000003", CA, { sku: "OUT", gone: true, shares: { 2: 60 } }),
  ];
  const whole = boardOf(given), seen: unknown[] = [];
  for (const files of [whole.files, older(given), older(given, { own: true })]) {
    const { board } = open({ files, cards: whole.cards });
    await loadsEnded(board.list);
    seen.push(await drawnAll());
    document.body.replaceChildren();
  }
  expect(seen[1]).toEqual(seen[0]);
  expect(seen[2]).toEqual(seen[0]);
  expect(JSON.stringify(seen[0])).toContain("10:00 · Other. Lost at ten (to do)");
});

it("the first check after the update adds to the older days and stands over them: the day of the update holds both, a share and a listing come back are the new line's", async () => {
  const before = [listing("B000000001", US, { sku: "ONE", shares: { 1: 50, 2: 80 }, checks: [[atMinute(0, 0, 1), false, "Other"]] }), listing("B000000002", US, { sku: "TWO", gone: true })];
  const after = boardOf([listing("B000000001", US, { sku: "ONE", shares: { 1: 60 }, checks: [[atMinute(0, 0, 2), true, "Me"]] }), listing("B000000002", US, { sku: "TWO", checks: [[atMinute(0, 0, 3), true, "Me"]] })]);
  const { board } = open({ files: { ...older(before), ...after.files }, cards: {} });
  await loadsEnded(board.list);
  expect([cards().length, sums()[1]]).toEqual([2, "2"]);
  const strip = blocks(cards()[0]!).map((one) => one.getAttribute("aria-label")!);
  expect([strip.at(-1)!.includes("50% (2 checks)"), strip.at(-2)!.includes("60%"), strip.at(-3)!.includes("80%")]).toEqual([true, true, true]);
});

it("older days stand under the store they were of, as 0.9.0 drew them, and with the new lines of the same store, whatever word those name it by", async () => {
  const stores = { "c-one": { region: "na", names: { [US]: "North" } }, "c-two": { region: "na", names: { [US]: "South" } }, eu: { region: "eu", names: { A1PA6795UKMFR9: "Euro" } } };
  const before = { ...older([listing("B000000001", US, { sku: "N", store: "c-one", shares: { 2: 80 } }), listing("B000000001", US, { sku: "S", store: "c-two", shares: { 2: 60 } })], { named: true }), ...older([listing("B000000002", "A1PA6795UKMFR9", { sku: "E", shares: { 2: 90 } })], { stores }) };
  for (const word of [undefined, "c-one", "another-word"]) {
    const after = word === undefined ? { files: {} } : boardOf([listing("B000000001", US, { sku: "N", store: word, storeName: "North", shares: { 1: 100 } })]);
    const { board } = open({ files: { ...before, ...after.files }, cards: {} });
    await loadsEnded(board.list);
    expect(heads().map((one) => one.split(" ")[1]), String(word)).toEqual(["Euro90%", word === undefined ? "North80%" : "North90%", "South60%"]);
    expect(document.querySelectorAll(".bb-group")).toHaveLength(0);
    document.body.replaceChildren();
  }
});

it("what cx did about a problem settled before stands from the older file where the card's head has none; the head's own stands over it", async () => {
  const files = older([listing("B000000001", US)]), name = (n: number): string => cardName(day(n, 9), US, "B000000001");
  const market = JSON.parse(files[`${US}.json`]!);
  market.listings.B000000001.cards = { [name(1)]: { by: "cx", did: "Older one" }, [name(2)]: { by: "cx", did: "Older two" }, [name(3)]: { by: "cx" }, [name(4)]: { by: "person-1" }, [name(5)]: { by: "cx", did: "Not settled" } };
  files[`${US}.json`] = JSON.stringify(market);
  const card = (n: number, more = "done: read\n"): string => `---\ntitle: P${n}\nlevel: 2\n${more}---\nWhy.\n`;
  Object.defineProperty(window, "CxCharacter", { configurable: true, value: { MARK_W: 22, BODY_BOX: { x: 0, y: 0, w: 113, h: 77 }, mount: () => ({ element: document.createElementNS("http://www.w3.org/2000/svg", "svg") }) } });
  const { board } = open({ files, cards: { [name(1)]: card(1), [name(2)]: card(2, "done: read\ndid: From the head\n"), [name(3)]: card(3), [name(4)]: card(4), [name(5)]: card(5, "") } });
  await loadsEnded(board.list);
  document.querySelector<HTMLButtonElement>(".bb-done .bb-more")?.click();
  expect([rows(".bb-open"), rows(".bb-done").map(([, title, did]) => [title, did])]).toEqual([[["warn", "P5", undefined]], [["P1", "Older one"], ["P2", "From the head"], ["P3", undefined], ["P4", undefined]]]);
  expect(document.querySelectorAll(".bb-done .bb-who")).toHaveLength(3);
  Object.defineProperty(window, "CxCharacter", { configurable: true, value: undefined });
});

it("an older file that is not what it should be holds nothing and is not asked for again; one the board refuses is", async () => {
  const given = [listing("B000000001", US, { sku: "ONE", shares: Object.fromEntries(Array.from({ length: 90 }, (_, n) => [n, 90])), checks: [[day(1, 12), true, "Me"], [day(3, 12), true, "Me"], [day(30, 12), false, "Other"]] })];
  const files: Record<string, string> = { ...older(given), [`${CA}.json`]: '{"marketplace":', "stores.json": "[]", "A1PA6795UKMFR9.json": '{"listings":{"B000000009":null,"no":{}}}' };
  const { board } = open({ files, cards: {} }), read = board.read.getMockImplementation()!;
  let refused = 1;
  board.read.mockImplementation((file: string | { tab: string; file: string }) => (file === `${US}.json` && refused-- > 0 ? Promise.reject(new Error("unavailable")) : read(file)));
  await loadsEnded(board.list);
  while (ownLists(board.list) < 2) await new Promise((done) => setTimeout(done, 20));
  await loadsEnded(board.list);
  const asked = (file: string): number => board.read.mock.calls.filter(([one]) => one === file).length;
  expect([cards().length, asked(`${US}.json`), asked(`${CA}.json`), asked("stores.json")]).toEqual([1, 2, 1, 1]);
}, 10_000);

it("a listing that left the store before the update stays out: its older checks, which do not say so, shade its strip and bring neither it nor its problem back, before a day is opened and after", async () => {
  const given = [listing("B000000001", US, { sku: "ONE", shares: { 1: 80 }, checks: [[day(1, 9), true, "Me"], [day(2, 9), true, "Me"]] }),
    listing("B000000002", US, { sku: "LEFT", gone: true, shares: { 20: 60 }, checks: [[day(1, 9), true, "Me"], [day(9, 9), true, "Me"]], problems: [{ at: day(9, 8), level: 2, title: "An old warning" }] })];
  const { board } = open({ files: older(given), cards: boardOf(given).cards });
  await loadsEnded(board.list);
  const left = (): HTMLElement => cards().find((one) => one.textContent!.includes("LEFT"))!;
  const says = (): unknown[] => [sums()[1], sums()[2], rows(".bb-open"), left().classList.contains("bb-gone")];
  expect(says()).toEqual(["1", "0", [], true]);
  expect(blocks(left()).at(-10)!.getAttribute("aria-label")).toContain("100% (1 check)");
  blocks(left()).at(-10)!.click();
  await settle();
  expect(says()).toEqual(["1", "0", [], true]);
});

it("a problem 0.9.0's file names whose card is not in the Inbox, moved to the organisation's or past the board's newest 2,000, withholds its listing's ✓, its store's and its day's until a later check finds the Buy Box held", async () => {
  const stores = { na: { region: "na", names: { [US]: "Home" } }, eu: { region: "eu", names: { A1PA6795UKMFR9: "Euro" } } };
  // Each: the older checks, a new line's, the problem being yesterday's at nine, and whether the ✓ is lit.
  for (const [checks, since, lit] of [[[[day(0, 0), false, "Other"]], undefined, false], [[[day(0, 0), true, "Me"]], undefined, true], [[[day(2, 9), true, "Me"]], undefined, false], [[], undefined, false],
    [[[day(2, 9), true, "Me"]], true, true], [[[day(2, 9), true, "Me"]], false, false]] as [[Date, boolean, string][], boolean | undefined, boolean][]) for (const full of [false, true]) {
    const files = { ...older([listing("B000000001", US, { shares: { 1: 80 }, problems: [{ at: day(1, 9), level: 3, title: "Lost" }], checks }), listing("B000000002", "A1PA6795UKMFR9", { shares: { 1: 70 } })], { stores }),
      ...(since === undefined ? {} : { [`${checkKey(atMinute(0, 0, 2)).slice(0, 10)}.jsonl`]: `${JSON.stringify({ at: checkKey(atMinute(0, 0, 2)), marketplace: US, asin: "B000000001", store: "na", storeName: "Home", won: since })}\n` }) };
    const { board } = open({ files, cards: {} }), list = board.list.getMockImplementation()!;
    if (full) board.list.mockImplementation((one?: { tab?: string }) => (one?.tab === INBOX ? Promise.resolve(Array.from({ length: 2000 }, (_, n) => ({ file: `newer-${n}.md`, modified: n, size: 1 }))) : list(one)));
    await loadsEnded(board.list);
    const store = [...document.querySelectorAll<HTMLButtonElement>(".bb-fold")].find((one) => one.textContent!.includes("Home"))!, why = JSON.stringify([checks, since, full]);
    expect(store.getAttribute("aria-label"), why).toBe(lit ? "Home, Operational, 80%" : "Home, 80%");
    store.click();
    expect([sums()[2], rows(".bb-open"), head(cards()[0]!)[0]], why).toEqual(["0", [], lit ? "ok" : null]);
    blocks(cards()[0]!).at(-2)!.focus();
    expect(dayCard().slice(1), why).toEqual([false]);
    document.body.replaceChildren();
  }
});

it("a day whose checks are not read shows its share and no word on the day: before it is opened, while it is read and where the board refuses it; opened and closed again, it says what its checks found; a day nothing was checked on says ✓", async () => {
  const L = listing("B000000001", US, { shares: Object.fromEntries(Array.from({ length: 91 }, (_, n) => [n, 80])), checks: [[day(1, 12), true, "Me"], [day(3, 12), true, "Me"], [day(12, 12), false, "Other"], [day(16, 12), true, "Me"], [day(20, 12), true, "Me"]] });
  for (const files of [boardOf([L]).files, older([L])]) {
    // The two newest days with a file, in UTC, are read; whether the third day back is one of them is the time zone's.
    const third = Object.keys(files).filter((file) => /\d{4}-\d{2}-\d{2}\.json/.test(file)).sort().slice(-2).some((file) => file.includes(checkKey(day(3, 12)).slice(0, 10)));
    const { board } = open({ files, cards: {} }), read = board.read.getMockImplementation()!;
    await loadsEnded(board.list);
    let goOn = (): void => {}, refuse = false;
    const held = new Promise<void>((done) => { goOn = done; });
    board.read.mockImplementation(async (file: string | { tab: string; file: string }) => { if (refuse) throw new Error("unavailable"); await held; return read(file); });
    const card = (): HTMLElement => cards()[0]!;
    const word = (back: number): boolean => { blocks(card()).at(-1 - back)!.focus(); return dayCard().includes("ok Operational"); };
    expect([1, 7, 3, 12, 16, 20].map(word)).toEqual([true, true, third, false, false, false]);
    blocks(card()).at(-1 - 12)!.focus();
    expect(dayCard()[0]).toContain("80%");
    for (const back of [12, 16]) {
      blocks(card()).at(-1 - back)!.click();
      blocks(card())[12]!.focus();
      expect(dayCard().includes("ok Operational"), `${back} while it is read`).toBe(false);
      goOn();
      await settle();
      blocks(card())[12]!.focus();
      expect(dayCard().includes("ok Operational"), `${back} read`).toBe(back === 16);
      document.querySelector<HTMLButtonElement>(".bb-at .bb-icon")!.click();
      expect(word(back), `${back} closed again`).toBe(back === 16);
    }
    refuse = true;
    blocks(card()).at(-1 - 20)!.click();
    await settle();
    document.querySelector<HTMLButtonElement>(".bb-at .bb-icon")!.click();
    expect(word(20)).toBe(false);
    document.body.replaceChildren();
  }
});

it("two stores of one listing in one marketplace, from 0.9.0: drawn as 0.9.0 drew them, a card that names no store under the store whose file names it", async () => {
  const stores = { "c-one": { region: "na", names: { [US]: "North" } }, "c-two": { region: "na", names: { [US]: "South" } } };
  const given = [
    listing("B000000001", US, { sku: "N", store: "c-one", shares: { 1: 80, 2: 90 }, checks: [[day(1, 9), true, "North"], [day(2, 9), true, "North"], [day(5, 9), false, "Other"]], problems: [{ at: day(1, 10), level: 3, title: "North lost" }, { at: day(3, 9), level: 2, title: "North settled", done: "read", doneAt: day(3, 10) }] }),
    listing("B000000001", US, { sku: "S", store: "c-two", shares: { 1: 60, 3: 70 }, checks: [[day(1, 9), true, "South"], [day(4, 9), false]], problems: [{ at: day(2, 11), level: 2, title: "South warned" }] }),
    listing("B000000002", US, { sku: "S2", store: "c-two", shares: { 1: 100 }, checks: [[day(1, 9), true, "South"]] }),
  ];
  const cardsOf = Object.fromEntries(Object.entries(boardOf(given).cards).map(([name, raw]) => [name, raw.replace(/^store: .*\n/m, "")]));
  const draw = async (): Promise<unknown> => {
    const { board } = open({ files: older(given, { stores, named: true }), cards: cardsOf });
    await loadsEnded(board.list);
    const shown = [await drawnAll(), cards().map((card) => feet(card).slice(-6))];
    document.body.replaceChildren();
    return shown;
  };
  const before = await by090(draw), after = await draw();
  // The one thing said another way since: a day of the guard's own checks.
  const now = JSON.parse(JSON.stringify(before).replace(/(\d+) of (\d+) (checks?) won/g, (_, won, made, word) => `${Math.round((won / made) * 100)}% (${made} ${word})`)) as unknown;
  expect(now).not.toEqual(before);
  expect(JSON.parse(JSON.stringify(after))).toEqual(now);
  expect(JSON.stringify(after)).toContain("North lost");
});

it("a new card that names no store, where two stores have its listing, stands on both and leaves neither in order", async () => {
  const both = ["one", "two"].map((store) => listing("B000000001", US, { store, storeName: store, sku: store, shares: { 1: 80 }, checks: [[day(1, 9), true, "Me"]] }));
  const name = cardName(day(1, 10), US, "B000000001");
  const { board } = open({ files: boardOf(both).files, cards: { [name]: "---\ntitle: Lost at ten\nlevel: 3\n---\nWhy.\n" } });
  await loadsEnded(board.list);
  document.querySelectorAll<HTMLButtonElement>('.bb-fold[aria-expanded="false"]').forEach((one) => one.click());
  expect(cards().map((card) => [head(card)[0], feet(card).at(-2)])).toEqual([["now", "now"], ["now", "now"]]);
});

it("a card that names no store, where two stores have its listing, is one card to do and one done, under its marketplace alone; two stores' own cards are two", async () => {
  const both = ["one", "two"].map((store) => listing("B000000001", US, { store, storeName: store, sku: store, checks: [[day(1, 9), true, "Me"]] })), files = boardOf(both).files;
  const card = (title: string, more = ""): string => `---\ntitle: ${title}\nlevel: 3\n${more}---\nWhy.\n`, rows = (of: string): string[] => [...document.querySelectorAll(`${of} .bb-lines > li`)].map((one) => one.textContent!);
  const loose = open({ files, cards: { [cardName(day(1, 10), US, "B000000001")]: card("Lost at ten"), [cardName(day(1, 8), US, "B000000001")]: card("Over", "done: read\n") } });
  await loadsEnded(loose.board.list);
  expect([figures().at(-1), rows(".bb-open").length, rows(".bb-done").length, /one|two/.test(rows(".bb-open")[0]!)]).toEqual(["To do 1", 1, 1, false]);
  document.body.replaceChildren();
  const own = open({ files, cards: { [cardName(day(1, 10), US, "B000000001")]: card("Lost", "store: one\n"), [cardName(day(1, 11), US, "B000000001")]: card("Lost", "store: two\n") } });
  await loadsEnded(own.board.list);
  expect([figures().at(-1), rows(".bb-open").length]).toEqual(["To do 2", 2]);
});

it("a share that is not a number is no share: it is not drawn or reckoned with, and leaves the one that stands", async () => {
  const good = listing("B000000001", US, { shares: { 1: 80, 2: 60 } }), files = boardOf([good]).files;
  const bad = (n: number, share: unknown): void => { const at = dateKey(day(n)), file = `shares/${at.slice(0, 7)}.jsonl`; files[file] = `${files[file] ?? ""}${JSON.stringify({ day: at, marketplace: US, asin: "B000000001", share })}\n`; };
  for (const [n, share] of [[1, null], [2, "60"], [3, "80"], [4, "80%"], [5, true], [6, []]] as [number, unknown][]) bad(n, share);
  const { board } = open({ files, cards: {} });
  await loadsEnded(board.list);
  expect([cards()[0]!.querySelector(".bb-pct")!.textContent, blocks(cards()[0]!).slice(-7, -1).map((one) => one.dataset["v"])]).toEqual(["70%", ["none", "none", "none", "none", "part", "part"]]);
});

it("a past day's older file is asked for only when that day is opened, where every day has Amazon's figure", async () => {
  const given = [listing("B000000001", US, { sku: "ONE", shares: Object.fromEntries(Array.from({ length: 91 }, (_, n) => [n, 90])), checks: [[day(1, 12), true, "Me"], [day(3, 12), true, "Me"], [day(20, 12), false, "Other"]] })];
  const { board } = open({ files: older(given), cards: {} }), old = `checks/${checkKey(day(20, 12)).slice(0, 10)}.json`;
  const asked = (): number => board.read.mock.calls.filter(([one]) => one === old).length;
  await loadsEnded(board.list);
  expect(asked()).toBe(0);
  blocks(cards()[0]!).at(-21)!.click();
  await settle();
  expect([asked(), blocks(cards()[0]!).some((one) => one.getAttribute("aria-label")!.includes("12:00 · Other"))]).toEqual([1, true]);
});

it("the skill's own example lines and card name are what the page reads: a listing lost to who holds it, and its day's share", async () => {
  const said = readFileSync(join(ROOT, "skills", "guard-instruction", "SKILL.md"), "utf8"), [check, other, share] = [...said.matchAll(/^ {2}(\{.*\})$/gm)].map((one) => JSON.parse(one[1]!) as Record<string, unknown>);
  const today = { ...check, at: checkKey(atMinute(0, 0, 1)) }, yesterday = { ...share, day: dateKey(day(1)) };
  const { board } = open({ files: { [`${today.at.slice(0, 10)}.jsonl`]: `${JSON.stringify(today)}\n`, [`shares/${yesterday.day.slice(0, 7)}.jsonl`]: `${JSON.stringify(yesterday)}\n` }, cards: {} });
  await loadsEnded(board.list);
  expect([cards().length, cards()[0]!.querySelector(".bb-name")!.textContent, cards()[0]!.querySelector(".bb-pct")!.textContent]).toEqual([1, check!["sku"], "96%"]);
  blocks(cards()[0]!).at(-1)!.click();
  await settle();
  expect(blocks(cards()[0]!)[0]!.getAttribute("aria-label")).toBe(`00:00 · ${String(check!["by"])}`);
  // Amazon's own seller id is said as Amazon.
  const amazons = open({ files: { [`${today.at.slice(0, 10)}.jsonl`]: `${JSON.stringify({ ...check, at: today.at, won: false, by: "ATVPDKIKX0DER" })}\n` }, cards: {} });
  await loadsEnded(amazons.board.list);
  blocks(cards()[0]!).at(-1)!.click();
  await settle();
  expect(blocks(cards()[0]!)[0]!.getAttribute("aria-label")).toBe("00:00 · Amazon");
  // Another source's line, as the skill writes it, is that source's.
  const theirs = open({ files: { [`${today.at.slice(0, 10)}.jsonl`]: `${JSON.stringify({ ...other, looked: today.at })}\n` }, cards: {} });
  await loadsEnded(theirs.board.list);
  expect(document.querySelector(".bb-src-head")!.textContent).toMatch(/^<its name><who holds the Buy Box, the name it gives, or else the id> since .+Updated 00:01$/);
});

it("a line that is no fact, as a check cut off leaves, is passed over, and the file's others stand", async () => {
  const own = boardOf([listing("B000000001", US, { sku: "ONE", checks: [[atMinute(0, 0, 2), true, "Me"]] })]), [file] = Object.keys(own.files);
  own.files[file!] = `null\n[1]\n{"at":5,"asin":"B000000009"}\n${own.files[file!]}{"at":"${checkKey(atMinute(0, 0, 3))}","marketplace":"${US}","as`;
  open(own);
  await settle();
  expect([cards().length, blocks(cards()[0]!).at(-1)!.getAttribute("aria-label")!.includes("100% (1 check)")]).toEqual([1, true]);
});

it("where the board's window has no message box, the start is drawn without 开始; a board that does not say so keeps it", async () => {
  for (const [draft, keys] of [[false, 0], [true, 1], [undefined, 1]] as const) {
    open({}, {}, "zh");
    const context = (window as unknown as { cxBoard: { context: Record<string, unknown> } }).cxBoard.context;
    if (draft !== undefined) context["draft"] = draft;
    await settle();
    expect([document.querySelector(".bb-empty h2")!.textContent, document.querySelectorAll(".bb-empty button:not([hidden])").length], String(draft)).toEqual(["还没有守护中的 listing", keys]);
  }
});

it("a day before today with checks and no figure of Amazon's is drawn by its checks, on today's line; a figure, once it comes, takes its place; with neither it stays striped", async () => {
  const checks: [Date, boolean, string][] = [[atMinute(1, 9, 5), true, "Me"], [atMinute(1, 10, 5), false, "Example Outlet"], [atMinute(1, 11, 5), true, "Me"]];
  // Yesterday: checks, no figure. The day before: a figure and checks. Three days back: neither.
  const own = boardOf([listing("B000000001", US, { checks: [...checks, [atMinute(2, 9, 5), false, "Example Outlet"]] as [Date, boolean, string][], shares: { 2: 100, 5: 80 } })]);
  open(own, {}, "zh");
  await settle();
  const strip = blocks(cards()[0]!);
  const [yesterday, before, neither] = [strip.at(-2)!, strip.at(-3)!, strip.at(-4)!];
  expect([yesterday.dataset["v"], yesterday.getAttribute("aria-label")!.includes("67%（3 次检查）")]).toEqual(["part", true]);
  expect(yesterday.getAttribute("style")).toMatch(/--t:/);
  expect([before.dataset["v"], before.getAttribute("aria-label")!.includes("次检查")]).toEqual(["full", false]);
  expect([neither.dataset["v"], neither.getAttribute("aria-label")!.includes("次检查")]).toEqual(["none", false]);
});

it("a checked day before today moves neither the listing's figure nor the board's card: those are Amazon's figures alone", async () => {
  const own = boardOf([listing("B000000001", US, { checks: [[atMinute(1, 9, 5), false, "Example Outlet"], [atMinute(1, 10, 5), false, "Example Outlet"]] as [Date, boolean, string][], shares: { 2: 100, 3: 80 } })]);
  open(own, {}, "en");
  await settle();
  expect(blocks(cards()[0]!).at(-2)!.dataset["v"]).toBe("part");
  expect(cards()[0]!.querySelector(".bb-pct")!.textContent).toBe("90%");
  const total = [...document.querySelectorAll<HTMLElement>(".bb-total .bb-block")];
  expect(total.length).toBeGreaterThan(0);
  // The bar over all listings shows them, as Amazon has nothing for the day; the board's own figure does not count them.
  expect([total.at(-2)!.dataset["v"], total.at(-2)!.getAttribute("aria-label")!.endsWith("0% (2 checks)")]).toEqual(["part", true]);
  expect(document.querySelector(".bb-sum .bp-figures dd")!.textContent).toBe("90%");
});

it("the bar over all listings and a store's row show the guard's own checks where Amazon has no figure, and never mix the two", async () => {
  const won = (back: number, all: boolean[]): [Date, boolean, string][] => all.map((each, k) => [atMinute(back, 1 + k, 5), each, "x"]);
  open(boardOf([
    // Europe: Amazon gave no figure for any day, as where it refuses the report.
    listing("B000000001", US, { store: "S2", storeName: "East", checks: [...won(1, [true, true, true, true]), ...won(2, [true, false])] }),
    listing("B000000002", US, { store: "S2", storeName: "East", checks: [...won(1, [true, false, false, true]), ...won(2, [true])] }),
    listing("B000000003", US, { store: "S1", storeName: "West", checks: won(2, [false]), shares: { 2: 80, 3: 60 } }),
  ]), {}, "zh");
  await settle();
  const said = [...document.querySelectorAll<HTMLElement>(".bb-total .bb-block")].slice(-4).map((one) => one.getAttribute("aria-label")!.split(" · ")[1]);
  expect(said).toEqual(["60%", "80%", "75%（4 次检查）", "暂无数据"]);
  expect([...document.querySelectorAll(".bb-fold")].map((one) => [one.querySelector(".bb-fold-name")!.textContent, one.querySelector(".bb-fold-pct")!.textContent])).toEqual([["East", "72%（6 次检查）"], ["West", "70%"]]);
  expect(document.querySelector(".bb-sum .bp-figures dd")!.textContent).toBe("70%");
});

/** A problem's card as the helper writes it in the Inbox, in cx-board-tasks' form. */
const inboxCard = (title: string, level: number, words: string): string => `---\nfrom: "@comchatx/cx-featured-offer"\nlevel: ${level}\n---\n\n# ${title}\n\n${words}\n`;
const view = (): string[] => { const one = document.querySelector<HTMLElement>(".hc-all"); return one === null ? [] : [one.dataset["state"] ?? "", one.querySelector("h2")!.textContent!, one.querySelector(".hc-whole > .hc-line")!.textContent!, ...[...one.querySelector(".hc-whole")!.children].slice(2).flatMap((part) => (part.tagName === "DIV" ? [...part.querySelectorAll("p")].map((p) => p.textContent!) : [part.textContent!]))]; };

it("a problem's row opens its card in place, read from the Inbox at the press, in the helper's view of a job: the way back, its title, how it stands, its words; back puts the keyboard on the row", async () => {
  const at = day(1, 9), file = cardName(at, US, "B000000001");
  const { board } = open(boardOf([listing("B000000001", US, { problems: [{ at, level: 3, title: "Lost at nine" }] })]), { [file]: inboxCard("Lost at nine", 3, "Another seller holds the Buy Box.\n\nThe price was left.") }, "zh");
  await settle();
  document.querySelector<HTMLButtonElement>(".bb-open .bb-prob")!.click();
  await settle();
  expect(view()).toEqual(["", "Lost at nine", "特急", "Another seller holds the Buy Box.", "The price was left."]);
  expect([document.querySelector(".hc-all .hc-back button")!.textContent, document.activeElement!.tagName, document.querySelector(".bb-total, .bb-open, .bb-list, .bb-done"), board.show.mock.calls]).toEqual(["← Buy Box", "H2", null, []]);
  document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await settle();
  expect([view(), document.activeElement!.getAttribute("data-card"), document.activeElement!.closest(".bb-open") !== null]).toEqual([[], file, true]);
});

it("a card the Inbox does not give at the press opens with main's line in the failed form; back, the row stands as it was", async () => {
  const { board } = open(boardOf([listing("B000000001", US, { problems: [{ at: day(1, 9), level: 2, title: "Lost at nine", done: "read", doneAt: day(1, 10) }] })]), {}, "zh");
  await settle();
  board.read.mockImplementation(() => Promise.reject(new Error("unreadable")));
  document.querySelector<HTMLButtonElement>(".bb-done .bb-prob")!.click();
  await settle();
  expect(view()).toEqual(["failed", "Lost at nine", "已完成", "没有成功，请重试。"]);
  document.querySelector<HTMLButtonElement>('.hc-all [data-act="back"]')!.click();
  await settle();
  expect([view(), document.activeElement!.closest(".bb-done") !== null]).toEqual([[], true]);
});

it("the classes the opened card borrows stand in the part of cx Helpers the tests pin", () => {
  const region = PARTS[1]!;
  const style = /const STYLE = `([\s\S]*?)`;/.exec(region)![1]!;
  for (const name of ["hc-all", "hc-back", "hc-whole", "hc-quiet", "hc-name", "hc-line"]) expect(style, name).toMatch(new RegExp(`\\.${name}\\b`));
  expect(style).toMatch(/\.hc-all\[data-state="failed"\] \.hc-line/);
});

it("names every marketplace on Amazon's list by its country, in the reader's language, the UK by GB, two in Chinese shorter; an id not on the list is said to be not known, with the id", async () => {
  const ids = ["A2Q3Y263D00KWC", "A1F83G8C2ARO7P", "A17E79C6D8DWNP", "A2VIGQ35RCS4UG", "A39IBJ37TRP1C6", "A1VC38T7YXB528", "AXXXXXXXXXXXXX"];
  for (const [locale, names] of [["zh", ["巴西站", "英国站", "沙特站", "阿联酋站", "澳大利亚站", "日本站", "未知站点 · AXXXXXXXXXXXXX"]], ["en", ["Brazil", "United Kingdom", "Saudi Arabia", "United Arab Emirates", "Australia", "Japan", "Unknown marketplace · AXXXXXXXXXXXXX"]]] as const) {
    open(boardOf([listing("B000000001", US), ...ids.map((id, k) => listing(`B00000001${k}`, id))]), {}, locale);
    await settle();
    expect([...document.querySelectorAll(".bb-where")].map((one) => one.textContent), locale).toEqual(locale === "zh" ? ["美国站", ...names] : ["United States", ...names]);
  }
});

/** 130 listings of one marketplace, each with a share three days ago. */
const many = (): Made => boardOf(Array.from({ length: 130 }, (_, k) => listing(`B0${String(k + 1).padStart(8, "0")}`, US, { sku: `SKU-${k + 1}`, shares: { 3: 90 } })));

it("of forty days' files, every tenth refused at first and one refused for good, the page draws what is read when the load ends and asks again for the refused alone; the figures wait for the months' and the newest days'", async () => {
  const own = boardOf([listing("B000000001", US, { shares: { 5: 90 }, checks: Array.from({ length: 40 }, (_, n): [Date, boolean, string] => [day(n + 1, 12), true, "Me"]) })]);
  const files = Object.keys(own.files).filter((file) => !file.startsWith("shares/")).sort();
  const lost = files[4]!, page = open(own, {}, "en", 200), read = page.board.read.getMockImplementation()!, asked = new Map<string, number>();
  page.board.read.mockImplementation((file: string | { tab: string; file: string }) => {
    const name = String(file), n = (asked.get(name) ?? 0) + 1;
    asked.set(name, n);
    return name === lost || (n === 1 && files.indexOf(name) % 10 === 7) ? Promise.reject(new Error("unavailable")) : read(file);
  });
  await loadsEnded(page.board.list);
  expect([cards().length, sums()[0]]).toEqual([1, "90%"]);
  while (ownLists(page.board.list) < 2) await new Promise((done) => setTimeout(done, 20));
  await loadsEnded(page.board.list);
  const again = files.filter((_, n) => n % 10 === 7);
  expect([asked.get(files[0]!), ...again.map((file) => asked.get(file)), asked.get(lost)]).toEqual([1, ...again.map(() => 2), 2]);
}, 10_000);

it("opened cold while a check adds 130 listings' lines to the day's file, a notice each: the listings are drawn before the check ends, and only that file is read again", async () => {
  const whole = many(), [today, lines] = Object.entries(whole.files).find(([file]) => !file.startsWith("shares/"))!, all = lines.trim().split("\n");
  const own: Made = { files: { ...whole.files, [today]: "" }, cards: {} };
  const page = open(own, {}, "en", 200);
  let midway = -1;
  for (const [k, line] of all.entries()) {
    own.files[today] += `${line}\n`;
    page.tell("files");
    await new Promise((done) => setTimeout(done, 3));
    if (k === 100) midway = cards().length;
  }
  await loadsEnded(page.board.list);
  expect(midway).toBe(130);
  expect(cards().length).toBe(130);
  const reads = page.board.read.mock.calls.map(([file]) => String(file));
  expect([reads.filter((file) => file.startsWith("shares/")).length, reads.filter((file) => file === today).length <= counts().loads]).toEqual([1, true]);
}, 30_000);

it("a load whose draw throws still ends: the error is said in the console, and the next notice loads and draws", async () => {
  const own = many();
  let fail = true;
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => said.mockRestore());
  const page = open(own, {}, "en", 900);
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get(this: HTMLElement) { if (!this.classList.contains("bb-track")) return 0; if (fail) throw new Error("a draw that throws"); return 900; } });
  while (said.mock.calls.length === 0) await new Promise((done) => setTimeout(done, 5));
  expect(counts().loads).toBe(0);
  fail = false;
  page.tell("files");
  while (counts().loads === 0) await new Promise((done) => setTimeout(done, 5));
  expect(String(said.mock.calls[0]![0])).toContain("a draw that throws");
  expect(cards().length).toBe(130);
});

it("a draw reads the rows' width once, before any row draws, whatever the number of rows", async () => {
  const own = many();
  let reads = 0;
  // A strip's own resize reads its width as well, and so does an earlier test's page still loading out of the document; this test counts this page's draws alone.
  const resize = window.ResizeObserver;
  window.ResizeObserver = class { observe(): void {} unobserve(): void {} disconnect(): void {} } as unknown as typeof ResizeObserver;
  onTestFinished(() => { window.ResizeObserver = resize; });
  const page = open(own, {}, "en", 900);
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get(this: HTMLElement) { if (this.classList.contains("bb-track")) { if (this.isConnected) reads += 1; return 900; } return 0; } });
  await loadsEnded(page.board.list);
  expect(cards().length).toBe(130);
  expect(reads).toBe(counts().draws);
});

it("a shop of 150 listings with ninety days of checks and no figure of Amazon's: at most 16 reads out at once, the first rows after the first few, each file read once", async () => {
  const checks = Array.from({ length: 89 }, (_, n): [Date, boolean, string] => [day(n + 1, 12), true, "One"]);
  const page = open(boardOf(Array.from({ length: 150 }, (_, k) => listing(`B0${String(k + 1).padStart(8, "0")}`, US, { sku: `SKU-${k + 1}`, checks }))), {}, "en", 200);
  let readAtFirstRows = -1;
  await loadsEnded(page.board.list, () => { if (readAtFirstRows < 0 && cards().length > 0) readAtFirstRows = page.board.read.mock.calls.length; });
  const reads = page.board.read.mock.calls.map(([file]) => String(file));
  expect([cards().length, new Set(reads).size, page.most() <= 16, readAtFirstRows > 0 && readAtFirstRows < reads.length, counts().draws <= 6]).toEqual([150, reads.length, true, true, true]);
}, 60_000);

it("a store's head carries ✓ and its word only when every file the strips need and every problem's card is read, and neither before", async () => {
  const DE = "A1PA6795UKMFR9";
  const own = boardOf([listing("B000000001", US, { store: "na", storeName: "Home", shares: { 1: 90 }, checks: [[day(0, 0), true, "Me"]] }), listing("B000000002", DE, { store: "eu", storeName: "Euro", problems: Array.from({ length: 9 }, (_, n) => ({ at: day(n + 1, 8), level: 3, title: `Lost ${n}` })) })]);
  const page = open(own, {}, "en", 900), read = page.board.read.getMockImplementation()!;
  let hold = true;
  page.board.read.mockImplementation(async (file: string | { tab: string; file: string }) => {
    while (hold && String(file).startsWith("shares/")) await new Promise((done) => setTimeout(done, 5));
    return read(file);
  });
  while (counts().draws === 0) await new Promise((done) => setTimeout(done, 5));
  const marks = (): (string | null)[][] => [...document.querySelectorAll(".bb-fold")].map((one) => [one.querySelector("[dir]")!.textContent, one.querySelector(".bs-icon")!.getAttribute("data-k")]);
  expect([marks(), sums()[0]]).toEqual([[["Euro", "now"], ["Home", null]], "—"]);
  hold = false;
  await loadsEnded(page.board.list);
  expect([marks(), sums()]).toEqual([[["Euro", "now"], ["Home", "ok"]], ["90%", "2", "9"]]);
}, 20_000);

// ---- What another source found: lines with `source`, in the day files beside the guard's own ----
const utcOf = (d: Date): string => `${d.toISOString().slice(0, 19)}Z`;
/** A line of a source's, in the file of the day it was asked. */
const found = (n: number, asin: string, more: object, market = US): Listed => ({ lines: { [`${utcOf(day(n, 12)).slice(0, 10)}.jsonl`]: [{ at: utcOf(day(n, 12)), marketplace: market, asin, source: "Shelfglass", ...more }] }, cards: {} });
const sourceHeads = (card: Element): string[] => [...card.querySelectorAll(".bb-src-head")].map((one) => [...one.children].map((part) => part.textContent).join(" | "));
const values = (card: Element): (string | null)[] => [...card.querySelectorAll(".bb-block")].map((one) => one.getAttribute("data-v"));

it("a source's line alone: whose it is, who holds the Buy Box since when, when it last looked; its days up to that look, none after it, no ✓, no figure, no check of the guard's", async () => {
  const page = open(boardOf([found(2, "B000000001", { looked: utcOf(day(3, 6)), won: false, by: "A3OTHER000001", since: utcOf(day(5, 6)) }), found(2, "B000000001", { looked: utcOf(day(3, 6)), won: true, by: "A2SELLER00001", since: utcOf(day(9, 6)) })]));
  await loadsEnded(page.board.list);
  const card = cards()[0]!, on = (n: number): string => { const d = day(n); return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()]} ${d.getDate()}`; };
  expect(sourceHeads(card)).toEqual([`Shelfglass | A3OTHER000001 since ${on(5)} | Updated ${on(3)}`]);
  // Nine days ago from 06:00 the seller's; lost five days ago at 06:00; the source looked three days ago at 06:00 and says nothing since.
  const days = values(card).reverse();
  expect(days.slice(0, 3)).toEqual(["none", "none", "none"]);
  expect(days.slice(3, 11)).toEqual(["part", "part", "part", "full", "full", "full", "full", "none"]);
  expect([...card.querySelectorAll(".bb-block")].at(-6)!.getAttribute("aria-label")).toBe(`${on(5)} · Shelfglass: A3OTHER000001 since 06:00`);
  expect(card.querySelector('[data-k="ok"]')).toBeNull();
  expect(card.querySelector(".bb-pct")!.textContent).toBe("");
  expect(document.querySelectorAll(".bb-total")).toHaveLength(0);
  expect(document.querySelector(".bb-quiet")!.textContent).toMatch(/^Connect your store/);
  expect(card.textContent).not.toMatch(/check/);
});

it("a source's looks with no `since` speak of their own moment: the days between them are no data, and a day with a loss between two holds is never 100%", async () => {
  const page = open(boardOf([found(6, "B000000001", { looked: utcOf(day(6, 6)), won: true, by: "A2SELLER00001" }), found(3, "B000000001", { looked: utcOf(day(3, 6)), won: true, by: "A2SELLER00001" }), found(3, "B000000001", { looked: utcOf(day(3, 8)), won: false, by: "A3OTHER000001" })]));
  await loadsEnded(page.board.list);
  const card = cards()[0]!;
  expect(values(card).reverse().slice(0, 8)).toEqual(["none", "none", "none", "part", "none", "none", "full", "none"]);
  expect(sourceHeads(card)[0]).toMatch(/^Shelfglass \| A3OTHER000001 \| Updated /);
});

it("says what a source's line leaves out as not known: nobody, nobody named, no finding, and no time of its look", async () => {
  for (const [more, words] of [[{ won: false, by: null, since: utcOf(day(0, 0)) }, "No holder since 00:00"], [{ won: false }, "Not held by you"], [{ by: "A3OTHER000001" }, "A3OTHER000001"], [{ won: false, by: "ATVPDKIKX0DER" }, "Amazon"], [{ won: false, by: "AN1VRQENFRJN5", since: utcOf(day(0, 0)) }, "Amazon since 00:00"], [{ won: false, by: "A3P5ROKL5A1OLE" }, "Amazon"], [{ won: false, by: "A1X6FK5RDHNB96" }, "Amazon"], [{}, "Holder unknown"], [{ won: true, by: "A2SELLER00001" }, "Held by you"]] as const) {
    const page = open(boardOf([found(0, "B000000001", more)]));
    await loadsEnded(page.board.list);
    expect(sourceHeads(cards()[0]!)).toEqual([`Shelfglass | ${words}`]);
    expect(new Set(values(cards()[0]!))).toEqual(new Set(["none"]));
  }
});

it("a source with no new look: the day of that check has no data, the head stays its last finding and the days before keep theirs; with no finding at all the holder is not known", async () => {
  const held = found(1, "B000000001", { looked: utcOf(day(1, 6)), won: true, by: "A2SELLER00001", since: utcOf(day(4, 6)) }), none = { looked: utcOf(day(1, 6)), failed: "no new look" };
  open(boardOf([held])); await settle();
  const before = [sourceHeads(cards()[0]!), values(cards()[0]!)];
  expect(before[0]![0]).toMatch(/^Shelfglass \| Held by you since /);
  expect(before[1]!.slice(-2)).toEqual(["full", "none"]);
  open(boardOf([held, found(0, "B000000001", none)])); await settle();
  expect([sourceHeads(cards()[0]!), values(cards()[0]!)]).toEqual(before);
  open(boardOf([found(0, "B000000001", none)])); await settle();
  expect(sourceHeads(cards()[0]!)[0]).toMatch(/^Shelfglass \| Holder unknown \| Updated /);
  expect(new Set(values(cards()[0]!))).toEqual(new Set(["none"]));
});

it("beside the guard's own checks a source is folded under them, in one line that opens in place, and changes no figure, no day and no ✓ of theirs", async () => {
  const lost = { looked: utcOf(day(1, 6)), won: false, by: "A3OTHER000001", since: utcOf(day(4, 6)) };
  const own = listing("B000000001", US, { checks: [[day(1, 9), true, "A2SELLER00001"], [day(0, 0), true, "A2SELLER00001"]] });
  open(boardOf([own]), {}, "zh"); await settle();
  const before = [values(cards()[0]!), cards()[0]!.querySelector(".bb-pct")!.textContent, cards()[0]!.querySelector('[data-k="ok"]') !== null];
  open(boardOf([own, found(1, "B000000001", lost), found(1, "B000000001", { ...lost, source: "Keepa" })]), {}, "zh"); await settle();
  expect(cards()).toHaveLength(1);
  expect([values(cards()[0]!), cards()[0]!.querySelector(".bb-pct")!.textContent, cards()[0]!.querySelector('[data-k="ok"]') !== null]).toEqual(before);
  const more = cards()[0]!.querySelector<HTMLButtonElement>(".bb-more-src")!;
  expect([more.textContent, more.getAttribute("aria-expanded")]).toEqual(["另有 2 个数据源", "false"]);
  more.click();
  expect(sourceHeads(cards()[0]!).map((one) => one.split(" | ")[0])).toEqual(["Keepa", "Shelfglass"]);
  expect(cards()[0]!.querySelector(".bb-more-src")!.getAttribute("aria-expanded")).toBe("true");
});

it("a check that failed for want of a store leaves the source's line in front, and one source written in two ways is one", async () => {
  const d = day(0, 0), failed: Listed = { lines: { [`${utcOf(d).slice(0, 10)}.jsonl`]: [{ at: utcOf(d), marketplace: US, asin: "B000000001", failed: "out_of_scope" }] }, cards: {} };
  open(boardOf([failed, found(2, "B000000001", { looked: utcOf(day(2, 6)), won: true, source: "shelfglass" }), found(1, "B000000001", { looked: utcOf(day(1, 6)), won: true })])); await settle();
  expect(sourceHeads(cards()[0]!)).toHaveLength(1);
  expect(sourceHeads(cards()[0]!)[0]).toMatch(/^Shelfglass \| Held by you \| Updated /);
  expect(cards()[0]!.querySelector(".bb-more-src")).toBeNull();
});

it("a line of a marketplace that is not on Amazon's list stands on the page, said to be not known, with what the file says, also where it is the only one", async () => {
  open(boardOf([found(1, "B000000001", { looked: utcOf(day(1, 6)), won: true }, "A1F83G8C2ARUIP")]), {}, "zh"); await settle();
  expect(cards()).toHaveLength(1);
  expect(document.querySelector(".bb-where")!.textContent).toBe("未知站点 · A1F83G8C2ARUIP");
});

it("a source asked again that has not looked since: its line, written again in the next days' files with the same `looked`, changes nothing of what is drawn, and those days stay no data", async () => {
  const drawn = async (listed: Listed[]): Promise<string> => { const page = open(boardOf(listed), {}, "zh"); await loadsEnded(page.board.list); return document.body.innerHTML.replace(/(cx-featured-offer-guard)-\d+/g, "$1"); };
  const held = { looked: utcOf(day(3, 6)), won: true, by: "A2SELLER00001", since: utcOf(day(9, 6)) }, lost = { looked: utcOf(day(3, 8)), won: false, by: "A3OTHER000001" };
  const again = (more: object): Listed[] => [2, 1, 0].map((n) => found(n, "B000000001", more));
  // With `since`; with none, on a day of two looks that differ; and folded under checks of the guard's own.
  const own = listing("B000000001", US, { checks: [[day(1, 9), true, "A2SELLER00001"], [day(0, 0), true, "A2SELLER00001"]] });
  for (const before of [[found(3, "B000000001", held)], [found(3, "B000000001", { ...held, since: undefined }), found(3, "B000000001", lost)], [own, found(3, "B000000001", held)]]) {
    const once = await drawn(before), last = before.length === 2 && before[0] !== own ? lost : held;
    expect(await drawn([...before, ...again(last)])).toBe(once);
    if (before[0] !== own) expect(values(cards()[0]!).reverse().slice(0, 3)).toEqual(["none", "none", "none"]);
  }
});
