import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { body, loadPackage, scratch, typed } from "./pi.js";

const SENTENCE = "Guard the Buy Box of [ASINs]. What you may change, and the lowest price: [instructions]";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const manifest = (): Record<string, any> => JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

it("the pinned pi loads one template, /featured-offer-guard, one skill, guard-instruction, and one extension, the take-in of the tab's old folder", async () => {
  const { loader } = await loadPackage(ROOT);
  const prompts = loader.getPrompts();
  expect(prompts.diagnostics).toEqual([]);
  expect(prompts.prompts.map((prompt) => [prompt.name, prompt.filePath])).toEqual([["featured-offer-guard", join(ROOT, "prompts", "featured-offer-guard.md")]]);
  const skills = loader.getSkills();
  expect(skills.diagnostics).toEqual([]);
  expect(skills.skills.map((skill) => [skill.name, skill.filePath])).toEqual([["guard-instruction", join(ROOT, "skills", "guard-instruction", "SKILL.md")]]);
  expect(manifest()["comchatx"]["skills"]).toEqual({ "guard-instruction": { zh: "说明 Buy Box 守护怎么设置，指令和检查结果各在哪里。", en: "How a Buy Box guard is set up, and where its instructions and findings are kept." } });
  expect(loader.getExtensions().extensions.map((one) => one.path)).toEqual([join(ROOT, "extensions", "buy-box-folder.ts"), join(ROOT, "extensions", "card-from.ts")]);
});

it("/featured-offer-guard reaches the model as its sentence, and with words after it as the sentence then the words", async () => {
  expect((await typed(ROOT, "/featured-offer-guard")).trim()).toBe(SENTENCE);
  expect((await typed(ROOT, "/featured-offer-guard B000123456,B000654321 丢了 Buy Box 先在底价以上修，修完在飞书告诉我")).trim()).toBe(`${SENTENCE} B000123456,B000654321 丢了 Buy Box 先在底价以上修，修完在飞书告诉我`);
});

it("the template's body is its description word for word, then the seller's own words", () => {
  const text = readFileSync(join(ROOT, "prompts", "featured-offer-guard.md"), "utf8");
  expect(text.replace(/^---\n[\s\S]*?\n---\n/, "")).toBe(`${JSON.parse(/^description: (".*")$/m.exec(text)![1]!) as string} $@\n`);
});

it("is @comchatx/cx-featured-offer; the Plugins page installs every borrowed plugin from builds, the board and its Inbox among them, which its page runs on, cx-subagents, whose pi-subagents runs the Buy Box helper, among them, and needs names cx-schedule alone", () => {
  expect([manifest()["name"], manifest()["repository"]["url"]]).toEqual(["@comchatx/cx-featured-offer", "git+https://github.com/comchatx/cx-featured-offer.git"]);
  expect(manifest()["comchatx"]["needs"]).toEqual(["@comchatx/cx-schedule"]);
  expect(manifest()["comchatx"]["builds"]).toEqual(["@comchatx/cx-schedule", "cx-listing-playbook", { on: "cx-amazon-sp-api", why: { en: "Reads your offers and changes your prices.", zh: "用于读取报价，并在店铺里改价。" } }, { on: "cx-keepa", need: "optional", why: { en: "Lets cx read the Buy\u00a0Box's history as it looks for why.", zh: "用于让 cx 查原因时也看 Buy\u00a0Box 的历史。" } }, "@comchatx/cx-board", "@comchatx/cx-board-tasks", "@comchatx/cx-subagents"]);
  expect(manifest()["pi"]).toEqual({ extensions: ["./extensions/buy-box-folder.ts", "./extensions/card-from.ts"], skills: ["./skills"], prompts: ["./prompts"] });
  for (const field of ["dependencies", "bundleDependencies", "bundledDependencies"]) expect(manifest()[field], field).toBeUndefined();
});

it("ships one helper for pi-subagents, buy-box, named to cx, in the background, with no clock, beside pi's own prompt, the project's context and the skills", () => {
  expect(manifest()["pi-subagents"]).toEqual({ agents: ["./agents"] });
  const file = readFileSync(join(ROOT, "agents", "buy-box.md"), "utf8");
  const head = /^---\n([\s\S]*?)\n---\n/.exec(file)![1]!;
  const facts = Object.fromEntries(head.split("\n").map((line) => /^([A-Za-z]+): (.*)$/.exec(line)!).map((match) => [match[1], match[2]]));
  expect(Object.keys(facts)).toEqual(["name", "description", "advertise", "async", "timeoutMs", "systemPromptMode", "inheritProjectContext", "inheritSkills"]);
  expect(facts).toMatchObject({ name: "buy-box", advertise: "true", async: "true", timeoutMs: "2147483647", systemPromptMode: "append", inheritProjectContext: "true", inheritSkills: "true" });
  const words = body(file).replace(/\s+/g, " ");
  for (const said of ["`/tenant/listings/<ASIN>/featured-offer.md`", "What counts as held, lost or without a result is the `guard-instruction` skill's as it stands now, also where your task's own text says otherwise, since a task keeps the words of the day it was made; what the seller allows and forbids stays in the Instructions and the listing's file, and a limit your task puts on changes still holds.", "`guard-instruction`", "Your board directory, where the seller's Inbox is, is said in the environment variable `CX_PERSON_FACTS`.", "one card in the seller's Inbox, and the listing's entry in its marketplace's Buy Box file updated by the skill's script", "`contact_supervisor`, `reason: \"need_decision\"`", "Check those listings and no other: each other listing is checked on its own guard's schedule.", "its Instructions (指令), are the lines under the head of your own file, `helpers/agent-buy-box.md` in that directory", "every listing on sale in the store, in the marketplaces it names, where the guard is the whole store; a guard made before names that `every guarded listing`", "In either file, a line that names marketplaces, stores or listings holds for those alone: one that names others than your task's is not for this check, and allows nothing in it.", "the ASINs of its guard, each with its marketplace and, where needed, its store,", "Where one line allows a change and another forbids it for the same listing, or you cannot tell which marketplace or store a line is for, make no change there and ask the seller on the problem's card.", "Otherwise the check ends"]) expect(words).toContain(said);
});

it("the tarball holds the helper, the template, the skill and its script, the board page, the README and the licence alone", () => {
  const out = scratch();
  // npm 11 answers an array of packs and npm 12 an object keyed by the package's name.
  const answer = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts", "--pack-destination", out], { cwd: ROOT, encoding: "utf8" })) as
    { files: { path: string }[] }[] | Record<string, { files: { path: string }[] }>;
  const packs = Array.isArray(answer) ? answer : Object.values(answer);
  expect(packs).toHaveLength(1);
  expect(packs[0]!.files.map((file) => file.path).sort()).toEqual(["LICENSE", "README.md", "README.zh-CN.md", "agents/buy-box.md", "extensions/buy-box-folder.ts", "extensions/card-from.ts", "extensions/take-in.ts", "package.json", "page/buybox.html", "prompts/featured-offer-guard.md", "skills/guard-instruction/SKILL.md", "skills/guard-instruction/add-check.mjs"]);
}, 60_000);

it("the comchatx field carries no description, which the Plugins page never draws: the card's Chinese line is about", () => {
  const field = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { comchatx: Record<string, unknown> }).comchatx;
  expect(field["description"]).toBeUndefined();
  expect(field["about"]).toMatch(/[一-鿿]/);
});

it("the template's line is the signed words: English in its description, Chinese in comchatx.prompts, and no Try it example of its own", async () => {
  const { loader } = await loadPackage(ROOT);
  expect(loader.getPrompts().prompts.map((prompt) => prompt.description)).toEqual(["Guard the Buy Box of [ASINs]. What you may change, and the lowest price: [instructions]"]);
  expect(manifest()["comchatx"]["prompts"]).toEqual({ "featured-offer-guard": { zh: "守住【ASIN】的 Buy Box，可以改什么、最低价多少：【指令】" } });
  expect(manifest()["comchatx"]).not.toHaveProperty("tryIt");
});

it("the card's name is comchatx.name, the one signed on 2026-11-11", () => {
  const field = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { comchatx: { name?: unknown; nameZh?: unknown } }).comchatx;
  expect(field.name).toBe("Amazon Buy Box Guard");
  expect(field.nameZh).toBe("亚马逊 Buy Box 守护");
});

it("the README names no other plugin: what the package builds on is its manifest's builds, each optional one with its reason", () => {
  for (const readme of ["README.md", "README.zh-CN.md"]) expect(readFileSync(join(ROOT, readme), "utf8")).not.toMatch(/npmjs\.com\/package/);
});

it("the skill says the guard's Instructions are the body of the helper's own file, written by cx, its head left; a listing's own words stay in its own file; the seller can read and change both", () => {
  const text = readFileSync(join(ROOT, "skills", "guard-instruction", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  expect(text).toContain("What holds for the guard, its Instructions (指令), is the body of the Buy Box helper's own file, `/tenant/board/<person>/helpers/agent-buy-box.md`: one rule a line, in the seller's words.");
  expect(text).toContain("You write a rule there with the write or edit tool when the seller says it, and change or take away its line when they do. The head, between the `---` lines, is cx Helpers' and stays as it stands.");
  expect(text).toContain("What the seller said of one listing alone is the file `/tenant/listings/<ASIN>/featured-offer.md`, under the listing's ASIN. The file holds the seller's own words for that listing.");
  expect(text).toContain("Both files are in the seller's files: the seller can read each and change it.");
  expect(text).not.toContain("standing instruction");
});

it("declares its board page: the tab's folder buy-box, drawn by page/buybox.html, named Buy Box in both languages, and the scheduler's cron as a command its keys send", () => {
  expect(manifest()["comchatx"]["board"]).toEqual({ tab: "buy-box", page: "page/buybox.html", name: { zh: "Buy Box", en: "Buy Box" }, commands: ["cron"] });
});

/** What the page's region named `name` holds, between its marks as the owning package's fill script writes them. */
function region(name: string): string | undefined {
  const page = readFileSync(join(ROOT, "page", "buybox.html"), "utf8");
  const start = `/* ${name}: from here to its end mark, written by scripts/fill-${name.replace(/\.js$/, "")}.mjs */`, end = `/* ${name}: end */`;
  const from = page.indexOf(start), to = page.indexOf(end);
  return from < 0 || to < from ? undefined : page.slice(from + start.length, to).replace(/^\n/, "").replace(/\n$/, "");
}

it("the page holds cx-schedule's task row and then cx Helpers' card, each byte for byte the pinned package's file, in that order, in its one script", () => {
  const page = readFileSync(join(ROOT, "page", "buybox.html"), "utf8");
  expect(page.match(/<script>/g)).toHaveLength(1);
  expect(page.indexOf("/* task-row.js: end */")).toBeLessThan(page.indexOf("/* helper-card.js: from here"));
  expect(region("task-row.js")).toBe(readFileSync(join(ROOT, "node_modules", "@comchatx", "cx-schedule", "page", "task-row.js"), "utf8").trimEnd());
  expect(region("helper-card.js")).toBe(readFileSync(join(ROOT, "node_modules", "@comchatx", "cx-subagents", "page", "helper-card.js"), "utf8").trimEnd());
});

it("at each session's start the package says its helper's name on pi's bus, in both languages, and names it nowhere else", async () => {
  const { default: extension, HELPER_NAME } = await import("../extensions/buy-box-folder.js");
  const heard: unknown[] = [], starts: ((event: unknown, ctx: { cwd: string }) => void)[] = [];
  extension({ on: (name: string, run: (event: unknown, ctx: { cwd: string }) => void) => { if (name === "session_start") starts.push(run); }, events: { emit: (name: string, data: unknown) => heard.push([name, data]) } } as never);
  expect(heard).toEqual([]);
  for (const run of starts) run({}, { cwd: join(ROOT, "no-such-folder") });
  expect(heard).toEqual([["cx-subagents:helper-name:v1", { agent: "buy-box", title: { zh: "Buy Box 帮手", en: "Buy Box helper" } }]]);
  expect(HELPER_NAME).toEqual({ agent: "buy-box", title: { zh: "Buy Box 帮手", en: "Buy Box helper" } });
  expect(readFileSync(join(ROOT, "agents", "buy-box.md"), "utf8")).not.toMatch(/^title:/m);
});
