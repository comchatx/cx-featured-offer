import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { chrome, chromeAt } from "./chrome.js";

/*
 * The Buy Box page as Chrome draws it, on the board's own asks carried over the network as production carries them: the tab's list and
 * each file's read are the computer's, each taking a while, and a list may be refused (503, as `board_unreadable`). The kit and the
 * theme's values are the ones the board hands a page. With `STILLS_DIR` set, every state is kept as a picture at the board's widths.
 */

const at = chromeAt();
const LONG = 240_000;
const ROOT = join(import.meta.dirname, "..");
const US = "ATVPDKIKX0DER", CA = "A2EUQ1WTGCTBG2", MX = "A1AM78C64UM0Y8";

const pad = (n: number): string => String(n).padStart(2, "0");
const day = (n: number, hour = 12): Date => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(hour, 0, 0, 0); return d; };
const dateKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const cardName = (d: Date, market: string, asin: string): string =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}-${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00-buybox-${market.toLowerCase()}-${asin.toLowerCase()}.md`;
const timeKey = (d: Date): string => `${d.toISOString().slice(0, 19)}Z`;
type Problem = { at: Date; level: number; title: string; done?: string; doneAt?: Date; did?: string };
type Files = Map<string, string>;
/** The Inbox's cards of a made-up shop's problems, by the shop's files. */
const CARDS = new WeakMap<Files, Files>();
const inboxOf = (files: Files): Files => CARDS.get(files) ?? new Map();
/** A listing's lines, added to the files they stand in as the skill has them written, and its problems' cards. */
function listing(files: Files, asin: string, market: string, sku: string, given: { store?: string; storeName?: string; low?: number; problems?: Problem[] } = {}): void {
  const who = { marketplace: market, asin, sku, ...(given.store ? { store: given.store } : {}), ...(given.storeName ? { storeName: given.storeName } : {}) };
  const put = (file: string, fact: object): void => { files.set(file, `${files.get(file) ?? ""}${JSON.stringify({ ...who, ...fact })}\n`); };
  for (let n = 1; n <= 90; n += 1) put(`shares/${dateKey(day(n)).slice(0, 7)}.jsonl`, { day: dateKey(day(n)), share: n % 11 === 3 ? (given.low ?? 72) : 100 });
  for (const h of [1, 2, 3]) put(`${timeKey(day(0, 8 + h)).slice(0, 10)}.jsonl`, { at: timeKey(day(0, 8 + h)), won: h !== 2, by: h !== 2 ? "Example Shop" : "Example Outlet" });
  const cards = inboxOf(files);
  CARDS.set(files, cards);
  for (const one of given.problems ?? []) cards.set(cardName(one.at, market, asin), front({ title: one.title, level: one.level, store: given.store, done: one.done, doneAt: one.doneAt?.toISOString(), did: one.did }, "Why.\n"));
}
const front = (facts: Record<string, unknown>, body = ""): string => `---\n${Object.entries(facts).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join("\n")}\n---\n${body}`;
/** Every seller, store, ASIN and line here is invented. */
const WORLDS: Record<string, () => Files> = {
  stores: () => {
    const files: Files = new Map();
    listing(files, "B0EXAMPLE1", US, "YM-10-BLU", { store: "c-exampna1", storeName: "Example Home", low: 64, problems: [
      { at: day(0, 9), level: 3, title: "Another seller holds YM-10-BLU's Buy Box on Amazon.com since 09:00" },
      { at: day(2, 15), level: 2, title: "YM-10-BLU's price is 4% above the Buy Box", done: "read", doneAt: day(2, 16), did: "Price changed from $26.99 to $25.79; Buy Box back at 16:00." },
    ] });
    listing(files, "B0EXAMPLE2", CA, "YM-6-PUR", { store: "c-exampna1", storeName: "Example Home", problems: [{ at: day(1, 10), level: 2, title: "YM-6-PUR's stock is low on Amazon.ca" }] });
    listing(files, "B0EXAMPLE3", MX, "YM-8-RED", { store: "c-exampna1", storeName: "Example Casa" });
    listing(files, "B0EXAMPLE1", US, "SE-1", { store: "c-exampna2", storeName: "Second Example", problems: [
      { at: day(4, 9), level: 3, title: "SE-1 lost the Buy Box to Amazon", done: "answered", doneAt: day(4, 11) },
      { at: day(6, 9), level: 2, title: "SE-1's shipping is slower than the winner's", done: "dismissed", doneAt: day(6, 12) },
    ] });
    listing(files, "B0EXAMPLE4", US, "SE-2", { store: "c-exampna2", storeName: "Second Example", problems: [{ at: day(3, 9), level: 2, title: "SE-2 shared the Buy Box", done: "read", doneAt: day(3, 18) }] });
    listing(files, "B0EXAMPLE5", "A1VC38T7YXB528", "JP-1", { store: "fe", storeName: "Example Japan", problems: [{ at: day(0, 7), level: 2, title: "JP-1's Buy Box is held by another seller", }] });
    listing(files, "B0EXAMPLE6", "A1VC38T7YXB528", "JP-2", { store: "fe", storeName: "Example Japan", problems: [{ at: day(5, 7), level: 2, title: "JP-2 back after a lower price", done: "read", doneAt: day(5, 9), did: "Price lowered by 3%; Buy Box back at 09:00." }] });
    return files;
  },
  one: () => {
    const files: Files = new Map();
    listing(files, "B0EXAMPLE1", US, "YM-10-BLU", { low: 64, problems: [{ at: day(0, 9), level: 3, title: "Another seller holds YM-10-BLU's Buy Box on Amazon.com since 09:00" }] });
    listing(files, "B0EXAMPLE2", US, "YM-6-PUR");
    return files;
  },
  /** No store: another source's lines alone, their longest words, one of a marketplace that is on no list. */
  source: () => {
    const files: Files = new Map(), at = timeKey(day(0, 1)), line = { at, source: "Shelfglass", looked: at, since: timeKey(day(12, 6)) };
    files.set(`${at.slice(0, 10)}.jsonl`, [
      { ...line, marketplace: US, asin: "B0EXAMPLE1", won: false }, { ...line, marketplace: US, asin: "B0EXAMPLE2", won: false, by: "Example Kitchen & Garden Outlet (A3EXAMPLE00001)" },
      { ...line, marketplace: "A1F83G8C2ARUIP", asin: "B0EXAMPLE3", won: true, by: "A2EXAMPLE00001" },
    ].map((one) => `${JSON.stringify(one)}\n`).join(""));
    return files;
  },
  empty: () => new Map(),
  // 指令 and tasks stand, and no result yet: the outline.
  growing: () => new Map(),
  /** Many open problems over many listings: folding the first moves everything under it far. */
  many: () => {
    const files: Files = new Map();
    for (let n = 10; n < 50; n += 1) listing(files, `B0EXAMPL${n}`, US, `SKU-${n}`, n < 35 ? { problems: [{ at: day(0, 7), level: 2, title: `SKU-${n} lost the Buy Box` }] } : {});
    return files;
  },
  /** Two stores whose Amazon names read the same: each head adds its own listings' marketplaces. */
  same: () => {
    const files: Files = new Map();
    listing(files, "B0EXAMPLE1", US, "YM-10-BLU", { store: "na", storeName: "Example Home", problems: [{ at: day(0, 9), level: 2, title: "YM-10-BLU's price is above the Buy Box" }] });
    listing(files, "B0EXAMPLE1", "A1PA6795UKMFR9", "YM-10-DE", { store: "eu", storeName: "Example Home" });
    return files;
  },
};

/** The 帮手 tab as cx Helpers writes it for the Buy Box helper: its own file, three scheduled tasks, one job at work, two finished. */
const T0 = Date.now() - 3 * 3_600_000;
const iso = (ms: number): string => new Date(ms).toISOString();
function helpersTab(rules: readonly string[]): Files {
  const files: Files = new Map();
  files.set("agent-buy-box.md", front({ kind: "agent", agent: "buy-box", title: { zh: "Buy Box 帮手", en: "Buy Box helper" }, face: 3, since: iso(T0) }, rules.map((one) => `${one}\n`).join("")));
  const task = (id: string, name: string, more: Record<string, unknown> = {}) => files.set(`task-${id}.md`, front({ kind: "task", type: "schedule", id, name, schedule: { type: "interval", every: "1h" }, enabled: true, runner: "buy-box", next: iso(Date.now() + 1_800_000), runs: [{ status: "success", at: iso(Date.now() - 1_800_000) }], ...more }));
  task("na", "Check the Buy Box in store example-na", { runs: [{ status: "running", at: iso(Date.now() - 60_000) }] });
  task("eu", "Check the Buy Box in store example-eu", { enabled: false, next: undefined });
  task("jp", "Check the Buy Box in store example-jp", { runs: [] });
  const job = (run: string, title: string, state: string, at: number, ended?: number) => files.set(`20261215-0${run}0000-subagent-${run}.md`, front({ kind: "helper", agent: "buy-box", title, face: 3, state, at: iso(at), ...(ended === undefined ? {} : { ended: iso(ended), took: 60 }), run }, "\nBuy Box check of every guarded listing\n"));
  job("1", "Check example-na", "working", Date.now() - 60_000);
  job("2", "Check example-eu", "done", T0, T0 + 60_000);
  job("3", "Check example-jp", "done", T0 + 3_600_000, T0 + 3_660_000);
  return files;
}
const RULES = ["Ask me before a price cut over 10%", "Tell me at once when a Buy Box is lost", "Never go under the floor price", "Restock reminders by email", "Check twice on weekends"];

/** The computer as the page meets it through the board: list and read take a while, and a list may be refused. */
const box = { files: new Map() as Files, helpers: new Map() as Files, listMs: 0, readMs: 0, listFails: false, lists: 0, commands: [] as string[] };
const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const json = (response: ServerResponse, status: number, body: unknown) => response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));

const THEME = JSON.parse(readFileSync(join(import.meta.dirname, "theme.json"), "utf8")) as Record<"light" | "dark", Record<string, string>>;
const KIT = join(ROOT, "node_modules", "@comchatx", "cx-board", "kit");
const kitCss = readFileSync(join(KIT, "kit.css"), "utf8"), kitJs = readFileSync(join(KIT, "kit.js"), "utf8");
/** The parts' modules as the board puts them in the page, before its own script. */
const parts = [join(ROOT, "page", "guard.js"), ...[["cx-schedule", "task-row.js"], ["cx-subagents", "helper-card.js"]].map(([name, file]) => join(ROOT, "node_modules", "@comchatx", name!, "page", file!))].map((file) => `<script>${readFileSync(file, "utf8")}</script>`).join("");
const bridge = (locale: string, theme: "light" | "dark") => `<script>
(() => {
  document.documentElement.dataset.locale = ${JSON.stringify(locale)};
  document.documentElement.dataset.theme = ${JSON.stringify(theme)};
  const asked = async (path) => {
    const answer = await fetch(path, { cache: "no-store" });
    if (!answer.ok) { const body = await answer.json().catch(() => ({})); throw new Error(body.error ?? "unreadable"); }
    return answer;
  };
  window.shown = []; window.quoted = [];
  const tabbed = (at) => (typeof at === "string" ? "file=" + encodeURIComponent(at) : "tab=" + encodeURIComponent(at.tab) + "&file=" + encodeURIComponent(at.file));
  window.cxBoard = {
    context: { locale: ${JSON.stringify(locale)}, theme: ${JSON.stringify(theme)}, reaches: ["helpers", "inbox"] },
    on: () => {},
    list: (given) => asked("/box/list" + (given?.tab ? "?tab=" + encodeURIComponent(given.tab) : "")).then((one) => one.json()),
    read: (at) => asked("/box/read?" + tabbed(at)).then((one) => one.text()),
    write: async () => { throw new Error("not in this rig"); },
    send: async () => "sent",
    command: (name, args) => asked("/box/command?" + new URLSearchParams({ name, args })).then((one) => one.json()),
    show: async (tab, at) => { window.shown.push([tab, at]); },
    quote: async (given) => { window.quoted.push(given); return "quoted"; },
    draft: async () => "drafted",
  };
})();
</script><style>:root { ${Object.entries(THEME[theme]).map(([name, value]) => `${name}: ${value};`).join(" ")} } body { margin: 0; padding: 16px; background: var(--ground); color: var(--ink); }</style><style>${kitCss}</style><script>${kitJs}</script>${parts}`;

/** The board as a page meets it: its own column scrolls, over a frame of another site as tall as its page. `press` is where the open problems' fold stands. */
const BOARD = `<!doctype html><style>body { margin: 0 } #board { height: 700px; overflow-y: auto } iframe { display: block; width: 100%; height: 600px; border: 0 }</style>
<div id="board"><iframe sandbox="allow-scripts allow-same-origin" src="PAGE"></iframe></div><script>
  const frame = document.querySelector("iframe");
  let answer;
  addEventListener("message", ({ data }) => { if (data.height) frame.style.height = data.height + "px"; else answer?.(data.press); });
  window.press = () => Promise.race([new Promise((done) => setTimeout(done, 500)), new Promise((done) => { answer = done; frame.contentWindow.postMessage("press", "*"); })])
    .then((one) => one && { ...one, y: one.y + frame.getBoundingClientRect().top });
</script>`;
const FRAMED = `<script>
  // What came of a press, for a test that finds none: each event with its place and its target, and how often the page had been drawn by then.
  const met = [];
  for (const kind of ["pointerdown", "pointerup", "click"]) addEventListener(kind, ({ clientX, clientY, target }) => met.push([kind, Math.round(clientX), Math.round(clientY), target.closest?.(".bb-more")?.textContent ?? target.className ?? "", "draws " + document.querySelector("[data-draws]")?.dataset.draws].join(" ")), true);
  new ResizeObserver(() => parent.postMessage({ height: Math.ceil(document.documentElement.getBoundingClientRect().height) }, "*")).observe(document.documentElement);
  addEventListener("message", ({ data }) => { if (data !== "press") return; const one = document.querySelector(".bb-open .bb-more"), at = one?.getBoundingClientRect();
    parent.postMessage({ press: at && { x: at.left + 20, y: at.top, height: at.height, words: one.textContent, focus: document.activeElement === one, met } }, "*"); });
</script>`;

const GUARD = readFileSync(join(ROOT, "page", "guard.js"), "utf8");
/** A page of a seller's own with no layout of the package's: two scopes, and the part `head`: before the page, as the board puts it; `body`: after its pieces; `copy`: there twice, the page's own copy last. */
const ownPage = (part: string): string => {
  const tag = `<script>${GUARD}</script>`, given = bridge("en", "light"), piece = (show: string, more = ""): string => `<cx-featured-offer-guard show="${show}" ${more}></cx-featured-offer-guard>`;
  return `<!doctype html>${part === "body" ? given.replace(tag, () => "") : given}<html><head><title>Own</title></head><body class="kit">${piece("figures")}${piece("figures", 'marketplace="JP" days="7"')}${piece("listings", 'marketplace="JP" days="7"')}${part === "head" ? "" : tag}</body></html>`;
};

let server: Server;
let address = "";
async function served(request: IncomingMessage, response: ServerResponse, html: string): Promise<void> {
  const url = new URL(request.url ?? "/", "http://production.invalid");
  if (url.pathname === "/board") {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(BOARD.replace("PAGE", `http://localhost:${(server.address() as { port: number }).port}/?framed`));
    return;
  }
  if (url.pathname === "/own") {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(ownPage(url.searchParams.get("part")!));
    return;
  }
  if (url.pathname === "/") {
    const page = html.replace('<body class="kit">', `<body class="kit">${url.searchParams.has("framed") ? FRAMED : ""}`).replace('<body class="kit">', `<body class="kit">${url.searchParams.has("measure") ? MEASURE : ""}${bridge(url.searchParams.get("lang") ?? "en", url.searchParams.get("theme") === "dark" ? "dark" : "light")}`);
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(page);
    return;
  }
  if (url.pathname === "/box/list" && url.searchParams.get("tab") === "helpers") { json(response, 200, [...box.helpers.keys()].map((file) => ({ file, modified: 1, size: 1 }))); return; }
  if (url.pathname === "/box/list" && url.searchParams.get("tab") === "inbox") { await pause(box.listMs); json(response, 200, [...inboxOf(box.files).keys()].map((file) => ({ file, modified: 1, size: 1 }))); return; }
  if (url.pathname === "/box/command") { box.commands.push(`${url.searchParams.get("name")} ${url.searchParams.get("args")}`); json(response, 200, "handled"); return; }
  if (url.pathname === "/box/list") {
    box.lists += 1;
    await pause(box.listMs);
    if (box.listFails) { json(response, 503, { error: "board_unreadable" }); return; }
    json(response, 200, [...box.files.keys()].map((file) => ({ file, modified: 1, size: 1 })));
    return;
  }
  if (url.pathname === "/box/read") {
    await pause(box.readMs);
    const text = (url.searchParams.get("tab") === "helpers" ? box.helpers : url.searchParams.get("tab") === "inbox" ? inboxOf(box.files) : box.files).get(url.searchParams.get("file") ?? "");
    if (text === undefined) { json(response, 404, { error: "no_file" }); return; }
    response.writeHead(200, { "content-type": "text/plain; charset=utf-8" }).end(text);
    return;
  }
  json(response, 404, { error: "no_route" });
}
beforeAll(async () => {
  const html = readFileSync(join(ROOT, "page", "buybox.html"), "utf8");
  server = createServer((request, response) => { void served(request, response, html); });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  address = `http://127.0.0.1:${(server.address() as { port: number }).port}/`;
});
afterAll(async () => { server.closeAllConnections(); await new Promise((done) => server.close(done)); });

type Drawn = { empty: boolean; growing: boolean; cards: number; figures: string[]; heads: string[]; done: number; wide: boolean; helper: boolean; order: string[]; beside: boolean };
const DRAWN = `(() => ({
  empty: document.querySelector(".bb-empty") !== null,
  growing: document.querySelector(".bb-sk-card") !== null,
  cards: document.querySelectorAll("article.bb-card").length,
  figures: [...document.querySelectorAll(".bb-sum dd")].map((one) => one.textContent),
  heads: [...document.querySelectorAll(".bb-fold .bb-fold-name")].map((one) => one.textContent),
  done: document.querySelectorAll(".bb-done .bb-lines > li").length,
  wide: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  helper: document.querySelector(".bb-helper .hc-helper") !== null,
  order: [...document.getElementById("page").children].filter((one) => one.getClientRects().length > 0 && one.querySelector(":scope > .bb-open") === null).map((one) => one.className.split(" ")[0]),
  beside: (() => { const card = document.querySelector(".bb-helper"), sum = document.querySelector(".bb-sum"); return card !== null && sum !== null && card.getBoundingClientRect().left >= sum.getBoundingClientRect().right; })(),
}))()`;
type Browser = Awaited<ReturnType<typeof chrome>>;
async function settled(browser: Browser): Promise<Drawn> {
  let last = await browser.evaluate<Drawn>(DRAWN);
  for (let n = 0; n < 60 && !last.empty && !last.growing && last.figures.length === 0; n++) { await pause(250); last = await browser.evaluate<Drawn>(DRAWN); }
  await pause(300);
  return browser.evaluate<Drawn>(DRAWN);
}

it.skipIf(at === undefined)("a page shorter than the frame is its ground to the frame's foot, light and dark", async () => {
  box.listMs = 0; box.readMs = 0; box.listFails = false;
  box.files = WORLDS["empty"]!();
  const browser = await chrome(at!, 384, 900);
  try {
    for (const theme of ["light", "dark"] as const) {
      await browser.open(`${address}?lang=zh&theme=${theme}`);
      expect((await settled(browser)).empty).toBe(true);
      const foot = await browser.evaluate<number>("document.body.getBoundingClientRect().bottom");
      expect(foot, theme).toBeLessThan(800);
      // Below the page's content: the browser's own white wherever the body's ground stops at the body.
      expect([theme, await browser.pixel(192, 880)]).toEqual([theme, THEME[theme]["--ground"]!.toLowerCase()]);
    }
  } finally { await browser.close(); }
}, 60_000);

/**
 * The page as a file of its own, the board's calls answered from `files` written into it: a page anyone can open from a folder served on
 * loopback, with no box behind it.
 */
const standalone = (html: string, files: Files, locale: string, theme: "light" | "dark"): string => html.replace('<body class="kit">', `<body class="kit">${bridge(locale, theme)
  .replace(/const asked = async[\s\S]*?return answer;\n  \};/, `const FILES = ${JSON.stringify(Object.fromEntries(files)).replace(/</g, "\\u003c")};`)
  .replace('list: () => asked("/box/list").then((one) => one.json()),', "list: async () => Object.keys(FILES).map((file) => ({ file, modified: 1, size: 1 })),")
  .replace('read: (file) => asked("/box/read?file=" + encodeURIComponent(file)).then((one) => one.text()),', "read: async (file) => { if (!(file in FILES)) throw new Error(\"no_file\"); return FILES[file]; },")}`);

it.skipIf(at === undefined || !process.env["STILLS_DIR"])("today's bar, a still: one listing's strip with today's day card open, zh and en, light and dark, at the board's first width", async () => {
  const dir = process.env["STILLS_DIR"]!;
  mkdirSync(dir, { recursive: true });
  box.listMs = 0; box.readMs = 0; box.listFails = false;
  box.files = WORLDS["one"]!();
  const html = readFileSync(join(ROOT, "page", "buybox.html"), "utf8");
  const browser = await chrome(at!, 384, 900);
  try {
    for (const lang of ["zh", "en"]) for (const theme of ["light", "dark"] as const) {
      writeFileSync(join(dir, `buybox-${lang}-${theme}.html`), standalone(html, box.files, lang, theme));
      await browser.open(`${address}?lang=${lang}&theme=${theme}`);
      expect((await settled(browser)).cards).toBeGreaterThan(0);
      const at = await browser.evaluate<{ x: number; y: number }>(`(() => { const blocks = document.querySelectorAll("article.bb-card")[0].querySelectorAll(".bb-block"); const r = blocks[blocks.length - 1].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      await browser.hover(at.x, at.y);
      await pause(300);
      expect(await browser.evaluate<boolean>(`document.querySelector(".bb-tip2:not([hidden])") !== null`), `${lang} ${theme}`).toBe(true);
      await browser.shot(join(dir, `today-${lang}-${theme}.png`));
    }
  } finally { await browser.close(); }
}, 60_000);

it.skipIf(at === undefined)("in the board's frame, 「收起」 pressed far down a long list is in view after it, the keyboard on it", async () => {
  type Press = { x: number; y: number; height: number; words: string; focus: boolean; met: string[] };
  box.listMs = 0; box.readMs = 0; box.listFails = false; box.helpers = new Map(); box.files = WORLDS["many"]!();
  const browser = await chrome(at!, 390, 700);
  try {
    await browser.open(`${address}board`);
    const press = async (): Promise<Press> => { for (let n = 0; n < 40; n += 1) { const one = await browser.evaluate<Press | null>("press()"); if (one) return one; await pause(250); } throw new Error("the page in the frame does not answer"); };
    /** The fold brought to `y` in the board's view, and pressed there as a person does. */
    const pressAt = async (y: number): Promise<Press> => {
      await browser.evaluate(`void (document.getElementById("board").scrollTop += ${(await press()).y - y})`);
      await pause(200);
      const one = await press();
      expect(Math.abs(one.y - y)).toBeLessThan(2);
      await browser.press(one.x, one.y + one.height / 2);
      // Until its words change: a slow machine takes longer, and a press that was lost leaves them as they were.
      for (let n = 0; n < 40 && (await press()).words === one.words; n += 1) await pause(250);
      return press();
    };
    for (const y of [600, 100]) {
      const opened = await pressAt(200);
      expect(opened.words, `${y}: the page met ${JSON.stringify(opened.met)}`).toBe("Show less");
      const after = await pressAt(y);
      expect([after.words, after.focus, after.y > -1 && after.y + after.height < 701], `${y}: at ${after.y}, the page met ${JSON.stringify(after.met)}`).toEqual(["View 22 more", true, true]);
    }
  } finally { await browser.close(); }
}, 60_000);

/** The board's widths: its first, the narrowest it is dragged to, a phone, and 全屏. */
const WIDTHS = [384, 288, 390, 1031] as const;

it.skipIf(at === undefined)("every state at the board's widths, zh and en, light and dark: nothing wider than the page; a store folded until pressed", async () => {
  const dir = process.env["STILLS_DIR"];
  if (dir) mkdirSync(dir, { recursive: true });
  box.listMs = 0; box.readMs = 0; box.listFails = false;
  for (const world of ["stores", "same", "one", "source", "empty", "growing"] as const) {
    box.files = WORLDS[world]!(); box.helpers = world === "empty" ? new Map() : helpersTab(RULES);
    for (const width of WIDTHS) {
      const browser = await chrome(at!, width, 900);
      try {
        for (const lang of ["zh", "en"]) for (const theme of ["light", "dark"]) {
          await browser.open(`${address}?lang=${lang}&theme=${theme}`);
          const drawn = await settled(browser);
          expect(drawn.wide, `${world} ${width} ${lang} ${theme}`).toBe(false);
          if (world === "empty") expect(drawn.empty).toBe(true);
          else if (world === "growing") expect([drawn.growing, drawn.helper, drawn.order, drawn.beside], `${width}`).toEqual(width >= 1008 ? [true, true, ["entry", "bb-helper", "bb-list"], true] : [true, true, ["entry", "bb-helper", "bb-list"], false]);
          else {
            expect(drawn.figures).toHaveLength(world === "source" ? 2 : 3);
            // The helper's card: under the board's card in one column; from 63rem the right column, in its place for the keyboard.
            expect(drawn.helper, `${world} ${width}`).toBe(true);
            expect([drawn.order, drawn.beside], `${world} ${width}`).toEqual(width >= 1008 ? [["entry", "bb-helper", "bb-list", "bb-done"], true] : [["entry", "bb-helper", "bb-list", "bb-done"], false]);
          }
          // An ASIN stays whole: where its marketplace's words are long, they take the next line.
          if (world === "source") expect(await browser.evaluate<number[]>(`[...document.querySelectorAll(".bb-name")].map((one) => { const words = document.createRange(); words.selectNodeContents(one); return new Set([...words.getClientRects()].map((r) => r.top)).size; })`), `${width} ${lang}`).toEqual([1, 1, 1]);
          if (world === "same") expect(drawn.heads).toEqual(lang === "zh" ? ["Example Home · 美国站", "Example Home · 德国站"] : ["Example Home · United States", "Example Home · Germany"]);
          if (world === "stores") {
            // Each row's arrow stands at its row's right edge, one column down a card.
            const edges = await browser.evaluate<number[][]>(`[".bb-open", ".bb-done"].map((box) => [...new Set([...document.querySelectorAll(box + " .bb-prob > svg.icon")].map((one) => Math.round(one.getBoundingClientRect().right)))])`);
            expect(edges.map((one) => one.length), `${width} ${lang} ${theme}`).toEqual([1, 1]);
            expect(drawn.heads).toHaveLength(5);
            expect(drawn.cards).toBe(0);
          }
          if (dir) await browser.shot(join(dir, `${world}-${width}-${lang}-${theme}.png`));
          if (dir && world === "stores" && width === 384 && lang === "zh" && theme === "light") {
            // What a store head's name and a problem's row are drawn in, for the copy list against the sheet's.
            writeFileSync(join(dir, "type.json"), JSON.stringify(await browser.evaluate(`Object.fromEntries([".bb-fold", ".bb-fold-pct", ".bb-open .bb-prob", ".bb-done .bb-prob", ".bb-under", ".bb-did"].map((one) => {
              const style = getComputedStyle(document.querySelector(one));
              return [one, { size: style.fontSize, weight: style.fontWeight, leading: style.lineHeight, padding: style.padding, family: style.fontFamily.split(",")[0] }];
            }))`), null, 2));
          }
          if (world === "stores") {
            await browser.evaluate(`document.querySelector(".bb-fold").click(); document.querySelector(".bb-open .bb-more")?.click(); document.querySelector(".bb-done .bb-more").click();`);
            await pause(300);
            // 「收起」 folds 已处理 with its press in view; then it is opened again.
            const folded = await browser.evaluate<{ rows: number[]; seen: boolean; focus: boolean }>(`(() => { const press = () => document.querySelector(".bb-done .bb-more"), rows = () => document.querySelectorAll(".bb-done .bb-lines > li").length, open = rows();
              press().scrollIntoView({ block: "end" }); press().click(); const at = press().getBoundingClientRect();
              const got = { rows: [open, rows()], seen: at.top > -1 && at.bottom < innerHeight + 1, focus: document.activeElement === press() }; press().click(); return got; })()`);
            expect([folded.rows[0]! > 4, folded.rows[1], folded.seen, folded.focus], `${width} ${lang} ${theme}`).toEqual([true, 4, true, true]);
            const opened = await browser.evaluate<Drawn>(DRAWN);
            expect(opened.cards).toBeGreaterThan(0);
            expect(opened.wide, `${world} opened ${width} ${lang} ${theme}`).toBe(false);
            if (dir) await browser.shot(join(dir, `${world}-opened-${width}-${lang}-${theme}.png`));
            // A pressed day: the first card with a problem, its last day with one, the day card open under it, inside the frame.
            const day = await browser.evaluate<{ left: number; right: number } | null>(`(() => { const one = [...document.querySelectorAll("article.bb-card .bb-block[data-p]")].at(-1); if (!one) return null; one.scrollIntoView({ block: "center" }); one.focus(); const tip = document.querySelector(".bb-tip2:not([hidden])"); if (!tip) return null; const r = tip.getBoundingClientRect(); return { left: r.left, right: r.right }; })()`);
            expect(day, `${width} ${lang} ${theme}`).not.toBeNull();
            expect(day!.left >= 0 && day!.right <= width, `${width} ${lang} ${theme}`).toBe(true);
            if (dir) await browser.shot(join(dir, `${world}-day-${width}-${lang}-${theme}.png`));
            // 「已完成 N 项」 opens inside the card, the page staying where it is.
            await browser.evaluate(`document.querySelector('.bb-helper [data-act="jobs"]').click()`);
            await pause(300);
            expect(await browser.evaluate<boolean>(`document.querySelector(".bb-helper .hc-all") !== null && document.querySelector(".bb-sum") !== null`)).toBe(true);
            expect((await browser.evaluate<Drawn>(DRAWN)).wide, `${world} list ${width} ${lang} ${theme}`).toBe(false);
            if (dir) await browser.shot(join(dir, `${world}-list-${width}-${lang}-${theme}.png`));
          }
        }
      } finally { await browser.close(); }
    }
  }
}, LONG);

it.skipIf(at === undefined)("production's timings: a list refused for 10 s draws no start and nothing else, and once the board answers the page draws the tab", async () => {
  box.files = WORLDS["one"]!();
  box.listMs = 1500; box.readMs = 300; box.listFails = true; box.lists = 0;
  const browser = await chrome(at!, 384, 900);
  try {
    await browser.open(`${address}?lang=zh`);
    const seen: Drawn[] = [];
    const began = Date.now();
    const mended = pause(10_000).then(() => { box.listFails = false; });
    while (Date.now() - began < 16_000) { seen.push(await browser.evaluate<Drawn>(DRAWN)); await pause(500); }
    await mended;
    expect(seen.some((one) => one.empty)).toBe(false);
    expect(seen.at(-1)!.cards).toBe(2);
    // One read again every 3 s after each refusal, no faster: about 10 s of refusals, each list taking 1.5 s.
    expect(box.lists).toBeGreaterThanOrEqual(3);
    expect(box.lists).toBeLessThanOrEqual(5);
  } finally { await browser.close(); }
}, LONG);

it.skipIf(at === undefined)("a piece draws in any page: its part before the page, after its pieces, or there twice, and two scopes side by side", async () => {
  box.listMs = 0; box.readMs = 0; box.listFails = false; box.helpers = new Map(); box.files = WORLDS["stores"]!();
  const browser = await chrome(at!, 700, 900);
  try {
    for (const part of ["head", "body", "copy"]) {
      await browser.open(`${address}own?part=${part}`);
      type Own = { guarded: (string | null)[]; names: (string | null)[]; blocks: number[]; styles: number; tall: boolean };
      const seen = (): Promise<Own> => browser.evaluate<Own>(`({ guarded: [...document.querySelectorAll('[show="figures"]')].map((one) => one.querySelectorAll("dd")[1]?.textContent ?? null), names: [...document.querySelectorAll("article .bb-name")].map((one) => one.textContent),
        blocks: [...document.querySelectorAll("article")].map((one) => one.querySelectorAll(".bb-block").length), styles: document.querySelectorAll("style#cx-featured-offer-guard").length, tall: [...document.querySelectorAll("[show]")].every((one) => one.getBoundingClientRect().height > 20) })`);
      let now = await seen();
      for (let n = 0; n < 40 && now.guarded[0] !== "7"; n += 1) { await pause(100); now = await seen(); }
      expect([part, now]).toEqual([part, { guarded: ["7", "2"], names: ["JP-1", "JP-2"], blocks: [7, 7], styles: 1, tall: true }]);
    }
  } finally { await browser.close(); }
}, 60_000);

/** What a seller's browser pays, kept from the first moment: each long task, and when the rows came. */
const MEASURE = `<script>
window.measured = { long: [], frames: [], draws: [], errors: [] };
addEventListener("error", (e) => window.measured.errors.push(String(e.message)));
addEventListener("unhandledrejection", (e) => window.measured.errors.push("rejection: " + String(e.reason && e.reason.stack || e.reason)));
new PerformanceObserver((list) => { for (const one of list.getEntries()) window.measured.long.push(Math.round(one.duration)); }).observe({ type: "longtask", buffered: true });
// Each long frame, split: its scripts, the style and layout they forced, and the frame's own style and layout after them.
new PerformanceObserver((list) => { for (const one of list.getEntries()) {
  const script = one.scripts.reduce((a, b) => a + b.duration, 0), forced = one.scripts.reduce((a, b) => a + b.forcedStyleAndLayoutDuration, 0);
  window.measured.frames.push({ at: Math.round(one.startTime), ms: Math.round(one.duration), script: Math.round(script - forced), forced: Math.round(forced), styleLayout: Math.round(one.startTime + one.duration - one.styleAndLayoutStart) });
} }).observe({ type: "long-animation-frame", buffered: true });
// Each draw as the page counts it, with the rows it left.
addEventListener("DOMContentLoaded", () => new MutationObserver(() => window.measured.draws.push({ at: Math.round(performance.now()), rows: document.querySelectorAll("article.bb-card").length }))
  .observe(document.querySelector('[show="start"]'), { attributes: true, attributeFilter: ["data-draws"] }));
</script>`;
/** A made-up large shop, 600 listings in 10 marketplaces: every share of 90 days, and the day's checks. */
function shopFiles(): Files {
  const TEN = ["ATVPDKIKX0DER", "A2EUQ1WTGCTBG2", "A1AM78C64UM0Y8", "A2Q3Y263D00KWC", "A28R8C7NBKEWEA", "A1RKKUPIHCS9HS", "A1F83G8C2ARO7P", "A13V1IB3VIYZZH", "AMEN7PMS3EDWL", "A1805IZSGTT6HS"];
  const files: Files = new Map();
  for (let k = 0; k < 600; k += 1) listing(files, `B0${String(k + 1).padStart(8, "0")}`, TEN[k % 10]!, `SKU-${k + 1}`);
  return files;
}

it.skipIf(at === undefined || !process.env["MEASURE_LARGE"])("measured, not held: a large shop at 1440 px, each read 100 ms", async () => {
  const out: Record<string, unknown> = {};
  {
    box.listMs = 0; box.readMs = 100; box.listFails = false;
    box.files = shopFiles();
    const browser = await chrome(at!, 1440, 900);
    try {
      const started = Date.now();
      await browser.open(`${address}?measure`);
      let first = -1, last = -1;
      while (Date.now() - started < 240_000 && last < 0) {
        const rows = await browser.evaluate<number>(`document.querySelectorAll("article.bb-card").length`);
        if (first < 0 && rows > 0) first = Date.now() - started;
        if (rows >= 600) last = Date.now() - started;
        await pause(100);
      }
      await pause(1500);
      const long = await browser.evaluate<number[]>("window.measured.long");
      const frames = await browser.evaluate<unknown[]>("window.measured.frames");
      const draws = await browser.evaluate<unknown[]>("window.measured.draws");
      const rowHeight = await browser.evaluate<number>(`Math.round([...document.querySelectorAll("article.bb-card")].slice(0, 50).reduce((a, one) => a + one.getBoundingClientRect().height, 0) / 50)`);
      const heap = await browser.evaluate<number>("Math.round(performance.memory.usedJSHeapSize / 1048576)");
      // Scrolling the whole list a frame at a time, 200 px a frame: the frames Chrome gave per second.
      const scroll = await browser.evaluate<{ frames: number; ms: number }>(`new Promise((done) => {
        const end = document.documentElement.scrollHeight - innerHeight, t0 = performance.now(); let frames = 0;
        const step = () => { frames += 1; scrollBy(0, 200); if (scrollY >= end || frames > 2000) done({ frames, ms: Math.round(performance.now() - t0) }); else requestAnimationFrame(step); };
        requestAnimationFrame(step);
      })`);
      out["600 listings"] = { files: box.files.size, firstRowsMs: first, lastRowMs: last, longTasks: long.length, longestTaskMs: Math.max(0, ...long), heapMB: heap, scrollFps: Math.round(scroll.frames / (scroll.ms / 1000)), scrollFrames: scroll.frames, rowHeight, draws, frames };
    } finally { await browser.close(); }
  }
  writeFileSync(process.env["MEASURE_LARGE"]!, JSON.stringify(out, null, 1));
}, 600_000);

/** 40 listings, five old problems each, all done but the newest of every fourth listing. */
function oldCards(): Files {
  const files: Files = new Map();
  for (let k = 0; k < 40; k += 1) listing(files, `B0${String(k + 1).padStart(8, "0")}`, US, `SKU-${k + 1}`, { problems: Array.from({ length: 5 }, (_, n) => ({ at: day(n * 9 + (k % 9), 1 + (k % 20)), level: 2 + (k % 2), title: `SKU-${k + 1} lost its Buy Box, ${n + 1}`,
    ...(n === 0 && k % 4 === 0 ? {} : { done: "read", doneAt: day(n * 9 + (k % 9), 22) }) })) });
  return files;
}

it.skipIf(at === undefined || !process.env["MEASURE_CARDS"])("measured, not held: the first opening with 200 old cards in the Inbox, each ask 100 ms and 300 ms, and what stands meanwhile", async () => {
  const out: Record<string, unknown> = {};
  const browser = await chrome(at!, 384, 900);
  try {
    for (const ms of [100, 300]) {
      box.listMs = ms; box.readMs = ms; box.listFails = false; box.files = oldCards();
      const started = Date.now(), seen: { ms: number; rows: number; figures: string[]; open: number; feet: number; ticks: number }[] = [];
      await browser.open(`${address}?measure`);
      let loads = 0;
      while (Date.now() - started < 60_000 && loads === 0) {
        const now = await browser.evaluate<{ rows: number; figures: string[]; open: number; feet: number; ticks: number; loads: number }>(`({ rows: document.querySelectorAll("article.bb-card").length, figures: [...document.querySelectorAll(".bb-sum dd")].map((one) => one.textContent),
          open: document.querySelectorAll(".bb-top .bs-icon:is([data-k=now], [data-k=warn])").length, feet: document.querySelectorAll("article .bb-block[data-p]").length, ticks: document.querySelectorAll(".bb-top .bs-icon[data-k=ok]").length, loads: Number(document.getElementById("page")?.dataset.loads ?? 0) })`);
        loads = now.loads;
        const { loads: _loads, ...shown } = now, last = seen.at(-1);
        if (last === undefined || JSON.stringify({ ...last, ms: 0 }) !== JSON.stringify({ ms: 0, ...shown })) seen.push({ ms: Date.now() - started, ...shown });
        await pause(25);
      }
      out[`${ms} ms an ask`] = { endedMs: Date.now() - started, seen, longTasks: await browser.evaluate<number[]>("window.measured.long") };
      if (ms === 300) await browser.shot(process.env["MEASURE_CARDS"]!.replace(/json$/, "png"));
    }
  } finally { await browser.close(); }
  writeFileSync(process.env["MEASURE_CARDS"]!, JSON.stringify(out, null, 1));
}, 180_000);
