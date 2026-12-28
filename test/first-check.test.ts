import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import extension from "../extensions/first-check.js";
import { scratch } from "./pi.js";

type Made = { id?: unknown; name?: string; type?: string; enabled?: boolean };
let tree = "", asked: unknown[] = [];
let on: Record<string, (event: object, ctx: object) => void> = {}, bus: Record<string, (data: unknown) => void> = {};
const load = (): void => {
  on = {}; bus = {}; asked = [];
  extension({ on: (name: string, does: never) => { on[name] = does; }, events: { on: (name: string, does: never) => { bus[name] = does; }, emit: (name: string, data: unknown) => { asked.push([name, data]); } } } as unknown as ExtensionAPI);
};
const PROMPT = "helper: buy-box\n\nBuy Box check of B000000001.\nTwo lines.";
const tool = (toolName: string, input: object, task?: Made): void => on["tool_result"]!({ toolName, input, details: task === undefined ? undefined : { task } }, {});
const make = (task: Made = {}, prompt = PROMPT): void => tool("scheduler_create", { prompt }, { id: "t1", name: "Buy Box guard", type: "cron", enabled: true, ...task });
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

it("a task that is another's, paused, for once, or not made, and new hours for one that stands, ask for none", () => {
  for (const prompt of ["Check the Buy Box.", "helper: writer\nx", "helper: buy-box", "Say helper: buy-box\nx"]) make({}, prompt);
  make({ enabled: false }); make({ type: "once" });
  tool("scheduler_create", { prompt: PROMPT });
  tool("scheduler_update", { taskId: "t1", prompt: PROMPT, schedule: "0 9 * * *" }, { id: "t1", type: "cron", enabled: true });
  rest();
  expect(asked).toEqual([]);
});

it("a board that is not known, and a helper's own process, ask for none", () => {
  mkdirSync(join(tree, "board", "p2"));
  make(); rest();
  expect(asked).toEqual([]);
  vi.stubEnv("PI_SUBAGENT_CHILD", "1"); load();
  expect([on, bus]).toEqual([{}, {}]);
});
