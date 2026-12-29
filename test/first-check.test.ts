import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import extension from "../extensions/first-check.js";
import { scratch } from "./pi.js";

let tree = "", asked: unknown[] = [];
let on: Record<string, (event: object, ctx: object) => void> = {}, bus: Record<string, (data: unknown) => void> = {};
const load = (): void => {
  on = {}; bus = {}; asked = [];
  extension({ on: (name: string, does: never) => { on[name] = does; }, events: { on: (name: string, does: never) => { bus[name] = does; }, emit: (name: string, data: unknown) => { asked.push([name, data]); } } } as unknown as ExtensionAPI);
};
const PROMPT = "helper: buy-box\n\nBuy Box check of B000000001.\nTwo lines.";
/** A tool's end as pi says it, with the scheduler's own answers: a task made or changed, a deletion, or none where it was refused. */
const tool = (toolName: string, input: object, details?: object): void => on["tool_result"]!({ toolName, input, details }, {});
const make = (more: object = {}, id = "t1"): void => tool("scheduler_create", { name: "Buy Box guard", type: "cron", schedule: "0 * * * *", prompt: PROMPT, ...more }, { task: { id, enabled: true, type: "cron", prompt: PROMPT, ...more }, truncated: false });
const change = (more: object, id = "t1"): void => tool("scheduler_update", { taskId: id, ...more }, { task: { id, enabled: true, type: "cron", prompt: PROMPT, ...more }, truncated: false });
const rest = (): void => on["agent_settled"]!({}, { cwd: tree });
const due = (key: string): void => bus["cx-schedule:due:v1"]!({ version: 1, key, prompt: PROMPT });
const JOB = ["cx-subagents:run:v1", { version: 1, agent: "buy-box", key: "t1", name: "Buy Box guard", task: "Buy Box check of B000000001.\nTwo lines." }];

beforeEach(() => { tree = scratch(); mkdirSync(join(tree, "board", "p1"), { recursive: true }); vi.stubEnv("CX_PERSON_FACTS", ""); vi.stubEnv("PI_SUBAGENT_CHILD", ""); load(); });
afterEach(() => { vi.unstubAllEnvs(); });

it("a guard just made is checked once, as cx comes to rest and not before, under its task's id and name", () => {
  make();
  expect(asked).toEqual([]);
  rest();
  expect(asked).toEqual([JOB]);
  rest();
  expect(asked).toHaveLength(1);
});

it("where its check was started by then, by its task or by cx itself, none is asked for", () => {
  make(); due("t1"); rest();
  make(); tool("helper_start", { agent: "buy-box", task: "x" }); rest();
  expect(asked).toEqual([]);
  make(); due("another"); tool("helper_start", { agent: "writer", task: "x" }); rest();
  expect(asked).toEqual([JOB]);
});

it("a board with a check on record gets none, whatever its day; the shares and what the seller said are no check", () => {
  const dir = join(tree, "board", "p1", "buy-box");
  mkdirSync(join(dir, "shares"), { recursive: true });
  for (const file of [".said.jsonl", "shares/2026-12.jsonl"]) writeFileSync(join(dir, file), "{}\n");
  make(); rest();
  expect(asked).toEqual([JOB]);
  writeFileSync(join(dir, "2026-01-02.jsonl"), "{}\n");
  make(); rest();
  expect(asked).toHaveLength(1);
});

it("a task that is another's, paused, for once, or not made, and a change to one that stands, ask for none", () => {
  for (const prompt of ["Check the Buy Box.", "helper: writer\nx", "helper: buy-box", "Say helper: buy-box\nx"]) make({ prompt });
  make({ enabled: false }, "t2"); make({ type: "once" }, "t3");
  tool("scheduler_create", { type: "cron", prompt: PROMPT }, { error: "no such time", truncated: false });
  change({ prompt: PROMPT, enabled: true, schedule: "0 9 * * *" }, "t4");
  rest();
  expect(asked).toEqual([]);
});

it("a task cx changes before it comes to rest is asked for as it stands then: switched off or deleted, none; in other words or under another name, those; switched on again, one", () => {
  make(); change({ enabled: false }); rest();
  make(); tool("scheduler_delete", { taskId: "t1" }, { taskId: "t1", deleted: true, truncated: false }); rest();
  expect(asked).toEqual([]);
  make(); change({ prompt: "helper: buy-box\nBuy Box check of B000000002." }); change({ name: "Another" }); rest();
  expect(asked).toEqual([[JOB[0], { ...(JOB[1] as object), name: "Another", task: "Buy Box check of B000000002." }]]);
  load(); make({ enabled: false }); change({ enabled: true }); rest();
  expect(asked).toEqual([JOB]);
  load(); make(); change({ prompt: "Check the Buy Box." }); rest();
  load(); make(); make({ prompt: "helper: buy-box\nx" }, "t2"); tool("scheduler_delete", { taskId: "t2" }, { taskId: "t2", deleted: true, truncated: false }); rest();
  expect(asked).toEqual([JOB]);
});

it("a task too long for the scheduler's answer, which then holds its id alone, is asked for in cx's own words", () => {
  tool("scheduler_create", { name: "Buy Box guard", type: "cron", schedule: "0 * * * *", prompt: PROMPT }, { task: { id: "t1", truncated: true }, truncated: true }); rest();
  expect(asked).toEqual([JOB]);
});

it("a board that is not known, and a helper's own process, ask for none", () => {
  mkdirSync(join(tree, "board", "p2"));
  make(); rest();
  expect(asked).toEqual([]);
  vi.stubEnv("PI_SUBAGENT_CHILD", "1"); load();
  expect([on, bus]).toEqual([{}, {}]);
});
