import { appendFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import extension, { changes } from "../extensions/hold-price.js";

let tree: string;
const PATCH = "cx raw amazon-sp-api --method PATCH --path /listings/2021-08-01/items/ME/MUG --body p.json", NEVER = "以后都别改价，只告诉我。", OPEN = "能跟价的就跟，最低 24 美元。";
const at = (person: string, ...path: string[]): string => join(tree, "board", person, ...path);
const rules = (person = "p1"): string => at(person, "helpers", "agent-buy-box.md"), said = (person = "p1"): string => at(person, "buy-box", ".said.jsonl"), apart = (person = "p1"): string => at(person, "buy-box", ".said-apart");
const save = (words: string, { face = 0, person = "p1" } = {}): void => { mkdirSync(at(person, "helpers"), { recursive: true }); writeFileSync(rules(person), `---\nkind: "agent"\nface: ${face}\n---\n${words}\n`); };
const rows = (person = "p1"): { id: string; text: string }[] => readFileSync(said(person), "utf8").trim().split("\n").slice(1).map((one) => JSON.parse(one) as { id: string; text: string });
/** Whose session it is, as the computer says it; none where it does not. */
const as = (person: string | undefined): void => { vi.stubEnv("CX_PERSON_FACTS", person === undefined ? "" : `Their board directory is ${at(person)}/.`); };
beforeEach(() => { tree = mkdtempSync(join(tmpdir(), "hold-price-")); mkdirSync(join(tree, "run")); as("p1"); save(OPEN); });
afterEach(() => { vi.unstubAllEnvs(); rmSync(tree, { recursive: true, force: true }); });

type Handler = (event: object, ctx: { cwd: string }) => { block?: boolean; reason?: string } | undefined;
function open(): Record<string, Handler> {
  const on: Record<string, Handler> = {};
  extension({ on: (name: string, handler: Handler) => { on[name] = handler; } } as unknown as ExtensionAPI);
  return on;
}
/** cx's chat, its session begun: what is said in it. */
function chat(): (text: string, source?: string) => void {
  vi.stubEnv("PI_SUBAGENT_CHILD", ""); const on = open(); on["session_start"]!({ type: "session_start" }, { cwd: tree });
  return (text, source = "rpc") => void on["input"]!({ type: "input", text, source }, { cwd: tree });
}
/** A run of a helper: what its program says of a command, none where it lets it through. */
function run(job: object | null = { agent: "buy-box" }): (command?: string) => string | undefined {
  vi.stubEnv("PI_SUBAGENT_CHILD", "1"); vi.stubEnv("CX_HELPER_RUN", join(tree, "run"));
  if (job === null) rmSync(join(tree, "run", "job.json"), { force: true }); else writeFileSync(join(tree, "run", "job.json"), JSON.stringify(job));
  const on = open();
  return (command = PATCH) => { const answer = on["tool_call"]?.({ toolName: "bash", input: { command } }, { cwd: tree }); expect(answer === undefined || answer.block).toBe(true); return answer?.reason; };
}
const UNREAD = "cannot be read";

it("a change is refused with the seller's own sentences while the 指令 stand as they were, and goes through once their words have changed", () => {
  chat()(NEVER);
  const send = run();
  expect(send()).toContain(`: ${NEVER}\n`); expect(send()).toContain(rules()); expect(send()).toContain(rows()[0]!.id);
  save("只告诉我，不改价。");
  expect(send()).toBeUndefined();
  expect(run()()).toBeUndefined();
});

it("nothing said in a session that began, or nothing since the 指令 were written, holds nothing", () => {
  const say = chat();
  expect(run()()).toBeUndefined();
  rmSync(rules()); say("守住我的 Buy Box，最低 24 美元"); save("最低 24 美元。");
  expect(run()()).toBeUndefined();
  say(NEVER);
  expect(run()()).toContain(NEVER);
});

it("saving the file settles nothing, whoever saves it and whenever: its time, cx Helpers' head, the same words again", () => {
  chat()(NEVER); save(OPEN, { face: 5 });
  const send = run();
  for (const saved of [() => {}, () => utimesSync(rules(), 1, 1), () => save(OPEN, { face: 7 }), () => save(`${OPEN}\n`)]) { saved(); expect(send()).toContain(NEVER); expect(run()()).toContain(NEVER); }
});

it("a sentence that does not concern the guard is let go by its id alone, for later checks too; one not named still holds, and so does one said later", () => {
  const say = chat(); say("帮我做一张圣诞海报。"); say(NEVER);
  const send = run(), [poster, never] = rows();
  expect(send()).toMatch(/圣诞海报。\n- .*以后都别改价/); expect(send()).toContain(apart());
  appendFileSync(apart(), `${poster!.id}\n`);
  expect(send()).toContain(NEVER); expect(send()).not.toContain("圣诞海报");
  appendFileSync(apart(), "2\nall\n*\n"); expect(send()).toContain(NEVER);
  appendFileSync(apart(), `${never!.id}\n`);
  expect(send()).toBeUndefined(); expect(run()()).toBeUndefined();
  chat()("最低价改成 26 美元。");
  expect(run()()).toContain("26 美元"); expect(run()()).not.toContain(NEVER);
});

it("a record that is missing, empty, not begun or has a row not understood refuses, and naming ids or saving the 指令 clears none of it", () => {
  chat()("你好"); const [hello] = rows(), whole = readFileSync(said(), "utf8"), begun = `${whole.split("\n")[0]}\n`;
  writeFileSync(apart(), `${hello!.id}\n`); expect(run()()).toBeUndefined();
  for (const [what, raw] of [["missing", undefined], ["empty", ""], ["not begun", whole.slice(begun.length)], ["an empty row", `${whole}{}\n`], ["a null", `${whole}null\n`], ["cut off", `${whole}{"id":"a","at":"b","te`], ["the 指令 not known", `${whole}${JSON.stringify({ id: "a", at: "b", text: NEVER, rules: null })}\n`], ["an empty hash", `${whole}${JSON.stringify({ id: "0a1b2c3d", at: "2026-12-28T08:00:00.000Z", text: NEVER, rules: "" })}\n`], ["an odd hash", `${whole}${JSON.stringify({ id: "0a1b2c3d", at: "2026-12-28T08:00:00.000Z", text: NEVER, rules: "abc" })}\n`], ["a hash in a list, which is no text", whole.replace(/"rules":"([0-9a-f]{64})"/, '"rules":["$1"]')], ["an id in a list", whole.replace(/"id":"([0-9a-f]{8})"/, '"id":["$1"]')], ["a number for the text", whole.replace('"text":"你好"', '"text":3')], ["no id", `${whole}${JSON.stringify({ at: "2026-12-28T08:00:00.000Z", text: NEVER, rules: "0".repeat(64) })}\n`], ["no time", `${whole}${JSON.stringify({ id: "0a1b2c3d", at: "", text: NEVER, rules: "0".repeat(64) })}\n`], ["an old mark", `${whole}{"read":true}\n`]] as const) {
    if (raw === undefined) rmSync(said()); else writeFileSync(said(), raw);
    const send = run();
    expect(send(), what).toContain(UNREAD);
    appendFileSync(apart(), "a\n0a1b2c3d\n"); save("新的指令"); expect(send(), what).toContain(UNREAD);
    save(OPEN);
  }
});

it("a session that begins writes the first row once and leaves a record that stands; a sentence with no record before it is not taken for a whole one", () => {
  chat()(NEVER); chat();
  expect(rows().map(({ text }) => text)).toEqual([NEVER]);
  const say = chat(); rmSync(said()); say("你好");
  expect(run()()).toContain(UNREAD);
});

it("files that may not be read refuse", () => {
  if (process.getuid?.() === 0) return;
  chat()("你好"); writeFileSync(apart(), `${rows()[0]!.id}\n`);
  for (const file of [said(), apart(), rules()]) { expect(run()()).toBeUndefined(); chmodSync(file, 0); expect(run()(), file).toContain(UNREAD); chmodSync(file, 0o600); }
  chmodSync(rules(), 0); chat()(NEVER); chmodSync(rules(), 0o600);
  expect(run()()).toContain(UNREAD);
});

it("no 指令 refuse", () => { chat(); rmSync(rules()); expect(run()()).toContain(UNREAD); });

it("each person's words hold their own guard, not a colleague's on the same store", () => {
  as("p2"); save(OPEN, { person: "p2" }); chat();
  as("p1"); chat()(NEVER);
  expect(run()()).toContain(NEVER);
  as("p2"); expect(run()()).toBeUndefined();
  chat()("最低价改成 26 美元。");
  expect(run()()).toContain("26 美元"); expect(run()()).not.toContain(NEVER);
});

it("where it is not known whose board it is, the change is refused, and a sentence said then holds afterwards too", () => {
  mkdirSync(at("p2")); as("p1"); chat();
  as(undefined); expect(run()()).toContain(UNREAD);
  as("p1"); expect(run()()).toBeUndefined();
  as(undefined); chat()(NEVER);
  as("p1"); expect(run()()).toContain(UNREAD);
  expect(existsSync(said("p2"))).toBe(false);
  // The mark holds none of the words, and the record of a session with a board goes on beside it.
  expect(readFileSync(join(tree, ".guard-said-lost"), "utf8")).toBe("");
  chat()("你好"); expect(rows().map(({ text }) => text)).toEqual(["你好"]);
});

it("a sentence that could not be written down holds, also beside a record that is whole", () => {
  const say = chat(); say("你好"); writeFileSync(apart(), `${rows()[0]!.id}\n`); expect(run()()).toBeUndefined();
  const whole = readFileSync(said(), "utf8");
  // No file can be written there: a folder stands in its place.
  rmSync(said()); mkdirSync(said()); chat()(NEVER); rmSync(said(), { recursive: true }); writeFileSync(said(), whole);
  expect(run()()).toContain(UNREAD); expect(run()()).toContain(".guard-said-lost");
});

it("what a program sends is not the seller's; what they type and what the page sends is", () => {
  const say = chat(); say("Check the shop", "extension"); say("  ");
  expect(run()()).toBeUndefined();
  chat()(NEVER, "interactive");
  expect(run()()).toContain(NEVER);
});

it("another helper, named as one, is let alone; a run that does not say whose it is counts as the guard's", () => {
  chat()(NEVER);
  expect(run({ agent: "writer" })()).toBeUndefined();
  for (const job of [null, {}, { agent: 3 }]) expect(run(job)()).toContain(NEVER);
});

it("after weeks of chat the refusal holds the newest and names the file and how many there are", () => {
  const say = chat(); for (let n = 0; n < 60; n += 1) say(`${n} ${"字".repeat(500)}`); say(NEVER);
  const refusal = run()()!;
  expect(refusal.length).toBeLessThan(21_500); expect(refusal).toContain(NEVER); expect(refusal).toContain(said()); expect(refusal).toContain("61 in all");
});

const LISTING = "/listings/2021-08-01/items/ME/MUG";
it.each([
  PATCH, `cd x && cx raw amazon-sp-api --method=put --path ${LISTING}`, `for s in A B; do cx raw amazon-sp-api --path /listings/2021-08-01/items/ME/$s --method PATCH; done`, "cx  raw amazon-sp-api --method POST --path /feeds/2021-06-30/feeds",
  // As the shell reads it: quotes, a line that goes on, a backslash.
  `"cx" 'raw' amazon-sp-api "--method" "PATCH" --path "${LISTING}"`, `c"x" r'a'w amazon-sp-api --method 'PA'TCH --path '/list'ings/2021-08-01/items/ME/MUG`, `cx \\\n  raw amazon-sp-api \\\n  --method \\\n PATCH \\\n  --path ${LISTING}`, `c\\x raw amazon-sp-api --method PATCH --path ${LISTING}`, `/usr/local/bin/cx raw amazon-sp-api --method DELETE --path ${LISTING}`,
  // Not to be told for certain.
  `cx raw amazon-sp-api --method $M --path ${LISTING}`, "cx raw amazon-sp-api --method PATCH --path $P", 'cx raw amazon-sp-api --method "${M}" --path "$(cat path)"', 'cx raw amazon-sp-api "$@"', "cx raw amazon-sp-api $OPTS", `C=cx; $C raw amazon-sp-api --method PATCH --path ${LISTING}`, `cx raw amazon-sp-api --method PATCH --path /batches/../${LISTING}`, "cx raw amazon-sp-api --method PATCH --path /%6cistings/x", "cx raw amazon-sp-api --method PATCH",
  // One question and one change in a command; a change that shows in a line of Python.
  `cx raw amazon-sp-api --method GET --path ${LISTING}; cx raw amazon-sp-api --method PATCH --path ${LISTING}`, `python3 -c "import subprocess; subprocess.run(['cx','raw','amazon-sp-api','--method','PATCH','--path','${LISTING}'])"`,
])("a change of a listing, or what may be one: %s", (command) => { expect(changes(command)).toBe(true); });

it.each([
  `cx raw amazon-sp-api --method GET --path ${LISTING}`, "for a in A B; do cx raw amazon-sp-api --method GET --path /products/pricing/v0/items/$a/offers --query MarketplaceId=$M; done", 'cx raw amazon-sp-api --method GET --path "$P"', "cx raw amazon-sp-api --method GET --path /feeds/2021-06-30/feeds/1",
  "cx raw amazon-sp-api --method POST --path /batches/products/pricing/2022-05-01/offer/featuredOfferExpectedPrice --body b.json", 'cx raw amazon-sp-api --method POST --path "/products/fees/v0/items/$ASIN/feesEstimate" --body b.json', "cx raw amazon-sp-api --method POST --path /reports/2021-06-30/reports",
  `cx raw amazon-sp-api --method POST --path /batches/products/pricing/v0/itemOffers; cx raw amazon-sp-api --method GET --path ${LISTING}`, "cx raw --help 2>&1 | head -30; echo $X", "cat listings/B0/featured-offer.md # PATCH", "bash change.sh", "ls",
])("a question, or nothing of Amazon's: %s", (command) => { expect(changes(command)).toBe(false); chat()(NEVER); expect(run()(command)).toBeUndefined(); });
