import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import extension, { changes } from "../extensions/hold-price.js";

let tree: string, board: string, rules: string, said: string, saves = 0;
const PATCH = "cx raw amazon-sp-api --method PATCH --path /listings/2021-08-01/items/ME/MUG --body p.json";
/** Saves the 指令, at a time of its own: two saves within a tick of the disk's clock would look like one. */
const save = (words?: string, face = 0): void => {
  if (words !== undefined) writeFileSync(rules, `---\nkind: "agent"\nface: ${face}\n---\n${words}\n`);
  saves += 1; utimesSync(rules, 1_000 + saves, 1_000 + saves);
};
beforeEach(() => {
  tree = mkdtempSync(join(tmpdir(), "hold-price-")); board = join(tree, "board", "p1"); rules = join(board, "helpers", "agent-buy-box.md"); said = join(board, "buy-box", ".said.jsonl");
  mkdirSync(join(board, "helpers"), { recursive: true }); mkdirSync(join(tree, "run"));
  vi.stubEnv("CX_PERSON_FACTS", ""); save("能跟价的就跟，最低 24 美元。");
});
afterEach(() => { vi.unstubAllEnvs(); rmSync(tree, { recursive: true, force: true }); });

type Handler = (event: object, ctx: { cwd: string }) => { block?: boolean; reason?: string } | undefined;
function open(): Record<string, Handler> {
  const on: Record<string, Handler> = {};
  extension({ on: (name: string, handler: Handler) => { on[name] = handler; } } as unknown as ExtensionAPI);
  return on;
}
/** cx's chat, whose program hears what is said in it. */
const chat = (): ((text: string, source?: string) => void) => { vi.stubEnv("PI_SUBAGENT_CHILD", ""); const on = open(); return (text, source = "rpc") => void on["input"]!({ type: "input", text, source }, { cwd: tree }); };
/** A run of a helper: what its program says of a command, none where it lets it through. */
function run(agent: string | null = "buy-box"): (command?: string) => string | undefined {
  vi.stubEnv("PI_SUBAGENT_CHILD", "1"); vi.stubEnv("CX_HELPER_RUN", join(tree, "run"));
  if (agent === null) rmSync(join(tree, "run", "job.json"), { force: true }); else writeFileSync(join(tree, "run", "job.json"), JSON.stringify({ agent }));
  const on = open();
  return (command = PATCH) => { const answer = on["tool_call"]?.({ toolName: "bash", input: { command } }, { cwd: tree }); expect(answer === undefined || answer.block).toBe(true); return answer?.reason; };
}
const NEVER = "以后都别改价，只告诉我。";

it("a change is refused with the seller's own sentences while the 指令 stand as they were, and goes through once they are written", () => {
  chat()(NEVER);
  const send = run();
  expect(send()).toContain(`: ${NEVER}\n`); expect(send()).toContain(rules);
  save("只告诉我，不改价。");
  expect(send()).toBeUndefined();
  expect(run()()).toBeUndefined();
});

it("nothing said, or nothing since the 指令 were written, holds nothing", () => {
  expect(run()()).toBeUndefined();
  const say = chat();
  say("守住我的 Buy Box，最低 24 美元"); save("最低 24 美元。");
  expect(run()()).toBeUndefined();
  say(NEVER);
  expect(run()()).toContain(NEVER);
});

it("cx Helpers writing the file's head is no writing of the 指令, before the check and in it alike", () => {
  chat()(NEVER); save("能跟价的就跟，最低 24 美元。", 5);
  expect(run()()).toContain(NEVER);
});

it("sentences that have nothing to do with the guard are settled by saving the 指令 as they stand, for later checks too; the same change sent again alone is not enough", () => {
  const say = chat(); say("帮我做一张圣诞海报。"); say("这个先别动。");
  const send = run();
  expect(send()).toMatch(/圣诞海报。\n- .*这个先别动。/); expect(send()).toBeDefined();
  save();
  expect(send()).toBeUndefined(); expect(send()).toBeUndefined(); expect(run()()).toBeUndefined();
  chat()(NEVER);
  const next = run()();
  expect(next).toContain(NEVER); expect(next).not.toContain("圣诞海报");
});

it("a sentence that comes between the refusal and the saving is shown before anything goes through", () => {
  chat()("帮我做一张圣诞海报。");
  const send = run();
  expect(send()).toBeDefined();
  chat()(NEVER); save();
  expect(send()).toContain(NEVER);
  save();
  expect(send()).toBeUndefined();
});

it("a saving before the refusal settles nothing that was not shown", () => {
  chat()(NEVER); save();
  expect(run()()).toContain(NEVER);
});

it("what a program sends is not the seller's; what they type and what the page sends is", () => {
  const say = chat(); say("Check the shop", "extension"); say("  ");
  expect(run()()).toBeUndefined();
  chat()(NEVER, "interactive");
  expect(run()()).toContain(NEVER);
});

it("where it cannot tell, the change is refused: no 指令, a record it cannot read, a line cut off, no board", () => {
  chat()(NEVER); save("新的指令"); expect(run()()).toBeUndefined();
  appendFileSync(said, '{"at":"2026-12-28T08:00:00Z","text":"别再');
  expect(run()()).toContain('"别再');
  chmodSync(said, 0o000);
  if (process.getuid?.() !== 0) expect(run()()).toContain("cannot be read");
  chmodSync(said, 0o600); rmSync(rules);
  expect(run()()).toContain("cannot be read");
  rmSync(board, { recursive: true });
  expect(run()()).toContain("cannot be read");
});

it("a sentence said while the 指令 could not be read holds until it was shown", () => {
  rmSync(rules); chat()(NEVER); save("能跟价的就跟。");
  const send = run();
  expect(send()).toContain(NEVER); save(); expect(send()).toBeUndefined();
});

it("another helper is let alone; a run that does not say whose it is counts as the guard's", () => {
  chat()(NEVER);
  expect(run("writer")()).toBeUndefined();
  expect(run(null)()).toContain(NEVER);
});

it("after weeks of chat the refusal holds the newest and names the file for the rest", () => {
  const say = chat(); for (let n = 0; n < 60; n += 1) say(`${n} ${"字".repeat(500)}`); say(NEVER);
  const refusal = run()()!;
  expect(refusal.length).toBeLessThan(21_500); expect(refusal).toContain(NEVER); expect(refusal).toContain(said); expect(refusal).toContain("its last 61 lines");
  expect(readFileSync(said, "utf8").trim().split("\n")).toHaveLength(61);
});

it("a change of a listing is known by its command; a question is let through", () => {
  for (const one of [PATCH, "cd x && cx raw amazon-sp-api --method=put --path /listings/2021-08-01/items/ME/MUG", "for s in A B; do cx raw amazon-sp-api --path /listings/2021-08-01/items/ME/$s --method PATCH; done", "cx  raw amazon-sp-api --method POST --path /feeds/2021-06-30/feeds"]) expect(changes(one), one).toBe(true);
  for (const one of ["cx raw amazon-sp-api --path /listings/2021-08-01/items/ME/MUG", "cx raw amazon-sp-api --method POST --path /batches/products/pricing/2022-05-01/offer/featuredOfferExpectedPrice", "cx raw amazon-sp-api --method POST --path /reports/2021-06-30/reports", "cx raw amazon-sp-api --path /feeds/2021-06-30/feeds/1", "cat listings/B0/featured-offer.md # PATCH", "bash change.sh"]) expect(changes(one), one).toBe(false);
  chat()(NEVER);
  expect(run()("ls")).toBeUndefined();
});
