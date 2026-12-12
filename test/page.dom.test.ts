// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";


const ROOT = process.cwd();
const PAGE = readFileSync(join(ROOT, "page", "buybox.html"), "utf8");
const KIT = readFileSync(join(ROOT, "node_modules", "@comchatx", "cx-board", "kit", "kit.js"), "utf8");
const SCRIPT = /<script>([\s\S]*)<\/script>/.exec(PAGE)![1]!;
const BODY = /<body[^>]*>([\s\S]*?)<script>/.exec(PAGE)![1]!;
const US = "ATVPDKIKX0DER", CA = "A2EUQ1WTGCTBG2";

/** The fields the skill has a check copy from each open card into the listing's file, as its one sentence names them. */
const SKILL = readFileSync(join(ROOT, "skills", "guard-instruction", "SKILL.md"), "utf8");
const copied = (): string[] => {
  const line = /At each check, for each open card, (.*?) as the card in the Inbox's directory holds them are copied into `cards`\./.exec(SKILL.replace(/\s+/g, " "))?.[1];
  if (line === undefined) throw new Error("the skill names no copy at each check");
  return [...line.matchAll(/`([a-z]+)`/g)].map((one) => one[1]!);
};

/** The board's asks over the page's own files and the Inbox's, as the frame answers them. */
/** The Inbox's folder as a listing's file names it: a name of the test's, so the page is seen to take it from the file. */
const INBOX = "inbox-of-the-file";
/** The proxy's bound on asks out at once (`pages-proxy.ts` `MOST_ASKS`): an ask past it is refused `busy`. */
const CAP = 32;
function open(own: Record<string, string>, inbox: Record<string, string> = {}, locale = "en", width = 400) {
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
  const board = {
    on: (name: string, listener: (value?: unknown) => void) => { (hearing[name] ??= []).push(listener); },
    list: vi.fn(() => answer(() => Object.keys(own).map((file) => ({ file, modified: 1, size: 1 })))),
    read: vi.fn((file: string | { tab: string; file: string }) => answer(() => {
      const text = typeof file === "string" ? own[file] : file.tab === INBOX ? inbox[file.file] : undefined;
      if (text === undefined) throw new Error("no_file");
      return text;
    })),
    draft: vi.fn(async () => undefined),
    show: vi.fn(async () => undefined),
  };
  Object.defineProperty(window, "cxBoard", { configurable: true, value: board });
  new Function(KIT)();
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
type Problem = { at: Date; level: number; title: string; done?: string };
function listing(asin: string, market: string, given: { sku?: string; shares?: Record<number, number>; problems?: Problem[]; checks?: [Date, boolean, string][]; gone?: boolean } = {}): [string, string] {
  const problems = given.problems ?? [];
  return [`${market}-${asin}.json`, JSON.stringify({
    asin, marketplace: market, inbox: INBOX, ...(given.sku ? { sku: given.sku } : {}), ...(given.gone ? { gone: true } : {}),
    shares: Object.fromEntries(Object.entries(given.shares ?? {}).map(([n, v]) => [dateKey(day(Number(n))), v])),
    problems: problems.map((one) => cardName(one.at, market, asin)),
    cards: Object.fromEntries(problems.map((one) => [cardName(one.at, market, asin), { level: one.level, title: one.title, ...(one.done ? { done: one.done } : {}) }])),
    checks: Object.fromEntries((given.checks ?? []).map(([at, won, by]) => [hourKey(at), { won, by }])),
  })];
}
const cards = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(".bb-card")];
const blocks = (card: HTMLElement): HTMLButtonElement[] => [...card.querySelectorAll<HTMLButtonElement>(".bb-block")];
const feet = (card: HTMLElement): (string | null)[] => blocks(card).map((one) => one.getAttribute("data-p"));
const rows = (card: HTMLElement): string[] => [...card.querySelectorAll(".bb-asks > li")].map((one) => `${one.querySelector(".bb-foot")?.getAttribute("data-p") ?? "-"} ${one.textContent}`);

it("with no guarded listing, draws the start: 开始 puts the signed sentence in the message box and sends nothing, the seller's own example under it", async () => {
  const { board } = open({}, {}, "zh");
  await settle();
  expect([document.querySelector(".bb-empty h2")!.textContent, document.querySelector(".bb-eg")!.textContent]).toEqual(["还没有守护中的 listing", "例如：监控美国站销量前三的产品不要掉 buybox，价格变化不能超过 10%"]);
  document.querySelector<HTMLButtonElement>(".bb-empty button")!.click();
  expect(board.draft).toHaveBeenCalledWith("守住我的 Buy Box。");
  expect(document.querySelector(".bb-card")).toBeNull();
});

it("the head says when the last check ran, yesterday's where none ran since, and 编辑 puts the signed sentence in the message box", async () => {
  const at = day(1, 18);
  const { board } = open(Object.fromEntries([listing("B000000001", US, { checks: [[day(2, 9), true, "Me"], [at, true, "Me"]] })]), {}, "zh");
  await settle();
  expect(document.querySelector(".bb-watch .bp-line")!.textContent).toBe("上次检查：昨天 18:00");
  document.querySelector<HTMLButtonElement>(".bb-watch button")!.click();
  expect(board.draft).toHaveBeenCalledWith("修改 Buy Box 守护：");
  const now = new Date(); now.setMinutes(0, 0, 0);
  open(Object.fromEntries([listing("B000000001", US, { checks: [[now, true, "Me"]] })]), {}, "en");
  await settle();
  expect(document.querySelector(".bb-watch .bp-line")!.textContent).toBe(`Last checked: ${pad(now.getHours())}:00`);
});

it("draws each day's foot from the listing's file alone: the worst kind still open decides, purple only where every problem is handled, and the Inbox is not read, at load or at a press", async () => {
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
  expect(rows(card!)).toEqual(["now Urgent yesterday", "warn Warning yesterday", "warn Warning two days ago"]);
  expect(board.read.mock.calls.filter(([file]) => typeof file !== "string")).toEqual([]);
  // The share of a day is its block's shade; a day with none is no data; the figure is the days' mean, never 100% with a day under it.
  expect(blocks(card!).slice(-4).map((one) => one.getAttribute("data-v"))).toEqual(["part", "full", "part", "none"]);
  expect(card!.querySelector(".bb-pct")!.textContent).toBe("74%");
  // A press in the page reads nothing of the Inbox either: a problem handled there turns purple here at the next check.
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  blocks(card!).at(-2)!.click();
  await settle();
  expect(board.read.mock.calls.filter(([file]) => typeof file !== "string")).toEqual([]);
});

it("a problem's line opens its card in 收件箱; past three, a fourth line opens 收件箱 at the next", async () => {
  const problems = [1, 2, 3, 4, 5].map((n) => ({ at: day(n, 9), level: 2, title: `Warning ${n}` }));
  const { board } = open(Object.fromEntries([listing("B000000001", US, { problems })]));
  await settle();
  const lines = [...cards()[0]!.querySelectorAll<HTMLButtonElement>(".bb-ask")];
  expect(lines.map((one) => one.textContent)).toEqual(["Warning 1", "Warning 2", "Warning 3", "View 2 more"]);
  lines[1]!.click();
  lines[3]!.click();
  expect(board.show.mock.calls).toEqual([[INBOX, { file: cardName(day(2, 9), US, "B000000001") }], [INBOX, { file: cardName(day(4, 9), US, "B000000001") }]]);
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

it("a listing no longer in the store says so and lists no problem; past one marketplace, those with a problem open come first with their marketplace, the rest under each marketplace's name", async () => {
  open(Object.fromEntries([
    listing("B000000001", US, { sku: "US-ONE" }),
    listing("B000000002", US, { sku: "US-GONE", gone: true, problems: [{ at: day(1), level: 3, title: "Old" }] }),
    listing("B000000001", CA, { sku: "CA-ONE", problems: [{ at: day(1), level: 2, title: "Lost in Canada" }] }),
  ]), {}, "zh");
  await settle();
  const page = document.getElementById("page")!;
  expect([...page.querySelectorAll(".bb-group, .bb-name, .bb-where, .bb-line")].map((one) => one.textContent)).toEqual(["CA-ONE", "加拿大站", "美国站", "US-ONE", "US-GONE", "已不在店铺中"]);
  expect(rows(cards().find((one) => one.textContent!.includes("US-GONE"))!)).toEqual([]);
});

it("draws every one of 300 listings in three marketplaces with the board's bound on asks out at once enforced, and keeps fewer out than it", async () => {
  const many = Object.fromEntries([US, CA, "A1AM78C64UM0Y8"].flatMap((market) => Array.from({ length: 100 }, (_, n) => listing(`B${String(n).padStart(9, "0")}`, market, { sku: `${market.slice(0, 2)}-${n}` }))));
  const { most } = open(many, {}, "en", 200);
  await vi.waitFor(() => expect(cards()).toHaveLength(300), { timeout: 20_000 });
  expect([...document.querySelectorAll(".bb-group")].map((one) => one.textContent)).toEqual(["United States", "Canada", "Mexico"]);
  expect(most()).toBeLessThan(CAP);
}, 60_000);


it("a level the seller changed in 收件箱 reaches the card here at the next check, as the skill has the check copy it with the title and done", async () => {
  const at = day(1, 9);
  const name = cardName(at, US, "B000000001");
  const [file, before] = listing("B000000001", US, { problems: [{ at, level: 3, title: "Lost at nine" }], checks: [[day(0, 11), true, "Me"]] });
  open({ [file]: before });
  await settle();
  expect([feet(cards()[0]!).at(-2), rows(cards()[0]!)]).toEqual(["now", ["now Lost at nine"]]);
  // The seller set the card to 加急 in 收件箱; the next check copies, from each open card, the fields the skill names.
  const inbox = { level: 2, title: "Lost at nine", done: undefined } as Record<string, unknown>;
  const next = JSON.parse(before) as { cards: Record<string, Record<string, unknown>>; checks: Record<string, unknown> };
  for (const field of copied()) if (inbox[field] !== undefined) next.cards[name]![field] = inbox[field];
  next.checks[hourKey(day(0, 12))] = { won: true, by: "Me" };
  expect(copied().sort()).toEqual(["done", "level", "title"]);
  open({ [file]: JSON.stringify(next) });
  await settle();
  expect([feet(cards()[0]!).at(-2), rows(cards()[0]!)]).toEqual(["warn", ["warn Lost at nine"]]);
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
