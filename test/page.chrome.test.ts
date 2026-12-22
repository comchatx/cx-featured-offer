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
const hourKey = (d: Date): string => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}`;
type Problem = { at: Date; level: number; title: string; done?: string; doneAt?: Date; by?: string; did?: string };
type Files = Map<string, string>;
function listing(files: Files, asin: string, market: string, sku: string, given: { store?: string; low?: number; problems?: Problem[] } = {}): void {
  const problems = given.problems ?? [];
  const shares = Object.fromEntries(Array.from({ length: 90 }, (_, n) => [dateKey(day(n + 1)), n % 11 === 3 ? (given.low ?? 72) : 100]));
  files.set(`${given.store ? `${given.store}~` : ""}${market}-${asin}.json`, JSON.stringify({
    asin, marketplace: market, sku, inbox: "inbox", ...(given.store ? { store: given.store } : {}), shares,
    problems: problems.map((one) => cardName(one.at, market, asin)),
    cards: Object.fromEntries(problems.map((one) => [cardName(one.at, market, asin), { level: one.level, title: one.title, ...(one.done ? { done: one.done } : {}),
      ...(one.doneAt ? { doneAt: one.doneAt.toISOString() } : {}), ...(one.by ? { by: one.by } : {}), ...(one.did ? { did: one.did } : {}) }])),
    checks: Object.fromEntries([1, 2, 3].map((h) => [hourKey(day(0, 8 + h)), { won: h !== 2, by: h !== 2 ? "Example Shop" : "Example Outlet" }])),
  }));
}
/** Every seller, store, ASIN and line here is invented. */
const WORLDS: Record<string, () => Files> = {
  stores: () => {
    const files: Files = new Map();
    files.set("stores.json", JSON.stringify({ "c-exampna1": { region: "na", names: { [US]: "Example Home", [CA]: "Example Home", [MX]: "Example Casa" } }, "c-exampna2": { region: "na", names: { [US]: "Second Example" } }, fe: { region: "fe", names: { A1VC38T7YXB528: "Example Japan" } } }));
    listing(files, "B0EXAMPLE1", US, "YM-10-BLU", { store: "c-exampna1", low: 64, problems: [
      { at: day(0, 9), level: 3, title: "Another seller holds YM-10-BLU's Buy Box on Amazon.com since 09:00" },
      { at: day(2, 15), level: 2, title: "YM-10-BLU's price is 4% above the Buy Box", done: "read", doneAt: day(2, 16), by: "cx", did: "Price changed from $26.99 to $25.79; Buy Box back at 16:00." },
    ] });
    listing(files, "B0EXAMPLE2", CA, "YM-6-PUR", { store: "c-exampna1", problems: [{ at: day(1, 10), level: 2, title: "YM-6-PUR's stock is low on Amazon.ca" }] });
    listing(files, "B0EXAMPLE3", MX, "YM-8-RED", { store: "c-exampna1" });
    listing(files, "B0EXAMPLE1", US, "SE-1", { store: "c-exampna2", problems: [
      { at: day(4, 9), level: 3, title: "SE-1 lost the Buy Box to Amazon", done: "answered", doneAt: day(4, 11) },
      { at: day(6, 9), level: 2, title: "SE-1's shipping is slower than the winner's", done: "dismissed", doneAt: day(6, 12) },
    ] });
    listing(files, "B0EXAMPLE4", US, "SE-2", { store: "c-exampna2", problems: [{ at: day(3, 9), level: 2, title: "SE-2 shared the Buy Box", done: "read", doneAt: day(3, 18) }] });
    listing(files, "B0EXAMPLE5", "A1VC38T7YXB528", "JP-1", { problems: [{ at: day(0, 7), level: 2, title: "JP-1's Buy Box is held by another seller", }] });
    listing(files, "B0EXAMPLE6", "A1VC38T7YXB528", "JP-2", { problems: [{ at: day(5, 7), level: 2, title: "JP-2 back after a lower price", done: "read", doneAt: day(5, 9), by: "cx", did: "Price lowered by 3%; Buy Box back at 09:00." }] });
    return files;
  },
  one: () => {
    const files: Files = new Map();
    listing(files, "B0EXAMPLE1", US, "YM-10-BLU", { low: 64, problems: [{ at: day(0, 9), level: 3, title: "Another seller holds YM-10-BLU's Buy Box on Amazon.com since 09:00" }] });
    listing(files, "B0EXAMPLE2", US, "YM-6-PUR");
    return files;
  },
  empty: () => new Map(),
  /** Two stores whose Amazon names read the same: each head adds its own listings' marketplaces. */
  same: () => {
    const files: Files = new Map();
    files.set("stores.json", JSON.stringify({ na: { region: "na", names: { [US]: "Example Home" } }, eu: { region: "eu", names: { A1PA6795UKMFR9: "Example Home" } } }));
    listing(files, "B0EXAMPLE1", US, "YM-10-BLU", { problems: [{ at: day(0, 9), level: 2, title: "YM-10-BLU's price is above the Buy Box" }] });
    listing(files, "B0EXAMPLE1", "A1PA6795UKMFR9", "YM-10-DE");
    return files;
  },
};

/** The 帮手 tab as cx Helpers writes it for the Buy Box helper: its own file, three scheduled tasks, one job at work, two finished. */
const T0 = Date.now() - 3 * 3_600_000;
const iso = (ms: number): string => new Date(ms).toISOString();
const front = (facts: Record<string, unknown>, body = ""): string => `---\n${Object.entries(facts).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join("\n")}\n---\n${body}`;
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

/** The Inbox's cards of the problems the listings' files hold, each as the Inbox writes one, what cx did in its head. */
function inboxOf(files: Files): Files {
  const cards: Files = new Map();
  for (const [file, raw] of files) {
    if (!/^[^/]*A[A-Z0-9]{8,13}(-[A-Z0-9]{10})?\.json$/.test(file)) continue;
    const held = JSON.parse(raw) as { cards?: Record<string, Problem>; listings?: Record<string, { cards?: Record<string, Problem> } | null> };
    for (const one of [held, ...Object.values(held.listings ?? {})]) for (const [name, card] of Object.entries(one?.cards ?? {}))
      cards.set(name, `---\n${(["title", "level", "done", "doneAt", "did"] as const).filter((key) => card[key] !== undefined).map((key) => `${key}: ${JSON.stringify(card[key])}`).join("\n")}\n---\nWhy.\n`);
  }
  return cards;
}
/** The computer as the page meets it through the board: list and read take a while, and a list may be refused. */
const box = { files: new Map() as Files, helpers: new Map() as Files, listMs: 0, readMs: 0, listFails: false, lists: 0, commands: [] as string[] };
const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const json = (response: ServerResponse, status: number, body: unknown) => response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));

const THEME = JSON.parse(readFileSync(join(import.meta.dirname, "theme.json"), "utf8")) as Record<"light" | "dark", Record<string, string>>;
const KIT = join(ROOT, "node_modules", "@comchatx", "cx-board", "kit");
const kitCss = readFileSync(join(KIT, "kit.css"), "utf8"), kitJs = readFileSync(join(KIT, "kit.js"), "utf8");
/** The parts' modules as the board puts them in the page, before its own script. */
const parts = [["cx-schedule", "task-row.js"], ["cx-subagents", "helper-card.js"]].map(([name, file]) => `<script>${readFileSync(join(ROOT, "node_modules", "@comchatx", name!, "page", file!), "utf8")}</script>`).join("");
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

let server: Server;
let address = "";
async function served(request: IncomingMessage, response: ServerResponse, html: string): Promise<void> {
  const url = new URL(request.url ?? "/", "http://production.invalid");
  if (url.pathname === "/") {
    const page = html.replace('<body class="kit">', `<body class="kit">${url.searchParams.has("measure") ? MEASURE : ""}${bridge(url.searchParams.get("lang") ?? "en", url.searchParams.get("theme") === "dark" ? "dark" : "light")}`);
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

type Drawn = { empty: boolean; cards: number; figures: string[]; heads: string[]; done: number; wide: boolean; helper: boolean; order: string[]; beside: boolean };
const DRAWN = `(() => ({
  empty: document.querySelector(".bb-empty") !== null,
  cards: document.querySelectorAll("article.bb-card").length,
  figures: [...document.querySelectorAll(".bb-sum dd")].map((one) => one.textContent),
  heads: [...document.querySelectorAll(".bb-fold .bb-fold-name")].map((one) => one.textContent),
  done: document.querySelectorAll(".bb-done .bb-lines > li").length,
  wide: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  helper: document.querySelector(".bb-helper .hc-helper") !== null,
  order: [...document.getElementById("page").children].map((one) => one.className.split(" ")[0]),
  beside: (() => { const card = document.querySelector(".bb-helper"), sum = document.querySelector(".bb-sum"); return card !== null && sum !== null && card.getBoundingClientRect().left >= sum.getBoundingClientRect().right; })(),
}))()`;
type Browser = Awaited<ReturnType<typeof chrome>>;
async function settled(browser: Browser): Promise<Drawn> {
  let last = await browser.evaluate<Drawn>(DRAWN);
  for (let n = 0; n < 60 && !last.empty && last.figures.length === 0; n++) { await pause(250); last = await browser.evaluate<Drawn>(DRAWN); }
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

/** The board's widths: its first, the narrowest it is dragged to, a phone, and 全屏. */
const WIDTHS = [384, 288, 390, 1031] as const;

it.skipIf(at === undefined)("every state at the board's widths, zh and en, light and dark: nothing wider than the page; a store folded until pressed", async () => {
  const dir = process.env["STILLS_DIR"];
  if (dir) mkdirSync(dir, { recursive: true });
  box.listMs = 0; box.readMs = 0; box.listFails = false; box.helpers = helpersTab(RULES);
  for (const world of ["stores", "same", "one", "empty"] as const) {
    box.files = WORLDS[world]!();
    for (const width of WIDTHS) {
      const browser = await chrome(at!, width, 900);
      try {
        for (const lang of ["zh", "en"]) for (const theme of ["light", "dark"]) {
          await browser.open(`${address}?lang=${lang}&theme=${theme}`);
          const drawn = await settled(browser);
          expect(drawn.wide, `${world} ${width} ${lang} ${theme}`).toBe(false);
          if (world === "empty") expect(drawn.empty).toBe(true);
          else {
            expect(drawn.figures).toHaveLength(3);
            // The helper's card: under the board's card in one column; from 63rem the right column, last for the keyboard.
            expect(drawn.helper, `${world} ${width}`).toBe(true);
            expect([drawn.order, drawn.beside], `${world} ${width}`).toEqual(width >= 1008 ? [["entry", "bb-list", "bb-done", "bb-helper"], true] : [["entry", "bb-helper", "bb-list", "bb-done"], false]);
          }
          if (world === "same") expect(drawn.heads).toEqual(lang === "zh" ? ["Example Home · 德国站", "Example Home · 美国站"] : ["Example Home · Germany", "Example Home · United States"]);
          if (world === "stores") {
            // Each row's arrow stands at its row's right edge, one column down a card.
            const edges = await browser.evaluate<number[][]>(`[".bb-sum", ".bb-done"].map((box) => [...new Set([...document.querySelectorAll(box + " .bb-prob > svg.icon")].map((one) => Math.round(one.getBoundingClientRect().right)))])`);
            expect(edges.map((one) => one.length), `${width} ${lang} ${theme}`).toEqual([1, 1]);
            expect(drawn.heads).toHaveLength(3);
            expect(drawn.cards).toBe(0);
          }
          if (dir) await browser.shot(join(dir, `${world}-${width}-${lang}-${theme}.png`));
          if (dir && world === "stores" && width === 384 && lang === "zh" && theme === "light") {
            // What a store head's name and a problem's row are drawn in, for the copy list against the sheet's.
            writeFileSync(join(dir, "type.json"), JSON.stringify(await browser.evaluate(`Object.fromEntries([".bb-fold", ".bb-fold-pct", ".bb-sum .bb-prob", ".bb-done .bb-prob", ".bb-under", ".bb-did"].map((one) => {
              const style = getComputedStyle(document.querySelector(one));
              return [one, { size: style.fontSize, weight: style.fontWeight, leading: style.lineHeight, padding: style.padding, family: style.fontFamily.split(",")[0] }];
            }))`), null, 2));
          }
          if (world === "stores") {
            await browser.evaluate(`document.querySelector(".bb-fold").click(); document.querySelector(".bb-sum .bb-more, .bb-done .bb-more")?.click(); document.querySelector(".bb-done .bb-more")?.click();`);
            await pause(300);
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
  .observe(document.getElementById("page"), { attributes: true, attributeFilter: ["data-draws"] }));
</script>`;
/** A made-up large shop after 0.7.0, 600 listings, in 10 marketplaces, as 600 files of before or as 10 of now; every share of 90 days, the day's checks in the listings' files. */
function shopFiles(shape: "old" | "new"): Files {
  const TEN = ["ATVPDKIKX0DER", "A2EUQ1WTGCTBG2", "A1AM78C64UM0Y8", "A2Q3Y263D00KWC", "A28R8C7NBKEWEA", "A1RKKUPIHCS9HS", "A1F83G8C2ARO7P", "A13V1IB3VIYZZH", "AMEN7PMS3EDWL", "A1805IZSGTT6HS"];
  const old: Files = new Map();
  for (let k = 0; k < 600; k += 1) listing(old, `B0${String(k + 1).padStart(8, "0")}`, TEN[k % 10]!, `SKU-${k + 1}`);
  if (shape === "old") return old;
  const markets = new Map<string, Record<string, unknown>>();
  for (const [file, raw] of old) {
    const { marketplace, checks: _checks, ...one } = JSON.parse(raw) as Record<string, unknown>;
    const listings = markets.get(marketplace as string) ?? {};
    listings[one["asin"] as string] = one;
    markets.set(marketplace as string, listings);
    void file;
  }
  return new Map([...markets].map(([market, listings]) => [`${market}.json`, JSON.stringify({ marketplace: market, inbox: "inbox", listings })]));
}

it.skipIf(at === undefined || !process.env["MEASURE_LARGE"])("measured, not held: a large shop at 1440 px, each read 100 ms, as 10 files and as 600 of before", async () => {
  const out: Record<string, unknown> = {};
  for (const shape of ["new", "old"] as const) {
    box.listMs = 0; box.readMs = 100; box.listFails = false;
    box.files = shopFiles(shape);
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
      out[shape] = { files: box.files.size, firstRowsMs: first, lastRowMs: last, longTasks: long.length, longestTaskMs: Math.max(0, ...long), heapMB: heap, scrollFps: Math.round(scroll.frames / (scroll.ms / 1000)), scrollFrames: scroll.frames, rowHeight, draws, frames };
    } finally { await browser.close(); }
  }
  writeFileSync(process.env["MEASURE_LARGE"]!, JSON.stringify(out, null, 1));
}, 600_000);

/** A made-up shop's folder as several versions leave it: stores under a word beside files with none, a region's entry in stores.json,
 * a card the Inbox no longer has, listings with no shares, a marketplace file beside its old listings' files, odd values. */
function mixedFiles(withChecks: boolean): Files {
  const files: Files = new Map();
  const DE = "A1PA6795UKMFR9";
  files.set("stores.json", JSON.stringify({ "c-red": { region: "na", names: { [US]: "Red Store", [CA]: "Red Store" } }, eu: { region: "eu", names: { [DE]: "Euro Store" } } }));
  for (let k = 0; k < 30; k += 1) listing(files, `B0MIX${String(k).padStart(5, "0")}`, k % 2 ? US : CA, `OLD-${k}`, { ...(k % 3 === 0 ? { store: "c-red" } : {}), problems: k % 7 === 0 ? [{ at: day(1, 9), level: 3, title: `Lost ${k}` }] : [] });
  const listings: Record<string, unknown> = {};
  for (let k = 0; k < 30; k += 1) listings[`B0NEW${String(k).padStart(5, "0")}`] = { sku: k % 5 === 0 ? 12345 : `NEW-${k}`, ...(k % 4 === 0 ? {} : { shares: { [dateKey(day(2))]: k % 6 === 0 ? "n/a" : 88 } }), problems: k % 9 === 0 ? ["gone-card.md"] : k % 10 === 0 ? "none" : [], cards: k % 8 === 0 ? null : {}, ...(k % 11 === 0 ? { gone: true } : {}) };
  files.set(`c-red~${US}.json`, JSON.stringify({ marketplace: US, store: "c-red", inbox: "inbox", listings }));
  files.set(`${DE}.json`, JSON.stringify({ marketplace: DE, inbox: "inbox", listings: { B0EURO0001: null, B0EURO0002: { sku: "EU-2", shares: {} } } }));
  files.set(`${CA}.json`, JSON.stringify({ marketplace: CA, listings: [] }));
  files.set("notes.json", JSON.stringify(["not", "a", "listing"]));
  if (withChecks) {
    files.set(`checks/${dateKey(day(0))}.json`, JSON.stringify({ [`c-red~${US}-B0NEW00001`]: { [`${dateKey(day(0))}T01:00:00Z`]: { won: false, by: null } } }));
    files.set(`checks/${dateKey(day(1))}.json`, "[]");
    files.set(`checks/${dateKey(day(2))}.json`, "{}");
  }
  return files;
}

it.skipIf(at === undefined || !process.env["MEASURE_MIXED"])("a mixed folder, each read 100 ms and the list 3 s late: what the page says to the console, and whether it ends drawn", async () => {
  const out: Record<string, unknown> = {};
  for (const withChecks of [true, false]) {
    box.listMs = 3000; box.readMs = 100; box.listFails = false;
    box.files = mixedFiles(withChecks);
    const browser = await chrome(at!, 1440, 900);
    try {
      await browser.open(`${address}?measure`);
      await browser.evaluate("window.addEventListener('error', (e) => window.measured.errors.push(String(e.message)), true); window.addEventListener('unhandledrejection', (e) => window.measured.errors.push('rejection: ' + String(e.reason && e.reason.stack || e.reason)))");
      const started = Date.now();
      let state: { loads: number; rows: number; heads?: string[]; text?: string } = { loads: 0, rows: 0 };
      while (Date.now() - started < 60_000 && state.loads === 0) { await pause(200); state = await browser.evaluate(`({ loads: Number(document.getElementById("page").dataset.loads ?? 0), rows: document.querySelectorAll("article.bb-card").length, heads: [...document.querySelectorAll(".bb-fold")].map((one) => one.textContent), text: document.getElementById("page").innerText.slice(0, 300) })`); }
      await pause(1000);
      out[withChecks ? "with checks/" : "no checks/"] = { ...state, ms: Date.now() - started, errors: await browser.evaluate<string[]>("window.measured.errors"), empty: await browser.evaluate<boolean>(`document.querySelector(".bb-empty") !== null`) };
    } finally { await browser.close(); }
  }
  writeFileSync(process.env["MEASURE_MIXED"]!, JSON.stringify(out, null, 1));
}, 300_000);

/** 40 listings in one marketplace's file, five old problems each, all done but the newest of every fourth listing. */
function oldCards(): Files {
  const old: Files = new Map(), listings: Record<string, unknown> = {};
  for (let k = 0; k < 40; k += 1) listing(old, `B0${String(k + 1).padStart(8, "0")}`, US, `SKU-${k + 1}`, { problems: Array.from({ length: 5 }, (_, n) => ({ at: day(n * 9 + (k % 9), 1 + (k % 20)), level: 2 + (k % 2), title: `SKU-${k + 1} lost its Buy Box, ${n + 1}`,
    ...(n === 0 && k % 4 === 0 ? {} : { done: "read", doneAt: day(n * 9 + (k % 9), 22) }) })) });
  for (const raw of old.values()) { const { marketplace: _market, inbox: _inbox, ...one } = JSON.parse(raw) as Record<string, unknown>; listings[String(one["asin"])] = one; }
  return new Map([[`${US}.json`, JSON.stringify({ marketplace: US, inbox: "inbox", listings })]]);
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
