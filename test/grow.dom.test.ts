// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";

const ROOT = process.cwd();
const PAGE = readFileSync(join(ROOT, "page", "buybox.html"), "utf8");
const SCRIPT = readFileSync(join(ROOT, "page", "guard.js"), "utf8"), BODY = /<body[^>]*>([\s\S]*?)<\/body>/.exec(PAGE)![1]!;
/** A window defines an element's name once, and every page here is opened in one window: each has the part under a name of its own. */
let opens = 0;
const borrowed = (name: string, ...path: string[]): string => readFileSync(join(ROOT, "node_modules", "@comchatx", name, ...path), "utf8");
const KIT = borrowed("cx-board", "kit", "kit.js"), PARTS = [borrowed("cx-schedule", "page", "task-row.js"), borrowed("cx-subagents", "page", "helper-card.js")];
const US = "ATVPDKIKX0DER", CA = "A2EUQ1WTGCTBG2";

/** The Inbox's part as the page meets it: an element that names its file and says how it stands. The Inbox's own tests hold the part itself. */
if (customElements.get("cx-board-tasks-card") === undefined) customElements.define("cx-board-tasks-card", class extends HTMLElement { connectedCallback(): void { this.dataset["state"] ??= "waits"; } });

type Files = Record<string, string>;
type World = { own: Files; inbox: Files; helpers: Files; "background-tasks": Files };
type Context = { work?: { tab: string; card?: string }[]; connected?: Record<string, boolean> | undefined; reaches?: string[]; draft?: boolean };
function open(given: Partial<World> = {}, context: Context = {}, locale = "zh") {
  const world: World = { own: {}, inbox: {}, helpers: {}, "background-tasks": {}, ...given };
  const hearing: Record<string, (() => void)[]> = {};
  const later = async <T,>(value: () => T): Promise<T> => { await new Promise((done) => setTimeout(done, 1)); return value(); };
  const refused: { code?: string; file?: string } = {};
  const of = (tab?: string): Files => { if (refused.code) throw new Error(refused.code); return world[(tab ?? "own") as keyof World]; };
  const board = {
    context: { locale, reaches: ["inbox", "helpers", "background-tasks"], connected: { "cx-amazon-sp-api": true }, ...context } as Record<string, unknown>,
    on: (name: string, listener: () => void) => { (hearing[name] ??= []).push(listener); },
    list: vi.fn((at?: { tab?: string }) => later(() => Object.entries(of(at?.tab)).map(([file, raw]) => ({ file, modified: [...raw].reduce((sum, one) => (sum * 31 + one.codePointAt(0)!) % 1_000_003, 7), size: raw.length })))),
    read: vi.fn((at: string | { tab: string; file: string }) => later(() => { if ((typeof at === "string" ? at : at.file) === refused.file) throw new Error("unreadable"); const text = typeof at === "string" ? of()[at] : of(at.tab)[at.file]; if (text === undefined) throw new Error("no_file"); return text; })),
    draft: vi.fn(async () => undefined), show: vi.fn(async () => undefined), quote: vi.fn(async () => "quoted"), write: vi.fn(async () => ({ file: "", modified: 1, size: 1 })),
    send: vi.fn(async (_words: string, _opts?: object): Promise<string> => "sent"), settings: vi.fn(async (_name: string) => undefined),
    markdown: vi.fn(async (text: string) => `<p>${text}</p>`), command: vi.fn(async () => "handled"),
  };
  document.documentElement.dataset["locale"] = locale;
  const named = (text: string): string => text.replaceAll("cx-featured-offer-guard", `cx-featured-offer-guard-${opens}`);
  opens += 1;
  document.body.className = "kit"; document.body.innerHTML = named(BODY);
  Object.defineProperty(window, "cxBoard", { configurable: true, value: board });
  Object.defineProperty(window, "matchMedia", { configurable: true, value: (query: string) => ({ media: query, matches: false, addEventListener: () => {}, removeEventListener: () => {} }) });
  for (const one of [KIT, ...PARTS, named(SCRIPT)]) new Function(one)();
  const tell = async (name: string): Promise<void> => { for (const one of hearing[name] ?? []) one(); await settle(); };
  return { world, board, refused, tell, work: (work?: Context["work"]) => { if (work === undefined) delete board.context["work"]; else board.context["work"] = work; return tell("context"); } };
}
afterEach(() => { document.body.replaceChildren(); });
const settle = async (): Promise<void> => { for (let n = 0; n < 25; n += 1) await new Promise((done) => setTimeout(done, 2)); };

const stamp = (at: Date): string => at.toISOString().slice(0, 19).replaceAll("-", "").replaceAll(":", "").replace("T", "-");
const ago = (minutes: number): Date => new Date(Math.floor(Date.now() / 1000) * 1000 - minutes * 60_000);
const headed = (facts: Record<string, unknown>, body = ""): string => `---\n${Object.entries(facts).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join("\n")}\n---\n${body}`;
const RULES: Files = { "agent-buy-box.md": headed({ kind: "agent", agent: "buy-box", title: "Buy Box 帮手", face: 3 }, "只看美国站\n") };
const task = (id: string): Files => ({ [`schedule-${id}.md`]: headed({ kind: "task", type: "schedule", id, name: `检查 ${id}`, runner: "buy-box", enabled: true, runs: [] }) });
const run = (at: Date, state = "working"): Files => ({ [`${stamp(at)}-buy-box-subagent-abc.md`]: headed({ kind: "helper", agent: "buy-box", title: "检查", state, at: at.toISOString() }) });
const setup = (at: Date, more = {}): Files => ({ [`${stamp(at)}-buybox-setup-prices.md`]: headed({ title: "可以改价吗？", ...more }) });
const WORDS = "守住美国站的马克杯";
/** The Inbox's card of a run on these words, line for line as its `answer-card.ts` writes it: no page's mark in the words, the page in `about`. */
const answer = (at: Date, { done, ended }: { done?: string; ended?: string } = {}, tab: string | undefined = "buy-box", card?: string): Files => ({ [`${stamp(at)}-answer.md`]: `---\n${done ? `done: ${done}\n` : ""}asked: ${JSON.stringify([WORDS])}\n${tab === undefined ? "" : `about: ${JSON.stringify({ tab, card })}\n`}${ended ? `ended: "${ended}"\n` : ""}title: "说完了"\n---\n` });
const line = (at: Date, more: object = {}): Files => ({ [`${at.toISOString().slice(0, 10)}.jsonl`]: `${JSON.stringify({ at: at.toISOString().slice(0, 19) + "Z", marketplace: US, asin: "B000000001", sku: "MUG", won: true, by: "Me", ...more })}\n` });
const merged = (...all: Files[]): Files => { const made: Files = {}; for (const one of all) for (const [file, raw] of Object.entries(one)) made[file] = (made[file] ?? "") + raw; return made; };

const $ = <T extends HTMLElement = HTMLElement>(what: string): T | null => document.querySelector<T>(what);
const box = (): HTMLTextAreaElement | null => $<HTMLTextAreaElement>(".bb-empty textarea");
const go = (): HTMLButtonElement => $<HTMLButtonElement>(".bb-ask button.primary")!;
const type = (words: string, at = box()!): void => { at.value = words; at.dispatchEvent(new Event("input", { bubbles: true })); };
/** What the page shows: the box, the outline (moving or still), or the guard. */
const step = (): string => (box() ? "box" : $(".bb-sk-card") ? ($(".bb-moving") ? "outline moves" : "outline still") : $("article.bb-card") ? "guard" : "nothing");
const asked = (): (string | null)[] => [...document.querySelectorAll("cx-board-tasks-card")].map((one) => one.getAttribute("file"));

it("开始 sends what is typed and keeps the board open; the box goes and the outline takes its place at once; it breathes once cx is at work on it", async () => {
  const { board, work } = open();
  await settle();
  type(WORDS); go().click(); await settle();
  expect(board.send.mock.calls).toEqual([[WORDS, { stay: true }]]);
  expect(step()).toBe("outline still");
  await work([{ tab: "buy-box" }]);
  expect(step()).toBe("outline moves");
  expect(board.draft).not.toHaveBeenCalled();
});

it("with nothing typed, 开始 sends the signed sentence; words put in the chat's box, or refused, leave the box as it was", async () => {
  for (const how of ["drafted", "refused"]) {
    const { board } = open();
    await settle();
    if (how === "refused") board.send.mockRejectedValueOnce(new Error("no")); else board.send.mockResolvedValueOnce("drafted");
    type(how); go().click(); await settle();
    expect([step(), box()!.value, go().disabled]).toEqual(["box", how, false]);
    type(""); go().click(); await settle();
    expect([board.send.mock.lastCall![0], step()]).toEqual(["守住我的 Buy Box。", "outline still"]);
  }
});

it("cx answers in the chat alone and rests: the box is back with the seller's words, in this page and after a reload; words typed since are not written over", async () => {
  const one = open();
  await settle();
  type(WORDS); go().click(); await settle();
  await one.work([{ tab: "buy-box" }]);
  await one.work();
  expect([step(), box()!.value]).toEqual(["box", WORDS]);
  type("别的话"); await one.tell("files");
  expect(box()!.value).toBe("别的话");
  // Opened again, the page has only the Inbox's card of that answer to go by.
  open({ inbox: answer(ago(1)) });
  await settle();
  expect([step(), box()!.value]).toEqual(["box", WORDS]);
  // Words being typed as such a card arrives stay.
  const typing = open();
  await settle();
  type("正在写"); typing.world.inbox = answer(ago(1)); await typing.tell("files");
  expect(box()!.value).toBe("正在写");
  // An answer to words from elsewhere gives nothing back.
  open({ inbox: answer(ago(1), {}, "listings") });
  await settle();
  expect([step(), box()!.value]).toEqual(["box", ""]);
});

it("as cx comes to rest, the outline stands until what it left is read: with a task there is no box in between, without one the box comes back", async () => {
  for (const [left, last] of [[task("a"), "outline still"], [{}, "box"]] as [Files, string][]) {
    const page = open();
    await settle();
    await page.work([{ tab: "buy-box" }]);
    expect(step()).toBe("outline moves");
    page.world.helpers = RULES;
    page.world["background-tasks"] = left;
    // The folders are slow to answer, as over a line.
    const list = page.board.list.getMockImplementation()!, held: (() => void)[] = [];
    page.board.list.mockImplementation(async (at) => { await new Promise<void>((done) => { held.push(done); }); return list(at); });
    await page.work();
    expect(held.length).toBeGreaterThan(0);
    expect(step()).toContain("outline");
    page.board.list.mockImplementation(list);
    for (const free of held) free();
    await settle();
    expect(step()).toBe(last);
  }
});

it("the page opened again stands at the step its files say: words sent, 指令 written, a task made, the first check under way", async () => {
  for (const [given, context, rail] of [
    [{}, { work: [{ tab: "buy-box" }] }, [true, 1]],
    [{ helpers: RULES }, { work: [{ tab: "buy-box" }] }, [false, 1]],
    [{ helpers: RULES, "background-tasks": task("a") }, {}, [false, 0]],
    [{ helpers: merged(RULES, run(ago(2))), "background-tasks": task("a") }, {}, [false, 0]],
  ] as [Partial<World>, Context, [boolean, number]][]) {
    open(given, context);
    await settle();
    const moves = context.work !== undefined || Object.keys(given.helpers ?? {}).length > 1;
    expect(step(), JSON.stringify(given)).toBe(moves ? "outline moves" : "outline still");
    expect([$<HTMLElement>(".bb-helper")!.querySelector<HTMLElement>("cx-subagents-helper-card")!.hidden, document.querySelectorAll(".bb-adding .bb-sk-task").length]).toEqual(rail);
  }
});

it("指令 without a task, cx at rest: the box is there, since no guard stands; a board that does not say what cx works on keeps the outline", async () => {
  open({ helpers: RULES });
  await settle();
  expect(step()).toBe("box");
  const { board, tell } = open({ helpers: RULES });
  delete board.context["connected"];
  await tell("context");
  expect(step()).toBe("outline still");
});

it("what cx asks on a card stands on the page as the Inbox's own card, the outline still while it waits; answered, it moves again", async () => {
  const card = setup(ago(1)), [file] = Object.keys(card);
  const { world, tell, work } = open({ inbox: card });
  await settle();
  expect([asked(), step(), $("cx-board-tasks-card")!.getAttribute("tab")]).toEqual([[file], "outline still", "inbox"]);
  const kept = $("cx-board-tasks-card");
  await tell("files");
  expect($("cx-board-tasks-card")).toBe(kept);
  world.inbox = setup(ago(1), { done: "answered" });
  world.inbox = { [file!]: headed({ title: "可以改价吗？", done: "answered" }) };
  await work([{ tab: "inbox", card: file! }]); await tell("files");
  expect([asked(), step()]).toEqual([[], "outline moves"]);
});

/** As the Inbox 0.12.0 writes them where cx asks with `ask_user_question`: on words from this page, on the answer to that card, and on words typed in the chat. */
const QUESTION = 'questions: {"form":"comchatx.options/1","ask":"a1","questions":[{"words":"底价？","options":[{"name":"是","line":"可以"},{"name":"否","line":"不要"}]}]}';
const question = (name: string, asked: string, about?: object, done = ""): Files => ({ [name]: `---\n${done}title: "底价？"\nasks: true\nlevel: 2\n${QUESTION}\n${about ? `asked: ${JSON.stringify([asked])}\nabout: ${JSON.stringify(about)}\n` : ""}---\n${about ? "" : "\n底价？\n"}` });

it("a question cx asks on a card of any name stands on the page where the words came from it, and so does the next one, asked on its answer", async () => {
  const first = `${stamp(ago(5))}-floor.md`, next = `${stamp(ago(3))}-how-often.md`, chat = `${stamp(ago(4))}-ads.md`;
  const { world, work, tell } = open({ inbox: { ...question(first, WORDS, { tab: "buy-box" }), ...question(chat, "") } });
  await settle();
  expect([step(), asked()]).toEqual(["outline still", [first]]);
  // Answered, cx at work on it, and asking again; one done stands no longer.
  Object.assign(world.inbox, question(first, WORDS, { tab: "buy-box" }, "done: answered\n"));
  await work([{ tab: "inbox", card: first }]); await tell("files");
  expect([step(), asked()]).toEqual(["outline moves", []]);
  Object.assign(world.inbox, question(next, "是", { tab: "inbox", card: first }));
  await work(); await tell("files");
  expect([step(), asked()]).toEqual(["outline still", [next]]);
  Object.assign(world.inbox, question(next, "是", { tab: "inbox", card: first }, "done: dismissed\n"));
  await tell("files");
  expect([step(), box()!.value, asked()]).toEqual(["box", WORDS, []]);
});

it("beside a guard that stands, a question on this page's words stands on it; one asked in the chat, or on another page's card, does not", async () => {
  const mine = `${stamp(ago(5))}-floor.md`;
  open({ own: merged(line(ago(120)), line(ago(60))), inbox: { ...question(mine, WORDS, { tab: "buy-box" }), ...question(`${stamp(ago(4))}-ads.md`, ""), ...question(`${stamp(ago(3))}-stock.md`, "是", { tab: "inbox", card: "other.md" }) } });
  await settle();
  expect([step(), asked()]).toEqual(["guard", [mine]]);
});

it("a question cx wrote itself, with an answer field and no options, stands on the page; a helper's card of the same run, which names no page, and a card that tells do not", async () => {
  const mine = `${stamp(ago(5))}-buybox-floor.md`, head = "---\ntitle: 底价？\nasks: true\n", page = `asked: ${JSON.stringify([WORDS])}\nabout: {"tab":"buy-box"}\n`;
  open({ inbox: { [mine]: `${head}${page}---\n\n写一个数。\n`, [`${stamp(ago(4))}-buybox-mug.md`]: `${head}---\n`, [`${stamp(ago(3))}-answer.md`]: `---\n${page}title: "看卡片。"\n---\n` } });
  await settle();
  expect([step(), asked()]).toEqual(["outline still", [mine]]);
});

it("beside a guard that stands, a card of the Inbox that cannot be read takes neither the question nor 添加守护 away", async () => {
  const mine = `${stamp(ago(5))}-floor.md`, bad = `${stamp(ago(2))}-report.md`;
  const { refused } = open({ own: merged(line(ago(120)), line(ago(60))), helpers: RULES, "background-tasks": task("a"), inbox: { ...question(mine, WORDS, { tab: "buy-box" }), [bad]: "x" } });
  refused.file = bad;
  await settle();
  expect([step(), asked(), document.body.textContent!.includes("添加守护")]).toEqual(["guard", [mine], true]);
});

it("a run on this page's words that stopped: its card stands there and the outline is still; put away, the box is back with the words; sent again, it moves", async () => {
  const at = ago(1), card = answer(at, { ended: "error" }), [file] = Object.keys(card);
  const { world, tell, work } = open({ inbox: card });
  await settle();
  expect([asked(), step()]).toEqual([[file], "outline still"]);
  world.inbox = answer(at, { ended: "error", done: "read" });
  await work([{ tab: "inbox" }]); await tell("files");
  expect([asked(), step()]).toEqual([[], "outline moves"]);
  await work();
  expect([step(), box()!.value]).toEqual(["box", WORDS]);
});

it("a newer card with the same words takes that one's place only where it is those words sent again from the Inbox, not where it names a card, another page or none", async () => {
  const first = answer(ago(2), { ended: "error", done: "read" });
  for (const [tab, card, stands] of [["inbox", undefined, true], ["inbox", "unrelated.md", false], ["listings", undefined, false], ["", undefined, false]] as const) {
    const newer = answer(ago(1), { ended: "error" }, tab, card), [file] = Object.keys(newer);
    if (tab === "") newer[file!] = newer[file!]!.replace(/about: .*\n/, "");
    open({ inbox: merged(first, newer) });
    await settle();
    expect([asked(), step()], `${tab} ${card}`).toEqual(stands ? [[file], "outline still"] : [[], "box"]);
  }
});

it("with an Inbox that hands out no card for other pages, a run that stopped gives the box back at once, with the words", async () => {
  const real = customElements.get.bind(customElements), get = vi.spyOn(customElements, "get").mockImplementation((name) => (name === "cx-board-tasks-card" ? undefined : real(name)));
  try {
    open({ inbox: answer(ago(1), { ended: "error" }) });
    await settle();
    expect([step(), box()!.value, asked()]).toEqual(["box", WORDS, []]);
  } finally { get.mockRestore(); }
});

it("with an Inbox and a board from before, neither of which says how a run ends, 开始 sends and the box stays with its words", async () => {
  const real = customElements.get.bind(customElements), get = vi.spyOn(customElements, "get").mockImplementation((name) => (name === "cx-board-tasks-card" ? undefined : real(name)));
  try {
    const { board } = open({}, { connected: undefined });
    await settle();
    type(WORDS); go().click(); await settle();
    expect([board.send.mock.calls.length, step(), box()!.value]).toEqual([1, "box", WORDS]);
  } finally { get.mockRestore(); }
});

it("cx at work on something else draws nothing of a guard", async () => {
  open({}, { work: [{ tab: "listings" }, { tab: "inbox", card: "x-answer.md" }] });
  await settle();
  expect(step()).toBe("box");
});

it("连接店铺 stands only where the board says the store is not connected, opens that plugin's settings, and goes by itself", async () => {
  const key = (): HTMLButtonElement => $<HTMLButtonElement>(".bb-empty .bb-keys button:not(.primary)")!;
  const { board, tell } = open({}, { connected: {} });
  await settle();
  expect(key().hidden).toBe(true);
  board.context["connected"] = { "cx-amazon-sp-api": false }; await tell("context");
  expect([key().hidden, key().textContent]).toEqual([false, "连接店铺"]);
  type(WORDS); key().click();
  expect([board.settings.mock.calls, board.send.mock.calls.length]).toEqual([[["cx-amazon-sp-api"]], 0]);
  board.context["connected"] = { "cx-amazon-sp-api": true }; await tell("context");
  expect([key().hidden, box()!.value]).toEqual([true, WORDS]);
});

it("the first check's results are drawn as it ends, the listings and the card of a loss together; a later check's as they come", async () => {
  const began = ago(3), lost = `${stamp(ago(1))}-buybox-${US.toLowerCase()}-b000000001.md`;
  const { world, tell } = open({ helpers: merged(RULES, run(began)), "background-tasks": task("a"), own: line(ago(1), { won: false, by: "Them" }) });
  await settle();
  expect([step(), asked()]).toEqual(["outline moves", []]);
  world.inbox = { [lost]: headed({ title: "Buy Box 丢了", level: 2 }) };
  world.helpers = merged(RULES, run(began, "done")); await tell("files");
  expect([step(), asked()]).toEqual(["guard", [lost]]);
  // The cards that wait stand right under the board's card, before the helper's.
  expect([...document.getElementById("page")!.children].filter((one) => one.matches("section") || one.childElementCount > 0).map((one) => one.className.split(" ")[0])).toEqual(["entry", "bb-waits", "bb-helper", "bb-list", "bb-done"]);
  open({ helpers: merged(RULES, run(ago(1))), "background-tasks": task("a"), own: merged(line(ago(90)), line(ago(0))) });
  await settle();
  expect(step()).toBe("guard");
});

it("添加守护 opens the same box under the helper's card; after 开始 the guard stands and one outline waits there until the new task does", async () => {
  const { world, board, tell, work } = open({ helpers: RULES, "background-tasks": task("a"), own: merged(line(ago(90)), line(ago(30))) });
  await settle();
  const key = (): HTMLButtonElement => $<HTMLButtonElement>("#bb-add")!;
  expect([key().textContent, key().getAttribute("aria-expanded"), $(".bb-adding textarea")]).toEqual(["添加守护", "false", null]);
  key().click();
  type("再守加拿大站", $<HTMLTextAreaElement>(".bb-adding textarea")!); go().click(); await settle();
  expect(board.send.mock.lastCall).toEqual(["再守加拿大站", { stay: true }]);
  await work([{ tab: "buy-box" }]);
  expect([step(), $(".bb-adding textarea"), document.querySelectorAll(".bb-moving").length]).toEqual(["guard", null, 1]);
  world["background-tasks"] = merged(task("a"), task("b")); await tell("files"); await work();
  expect([document.querySelectorAll(".bb-sk").length, key().getAttribute("aria-expanded")]).toEqual([0, "false"]);
});

it("添加守护 where cx only answered: its box is back, with the words", async () => {
  const { work } = open({ helpers: RULES, "background-tasks": task("a"), own: merged(line(ago(90)), line(ago(30))) });
  await settle();
  $("#bb-add")!.click();
  type("再守加拿大站", $<HTMLTextAreaElement>(".bb-adding textarea")!); go().click(); await settle();
  await work([{ tab: "buy-box" }]); await work();
  expect($<HTMLTextAreaElement>(".bb-adding textarea")!.value).toBe("再守加拿大站");
});

it("添加守护: the task that stood before the press, told again, is not the new one, so the words are back where none came", async () => {
  const { tell, work } = open({ helpers: RULES, "background-tasks": task("a"), own: merged(line(ago(90)), line(ago(30))) });
  await settle();
  $("#bb-add")!.click();
  type("再守加拿大站", $<HTMLTextAreaElement>(".bb-adding textarea")!); go().click(); await settle();
  await work([{ tab: "buy-box" }]); await tell("files");
  expect(document.querySelectorAll(".bb-adding .bb-sk-task")).toHaveLength(1);
  await work();
  expect([$<HTMLTextAreaElement>(".bb-adding textarea")!.value, $("#bb-add")!.getAttribute("aria-expanded")]).toEqual(["再守加拿大站", "true"]);
});

it("添加守护: the box that came back with the words closes and is empty once the guard is added, by a task of its own or by one that stood; words typed since stay", async () => {
  const stands = { own: merged(line(ago(120)), line(ago(60))), helpers: RULES }, renamed = (id: string): Files => ({ [`schedule-${id}.md`]: task(id)[`schedule-${id}.md`]!.replace(`检查 ${id}`, "检查两件") });
  for (const [made, typed] of [[task("b"), undefined], [renamed("a"), undefined], [task("b"), "再加一个壶"]] as const) {
    const { world, work, tell } = open({ ...stands, "background-tasks": task("a") });
    await settle();
    const field = (): HTMLTextAreaElement | null => $<HTMLTextAreaElement>(".bb-ask textarea");
    $("#bb-add")!.click(); type(WORDS, field()!); go().click(); await settle();
    await work([{ tab: "buy-box" }]); await work();
    expect(field()?.value).toBe(WORDS);
    if (typed !== undefined) type(typed, field()!);
    // A run of the task that stood is no guard added.
    Object.assign(world["background-tasks"], { "schedule-a.md": task("a")["schedule-a.md"]!.replace("runs: []", 'runs: [{"status":"success","at":"2026-12-25T17:00:00.000Z"}]') }); await tell("files");
    expect(field()?.value).toBe(typed ?? WORDS);
    Object.assign(world["background-tasks"], made); await tell("files");
    expect(field()?.value).toBe(typed);
    if (typed === undefined) { $("#bb-add")!.click(); expect(field()!.value).toBe(""); }
  }
});

it("words typed while the first are still on their way stay, in both boxes", async () => {
  for (const add of [false, true]) {
    const { board, work } = open(add ? { helpers: RULES, "background-tasks": task("a"), own: merged(line(ago(90)), line(ago(30))) } : {});
    await settle();
    if (add) $("#bb-add")!.click();
    const field = $<HTMLTextAreaElement>(".bb-ask textarea")!;
    let sent!: (how: string) => void;
    board.send.mockImplementationOnce(() => new Promise((done) => { sent = done; }));
    type("先说的", field); go().click();
    type("后来的", field); sent("sent"); await settle();
    await work([{ tab: "buy-box" }]); await work();
    expect($<HTMLTextAreaElement>(".bb-ask textarea")!.value, String(add)).toBe("后来的");
  }
});

it("one store in two marketplaces has a fold for each", async () => {
  open({ own: merged(line(ago(30), { store: "s", storeName: "Example Shop" }), line(ago(30), { store: "s", storeName: "Example Shop", marketplace: CA, asin: "B000000002" })) });
  await settle();
  expect([...document.querySelectorAll(".bb-fold")].map((one) => one.getAttribute("aria-label")!.split("，")[0])).toEqual(["Example Shop · 加拿大站", "Example Shop · 美国站"]);
});

it("a listing held on none of its days on record says so, and that another seller holds it only where the last check found one; one day says nothing", async () => {
  for (const [last, words] of [[{ won: false, by: "Them" }, "有记录的 2 天都未持有，目前由其他卖家持有"], [{ won: false, by: undefined }, "有记录的 2 天都未持有"], [{ won: true }, undefined]] as const) {
    open({ own: merged(line(ago(60 * 48), { won: false, by: "Them" }), line(ago(0), last)) });
    await settle();
    expect($("article.bb-card > .bb-line")?.textContent, JSON.stringify(last)).toBe(words);
  }
  open({ own: line(ago(0), { won: false, by: "Them" }) });
  await settle();
  expect($("article.bb-card > .bb-line")).toBeNull();
});

it("an older day, or a month of Amazon's figures, that is not read holds the words back too", async () => {
  const lost = { won: false, by: "Them" }, oldest = line(ago(60 * 72), lost), month = `shares/${ago(60 * 72).toISOString().slice(0, 7)}.jsonl`;
  const own = merged(oldest, line(ago(60 * 48), lost), line(ago(0), lost));
  for (const [files, file] of [[own, Object.keys(oldest)[0]!], [{ ...own, [month]: `${JSON.stringify({ day: ago(60 * 72).toISOString().slice(0, 10), marketplace: US, asin: "B000000001", sku: "MUG", share: 40 })}\n` }, month]] as const) {
    const { refused } = open({ own: files });
    refused.file = file;
    await settle();
    expect([step(), $("article.bb-card > .bb-line")], file).toEqual(["guard", null]);
  }
});

it("nothing is said of the days held while one of them is not read, first or changed since; read, what it says counts", async () => {
  const lost = { won: false, by: "Them" }, newest = line(ago(0)), [file] = Object.keys(newest), older = merged(line(ago(60 * 72), lost), line(ago(60 * 48), lost));
  const first = open({ own: merged(older, newest) });
  first.refused.file = file!;
  await settle();
  expect([step(), $("article.bb-card > .bb-line")]).toEqual(["guard", null]);
  delete first.refused.file; await first.tell("files");
  expect($("article.bb-card > .bb-line")).toBeNull();
  // The newest day read once, then changed and refused: its old copy says nothing of now.
  const { world, refused, tell } = open({ own: merged(older, line(ago(1), lost)) });
  await settle();
  expect($("article.bb-card > .bb-line")!.textContent).toBe("有记录的 3 天都未持有，目前由其他卖家持有");
  const day = Object.keys(line(ago(1)))[0]!;
  world.own[day] += line(ago(0))[day] ?? newest[file!]!; refused.file = day; await tell("files");
  expect($("article.bb-card > .bb-line")).toBeNull();
});

it("with cx's computer off nothing is asked by the clock; the page reads again when the board says files changed", async () => {
  const { board, refused, tell } = open({ own: line(ago(30)) });
  refused.code = "box_not_running";
  await new Promise((done) => setTimeout(done, 3300));
  const asks = board.list.mock.calls.length;
  await new Promise((done) => setTimeout(done, 3300));
  expect(board.list.mock.calls.length).toBe(asks);
  delete refused.code; await tell("files");
  expect(step()).toBe("guard");
}, 15_000);

it("with no task of the guard's switched on 守护中 says 0 and no listing has the ✓, while strips and percentages stay; one switched on brings both back, and a page that cannot reach the tasks says nothing of it", async () => {
  const off = (id: string): Files => ({ [`schedule-${id}.md`]: task(id)[`schedule-${id}.md`]!.replace("enabled: true", "enabled: false") }), other = (id: string): Files => ({ [`schedule-${id}.md`]: task(id)[`schedule-${id}.md`]!.replace('runner: "buy-box"', 'runner: "cx"') });
  const stands = { own: merged(line(ago(90)), line(ago(30))), helpers: RULES }, says = () => [document.querySelectorAll(".bp-figure dd")[1]!.textContent, $("article.bb-card .bb-title")!.parentElement!.querySelector(".bs-icon")!.getAttribute("data-k"), document.querySelectorAll("article.bb-card").length > 0];
  for (const tasks of [{}, off("a"), merged(off("a"), off("b")), other("a")]) {
    const { world, tell } = open({ ...stands, "background-tasks": tasks }); await settle();
    expect(says()).toEqual(["0", null, true]);
    Object.assign(world["background-tasks"], task("c")); await tell("files");
    expect(says()).toEqual(["1", "ok", true]);
  }
  open({ ...stands, "background-tasks": off("a") }, { reaches: ["inbox", "helpers"] }); await settle();
  expect(says()).toEqual(["1", "ok", true]);
});

it("beside the sentence on what a store would bring stands 连接店铺 while the board says none is connected: it opens that plugin's settings, keeps the keyboard over a draw, and goes by itself; with checks of the shop's own there is neither", async () => {
  const known = (more: object): Files => line(ago(30), { sku: undefined, source: "亚马逊商品页", looked: ago(30).toISOString(), ...more }), stands = { own: known({}), helpers: RULES, "background-tasks": task("a") };
  const quiet = () => $(".bb-quiet"), key = () => quiet()?.nextElementSibling as HTMLButtonElement | null | undefined;
  const { board, tell } = open(stands, { connected: { "cx-amazon-sp-api": false } }); await settle();
  expect([quiet()!.textContent!.startsWith("连接店铺后"), key()!.textContent]).toEqual([true, "连接店铺"]);
  key()!.click(); key()!.focus(); const was = key();
  expect([board.settings.mock.calls, board.send.mock.calls.length]).toEqual([[["cx-amazon-sp-api"]], 0]);
  await tell("files");
  expect([key() === was, document.activeElement === was]).toEqual([true, true]);
  board.context["connected"] = { "cx-amazon-sp-api": true }; await tell("context");
  expect(quiet()).toBeNull();
  for (const connected of [undefined, {}]) { open(stands, { connected }); await settle(); expect([quiet() !== null, key() ?? null]).toEqual([true, null]); }
  open({ ...stands, own: line(ago(30)) }, { connected: { "cx-amazon-sp-api": false } }); await settle();
  expect(quiet()).toBeNull();
});

it("守护中 leaves out a listing whose latest check got no answer, until one is answered again; one never checked counts", async () => {
  const count = () => [...document.querySelectorAll(".bp-figure")].find((one) => one.textContent!.includes("守护中"))!.querySelector("dd")!.textContent, ticks = () => document.querySelectorAll('article.bb-card .bs-icon[data-k="ok"]').length;
  const two = (more: object): Files => merged(line(ago(60)), line(ago(60), { asin: "B000000002", sku: "TRAY" }), line(ago(30), { asin: "B000000002", sku: "TRAY" }), line(ago(30), more)), failed = { won: undefined, by: undefined, failed: "invalid_grant" };
  const { world, tell } = open({ own: two({}), helpers: RULES, "background-tasks": task("a") }); await settle();
  expect([count(), ticks()]).toEqual(["2", 2]);
  world.own = two(failed); await tell("files");
  expect([count(), ticks()]).toEqual(["1", 1]);
  world.own = merged(two(failed), line(ago(1))); await tell("files");
  expect([count(), ticks()]).toEqual(["2", 2]);
  const day = ago(1440).toISOString().slice(0, 10), share: Files = { [`shares/${day.slice(0, 7)}.jsonl`]: `${JSON.stringify({ day, marketplace: US, asin: "B000000001", share: 90 })}\n` };
  open({ own: share, helpers: RULES, "background-tasks": task("a") }); await settle();
  expect(count()).toBe("1");
});

it("守护中 counts a listing the store never answered for and another source does, in either order of a day's lines and with no ✓; once the store has answered, its refusal takes the listing out though the source goes on", async () => {
  const count = () => [...document.querySelectorAll(".bp-figure")].find((one) => one.textContent!.includes("守护中"))!.querySelector("dd")!.textContent, ticks = () => document.querySelectorAll('article.bb-card .bs-icon[data-k="ok"]').length;
  const refused = (days: number) => line(ago(days * 1440 + 30), { won: undefined, by: undefined, failed: "out_of_scope" }), found = (days: number) => line(ago(days * 1440 + 30), { source: "shelfglass", looked: ago(days * 1440 + 40).toISOString() });
  const noStore = { connected: { "cx-amazon-sp-api": false } }, days = [2, 1, 0];
  for (const own of [merged(...days.flatMap((n) => [refused(n), found(n)])), merged(...days.flatMap((n) => [found(n), refused(n)]))]) {
    open({ own, helpers: RULES, "background-tasks": task("a") }, noStore); await settle();
    expect([count(), ticks()]).toEqual(["1", 0]);
    open({ own: merged(line(ago(3 * 1440)), own), helpers: RULES, "background-tasks": task("a") }); await settle();
    expect([count(), ticks()]).toEqual(["0", 0]);
  }
});
