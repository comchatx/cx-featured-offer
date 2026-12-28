// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";

const ROOT = process.cwd(), GUARD = readFileSync(join(ROOT, "page", "guard.js"), "utf8");
const KIT = readFileSync(join(ROOT, "node_modules", "@comchatx", "cx-board", "kit", "kit.js"), "utf8");
const US = "ATVPDKIKX0DER", JP = "A1VC38T7YXB528";
if (customElements.get("cx-board-tasks-card") === undefined) customElements.define("cx-board-tasks-card", class extends HTMLElement { connectedCallback(): void { this.dataset["state"] ??= "waits"; } });

/** A window defines an element's name once: each page has the part under a name of its own. */
let opens = 0;
const settle = async (): Promise<void> => { for (let n = 0; n < 40; n += 1) await new Promise((done) => setTimeout(done, 2)); };
type Files = Record<string, string>;
/** A page of `body`, its own tab's or, with `reaches` naming `buy-box`, another tab's. */
async function open(body: string, files: Files, inbox: Files = {}, reaches = ["inbox"], late = false) {
  const named = (text: string): string => text.replaceAll("cx-featured-offer-guard", `cx-featured-offer-guard-${opens}`);
  opens += 1;
  const of = (tab?: string): Files => { if (tab === undefined && reaches.includes("buy-box")) return {}; return tab === "inbox" ? inbox : tab === undefined || tab === "buy-box" ? files : {}; };
  const board = {
    context: { locale: "en", reaches }, on: () => {}, quote: vi.fn(async () => "quoted"), markdown: vi.fn(async (text: string) => `<p>${text}</p>`), send: vi.fn(async () => "sent"),
    list: vi.fn(async (at?: { tab?: string }) => Object.entries(of(at?.tab)).map(([file, raw]) => ({ file, modified: raw.length, size: raw.length }))),
    read: vi.fn(async (at: string | { tab: string; file: string }) => { const raw = typeof at === "string" ? of()[at] : of(at.tab)[at.file]; if (raw === undefined) throw new Error("no_file"); return raw; }),
  };
  document.documentElement.dataset["locale"] = "en";
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get() { return 400; } });
  Object.defineProperty(window, "cxBoard", { configurable: true, value: board });
  new Function(KIT)();
  if (late) document.body.innerHTML = named(body);
  new Function(named(GUARD))();
  if (!late) document.body.innerHTML = named(body);
  await settle();
  return { board, piece: (n: number): HTMLElement => document.querySelectorAll<HTMLElement>("[show]")[n]! };
}
afterEach(() => { document.body.replaceChildren(); });
const guard = (show: string, more = ""): string => `<cx-featured-offer-guard show="${show}" ${more}></cx-featured-offer-guard>`;

const day = (n: number): Date => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const key = (n: number): string => { const d = day(n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** A shop of three listings: the mug in the US and in Japan, the tray in Japan, of two stores. Each day's share by how many days ago. */
function shop(): Files {
  const made: Files = {}, put = (file: string, one: object): void => { made[file] = (made[file] ?? "") + JSON.stringify(one) + "\n"; };
  for (const [marketplace, asin, sku, store, storeName, shares] of [
    [US, "B000000001", "MUG", "na", "Home", { 2: 100, 20: 40 }], [JP, "B000000001", "MUG-JP", "fe", "Ie", { 2: 100, 3: 100 }], [JP, "B000000002", "TRAY-JP", "fe", "Ie", { 2: 80 }],
  ] as const) {
    put(`${day(0).toISOString().slice(0, 10)}.jsonl`, { at: `${day(0).toISOString().slice(0, 19)}Z`, marketplace, asin, sku, store, storeName, won: true, by: "Me" });
    for (const [n, share] of Object.entries(shares)) put(`shares/${key(Number(n)).slice(0, 7)}.jsonl`, { day: key(Number(n)), marketplace, asin, share, store, storeName });
  }
  return made;
}
const lost = (market: string, asin: string, more = ""): Files => ({ [`${day(1).toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-")}-buybox-${market.toLowerCase()}-${asin.toLowerCase()}.md`]: `---\ntitle: "Lost ${asin}"\nlevel: 3\n${more}---\nWords\n` });
const figures = (at: Element): (string | null)[] => [...at.querySelectorAll("dd")].map((one) => one.textContent);
const names = (at: Element): (string | null)[] => [...at.querySelectorAll("article .bb-name")].map((one) => one.textContent);
const blocks = (at: Element): number => at.querySelectorAll(".bb-block").length;

it("pieces of two scopes stand side by side, each with its own listings, figures and days; by country code, UK's too, or Amazon's id", async () => {
  const { piece } = await open([guard("figures"), guard("figures", 'marketplace="jp"'), guard("listings", 'marketplace="JP"'), guard("listings", `marketplace="${US}" days="7"`), guard("days", 'marketplace="JP" days="90"'), guard("figures", 'marketplace="UK"')].join(""), shop());
  expect([0, 1, 5].map((n) => figures(piece(n)))).toEqual([["78%", "3", "0"], ["95%", "2", "0"], ["—", "0", "0"]]);
  expect([names(piece(2)), names(piece(3))]).toEqual([["MUG-JP", "TRAY-JP"], ["MUG"]]);
  expect([blocks(piece(2)), blocks(piece(3)), blocks(piece(4))]).toEqual([60, 7, 90]);
  // No name twice for one element, however many scopes draw one listing.
  const ids = [...document.querySelectorAll("[id]")].map((one) => one.id);
  expect(new Set(ids).size).toBe(ids.length);
});

it("`days` counts today and the days before it, and the figure is the mean of those with one of Amazon's: 100% over seven, 70% over thirty", async () => {
  const { piece } = await open([7, 30].map((n) => guard("figures", `marketplace="US" days="${n}"`) + guard("listings", `marketplace="US" days="${n}"`)).join(""), shop());
  expect([figures(piece(0))[0], piece(1).querySelector(".bb-pct")!.textContent, figures(piece(2))[0], piece(3).querySelector(".bb-pct")!.textContent]).toEqual(["100%", "100%", "70%", "70%"]);
});

it("a store's fold says one figure in a piece with a scope, days alone among them, and on the signed page, the guard's own checks where Amazon has none; one store alone has no percentage", async () => {
  // The store at home has a listing in Japan too, with the guard's own check and none of Amazon's figures.
  const files = shop(), today = `${day(0).toISOString().slice(0, 10)}.jsonl`, folds = (at: Element): string[] => [...at.querySelectorAll(".bb-fold")].map((one) => one.textContent!);
  files[today] += `${JSON.stringify({ at: `${day(0).toISOString().slice(0, 19)}Z`, marketplace: JP, asin: "B000000003", sku: "JAR-JP", store: "na", storeName: "Home", won: true, by: "Me" })}\n`;
  const alone = ['store="na"', 'store="fe"', 'store="Home" days="30"', 'store="na" marketplace="JP"'];
  const { piece } = await open([guard("listings"), guard("listings", 'days="30"'), guard("listings", 'marketplace="JP"'), ...alone.flatMap((one) => [guard("figures", one), guard("listings", one)])].join(""), files);
  expect(folds(piece(0))).toEqual(["Home · Japan100% (1 check)", "Home · United States70%", "Ie93%"]);
  expect([folds(piece(1)), folds(piece(2))]).toEqual([["Home · Japan100% (1 check)", "Home · United States70%", "Ie93%"], ["Home100% (1 check)", "Ie93%"]]);
  // One store alone: the guarded listings and what is to do, and no percentage at the head of its marketplaces, nor in what a screen reader hears of them.
  expect([3, 5, 7, 9].map((n) => figures(piece(n)))).toEqual([["2", "0"], ["2", "0"], ["2", "0"], ["1", "0"]]);
  expect([3, 5, 7, 9].filter((n) => piece(n).textContent!.includes("%") || piece(n).textContent!.includes("percentage"))).toEqual([]);
  expect([4, 6, 8, 10].map((n) => folds(piece(n)))).toEqual([["Home · Japan", "Home · United States"], [], ["Home · Japan", "Home · United States"], []]);
  expect([...piece(4).querySelectorAll(".bb-fold")].map((one) => one.getAttribute("aria-label")!).filter((one) => one.includes("%"))).toEqual([]);
  // Each listing keeps its own.
  expect([...piece(6).querySelectorAll(".bb-pct")].map((one) => one.textContent)).toEqual(["100%", "80%"]);
});

it("a store by its id or its name; one listing by its ASIN and marketplace; a setting changed on the page is drawn", async () => {
  const { piece } = await open([guard("listings", 'store="fe"'), guard("listings", 'store="Home"'), guard("listing", 'asin="b000000002" marketplace="JP"')].join(""), shop());
  expect([0, 1, 2].map((n) => names(piece(n)))).toEqual([["MUG-JP", "TRAY-JP"], ["MUG"], ["TRAY-JP"]]);
  piece(1).setAttribute("store", "fe");
  await settle();
  expect(names(piece(1))).toEqual(["MUG-JP", "TRAY-JP"]);
});

it("a problem stands in the scope of its listing alone, and a scope with no guarded listing says so by its count", async () => {
  const { piece } = await open([guard("open", 'marketplace="JP"'), guard("open", 'marketplace="US"'), guard("figures", 'marketplace="JP"'), guard("figures", 'marketplace="US"'), ...["figures", "days", "open", "listings", "done"].map((one) => guard(one, 'marketplace="FR"'))].join(""), shop(), { ...lost(JP, "B000000002"), ...lost(JP, "B000000001", 'done: "read"\n') });
  expect([piece(0).querySelectorAll("cx-board-tasks-card").length, piece(1).childElementCount, figures(piece(2))[2], figures(piece(3))[2]]).toEqual([1, 0, "1", "0"]);
  expect([figures(piece(4)), ...[5, 6, 7, 8].map((n) => piece(n).childElementCount)]).toEqual([["—", "0", "0"], 0, 0, 0, 0]);
});

it("a problem that stands open though cx closed its card is a row of the page's own beside the Inbox's cards, whose own card would call it done", async () => {
  const at = `${day(0).toISOString().slice(0, 19)}Z`, files: Files = { [`${at.slice(0, 10)}.jsonl`]: ["B000000001", "B000000002"].map((asin) => `${JSON.stringify({ at, marketplace: US, asin, won: false, by: "Other" })}\n`).join("") };
  const { piece } = await open(guard("open") + guard("figures") + guard("done"), files, { ...lost(US, "B000000001", `done: "read"\ndoneAt: "${at}"\ndid: "Nothing changed."\n`), ...lost(US, "B000000002") });
  expect([[...piece(0).querySelectorAll("cx-board-tasks-card")].map((one) => one.getAttribute("file")!.slice(-13, -3)), [...piece(0).querySelectorAll(".bb-prob[data-card]")].map((one) => one.getAttribute("data-card")!.slice(-13, -3)), figures(piece(1))[2], piece(2).querySelectorAll(".bb-prob").length]).toEqual([["b000000002"], ["b000000001"], "2", 0]);
});

it("on another tab's page the guard's files are read by their tab; without the Inbox's part named no problem is said, and 开始 and the helper stay on the guard's own page", async () => {
  const body = ["start", "figures", "open", "helper", "listings"].map((one) => guard(one, 'marketplace="JP"')).join("");
  const alone = await open(body, shop(), lost(JP, "B000000002"), ["buy-box"]);
  expect([figures(alone.piece(1)), alone.piece(2).textContent, names(alone.piece(4)), alone.piece(0).childElementCount, alone.piece(3).childElementCount]).toEqual([["95%", "2", "—"], "—", ["MUG-JP", "TRAY-JP"], 0, 0]);
  const both = await open(body, shop(), lost(JP, "B000000002"), ["buy-box", "inbox"]);
  expect([figures(both.piece(1))[2], both.piece(2).querySelectorAll("cx-board-tasks-card").length]).toEqual(["1", 1]);
});

it("the part draws whether it comes before the page's body or after it, and beside an earlier copy that has the name", async () => {
  for (const late of [false, true]) { const { piece } = await open(guard("listings"), shop(), {}, ["inbox"], late); expect([late, piece(0).querySelectorAll(".bb-fold").length]).toEqual([late, 2]); }
  const own = `cx-featured-offer-guard-${opens - 1}`, had = customElements.get(own);
  new Function(GUARD.replaceAll("cx-featured-offer-guard", own))();
  expect(customElements.get(own)).toBe(had);
});
