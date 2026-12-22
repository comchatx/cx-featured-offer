// @vitest-environment happy-dom
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, onTestFinished, vi } from "vitest";


const ROOT = process.cwd();
const PAGE = readFileSync(join(ROOT, "page", "buybox.html"), "utf8");
const KIT = readFileSync(join(ROOT, "node_modules", "@comchatx", "cx-board", "kit", "kit.js"), "utf8");
/** The parts' modules the board puts in the page before its own script, of the pinned packages: cx-schedule's rows and cx Helpers' card. */
const PARTS = [["cx-schedule", "task-row.js"], ["cx-subagents", "helper-card.js"]].map(([name, file]) => readFileSync(join(ROOT, "node_modules", "@comchatx", name!, "page", file!), "utf8"));
const SCRIPT = /<script>([\s\S]*)<\/script>/.exec(PAGE)![1]!;
const BODY = /<body[^>]*>([\s\S]*?)<script>/.exec(PAGE)![1]!;
const US = "ATVPDKIKX0DER", CA = "A2EUQ1WTGCTBG2";

/** The loads the page has ended and the draws it has made, as its element counts them. */
const counts = (): { loads: number; draws: number } => { const at = document.getElementById("page")!.dataset; return { loads: Number(at["loads"] ?? 0), draws: Number(at["draws"] ?? 0) }; };
/** How often the page has asked for its own tab's list. */
const ownLists = (list: { mock: { calls: unknown[] } }): number => list.mock.calls.filter((call) => (call as unknown[])[0] === undefined).length;
/** Until every load the page began has ended: each load asks for its own tab's list once. */
const loadsEnded = async (list: { mock: { calls: unknown[] } }, each?: () => void): Promise<void> => {
  do { each?.(); await new Promise((done) => setTimeout(done, 5)); } while (counts().loads === 0 || counts().loads < ownLists(list));
};

/** The board's files after a check by the package's script: `own` as they stood, `found` the check's file the helper wrote. */
const byScript = (own: Record<string, string>, found: Record<string, unknown>): Record<string, string> => {
  const dir = mkdtempSync(join(tmpdir(), "bb-script-"));
  mkdirSync(join(dir, "checks"), { recursive: true });
  for (const [file, raw] of Object.entries(own)) writeFileSync(join(dir, file), raw);
  writeFileSync(join(dir, "checks", "found.json"), JSON.stringify(found));
  execFileSync(process.execPath, [join(ROOT, "skills", "guard-instruction", "add-check.mjs"), join(dir, "checks", "found.json")], { encoding: "utf8" });
  return Object.fromEntries((readdirSync(dir, { recursive: true }) as string[]).filter((one) => one.endsWith(".json")).map((one) => [one.split("\\").join("/"), readFileSync(join(dir, one), "utf8")]));
};

/** The board's asks over the page's own files and the Inbox's, as the frame answers them. */
/** The Inbox's folder as a listing's file names it: a name of the test's, so the page is seen to take it from the file. */
const INBOX = "inbox-of-the-file";
/** The Inbox's cards of the problems the listings' files hold, each as the Inbox writes one. */
const inboxOf = (own: Record<string, string>): Record<string, string> => {
  const made: Record<string, string> = {};
  const take = (one: { cards?: Record<string, Record<string, unknown>> }): void => { for (const [name, card] of Object.entries(one.cards ?? {})) made[name] = `---\n${["title", "level", "done", "doneAt", "did"].filter((key) => card[key] !== undefined).map((key) => `${key}: ${key === "title" || key === "did" ? JSON.stringify(card[key]) : String(card[key])}`).join("\n")}\n---\nWhy.\n`; };
  for (const raw of Object.values(own)) { try { const held = JSON.parse(raw); if (held.listings) Object.values(held.listings).forEach((one) => take(one as never)); else take(held); } catch { /* a file the test leaves unreadable */ } }
  return made;
};
/** A file's time, another for other words. */
const stamp = (raw: string): number => [...raw].reduce((sum, one) => (sum * 31 + one.codePointAt(0)!) % 1_000_003, 7);
/** The proxy's bound on asks out at once (`pages-proxy.ts` `MOST_ASKS`): an ask past it is refused `busy`. */
const CAP = 32;
/**
 * `reach`: the board as one that lets the page reach the 帮手 tab, with that tab's files, as the platform's reach rule gives a page whose
 * package requires cx Helpers; absent, a board that names the Inbox alone. `reaches` in place of both is what the board names.
 * The Inbox holds a card for each problem of the listings given, as the listing's `cards` has it, `did` in the card, unless `inbox` holds
 * that card itself; `bare` is an Inbox that holds what `inbox` says and nothing else.
 */
function open(own: Record<string, string>, inbox: Record<string, string> = {}, locale = "en", width = 400, refuse = 0, reach?: { helpers: Record<string, string>; reaches?: unknown; wide?: boolean }, bare = false) {
  document.documentElement.dataset["locale"] = locale;
  document.body.className = "kit";
  document.body.innerHTML = BODY;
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
  const cardsNow = (): Record<string, string> => ({ ...(bare ? {} : inboxOf(own)), ...inbox });
  const board = {
    // `reaches: null` is a board without the reach rule, which names no `reaches` at all.
    context: { locale, ...(reach?.reaches === null ? {} : { reaches: reach === undefined ? [INBOX] : "reaches" in reach ? reach.reaches : ["helpers", INBOX] }) } as Record<string, unknown>,
    on: (name: string, listener: (value?: unknown) => void) => { (hearing[name] ??= []).push(listener); },
    list: vi.fn((given?: { tab?: string }) => answer(() => {
      if (given?.tab === "helpers") return [...helpers.keys()].map((file) => ({ file, modified: 1, size: 1 }));
      if (given?.tab === INBOX) return Object.entries(cardsNow()).map(([file, raw]) => ({ file, modified: stamp(raw), size: raw.length }));
      if (refuse > 0) { refuse -= 1; throw new Error("unreadable"); }
      return Object.keys(own).map((file) => ({ file, modified: 1, size: 1 }));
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
  new Function(SCRIPT)();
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
/** A listing's file with its checks keyed by each check's own time, and any keys of before as given. */
const timedListing = (checks: [Date, boolean, string][], before: [Date, boolean, string][] = []): [string, string] => {
  const [file, raw] = listing("B000000001", US);
  const one = JSON.parse(raw) as Record<string, unknown>;
  one["checks"] = Object.fromEntries([...before.map(([at, won, by]) => [hourKey(at), { won, by }]), ...checks.map(([at, won, by]) => [checkKey(at), { won, by }])]);
  return [file, JSON.stringify(one)];
};
const atMinute = (n: number, hour: number, minute: number): Date => { const d = day(n, hour); d.setMinutes(minute); return d; };
type Problem = { at: Date; level: number; title: string; done?: string; doneAt?: Date; by?: string; did?: string };
function listing(asin: string, market: string, given: { sku?: string; store?: string; shares?: Record<number, number>; problems?: Problem[]; checks?: [Date, boolean, string][]; gone?: boolean } = {}): [string, string] {
  const problems = given.problems ?? [];
  return [`${given.store ? `${given.store}~` : ""}${market}-${asin}.json`, JSON.stringify({
    asin, marketplace: market, inbox: INBOX, ...(given.sku ? { sku: given.sku } : {}), ...(given.store ? { store: given.store } : {}), ...(given.gone ? { gone: true } : {}),
    shares: Object.fromEntries(Object.entries(given.shares ?? {}).map(([n, v]) => [dateKey(day(Number(n))), v])),
    problems: problems.map((one) => cardName(one.at, market, asin)),
    cards: Object.fromEntries(problems.map((one) => [cardName(one.at, market, asin), { level: one.level, title: one.title, ...(one.done ? { done: one.done } : {}),
      ...(one.doneAt ? { doneAt: one.doneAt.toISOString() } : {}), ...(one.by ? { by: one.by } : {}), ...(one.did ? { did: one.did } : {}) }])),
    checks: Object.fromEntries((given.checks ?? []).map(([at, won, by]) => [hourKey(at), { won, by }])),
  })];
}
/** The listings' cards; the strip of every listing together on the board's card is not one. */
const cards = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>("article.bb-card")];
/** `stores.json` as the skill writes it: each store's key, its region and Amazon's name in each marketplace. */
const stores = (given: Record<string, [string, Record<string, string>]>): [string, string] =>
  ["stores.json", JSON.stringify(Object.fromEntries(Object.entries(given).map(([key, [region, names]]) => [key, { region, names }])))];
const blocks = (card: HTMLElement): HTMLButtonElement[] => [...card.querySelectorAll<HTMLButtonElement>(".bb-block")];
const feet = (card: HTMLElement): (string | null)[] => blocks(card).map((one) => one.getAttribute("data-p"));
/** The listing's head as drawn and heard: the state's mark before the SKU, and the heading's name for a screen reader. */
const head = (card: HTMLElement): string[] => [card.querySelector(".bb-top .bs-name > .bs-icon")!.getAttribute("data-k")!, card.querySelector(".bb-name")!.getAttribute("aria-label") ?? card.querySelector(".bb-name")!.textContent!];
/** The day card as drawn: its date, whether a rule stands under it, and a row a problem, its mark, title and, once over, the Inbox's word. */
const dayCard = (): (string | boolean)[] => { const tip = document.querySelector<HTMLElement>(".bb-tip2:not([hidden])")!; return [tip.querySelector(".bs-tip-date")!.textContent!, tip.querySelector(".bs-tip-rule") !== null, ...[...tip.querySelectorAll(".bs-tip-row, .bs-tip-state")].map((one) => [one.querySelector(".bs-icon")!.getAttribute("data-k"), ...[...one.querySelectorAll(".bs-tip-name, .bs-tip-end, .bs-tip-state > span")].map((part) => part.textContent)].join(" "))]; };

it("with no guarded listing, draws the start: 开始 puts the signed sentence in the message box and sends nothing, the seller's own example under it", async () => {
  const { board } = open({}, {}, "zh");
  await settle();
  expect([document.querySelector(".bb-empty h2")!.textContent, document.querySelector(".bb-eg")!.textContent]).toEqual(["还没有守护中的 listing", "例如：监控美国站销量前三的产品不要掉 buybox，价格变化不能超过 10%"]);
  document.querySelector<HTMLButtonElement>(".bb-empty button")!.click();
  expect(board.draft).toHaveBeenCalledWith("守住我的 Buy Box。");
  expect(document.querySelector(".bb-card")).toBeNull();
});

it("the page draws no head of its own: no last check's time and no 编辑, with the helper's card or without it", async () => {
  const L = listing("B000000001", US, { checks: [[day(1, 18), true, "Me"]] });
  for (const reach of [undefined, { helpers: Object.fromEntries([helperFile(["Check daily"])]) }]) {
    open(Object.fromEntries([L]), {}, "zh", 400, 0, reach);
    await settle();
    expect([document.body.textContent!.includes("上次检查"), document.body.textContent!.includes("编辑"), document.querySelector("#page > .bp-row")]).toEqual([false, false, null]);
  }
});

it("draws each day's foot from the problems' cards in the Inbox: the worst kind still open decides, purple only where every problem is handled; each card is read once, and none at a press", async () => {
  const L = listing("B000000001", US, { sku: "SKU-ONE", shares: { 1: 81.5, 2: 100, 3: 40 }, problems: [
    { at: day(1, 9), level: 2, title: "Warning yesterday" }, { at: day(1, 10), level: 3, title: "Urgent yesterday" },
    { at: day(2, 9), level: 2, title: "Warning two days ago" },
    { at: day(3, 9), level: 3, title: "Handled", done: "answered" }, { at: day(3, 10), level: 2, title: "Also handled", done: "read" },
  ] });
  const { board } = open(Object.fromEntries([L]));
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

it("a day's card: its date over a rule, a row a problem with its mark, the Inbox's word at the right once it is over; a row opens its card in place; a quiet day says ✓ 正常; no arrow and no ×", async () => {
  const { board } = open(Object.fromEntries([listing("B000000001", US, { shares: { 1: 80, 2: 100 }, problems: [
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

it("a day pressed shows it by the hour in the seller's own time, each check's holder in its label and an hour with no check no data; ‹ goes back", async () => {
  const { } = open(Object.fromEntries([listing("B000000001", US, { shares: { 1: 50 }, checks: [[day(1, 9), true, "My Store"], [day(1, 10), false, "Example Outlet"]], problems: [{ at: day(1, 10), level: 3, title: "Lost at ten" }] })]));
  await settle();
  const card = cards()[0]!;
  blocks(card).at(-2)!.click();
  const hours = blocks(card);
  expect(hours).toHaveLength(24);
  expect([hours[9]!.getAttribute("aria-label"), hours[10]!.getAttribute("aria-label"), hours[11]!.getAttribute("aria-label")]).toEqual(["09:00 · My Store", "10:00 · Example Outlet. Lost at ten (to do)", "11:00 · No data"]);
  expect([hours[9]!.dataset["v"], hours[10]!.dataset["v"], hours[10]!.dataset["p"], card.querySelector(".bb-pct")!.textContent]).toEqual(["full", "part", "now", "50%"]);
  card.querySelector<HTMLButtonElement>(".bb-at button")!.click();
  expect(blocks(card)).toHaveLength(30);
});

it("the strip shows 15, 30, 60 or 90 days by its width, as status.claude.com does, with 15 under its thinnest bar", async () => {
  const L = Object.fromEntries([listing("B000000001", US)]);
  const seen: number[] = [];
  for (const width of [200, 400, 600, 900]) { open(L, {}, "en", width); await settle(); seen.push(blocks(cards()[0]!).length); }
  expect(seen).toEqual([15, 30, 60, 90]);
  expect(cards()[0]!.querySelector(".bb-span")!.textContent).toBe("90 days agoToday");
});

it("a listing no longer in the store says so and lists no problem; past one marketplace, each card names its own on its line, those with a problem open first, under no group", async () => {
  open(Object.fromEntries([
    listing("B000000001", US, { sku: "US-ONE" }),
    listing("B000000002", US, { sku: "US-GONE", gone: true, problems: [{ at: day(1), level: 3, title: "Old" }] }),
    listing("B000000001", CA, { sku: "CA-ONE", problems: [{ at: day(1), level: 2, title: "Lost in Canada" }] }),
  ]), {}, "zh");
  await settle();
  const page = document.getElementById("page")!;
  expect([...page.querySelectorAll(".bb-group, article .bb-name, article .bb-where, article .bb-line")].map((one) => one.textContent)).toEqual(["CA-ONE", "加拿大站", "US-ONE", "美国站", "US-GONE", "美国站", "已不在店铺中"]);
  expect(head(cards().find((one) => one.textContent!.includes("US-GONE"))!)).toEqual(["ok", "US-GONE，美国站"]);
});

it("draws every one of 300 listings in three marketplaces with the board's bound on asks out at once enforced, and keeps fewer out than it", async () => {
  const many = Object.fromEntries([US, CA, "A1AM78C64UM0Y8"].flatMap((market) => Array.from({ length: 100 }, (_, n) => listing(`B${String(n).padStart(9, "0")}`, market, { sku: `${market.slice(0, 2)}-${n}` }))));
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

it("a problem's title, urgency and whether it is done are its Inbox card's, whatever the listing's file holds; a mark made in the Inbox shows at its notice, that card alone read again", async () => {
  const at = [day(1, 9), day(1, 10), day(2, 9), day(3, 9)] as const, name = (n: number): string => cardName(at[n]!, US, "B000000001");
  const L = listing("B000000001", US, { problems: [
    { at: at[0], level: 2, title: "Old title" }, { at: at[1], level: 3, title: "Open in the file" },
    { at: at[2], level: 2, title: "Settled now" }, { at: at[3], level: 2, title: "Settled before", done: "read", by: "cx", did: "Price to $19.99" },
  ] });
  const inbox: Record<string, string> = {
    [name(0)]: '---\ntitle: "The title now: \\"1\\""\nlevel: 3\n---\nWhy.\n',
    [name(1)]: '---\ntitle: \'Ticked in the seller\'\'s Inbox\'\nlevel: 3\ndone: read\ndoneAt: 2026-12-01T00:00:00.000Z\nby: "person-1"\n---\nWhy.\n',
    [name(2)]: "---\nlevel: 2\ndone: read\ndoneAt: 2026-12-02T00:00:00.000Z\ndid: Price to $18.99, held again at 09:10\n---\n# Settled now\n\nWhy.\n",
    [name(3)]: "---\ntitle: Settled before\nlevel: 2\ndone: read\ndoneAt: 2026-11-30T00:00:00.000Z\n---\nWhy.\n",
  };
  const { board, tell } = open(Object.fromEntries([L]), inbox);
  await loadsEnded(board.list);
  expect(rows(".bb-sum")).toEqual([["now", 'The title now: "1"', undefined]]);
  expect(rows(".bb-done")).toEqual([["done", "Settled now", "Price to $18.99, held again at 09:10"], ["done", "Ticked in the seller's Inbox", undefined], ["done", "Settled before", "Price to $19.99"]]);
  board.read.mockClear();
  inbox[name(0)] = inbox[name(0)]!.replace("level: 3", "level: 3\ndone: read\ndoneAt: 2026-12-03T00:00:00.000Z");
  await noticed(tell);
  expect([rows(".bb-sum"), rows(".bb-done")[0], sums()[2]]).toEqual([[], ["done", 'The title now: "1"', undefined], "0"]);
  expect(board.read.mock.calls.map(([file]) => file)).toEqual([{ tab: INBOX, file: name(0) }]);
});

it("a level the seller changed in 收件箱 reaches the page at its notice, no check between; 常规 keeps the gold mark, is still open, and is heard by the Inbox's word", async () => {
  const at = day(1, 9), name = cardName(at, US, "B000000001");
  const inbox: Record<string, string> = { [name]: "---\ntitle: Lost at nine\nlevel: 3\n---\nWhy.\n" };
  const { board, tell } = open(Object.fromEntries([listing("B000000001", US, { problems: [{ at, level: 3, title: "Lost at nine" }] })]), inbox);
  await loadsEnded(board.list);
  const now = (): unknown[] => [feet(cards()[0]!).at(-2), head(cards()[0]!), sums()[2]];
  expect(now()).toEqual(["now", ["now", "B000000001, Very urgent"], "1"]);
  for (const [level, word] of [["2", "Urgent"], ["1", "Routine"]] as const) {
    inbox[name] = `---\ntitle: Lost at nine\nlevel: ${level}\n---\nWhy.\n`;
    await noticed(tell);
    expect(now()).toEqual(["warn", ["warn", `B000000001, ${word}`], "1"]);
  }
  document.querySelector<HTMLButtonElement>(".bb-sum .bb-prob")!.click();
  await settle();
  expect(view().slice(0, 3)).toEqual(["", "Lost at nine", "Routine"]);
  // The card opened in place says it is done once it is ticked in the Inbox.
  inbox[name] = `---\ntitle: Lost at nine\nlevel: 1\ndone: read\n---\nWhy.\n`;
  await noticed(tell);
  expect(view().slice(0, 3)).toEqual(["", "Lost at nine", "Done"]);
});

it("where the Inbox is off, the page says no problem and nothing in its place: no foot, no ✓ on a listing, a store or a day, and — for the counts; with the Inbox back, its cards are read", async () => {
  const own = Object.fromEntries([stores({ na: ["na", { [US]: "Home" }], eu: ["eu", { A1PA6795UKMFR9: "Euro" }] }),
    listing("B000000001", US, { shares: { 1: 80, 2: 90 }, problems: [{ at: day(1, 9), level: 3, title: "Lost" }, { at: day(2, 9), level: 2, title: "Done one", done: "read" }], checks: [[day(1, 18), true, "Me"]] }),
    listing("B000000002", "A1PA6795UKMFR9", { shares: { 1: 70 } })]);
  const { board, tell } = open(own, {}, "en", 400, 0, { helpers: {}, reaches: ["helpers"] });
  await loadsEnded(board.list);
  expect([sums()[1], sums()[2], rows(".bb-sum"), document.querySelector(".bb-done")!.textContent]).toEqual(["2", "—", [], "Done—"]);
  expect([...document.querySelectorAll(".bb-fold")].map((one) => [one.getAttribute("aria-label"), one.querySelector(".bs-icon")!.getAttribute("data-k")])).toEqual([["Euro, Operational, 70%", "ok"], ["Home, 85%", null]]);
  document.querySelectorAll<HTMLButtonElement>(".bb-fold")[1]!.click();
  expect([feet(cards()[0]!).filter(Boolean), head(cards()[0]!)]).toEqual([[], [null, "B000000001"]]);
  blocks(cards()[0]!).at(-2)!.focus();
  expect(dayCard().slice(1)).toEqual([false]);
  expect(document.body.textContent).not.toMatch(/Lost|Done one/);
  expect(board.list.mock.calls.some(([given]) => given?.tab === INBOX)).toBe(false);
  board.context["reaches"] = [INBOX];
  await noticed(tell, "context");
  expect([sums()[2], rows(".bb-sum"), rows(".bb-done").length]).toEqual(["1", [["now", "Lost", undefined]], 1]);
  board.context["reaches"] = [];
  tell("context");
  expect([sums()[2], rows(".bb-sum")]).toEqual(["—", []]);
});

it("a card gone from the Inbox is not counted, its day says no ✓, and its listing's and store's ✓ wait for a check after that problem that found the Buy Box held", async () => {
  // Each: the listing's checks, the problem being yesterday's at nine, and whether the ✓ is lit.
  for (const [checks, lit] of [[[[day(0, 0), false, "Other"]], false], [[[day(0, 0), true, "Me"]], true], [[[day(2, 9), true, "Me"]], false], [[[day(0, 0), true, "Me"], [day(0, 1), false, "Other"]], false], [[], false]] as [[Date, boolean, string][], boolean][]) {
    const own = Object.fromEntries([stores({ na: ["na", { [US]: "Home" }], eu: ["eu", { A1PA6795UKMFR9: "Euro" }] }),
      listing("B000000001", US, { shares: { 1: 80 }, problems: [{ at: day(1, 9), level: 3, title: "Lost" }], checks }), listing("B000000002", "A1PA6795UKMFR9", { shares: { 1: 70 } })]);
    const { board, tell } = open(own, {}, "en", 400, 0, undefined, true);
    await loadsEnded(board.list);
    const store = [...document.querySelectorAll<HTMLButtonElement>(".bb-fold")].find((one) => one.textContent!.includes("Home"))!;
    expect([store.getAttribute("aria-label"), store.querySelector(".bs-icon")!.getAttribute("data-k")]).toEqual(lit ? ["Home, Operational, 80%", "ok"] : ["Home, 80%", null]);
    store.click();
    expect([sums()[2], rows(".bb-sum"), feet(cards()[0]!).filter(Boolean), head(cards()[0]!)[0]]).toEqual(["0", [], [], lit ? "ok" : null]);
    blocks(cards()[0]!).at(-2)!.focus();
    expect(dayCard().slice(1)).toEqual([false]);
    // It is not asked for by name, at this load or the next.
    await noticed(tell);
    expect(board.read.mock.calls.some(([file]) => typeof file !== "string")).toBe(false);
  }
});

it("a card open in place closes to its listing, the keyboard on it, when its file goes from the Inbox or the Inbox is switched off", async () => {
  for (const how of ["gone", "off"]) {
    const at = day(1, 9), name = cardName(at, US, "B000000001"), inbox: Record<string, string> = { [name]: "---\ntitle: Lost at nine\nlevel: 3\n---\nWhy.\n" };
    const { board, tell } = open(Object.fromEntries([listing("B000000001", US, { problems: [{ at, level: 3, title: "Lost at nine" }], checks: [[day(2, 9), true, "Me"]] }), listing("B000000002", US, {})]), inbox, "en", 400, 0, undefined, true);
    await loadsEnded(board.list);
    document.querySelector<HTMLButtonElement>(".bb-sum .bb-prob")!.click();
    await settle();
    expect(view()).toEqual(["", "Lost at nine", "Very urgent", "Why."]);
    if (how === "gone") { delete inbox[name]; await noticed(tell); } else { board.context["reaches"] = []; tell("context"); }
    expect([view(), document.body.textContent!.includes("Lost at nine"), sums()[2]]).toEqual([[], false, how === "gone" ? "0" : "—"]);
    expect(document.activeElement!.closest("article")!.querySelector(".bb-name")!.textContent).toBe("B000000001");
  }
});

it("while the cards are being read the listings stand, the counts are — and no ✓ is lit for a listing whose card is not in; a card the board refuses is asked for again 3 s later", async () => {
  const at = day(1, 9), own = Object.fromEntries([listing("B000000001", US, { shares: { 1: 80 }, problems: [{ at, level: 2, title: "Lost" }] })]);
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

it("a card the Inbox's list has no room for, past the newest 2,000, is read by its name", async () => {
  const at = day(80, 9), own = Object.fromEntries([listing("B000000001", US, { problems: [{ at, level: 2, title: "An old one" }] })]);
  const page = open(own);
  const list = page.board.list.getMockImplementation()!;
  page.board.list.mockImplementation((given?: { tab?: string }) => (given?.tab === INBOX ? Promise.resolve(Array.from({ length: 2000 }, (_, n) => ({ file: `newer-${n}.md`, modified: n, size: 1 }))) : list(given)));
  await loadsEnded(page.board.list);
  expect(rows(".bb-sum")).toEqual([["warn", "An old one", undefined]]);
});

it("a day or an hour with a problem and no percentage is headed by its date or hour alone; one with neither says no data", async () => {
  for (const [locale, none, stop] of [["en", "No data", ". "], ["zh", "暂无数据", "。"]] as const) {
    open(Object.fromEntries([listing("B000000001", US, { shares: { 1: 50 }, problems: [{ at: day(0, 9), level: 3, title: "Lost at nine" }] })]), {}, locale);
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
const sumLines = (): string[] => [...document.querySelectorAll(".bb-sum .bb-lines > li")].map((one) => one.textContent!);

it("the board's card: the Buy Box percentage of every listing together, how many are guarded and how many problems are open, over one strip of all", async () => {
  for (const [locale, words] of [["en", ["Buy Box percentage 74%", "Guarded listings 2", "To do 2"]], ["zh", ["Buy Box 百分比 74%", "守护中的 listing 2", "待处理 2"]]] as const) {
    open(Object.fromEntries([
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
  const { board } = open(Object.fromEntries([listing("B000000001", US, { shares: { 1: 50 }, problems: [{ at: day(1, 9), level: 3, title: "Lost" }] })]));
  await settle();
  const strip = [...document.querySelectorAll<HTMLButtonElement>(".bb-sum .bb-block")];
  strip.at(-2)!.click();
  expect(document.querySelectorAll(".bb-sum .bb-block")).toHaveLength(30);
  // Its day card says the date and the figure alone, as the sheet's does: no rule and no rows.
  strip.at(-2)!.focus();
  const tip = document.querySelector(".bb-sum .bb-tip2:not([hidden])")!;
  expect([tip.children.length, tip.querySelector(".bs-tip-date")!.textContent!.endsWith("50%")]).toEqual([1, true]);
  document.querySelector<HTMLButtonElement>(".bb-sum .bb-lines .bb-prob")!.click();
  await settle();
  expect([board.show.mock.calls, board.read.mock.calls.at(-1)![0], document.querySelector(".hc-all h2")!.textContent]).toEqual([[], { tab: INBOX, file: cardName(day(1, 9), US, "B000000001") }, "Lost"]);
});

it("past three open problems, the board's card's 查看其余 opens the rest in place, the keyboard on the first of them, and stays open through a redraw", async () => {
  const problems = [1, 2, 3, 4, 5].map((n) => ({ at: day(n, 9), level: 2, title: `Warning ${n}` }));
  const { board, tell } = open(Object.fromEntries([listing("B000000001", US, { problems })]), {}, "zh");
  await settle();
  expect(sumLines()).toEqual(["Warning 1", "Warning 2", "Warning 3", "查看其余 2 项"]);
  document.querySelector<HTMLButtonElement>(".bb-sum .bb-more")!.click();
  expect(sumLines()).toEqual(["Warning 1", "Warning 2", "Warning 3", "Warning 4", "Warning 5"]);
  expect(document.activeElement!.textContent).toBe("Warning 4");
  expect(board.show).not.toHaveBeenCalled();
  tell("files");
  await settle();
  expect(sumLines()).toHaveLength(5);
});

const doneLines = (): string[] => [...document.querySelectorAll(".bb-done .bb-lines > li")].map((one) => one.textContent!);

it("已处理: what cx settled carries cx's line of what it did and cx's mark before the day, the seller's the day alone, the newest first; none says so", async () => {
  Object.defineProperty(window, "CxCharacter", { configurable: true, value: undefined });
  const settledAt = day(1, 16), sellerAt = day(2, 10);
  open(Object.fromEntries([listing("B000000001", US, { sku: "SKU-ONE", problems: [
    { at: day(1, 15), level: 2, title: "Lost to a lower price", done: "read", doneAt: settledAt, by: "cx", did: "Price changed from $26.99 to $25.79; Buy Box back at 16:00." },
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
  open(Object.fromEntries([listing("B000000001", US, { problems: [{ at: day(0, 9), level: 2, title: "Open" }] })]), {}, "zh");
  await settle();
  expect([document.querySelector(".bb-done h2")!.textContent, document.querySelector(".bb-done .board-empty")!.textContent]).toEqual(["已处理", "暂无已处理"]);
});

it("已处理 draws cx's own figure as its mark where the board hands one, named cx", async () => {
  const figure = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  figure.append(document.createElementNS("http://www.w3.org/2000/svg", "g"));
  (figure.firstChild as Element).setAttribute("class", "cx-hands");
  Object.defineProperty(window, "CxCharacter", { configurable: true, value: { MARK_W: 22, BODY_BOX: { x: 0, y: 0, w: 113, h: 77 }, mount: () => ({ element: figure }) } });
  open(Object.fromEntries([listing("B000000001", US, { problems: [{ at: day(1, 9), level: 2, title: "Fixed", done: "read", doneAt: day(1, 10), by: "cx", did: "Lowered the price." }, { at: day(2, 9), level: 2, title: "Mine", done: "read", doneAt: day(2, 10) }] })]));
  await settle();
  const marks = [...document.querySelectorAll(".bb-done .bb-who")];
  expect(marks).toHaveLength(1);
  expect([marks[0]!.getAttribute("aria-label"), marks[0]!.querySelector(".cx-hands"), marks[0]!.querySelector("svg")!.getAttribute("viewBox")]).toEqual(["cx", null, "0 0 113 77"]);
  Object.defineProperty(window, "CxCharacter", { configurable: true, value: undefined });
});

it("past three settled, 已处理's 查看其余 opens the rest in place and the problem's line opens its card in place", async () => {
  const problems = [1, 2, 3, 4].map((n) => ({ at: day(n, 9), level: 2, title: `Done ${n}`, done: "read", doneAt: day(n, 10) }));
  const { board } = open(Object.fromEntries([listing("B000000001", US, { problems })]));
  await settle();
  expect(doneLines().at(-1)).toBe("View 1 more");
  document.querySelector<HTMLButtonElement>(".bb-done .bb-more")!.click();
  expect(doneLines()).toHaveLength(4);
  expect(document.activeElement!.textContent).toContain("Done 4");
  (document.activeElement as HTMLButtonElement).click();
  await settle();
  expect([board.show.mock.calls, board.read.mock.calls.at(-1)![0], document.querySelector(".hc-all h2")!.textContent]).toEqual([[], { tab: INBOX, file: cardName(day(4, 9), US, "B000000001") }, "Done 4"]);
});

const heads = (): string[] => [...document.querySelectorAll(".bb-fold")].map((one) => `${one.querySelector(".bs-icon")!.getAttribute("data-k")} ${one.textContent} ${one.getAttribute("aria-expanded")}`);

it("one store draws no head; every listing stands in one list, as one store's", async () => {
  open(Object.fromEntries([stores({ na: ["na", { [US]: "Example Shop", [CA]: "Example Shop" }] }), listing("B000000001", US, { sku: "US-ONE" }), listing("B000000002", CA, { sku: "CA-ONE" })]));
  await settle();
  expect(heads()).toEqual([]);
  expect(cards().map((one) => one.querySelector(".bb-name")!.textContent)).toEqual(["US-ONE", "CA-ONE"]);
});

it("two stores or more: a head each, folded, with Amazon's names, the colour of its worst open problem and its percentage; a press unfolds and folds it", async () => {
  open(Object.fromEntries([
    stores({ "c-aaaaaaaa": ["na", { [US]: "North Shop", [CA]: "North Shop CA" }], "c-bbbbbbbb": ["na", { [US]: "South Shop" }] }),
    listing("B000000001", US, { store: "c-aaaaaaaa", sku: "N-US", shares: { 1: 100 }, problems: [{ at: day(1, 9), level: 2, title: "Warn" }] }),
    listing("B000000002", CA, { store: "c-aaaaaaaa", sku: "N-CA", shares: { 1: 50 } }),
    listing("B000000001", US, { store: "c-bbbbbbbb", sku: "S-US", shares: { 1: 80 }, problems: [{ at: day(1, 10), level: 3, title: "Urgent" }] }),
  ]), {}, "zh");
  await settle();
  expect(heads()).toEqual(["warn North Shop、North Shop CA75% false", "now South Shop80% false"]);
  expect(cards()).toHaveLength(0);
  expect([document.querySelector(".bb-stores")!.getAttribute("aria-label"), ...[...document.querySelectorAll(".bb-fold")].map((one) => one.getAttribute("aria-label"))])
    .toEqual(["店铺", "North Shop、North Shop CA，加急，75%", "South Shop，特急，80%"]);
  const [north] = [...document.querySelectorAll<HTMLButtonElement>(".bb-fold")];
  north!.click();
  expect(cards().map((one) => `${one.querySelector(".bb-name")!.textContent} ${one.querySelector(".bb-where")?.textContent}`)).toEqual(["N-US 美国站", "N-CA 加拿大站"]);
  expect(north!.getAttribute("aria-expanded")).toBe("true");
  north!.click();
  expect(document.getElementById(north!.getAttribute("aria-controls")!)!.hidden).toBe(true);
  // The open problems on the board's card say whose store they are in.
  expect(sumLines()).toEqual(["UrgentSouth Shop", "WarnNorth Shop、North Shop CA · 美国站"]);
});

it("a file with no store stands under the one store whose names hold its marketplace; with two such stores, under no head, by its marketplace's name", async () => {
  open(Object.fromEntries([
    stores({ na: ["na", { [US]: "Home Shop" }], "c-cccccccc": ["fe", { A1VC38T7YXB528: "Japan Shop" }] }),
    listing("B000000001", US, { sku: "HOME" }),
    listing("B000000009", "A1VC38T7YXB528", { store: "c-cccccccc", sku: "JP" }),
  ]));
  await settle();
  expect(heads().map((one) => one.split(" ")[1])).toEqual(["Home", "Japan"]);
  open(Object.fromEntries([
    stores({ "c-aaaaaaaa": ["na", { [US]: "North Shop" }], "c-bbbbbbbb": ["na", { [US]: "South Shop" }] }),
    listing("B000000001", US, { sku: "OLD" }),
    listing("B000000002", US, { store: "c-aaaaaaaa", sku: "N" }),
    listing("B000000003", US, { store: "c-bbbbbbbb", sku: "S" }),
  ]));
  await settle();
  expect(heads().map((one) => one.split(" ")[1])).toEqual(["North", "South"]);
  expect([...document.querySelectorAll(".bb-group")].map((one) => one.textContent)).toEqual(["United States"]);
  expect(cards().map((one) => one.querySelector(".bb-name")!.textContent)).toEqual(["OLD"]);
});

it("two heads that read the same words each add the marketplaces of their own listings", async () => {
  open(Object.fromEntries([
    stores({ na: ["na", { [US]: "Brand" }], eu: ["eu", { A1PA6795UKMFR9: "Brand" }] }),
    listing("B000000001", US, { sku: "US" }),
    listing("B000000001", "A1PA6795UKMFR9", { sku: "DE" }),
  ]), {}, "zh");
  await settle();
  expect(heads().map((one) => one.replace(/—|\d+%/g, "").trim())).toEqual(["ok Brand · 德国站 false", "ok Brand · 美国站 false"]);
});

it("a store whose names are not read yet is headed by its marketplaces", async () => {
  open(Object.fromEntries([listing("B000000001", US, { store: "c-aaaaaaaa", sku: "A" }), listing("B000000002", CA, { store: "c-bbbbbbbb", sku: "B" })]), {}, "en");
  await settle();
  expect(heads().map((one) => one.split("—")[0]!.replace(/^ok /, ""))).toEqual(["Canada", "United States"]);
});

it("a list the board refuses is not an empty tab: nothing is drawn, the start is not shown, and the tab is read again 3 s later", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const { board } = open(Object.fromEntries([listing("B000000001", US, { sku: "KEPT" })]), {}, "en", 400, 1);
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
  const own = Object.fromEntries([listing("B000000001", US, { sku: "KEPT" })]);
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
  const own = Object.fromEntries([listing("B000000001", US, { sku: "KEPT" })]);
  const { board } = open(own);
  const [file] = Object.keys(own);
  board.read.mockImplementationOnce(() => Promise.reject(new Error("board_unreadable")));
  await vi.advanceTimersByTimeAsync(100);
  expect([document.querySelector(".bb-empty"), document.body.textContent!.includes("Start"), cards()]).toEqual([null, false, []]);
  expect(board.read.mock.calls[0]![0]).toBe(file);
  await vi.advanceTimersByTimeAsync(3100);
  expect(cards().map((one) => one.querySelector(".bb-name")!.textContent)).toEqual(["KEPT"]);
});

it("a refused file after a drawn load keeps every listing it drew until the retry reads them all", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const own = Object.fromEntries([listing("B000000001", US, { sku: "ONE" }), listing("B000000002", US, { sku: "TWO" })]);
  const { board, tell } = open(own);
  await vi.advanceTimersByTimeAsync(100);
  board.read.mockImplementationOnce(() => Promise.reject(new Error("board_unreadable")));
  tell("files");
  await vi.advanceTimersByTimeAsync(100);
  expect(cards().map((one) => one.querySelector(".bb-name")!.textContent).sort()).toEqual(["ONE", "TWO"]);
  await vi.advanceTimersByTimeAsync(3100);
  expect(cards().map((one) => one.querySelector(".bb-name")!.textContent).sort()).toEqual(["ONE", "TWO"]);
});

it("a list that answers empty draws the start at once", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  open({});
  await vi.advanceTimersByTimeAsync(100);
  expect(document.querySelector(".bb-empty")).not.toBeNull();
});

it("引用 at the end of a listing's head quotes its SKU, ASIN and marketplace, titled by its SKU and marketplace, and sends nothing", async () => {
  const { board } = open(Object.fromEntries([listing("B000000001", US, { sku: "SKU-ONE" })]), {}, "zh");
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
    open(Object.fromEntries([today([...won])]), {}, "zh");
    await settle();
    const [card] = cards();
    const last = blocks(card!).at(-1)!;
    expect([won.length, last.getAttribute("data-v")], JSON.stringify(won)).toEqual([won.length, v]);
    if (v === "part") expect(last.getAttribute("style")).toMatch(/--t:/);
    // Today is the checks' count, not a share: the card's figure is the report's days alone.
    expect(card!.querySelector(".bb-pct")!.textContent).toBe("90%");
  }
});

it("says today's count on the copy seat's line: checks won of checks made, one check in the singular", async () => {
  const one = (won: boolean[], locale: "zh" | "en") => { open(Object.fromEntries([listing("B000000001", US, { checks: won.map((each, k): [Date, boolean, string] => [day(0, 9 + k), each, "Me"]) })]), {}, locale); };
  for (const [won, locale, line] of [[[true, false, true], "zh", "3 次检查中赢得 2 次"], [[true, false, true], "en", "2 of 3 checks won"], [[true], "en", "1 of 1 check won"], [[false], "en", "0 of 1 check won"], [[false], "zh", "1 次检查中赢得 0 次"]] as const) {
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
const GUARDED = Object.fromEntries([listing("B000000001", US, { sku: "ONE", problems: [{ at: day(0, 9), level: 2, title: "Open" }] }), listing("B000000002", US, { sku: "TWO" })]);
const helperCard = (): HTMLElement | null => document.querySelector(".bb-helper .hc-helper");
const order = (): string[] => [...document.getElementById("page")!.children].map((one) => one.className.split(" ")[0]!);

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

it("where the board lets the page reach no 帮手 tab, the page draws as it does without the card: no place kept, no words, nothing asked of 帮手", async () => {
  for (const reaches of [[], ["inbox"], "helpers", null]) {
    const { board } = open(GUARDED, {}, "zh", 400, 0, { helpers: Object.fromEntries([helperFile(["A"])]), reaches });
    await settle();
    expect([order(), document.querySelector(".bb-helper"), document.getElementById("page")!.classList.contains("bb-cols")]).toEqual([["entry", "bb-list", "bb-done"], null, false]);
    expect(board.list.mock.calls.some(([given]) => given !== undefined)).toBe(false);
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
    expect([order(), document.querySelector(".bb-helper")]).toEqual([["entry", "bb-list", "bb-done"], null]);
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

it("from 63rem the card is the right column, last in the page, so the keyboard reads the board's card, the listings and 已处理 before it", async () => {
  open(GUARDED, {}, "en", 400, 0, { helpers: Object.fromEntries([helperFile([])]), wide: true });
  await settle();
  expect([order(), document.getElementById("page")!.classList.contains("bb-cols")]).toEqual([["entry", "bb-list", "bb-done", "bb-helper"], true]);
});

it("reckons today again at each draw of a card: after midnight yesterday's checks are yesterday's count, and today has none, once the strip is drawn again", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const late = new Date(); late.setHours(23, 30, 0, 0);
  vi.setSystemTime(late);
  try {
    const at = (hour: number): Date => { const d = new Date(late); d.setHours(hour, 0, 0, 0); return d; };
    open(Object.fromEntries([listing("B000000001", US, { checks: [[at(9), true, "Me"], [at(10), false, "Example Outlet"], [at(11), true, "Me"]] })]), {}, "zh");
    await settle();
    expect(blocks(cards()[0]!).at(-1)!.getAttribute("aria-label")).toContain("3 次检查中赢得 2 次");
    // An hour on, past midnight: a day is opened and closed, and the strip is drawn again.
    vi.setSystemTime(new Date(late.getTime() + 3_600_000));
    blocks(cards()[0]!).at(-2)!.click();
    await settle();
    cards()[0]!.querySelector<HTMLButtonElement>(".bb-at button")!.click();
    await settle();
    const strip = blocks(cards()[0]!);
    expect([strip.at(-1)!.getAttribute("data-v"), strip.at(-1)!.getAttribute("aria-label")!.includes("次检查中"), strip.at(-2)!.getAttribute("aria-label")!.includes("3 次检查中赢得 2 次")]).toEqual(["none", false, true]);
  } finally {
    vi.useRealTimers();
  }
});

it("counts every check of today, several in one hour, beside a check of before kept under its hour", async () => {
  open(Object.fromEntries([timedListing([[atMinute(0, 9, 5), true, "Me"], [atMinute(0, 9, 25), false, "Example Outlet"], [atMinute(0, 9, 45), true, "Me"]], [[day(0, 8), true, "Me"]])]), {}, "en");
  await settle();
  expect(blocks(cards()[0]!).at(-1)!.getAttribute("aria-label")).toContain("3 of 4 checks won");
});

it("an hour of a day pressed is the share of its checks held, naming who held it at the hour's last check; an hour of before is its one check", async () => {
  open(Object.fromEntries([timedListing([[atMinute(1, 9, 5), true, "My Store"], [atMinute(1, 9, 25), false, "Example Outlet"], [atMinute(1, 9, 45), false, "Example Outlet"]], [[day(1, 10), true, "My Store"]])]));
  await settle();
  const card = cards()[0]!;
  blocks(card).at(-2)!.click();
  const hours = blocks(card);
  expect([hours[9]!.getAttribute("aria-label"), hours[9]!.dataset["v"]]).toEqual(["09:00 · Example Outlet", "part"]);
  expect(hours[9]!.getAttribute("style")).toMatch(/--t:/);
  expect([hours[10]!.getAttribute("aria-label"), hours[10]!.dataset["v"]]).toEqual(["10:00 · My Store", "full"]);
});

/** A listing's file without checks, and its checks in day files as the package's script writes them, one a UTC day. */
const withDayFiles = (checks: [Date, boolean, string][], shares: Record<number, number> = {}): Record<string, string> => {
  const [file, held] = listing("B000000001", US, { shares });
  const { checks: _none, ...one } = JSON.parse(held) as Record<string, unknown>;
  const raw = JSON.stringify(one);
  const days: Record<string, Record<string, Record<string, unknown>>> = {};
  for (const [at, won, by] of checks) ((days[checkKey(at).slice(0, 10)] ??= {})[file.replace(/\.json$/, "")] ??= {})[checkKey(at)] = { won, by };
  return Object.fromEntries([[file, raw], ...Object.entries(days).map(([date, held]) => [`checks/${date}.json`, JSON.stringify(held)])]);
};

it("today's count is of the checks in today's day files, the listing's file holding none", async () => {
  const own = withDayFiles([[atMinute(0, 9, 5), true, "Me"], [atMinute(0, 9, 25), false, "Example Outlet"], [atMinute(0, 11, 0), true, "Me"]]);
  expect(JSON.parse(own[`${US}-B000000001.json`]!)).not.toHaveProperty("checks");
  open(own, {}, "en");
  await settle();
  expect(blocks(cards()[0]!).at(-1)!.getAttribute("aria-label")).toContain("2 of 3 checks won");
});

it("ten listings open with one read of today's day file for them all, beside the list and their own files", async () => {
  const own: Record<string, string> = {};
  const today: Record<string, Record<string, unknown>> = {};
  const at = atMinute(0, 12, 0);
  for (let n = 0; n < 10; n += 1) {
    const [file, raw] = listing(`B00000001${n}`, US);
    own[file] = raw;
    today[file.replace(/\.json$/, "")] = { [checkKey(at)]: { won: n % 2 === 0, by: "Me" } };
  }
  own[`checks/${checkKey(at).slice(0, 10)}.json`] = JSON.stringify(today);
  const { board } = open(own, {}, "en");
  await settle();
  const reads = board.read.mock.calls.map(([file]) => String(file));
  expect([reads.filter((file) => file.startsWith("checks/")).length, reads.filter((file) => !file.startsWith("checks/")).length, board.list.mock.calls.filter(([given]) => given === undefined).length]).toEqual([1, 10, 1]);
  expect(cards().map((card) => blocks(card).at(-1)!.getAttribute("aria-label")!.includes("1 of 1 check won")).filter(Boolean)).toHaveLength(5);
});

it("a day Amazon's report has a figure for has its day's files read when the day is opened and not before; days not drawn are never read", async () => {
  const own = withDayFiles([[atMinute(3, 9, 5), true, "My Store"], [atMinute(3, 9, 45), false, "Example Outlet"], [atMinute(40, 9, 0), true, "My Store"]], { 2: 90, 3: 80, 4: 90, 39: 90, 40: 70, 41: 90 });
  const dayOf = (at: Date): string => `checks/${checkKey(at).slice(0, 10)}.json`;
  const { board } = open(own);
  await settle();
  const read = (): string[] => board.read.mock.calls.map(([file]) => String(file)).filter((file) => file.startsWith("checks/"));
  expect(read()).toEqual([]);
  const card = cards()[0]!;
  blocks(card).at(-4)!.click();
  await settle();
  const hours = blocks(card);
  expect([hours[9]!.getAttribute("aria-label"), hours[9]!.dataset["v"]]).toEqual(["09:00 · Example Outlet", "part"]);
  expect(read()).toContain(dayOf(atMinute(3, 9, 5)));
  expect(read()).not.toContain(dayOf(atMinute(40, 9, 0)));
});

it("a past day opened on one listing, then on another: each names its own holder from the one day's file, read once", async () => {
  const shares = { 2: 90, 3: 80, 4: 90 };
  const [fileA, rawA] = listing("B000000001", US, { sku: "A-ONE", shares });
  const [fileB, rawB] = listing("B000000002", US, { sku: "B-TWO", shares });
  const strip = (raw: string): string => { const { checks: _none, ...one } = JSON.parse(raw) as Record<string, unknown>; return JSON.stringify(one); };
  const at = atMinute(3, 9, 45), dayFile = `checks/${checkKey(at).slice(0, 10)}.json`;
  const held = { [fileA.replace(/\.json$/, "")]: { [checkKey(at)]: { won: false, by: "Outlet A" } }, [fileB.replace(/\.json$/, "")]: { [checkKey(at)]: { won: false, by: "Outlet B" } } };
  const { board } = open({ [fileA]: strip(rawA), [fileB]: strip(rawB), [dayFile]: JSON.stringify(held) });
  await settle();
  const named = async (card: HTMLElement): Promise<string> => {
    blocks(card).at(-4)!.click();
    await settle();
    const said = blocks(card)[9]!.getAttribute("aria-label")!;
    card.querySelector<HTMLButtonElement>(".bb-icon")!.click();
    await settle();
    return said;
  };
  const card = (sku: string): HTMLElement => cards().find((one) => one.querySelector(".bb-name")!.textContent === sku)!;
  expect([await named(card("A-ONE")), await named(card("B-TWO"))]).toEqual(["09:00 · Outlet A", "09:00 · Outlet B"]);
  expect(board.read.mock.calls.filter(([file]) => file === dayFile)).toHaveLength(1);
});

it("a day whose day file the board refuses is asked for once when opened, and again only at the next load, never at each draw", async () => {
  const own = withDayFiles([[atMinute(3, 9, 5), true, "My Store"], [atMinute(3, 9, 45), false, "Example Outlet"]], { 2: 90, 3: 80, 4: 90 });
  const refusedDay = `checks/${checkKey(atMinute(3, 9, 5)).slice(0, 10)}.json`;
  const { board, tell } = open(own);
  const read = board.read.getMockImplementation()!;
  board.read.mockImplementation(async (file: string | { tab: string; file: string }) => { if (file === refusedDay) throw new Error("unavailable"); return read(file); });
  await settle();
  const asked = (): number => board.read.mock.calls.filter(([file]) => file === refusedDay).length;
  blocks(cards()[0]!).at(-4)!.click();
  await settle();
  await new Promise((done) => setTimeout(done, 300));
  expect(asked()).toBe(1);
  tell("files");
  await settle();
  await new Promise((done) => setTimeout(done, 300));
  expect(asked()).toBeLessThanOrEqual(2);
});

it("an account of 0.6.1 updated: after the first check by the package's script, its file taken into its marketplace's, yesterday's hours and today's checks stand as before, with the new one", async () => {
  const [file, raw] = timedListing([], [[day(1, 9), true, "My Store"], [day(1, 10), false, "Example Outlet"], [day(0, 0), true, "My Store"]]);
  const drawn = async (own: Record<string, string>): Promise<{ yesterday: string[]; today: string }> => {
    open(own);
    await settle();
    const card = cards()[0]!;
    const today = blocks(card).at(-1)!.getAttribute("aria-label")!;
    blocks(card).at(-2)!.click();
    await settle();
    return { yesterday: blocks(card).slice(9, 11).map((one) => one.getAttribute("aria-label")!), today };
  };
  const before = await drawn({ [file]: raw });
  const after = byScript({ [file]: raw }, { [`${US}.json`]: { listings: { B000000001: { won: false, holder: "Example Outlet" } } } });
  expect(after[file]).toBeUndefined();
  expect(JSON.parse(after[`${US}.json`]!)["listings"]["B000000001"]).not.toHaveProperty("checks");
  const now = await drawn(after);
  expect(before.yesterday).toEqual(["09:00 · My Store", "10:00 · Example Outlet"]);
  expect(now.yesterday).toEqual(before.yesterday);
  expect([before.today.includes("1 of 1 check won"), now.today.includes("1 of 2 checks won")]).toEqual([true, true]);
});

it("where the board's window has no message box, the start is drawn without 开始; a board that does not say so keeps it", async () => {
  for (const [draft, keys] of [[false, 0], [true, 1], [undefined, 1]] as const) {
    open({}, {}, "zh");
    const context = (window as unknown as { cxBoard: { context: Record<string, unknown> } }).cxBoard.context;
    if (draft !== undefined) context["draft"] = draft;
    await settle();
    expect([document.querySelector(".bb-empty h2")!.textContent, document.querySelectorAll(".bb-empty button").length], String(draft)).toEqual(["还没有守护中的 listing", keys]);
  }
});

it("a day before today with checks and no figure of Amazon's is drawn by its checks, on today's line; a figure, once it comes, takes its place; with neither it stays striped", async () => {
  const checks: [Date, boolean, string][] = [[atMinute(1, 9, 5), true, "Me"], [atMinute(1, 10, 5), false, "Example Outlet"], [atMinute(1, 11, 5), true, "Me"]];
  // Yesterday: checks, no figure. The day before: a figure and checks. Three days back: neither.
  const own = withDayFiles([...checks, [atMinute(2, 9, 5), false, "Example Outlet"]], { 2: 100, 5: 80 });
  open(own, {}, "zh");
  await settle();
  const strip = blocks(cards()[0]!);
  const [yesterday, before, neither] = [strip.at(-2)!, strip.at(-3)!, strip.at(-4)!];
  expect([yesterday.dataset["v"], yesterday.getAttribute("aria-label")!.includes("3 次检查中赢得 2 次")]).toEqual(["part", true]);
  expect(yesterday.getAttribute("style")).toMatch(/--t:/);
  expect([before.dataset["v"], before.getAttribute("aria-label")!.includes("次检查中")]).toEqual(["full", false]);
  expect([neither.dataset["v"], neither.getAttribute("aria-label")!.includes("次检查中")]).toEqual(["none", false]);
});

it("a checked day before today moves neither the listing's figure nor the board's card: those are Amazon's figures alone", async () => {
  const own = withDayFiles([[atMinute(1, 9, 5), false, "Example Outlet"], [atMinute(1, 10, 5), false, "Example Outlet"]], { 2: 100, 3: 80 });
  open(own, {}, "en");
  await settle();
  expect(blocks(cards()[0]!).at(-2)!.dataset["v"]).toBe("part");
  expect(cards()[0]!.querySelector(".bb-pct")!.textContent).toBe("90%");
  const total = [...document.querySelectorAll<HTMLElement>(".bb-total .bb-block")];
  expect(total.length).toBeGreaterThan(0);
  expect([total.at(-2)!.dataset["v"], total.at(-2)!.getAttribute("aria-label")!.includes("checks won")]).toEqual(["none", false]);
});

/** A problem's card as the helper writes it in the Inbox, in cx-board-tasks' form. */
const inboxCard = (title: string, level: number, words: string): string => `---\nfrom: "@comchatx/cx-featured-offer"\nlevel: ${level}\n---\n\n# ${title}\n\n${words}\n`;
const view = (): string[] => { const one = document.querySelector<HTMLElement>(".hc-all"); return one === null ? [] : [one.dataset["state"] ?? "", one.querySelector("h2")!.textContent!, one.querySelector(".hc-whole > .hc-line")!.textContent!, ...[...one.querySelector(".hc-whole")!.children].slice(2).flatMap((part) => (part.tagName === "DIV" ? [...part.querySelectorAll("p")].map((p) => p.textContent!) : [part.textContent!]))]; };

it("a problem's row opens its card in place, read from the Inbox at the press, in the helper's view of a job: the way back, its title, how it stands, its words; back puts the keyboard on the row", async () => {
  const at = day(1, 9), file = cardName(at, US, "B000000001");
  const { board } = open(Object.fromEntries([listing("B000000001", US, { problems: [{ at, level: 3, title: "Lost at nine" }] })]), { [file]: inboxCard("Lost at nine", 3, "Another seller holds the Buy Box.\n\nThe price was left.") }, "zh");
  await settle();
  document.querySelector<HTMLButtonElement>(".bb-sum .bb-prob")!.click();
  await settle();
  expect(view()).toEqual(["", "Lost at nine", "特急", "Another seller holds the Buy Box.", "The price was left."]);
  expect([document.querySelector(".hc-all .hc-back button")!.textContent, document.activeElement!.tagName, document.querySelector(".bb-sum, .bb-list, .bb-done"), board.show.mock.calls]).toEqual(["← Buy Box", "H2", null, []]);
  document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await settle();
  expect([view(), document.activeElement!.getAttribute("data-card"), document.activeElement!.closest(".bb-sum") !== null]).toEqual([[], file, true]);
});

it("a card the Inbox does not give at the press opens with main's line in the failed form; back, the row stands as it was", async () => {
  const { board } = open(Object.fromEntries([listing("B000000001", US, { problems: [{ at: day(1, 9), level: 2, title: "Lost at nine", done: "read", doneAt: day(1, 10) }] })]), {}, "zh");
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

it("names every marketplace on Amazon's list by its country, in the reader's language, the UK by GB, two in Chinese shorter; an id not on the list prints as it is", async () => {
  const ids = ["A2Q3Y263D00KWC", "A1F83G8C2ARO7P", "A17E79C6D8DWNP", "A2VIGQ35RCS4UG", "A39IBJ37TRP1C6", "A1VC38T7YXB528", "AXXXXXXXXXXXXX"];
  for (const [locale, names] of [["zh", ["巴西站", "英国站", "沙特站", "阿联酋站", "澳大利亚站", "日本站", "AXXXXXXXXXXXXX"]], ["en", ["Brazil", "United Kingdom", "Saudi Arabia", "United Arab Emirates", "Australia", "Japan", "AXXXXXXXXXXXXX"]]] as const) {
    open(Object.fromEntries([listing("B000000001", US), ...ids.map((id, k) => listing(`B00000001${k}`, id))]), {}, locale);
    await settle();
    expect([...document.querySelectorAll(".bb-where")].map((one) => one.textContent), locale).toEqual(locale === "zh" ? ["美国站", ...names] : ["United States", ...names]);
  }
});

/** 130 listings of one marketplace, each with a share three days ago. */
const many = (): Record<string, string> => Object.fromEntries(Array.from({ length: 130 }, (_, k) => listing(`B0${String(k + 1).padStart(8, "0")}`, US, { sku: `SKU-${k + 1}`, shares: { 3: 90 } })));
const counted: Record<string, number | string> = {};
afterEach(() => { if (Object.keys(counted).length > 0) writeFileSync(join(tmpdir(), "cx-featured-offer-reads.json"), JSON.stringify(counted, null, 1)); });

it("of 130 listings, every tenth refused at first and one refused for good, draws those read when the load ends, asks again for the refused alone at the next load, and the figures wait until all are read", async () => {
  const own = many();
  const files = Object.keys(own).sort();
  const lost = files[64]!;
  const page = open(own, {}, "en", 200);
  const read = page.board.read.getMockImplementation()!;
  const asked = new Map<string, number>();
  page.board.read.mockImplementation((file: string | { tab: string; file: string }) => {
    const name = typeof file === "string" ? file : file.file;
    const n = (asked.get(name) ?? 0) + 1;
    asked.set(name, n);
    if (name === lost || (n === 1 && files.indexOf(name) % 10 === 9)) return Promise.reject(new Error("unavailable"));
    return read(file);
  });
  await loadsEnded(page.board.list);
  const first = cards().length, firstDraws = counts().draws;
  const figures = [...document.querySelectorAll(".bp-figures dd")].map((one) => one.textContent);
  // The page's own retry, 3 s after a load the board refused part of.
  while (ownLists(page.board.list) < 2) await new Promise((done) => setTimeout(done, 20));
  await loadsEnded(page.board.list);
  counted["refused: reads after the second load"] = [...asked.values()].reduce((a, b) => a + b, 0);
  counted["refused: draws of the first load, of the second"] = `${firstDraws}, ${counts().draws - firstDraws}`;
  expect(first).toBe(130 - 13 - 1);
  expect(figures.slice(0, 2)).toEqual(["—", "—"]);
  expect(cards().length).toBe(129);
  expect(asked.get(files[0]!)).toBe(1);
  expect(asked.get(files[9]!)).toBe(2);
  expect(asked.get(lost)).toBe(2);
  // 116 files read in the first load: at 8, 16, 32 and 64, and at its end; 13 in the second: at 8 and at its end.
  expect([firstDraws, counts().draws - firstDraws]).toEqual([5, 2]);
}, 10_000);

it("opened cold in the middle of a check that writes 130 listings' files one by one, a notice each, draws the listings before the check ends and reads only what changed", async () => {
  const own = many();
  const files = Object.keys(own).sort();
  const modified = new Map(files.map((file) => [file, 1]));
  const page = open(own, {}, "en", 200);
  page.board.list.mockImplementation(async () => { await new Promise((done) => setTimeout(done, 1)); return files.map((file) => ({ file, modified: modified.get(file)!, size: 1 })); });
  let midway = -1;
  for (let k = 0; k < 130; k += 1) {
    modified.set(files[k]!, 2);
    page.tell("files");
    await new Promise((done) => setTimeout(done, 3));
    if (k === 100) midway = cards().length;
  }
  const writing = page.board.read.mock.calls.length;
  await loadsEnded(page.board.list);
  counted["130 changes, opened cold: listings drawn at the 100th write"] = midway;
  counted["130 changes, opened cold: reads while the check wrote"] = writing;
  counted["130 changes, opened cold: reads in all"] = page.board.read.mock.calls.length;
  counted["130 changes, opened cold: loads, draws"] = `${counts().loads}, ${counts().draws}`;
  expect(midway).toBe(130);
  expect(cards().length).toBe(130);
  expect(page.board.read.mock.calls.length).toBeLessThanOrEqual(130 + 130);
}, 30_000);

/** A shop after 0.7.0, a quarter of the size measured in Chrome: 150 listings in 10 marketplaces, one share each, and the day's hourly checks; as 150 files of before or 10 of now. */
const TEN = ["ATVPDKIKX0DER", "A2EUQ1WTGCTBG2", "A1AM78C64UM0Y8", "A2Q3Y263D00KWC", "A28R8C7NBKEWEA", "A1RKKUPIHCS9HS", "A1F83G8C2ARO7P", "A13V1IB3VIYZZH", "AMEN7PMS3EDWL", "A1805IZSGTT6HS"];
function shop(shape: "old" | "new"): Record<string, string> {
  const own: Record<string, string> = { "stores.json": JSON.stringify({ na: { region: "na", names: { [US]: "One" } } }) };
  const markets: Record<string, Record<string, unknown>> = {};
  const names: string[] = [];
  for (let k = 0; k < 150; k += 1) {
    const market = TEN[k % 10]!, asin = `B0${String(k + 1).padStart(8, "0")}`;
    const one = { asin, sku: `SKU-${k + 1}`, shares: { [dateKey(day(3))]: 95 } };
    if (shape === "old") own[`${market}-${asin}.json`] = JSON.stringify({ ...one, marketplace: market, inbox: INBOX });
    else (markets[market] ??= {})[asin] = one;
    names.push(`${market}-${asin}`);
  }
  for (const [market, listings] of Object.entries(markets)) own[`${market}.json`] = JSON.stringify({ marketplace: market, inbox: INBOX, listings });
  const days: Record<string, Record<string, Record<string, unknown>>> = {};
  for (let hour = 0; hour < 24; hour += 1) {
    const at = atMinute(1, hour, 36);
    for (const name of names) ((days[`checks/${checkKey(at).slice(0, 10)}.json`] ??= {})[name] ??= {})[checkKey(at)] = { won: true, by: "One" };
  }
  for (const [file, held] of Object.entries(days)) own[file] = JSON.stringify(held);
  return own;
}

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
  counted["130 listings: draws, reads of the rows' width"] = `${counts().draws}, ${reads}`;
  expect(cards().length).toBe(130);
  expect(reads).toBe(counts().draws);
});

it("A shop of 150 listings, as 150 files of before and as 10 of now: at most 8 reads out at once, the first rows after the first few reads, every file read once but the one refused once, asked again alone; the draws counted", async () => {
  for (const shape of ["old", "new"] as const) {
    const own = shop(shape);
    const files = Object.keys(own).filter((file) => !file.startsWith("checks/") && file !== "stores.json").sort();
    const refusedOnce = files[3]!;
    // At the board's narrowest, 15 days to a strip; the large shop, 600, stands in the Chrome measure, past a runner's heap here.
    const page = open(own, {}, "en", 200);
    const read = page.board.read.getMockImplementation()!;
    const asked = new Map<string, number>();
    let out = 0, most = 0, readAtFirstRows = -1;
    page.board.read.mockImplementation(async (file: string | { tab: string; file: string }) => {
      const name = typeof file === "string" ? file : file.file;
      asked.set(name, (asked.get(name) ?? 0) + 1);
      out += 1; most = Math.max(most, out);
      try {
        // A read slower than the page's first draw, 150 ms after the first file, where there are few files.
        await new Promise((done) => setTimeout(done, shape === "new" ? 200 : 20));
        if (name === refusedOnce && asked.get(name) === 1) throw new Error("unavailable");
        return await read(file);
      } finally { out -= 1; }
    });
    await loadsEnded(page.board.list, () => { if (readAtFirstRows < 0 && cards().length > 0) readAtFirstRows = page.board.read.mock.calls.length; });
    // The refused file's own retry, 3 s after the load.
    while (ownLists(page.board.list) < 2) await new Promise((done) => setTimeout(done, 20));
    await loadsEnded(page.board.list);
    counted[`150 listings, ${files.length} files: loads, draws`] = `${counts().loads}, ${counts().draws}`;
    expect(counts().draws, shape).toBeLessThanOrEqual(shape === "old" ? 10 : 5);
    counted[`150 listings, ${files.length} files: reads when the first rows stood`] = readAtFirstRows;
    counted[`150 listings, ${files.length} files: reads`] = page.board.read.mock.calls.length;
    counted[`150 listings, ${files.length} files: most reads out at once`] = most;
    expect(cards().length, shape).toBe(150);
    expect(most, shape).toBeLessThanOrEqual(8);
    expect(readAtFirstRows, shape).toBeGreaterThan(0);
    expect(readAtFirstRows, shape).toBeLessThan(page.board.read.mock.calls.length);
    expect(asked.get(refusedOnce), shape).toBe(2);
    expect(files.filter((file) => file !== refusedOnce).every((file) => asked.get(file) === 1), shape).toBe(true);
    document.body.replaceChildren();
  }
}, 150_000);

it("a store's head carries ✓ and its word only when every file of that store and every problem's card is read, and neither ✓ nor ! before; another store still read keeps neither", async () => {
  const DE = "A1PA6795UKMFR9", JP = "A1VC38T7YXB528", MX = "A1AM78C64UM0Y8";
  const own = Object.fromEntries([stores({ na: ["na", { [US]: "Home" }], eu: ["eu", { [DE]: "Euro" }], fe: ["fe", { [JP]: "Far" }], mx: ["mx", { [MX]: "Mex" }] }), listing("B000000001", US, { sku: "US-ONE" }), listing("B000000002", DE, { sku: "DE-LOST", problems: [{ at: atMinute(0, 8, 0), level: 3, title: "Lost" }] }), listing("B000000003", DE, { sku: "DE-HELD" }), listing("B000000004", JP, { sku: "JP-HELD" }), listing("B000000005", JP, { sku: "JP-READ" }),
    // Eight files of a fourth store, so that the load draws, at its eighth file read, before the held ones and some of these are read.
    ...Array.from({ length: 8 }, (_, k) => listing(`B00000002${k}`, MX, { sku: `MX-${k}` }))]);
  const page = open(own, {}, "en", 900);
  const read = page.board.read.getMockImplementation()!;
  let hold = true;
  page.board.read.mockImplementation(async (file: string | { tab: string; file: string }) => {
    while (hold && (file === `${DE}-B000000003.json` || file === `${JP}-B000000004.json`)) await new Promise((done) => setTimeout(done, 5));
    return read(file);
  });
  // The load's first draw, at its eighth file read, while two files are held.
  while (counts().draws === 0) await new Promise((done) => setTimeout(done, 5));
  const heads = (): [string, string | null][] => [...document.querySelectorAll(".bb-fold")].map((one) => [one.getAttribute("aria-label")!, one.querySelector(".bs-icon")!.getAttribute("data-k")]);
  const figures = (): (string | null)[] => [...document.querySelectorAll(".bp-figures dd")].map((one) => one.textContent);
  const earlyHeads = heads(), earlyFigures = figures();
  hold = false;
  await loadsEnded(page.board.list);
  expect(Object.fromEntries(earlyHeads.map(([said, mark]) => [said.split(",")[0], [mark, said.includes("Operational")]]))).toEqual({ Euro: [null, false], Far: [null, false], Home: ["ok", true], Mex: [null, false] });
  expect(earlyFigures).toEqual(["—", "—", "—"]);
  expect(heads().map(([, mark]) => mark).sort()).toEqual(["now", "ok", "ok", "ok"]);
  expect(figures()).not.toEqual(["—", "—", "—"]);
}, 20_000);
