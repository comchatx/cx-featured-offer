import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { body, loadPackage, scratch, typed } from "./pi.js";

const SENTENCE = "Guard the Buy Box of [ASINs]. What you may change, and the lowest price: [instructions]";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const manifest = (): Record<string, any> => JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

it("the pinned pi loads one template, /featured-offer-guard, one skill, guard-instruction, and three extensions, which say the helper's name, fetch the past days and hold a price change", async () => {
  const { loader } = await loadPackage(ROOT);
  const prompts = loader.getPrompts();
  expect(prompts.diagnostics).toEqual([]);
  expect(prompts.prompts.map((prompt) => [prompt.name, prompt.filePath])).toEqual([["featured-offer-guard", join(ROOT, "prompts", "featured-offer-guard.md")]]);
  const skills = loader.getSkills();
  expect(skills.diagnostics).toEqual([]);
  expect(skills.skills.map((skill) => [skill.name, skill.filePath])).toEqual([["guard-instruction", join(ROOT, "skills", "guard-instruction", "SKILL.md")]]);
  expect(manifest()["comchatx"]["skills"]).toEqual({ "guard-instruction": { zh: "说明 Buy Box 守护怎么设置，指令和检查结果各在哪里。", en: "How a Buy Box guard is set up, and where its instructions and findings are kept." } });
  expect(loader.getExtensions().extensions.map((one) => one.path)).toEqual([join(ROOT, "extensions", "helper-name.ts"), join(ROOT, "extensions", "past-days.ts"), join(ROOT, "extensions", "hold-price.ts")]);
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
  expect(manifest()["comchatx"]["builds"]).toEqual(["@comchatx/cx-schedule", "cx-listing-playbook", { on: "cx-amazon-sp-api", need: "optional", why: { en: "Reads your offers and changes your prices.", zh: "用于读取报价，并在店铺里改价。" } }, { on: "cx-keepa", need: "optional", why: { en: "Lets cx read the Buy\u00a0Box's history as it looks for why.", zh: "用于让 cx 查原因时也看 Buy\u00a0Box 的历史。" } }, "@comchatx/cx-board", "@comchatx/cx-board-tasks", "@comchatx/cx-subagents"]);
  expect(manifest()["pi"]).toEqual({ extensions: ["./extensions/helper-name.ts", "./extensions/past-days.ts", "./extensions/hold-price.ts"], skills: ["./skills"], prompts: ["./prompts"] });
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
  // What a check is stands here, where every request of the helper has it: a skill read once is folded away.
  expect(words).toContain("A check covers the listings its task names; for a whole store, those the store has at this check. `won` is what Amazon answered at this check; an earlier file, or what you remember, is not that answer. A listing this check got no answer for is written `failed`. That is news to the seller, unless the check before failed on it for the same reason. The asking is complete when each of its listings has its line, answered or `failed`; the task's next check asks again.");
  // What the guard is for, whose words hold, and what is news; how to look and what to do first are the helper's.
  for (const said of ["When it is lost or at risk, find out why, change in the shop what the seller allows, and leave a plan for what needs the seller or Amazon.", "`helpers/agent-buy-box.md`", "`/tenant/listings/<ASIN>/featured-offer.md`", "They alone say what may change, and the floor: no price goes below it. A task or `/tenant/listings/<ASIN>/featured-offer.md` may forbid, never allow; the stricter holds.",
    "Where they say to change nothing, the seller gets the cause and a plan.", "What may cost the Buy Box later, such as stock or a shipment on its way, is a warning and is news too. How urgent a problem is follows what this seller said.", "A cause you did not find is told as not found, with what you looked at.",
    "Where the seller gave a floor and allows price changes, the floor is also written as Amazon's own minimum price, on every listing it covers and also when nothing is lost. A higher minimum already there is the floor and stays. A floor set against a price, such as \"5% below today's price\", is a figure reckoned once, as the `guard-instruction` skill says, not anew at each check. A price they later set by hand below it can stop the offer. The seller hears once that the minimum is written, in a check with no other news too. The minimum is no guarantee: whoever may change the price may change it.",
    "Amazon gives a number for an offer, its featured offer expected price: at or below it the offer can win the Buy Box, which is no promise. Where the floor is above that number, going down to it will most likely not win, and each sale brings the seller that much less. A lower price is one way of several.",
    // cx Helpers' own words in its `helper.md` (0.22.3): a plugin's helper starts with its own text alone.
    "The seller reads what you return too, and knows a file by its title, not its path. Its path, given once, is for cx, which opens it. What you want to know of the seller reaches them through cx. The seller knows a listing as the Buy Box page names it, by its SKU, or its ASIN where it has none; a baseline and what a call costs are not words of theirs."]) expect(words).toContain(said);
  expect(words).not.toMatch(/ask the seller|make no change|in one line|\.jsonl?\b|script|out_of_scope|cx raw/);
});

it("the guard's purpose stands where a model reads before it opens a file: the helper's description and its definition's first line", () => {
  const file = readFileSync(join(ROOT, "agents", "buy-box.md"), "utf8");
  expect(/^description: (.*)$/m.exec(file)![1]).toMatch(/finds why an offer is at risk or lost, fixes what the seller's words allow, and leaves the seller a plan for the rest/);
  expect(body(file).trim().split("\n")[0]).toMatch(/^You guard the seller's Buy Box\. When it is lost or at risk, find out why/);
});

it("the tarball holds the helper, the template, the skill, the extensions, the board page, the README and the licence alone", () => {
  const out = scratch();
  // npm 11 answers an array of packs and npm 12 an object keyed by the package's name.
  const answer = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts", "--pack-destination", out], { cwd: ROOT, encoding: "utf8" })) as
    { files: { path: string }[] }[] | Record<string, { files: { path: string }[] }>;
  const packs = Array.isArray(answer) ? answer : Object.values(answer);
  expect(packs).toHaveLength(1);
  expect(packs[0]!.files.map((file) => file.path).sort()).toEqual(["LICENSE", "README.md", "README.zh-CN.md", "agents/buy-box.md", "extensions/helper-name.ts", "extensions/hold-price.ts", "extensions/past-days.ts", "package.json", "page/buybox.html", "page/guard.js", "prompts/featured-offer-guard.md", "skills/guard-instruction/SKILL.md", "skills/guard-instruction/page.md"]);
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

it("the skill says where the seller's words are: the Instructions under the head of the helper's own file, and nowhere else whether prices may change; an old sentence goes when a new one comes", () => {
  const text = readFileSync(join(ROOT, "skills", "guard-instruction", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  for (const said of ["What the seller says stands in the Instructions, the lines under the head of `helpers/agent-buy-box.md` on their board. The head is cx Helpers'.", "Whether prices may change, and how low, stands there alone, not in a task or `/tenant/listings/<ASIN>/featured-offer.md`.",
    "A new sentence overrides the old one, which goes at once, with every copy.", "A line that names listings, marketplaces or stores holds for those."]) expect(text).toContain(said);
});

it("declares its board page: the tab's folder buy-box, drawn by page/buybox.html, named Buy Box in both languages, and the commands its keys send: the scheduler's cron, and cx-background, which stops a helper's background command", () => {
  expect(manifest()["comchatx"]["board"]).toEqual({ tab: "buy-box", page: "page/buybox.html", name: { zh: "Buy Box", en: "Buy Box" }, commands: ["cron", "cx-background"] });
});

it("the page carries no copy of another package's module: it places cx Helpers' part once and no other, and the packages that hand out what it needs are named in builds", () => {
  const arrangement = readFileSync(join(ROOT, "page", "buybox.html"), "utf8"), page = readFileSync(join(ROOT, "page", "guard.js"), "utf8");
  // The arrangement holds no code, and names in its line of pieces those it places.
  expect(arrangement).not.toContain("<script");
  expect([...arrangement.matchAll(/<cx-featured-offer-guard show="(\w+)">/g)].map((one) => one[1])).toEqual(/name="guard-pieces" content="([^"]+)"/.exec(arrangement)![1]!.split(" "));
  expect(manifest()["comchatx"]["parts"]).toEqual({ "cx-featured-offer-guard": "page/guard.js" });
  expect(page).not.toMatch(/window\.cx(TaskRow|TaskRows|HelperCard) =[^=]|from here to its end mark/);
  expect(page).not.toContain('"cx-schedule-tasks"');
  const parts = (name: string): Record<string, string> => JSON.parse(readFileSync(join(ROOT, "node_modules", "@comchatx", name, "package.json"), "utf8")).comchatx.parts;
  expect(parts("cx-subagents")["cx-subagents-helper-card"]).toBe("page/helper-card.js");
  expect(parts("cx-schedule")["cx-schedule-tasks"]).toBe("page/task-row.js");
  // The board gives a page 512 KiB of parts and leaves one past that out without a word. The three packages' beside this one take 270 of them (12/2026).
  expect(readFileSync(join(ROOT, "page", "guard.js")).length).toBeLessThan(160 * 1024);
  expect(manifest()["comchatx"]["builds"]).toEqual(expect.arrayContaining(["@comchatx/cx-schedule", "@comchatx/cx-subagents"]));
});

it("at each session's start the package says its helper's name on pi's bus, in both languages, and names it nowhere else", async () => {
  const { default: extension, HELPER_NAME } = await import("../extensions/helper-name.js");
  const heard: unknown[] = [], starts: ((event: unknown, ctx: { cwd: string }) => void)[] = [];
  extension({ on: (name: string, run: (event: unknown, ctx: { cwd: string }) => void) => { if (name === "session_start") starts.push(run); }, events: { emit: (name: string, data: unknown) => heard.push([name, data]) } } as never);
  expect(heard).toEqual([]);
  for (const run of starts) run({}, { cwd: join(ROOT, "no-such-folder") });
  expect(heard).toEqual([["cx-subagents:helper-name:v1", { agent: "buy-box", title: { zh: "Buy Box 帮手", en: "Buy Box helper" } }]]);
  expect(HELPER_NAME).toEqual({ agent: "buy-box", title: { zh: "Buy Box 帮手", en: "Buy Box helper" } });
  expect(readFileSync(join(ROOT, "agents", "buy-box.md"), "utf8")).not.toMatch(/^title:/m);
});
