import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { afterAll, expect, it } from "vitest";
import { scratch } from "./pi.js";

// The Buy Box helper on the box's pi, its scheduler and pi-subagents, with the packages a seller's install brings: cx's own pi in RPC
// mode as the box starts it, and a scripted model on loopback in place of the vendor. A guard is a scheduled task whose prompt names the
// helper; cx-schedule hands its run to cx-subagents, which starts the helper.
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const MODULES = join(ROOT, "node_modules");
const PI = join(MODULES, "@earendil-works/pi-coding-agent/dist/cli.js");
const PACKAGES = [join(MODULES, "@amaster.ai/pi-task-scheduler"), join(MODULES, "pi-subagents"), join(MODULES, "@comchatx/cx-subagents"), join(MODULES, "@comchatx/cx-schedule"), join(MODULES, "@comchatx/cx-board-tasks"), ROOT];
const BOX_CONFIG = { asyncByDefault: true, toolActivation: "eager", maxActiveAsyncRunsPerSession: 2, enableSlashCommands: false };
const HELPER = "Guard the seller's Buy Box in the scope your task names.";
const [A, B, C] = ["B000000001", "B000000002", "B000000003"] as const;
const GUARD_A = `Buy Box guard for ${A}`, GUARD_B = `Weekly Buy Box guard for ${B}`, GUARD_C = `Buy Box guard for ${C}`;
const guard = (asin: string) => `helper: buy-box\nBuy Box check of ${asin}`;

type Part = { text?: string; functionCall?: { name: string; args: unknown }; functionResponse?: { name: string; response: unknown } };
type Body = { contents?: { role: string; parts?: Part[] }[]; systemInstruction?: unknown };
type Asked = { role: "cx" | "helper"; last: string; at: number };

const words = (parts: Part[] | undefined): string => (parts ?? []).map((part) => part.text ?? (part.functionResponse ? `[${part.functionResponse.name}] ${JSON.stringify(part.functionResponse.response)}` : "")).join("\n");
const call = (name: string, args: unknown) => ({ parts: [{ functionCall: { name, args } }] });
const say = (text: string) => ({ parts: [{ text }] });
const made = (body: Body): string[] => (body.contents ?? []).filter((one) => one.role === "model").flatMap((one) => one.parts ?? []).flatMap((part) => (part.functionCall ? [part.functionCall.name] : []));

const asked: Asked[] = [];
/** What the helper was told, its system prompt as the vendor got it. */
const told: string[] = [];
const reads: { task: string; asin: string }[] = [];

function cx(body: Body, last: string) {
  if (last.startsWith("LIST")) return call("subagent", { action: "list" });
  if (last.startsWith("GUARD A")) return call("scheduler_create", { name: GUARD_A, type: "interval", schedule: "1m", prompt: guard(A) });
  if (last.startsWith("GUARD B")) return call("scheduler_create", { name: GUARD_B, type: "cron", schedule: "0 9 * * 1", prompt: guard(B) });
  // A guard as an earlier version made it: a task whose prompt is a turn of cx's.
  if (last.startsWith("OLD C")) return call("scheduler_create", { name: GUARD_C, type: "cron", schedule: "0 9 * * *", prompt: `Check the Buy Box of ${C} as its featured-offer.md says.` });
  if (last.startsWith("MOVE C")) return call("scheduler_update", { taskId: last.split(" ")[2], prompt: guard(C) });
  const ask = /"requestId"\s*:\s*"([^"]+)"|replyTo[^A-Za-z0-9_-]+([A-Za-z0-9_-]{6,})|request[ _]id[^A-Za-z0-9_-]+([A-Za-z0-9_-]{6,})/i.exec(last);
  if (ask !== null && /supervisor|need_decision/i.test(last) && !made(body).includes("subagent_supervisor")) {
    return call("subagent_supervisor", { action: "reply", replyTo: ask[1] ?? ask[2] ?? ask[3], message: "Leave the price; the seller answers on the card." });
  }
  return say("Noted.");
}

// The scripted helper reads each listing its task names, and asks cx on a check of B.
function helper(body: Body) {
  const task = words((body.contents ?? []).find((one) => one.role === "user")?.parts);
  const scope: string[] = task.match(/B0[0-9A-Z]{8}/g) ?? [];
  const steps = made(body);
  const read = steps.filter((step) => step === "read").length;
  if (read < scope.length) {
    reads.push({ task, asin: scope[read]! });
    return call("read", { path: `listings/${scope[read]}/featured-offer.md` });
  }
  if (scope.includes(B) && !steps.includes("contact_supervisor")) return call("contact_supervisor", { reason: "need_decision", message: `Another seller holds ${B}'s Buy Box; the seller's words do not say whether to match their price.` });
  return say(scope.includes(B) ? "Left the price, as cx answered." : "Nothing to report.");
}

function model(): Promise<{ server: Server; url: string }> {
  const server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}") as Body;
      const role = JSON.stringify(body.systemInstruction ?? "").includes(HELPER) ? "helper" : "cx";
      const last = words([...(body.contents ?? [])].reverse().find((one) => one.role === "user")?.parts);
      asked.push({ role, last, at: Date.now() });
      if (role === "helper") told.push(JSON.stringify(body.systemInstruction ?? ""));
      const answer = role === "cx" ? cx(body, last) : helper(body);
      const event = (value: unknown) => `data: ${JSON.stringify(value)}\n\n`;
      response.writeHead(200, { "content-type": "text/event-stream" });
      for (const part of answer.parts) response.write(event({ candidates: [{ content: { role: "model", parts: [part] } }] }));
      response.end(event({ candidates: [{ content: { role: "model", parts: [] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 } }));
    });
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done({ server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1beta` })));
}

let pi: ChildProcess | undefined;
let server: Server | undefined;
afterAll(async () => {
  if (pi?.pid !== undefined && pi.exitCode === null) {
    const gone = new Promise((done) => pi!.once("exit", done));
    process.kill(-pi.pid, "SIGTERM");
    await gone;
  }
  server?.closeAllConnections();
  server?.close();
});

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
let explain = (): string => "";
async function until<T>(read: () => T | undefined, ms: number, what: string): Promise<T> {
  for (const end = Date.now() + ms; Date.now() < end; await pause(250)) {
    const value = read();
    if (value !== undefined) return value;
  }
  throw new Error(`${what}: not seen in ${ms} ms\n${explain()}`);
}
const tail = (file: string, lines = 20): string => (existsSync(file) ? readFileSync(file, "utf8").trimEnd().split("\n").slice(-lines).join("\n") : "(none)");

it("a guard is a scheduled task naming buy-box: its time starts the helper with no turn of cx's, which checks its own listing and wakes cx once at its end; an ask gets cx's answer; an older guard moves by changing its task", async () => {
  const home = scratch();
  const agent = join(home, "agent"), tenant = join(home, "tenant"), sessions = join(tenant, ".pi", "sessions"), board = join(tenant, "board", "p1"), runs = join(home, "data", "pi-subagents"), data = join(tenant, ".pi", "pi-scheduler");
  for (const directory of [join(agent, "extensions", "subagent"), sessions, ...[A, B, C].map((asin) => join(tenant, "listings", asin)), board, join(home, "tmp")]) mkdirSync(directory, { recursive: true });
  for (const asin of [A, B, C]) writeFileSync(join(tenant, "listings", asin, "featured-offer.md"), "Keep the Buy Box. The price may go down to 19.99 and no lower.\n");
  const started = await model();
  server = started.server;
  writeFileSync(join(agent, "settings.json"), JSON.stringify({ defaultProvider: "google", defaultModel: "gemini-3.6-flash", transport: "sse", quietStartup: true, defaultProjectTrust: "always", retry: { enabled: false }, packages: PACKAGES, "pi-scheduler": { dataDir: data } }));
  writeFileSync(join(agent, "models.json"), JSON.stringify({ providers: { google: { baseUrl: started.url, apiKey: "placeholder" } } }));
  writeFileSync(join(agent, "extensions", "subagent", "config.json"), JSON.stringify(BOX_CONFIG));
  const facts = `The person in this session has saved no name to be called by: address them without one, never by an id. Their board directory is ${board}/.`;
  const env = { PI_OFFLINE: "1", PI_SKIP_VERSION_CHECK: "1", PI_TELEMETRY: "0", PI_CODING_AGENT_DIR: agent, HOME: agent, PATH: process.env["PATH"] ?? "", TMPDIR: join(home, "tmp"), CX_PERSON_FACTS: facts, PI_SUBAGENTS_TEMP_ROOT: runs };
  pi = spawn(process.execPath, [PI, "--mode", "rpc", "--session-dir", sessions], { cwd: tenant, env, stdio: ["pipe", "pipe", "pipe"], detached: true });
  let piErr = "";
  pi.stderr!.on("data", (chunk: Buffer) => { piErr += chunk.toString(); });
  const frames: { at: number; type: string; text: string }[] = [];
  createInterface({ input: pi.stdout! }).on("line", (line) => {
    try { frames.push({ at: Date.now(), type: (JSON.parse(line) as { type: string }).type, text: line }); } catch { /* a line pi writes that is not a frame */ }
  });
  let sent = 0;
  const send = (command: object) => pi!.stdin!.write(`${JSON.stringify({ id: `c${sent++}`, ...command })}\n`);
  const turns = (since: number) => frames.filter((frame) => frame.at >= since && frame.type === "agent_end").length;
  const turn = async (message: string) => {
    const at = Date.now();
    send({ type: "prompt", message });
    await until(() => (turns(at) > 0 ? true : undefined), 60_000, message);
  };
  const cards = (tab: string) => (existsSync(join(board, tab)) ? readdirSync(join(board, tab)).filter((name) => name.endsWith(".md")).map((name) => readFileSync(join(board, tab, name), "utf8")) : []);
  type Status = { runId: string; mode: string; state: string; error?: unknown; exitCode?: unknown; steps?: { agent?: string; status?: string; error?: unknown; exitCode?: unknown }[] };
  const folders = () => (existsSync(join(runs, "async-subagent-runs")) ? readdirSync(join(runs, "async-subagent-runs")).filter((run) => !run.startsWith(".")).map((run) => join(runs, "async-subagent-runs", run)) : []);
  const statuses = () => folders().map((dir) => join(dir, "status.json")).filter(existsSync).map((file) => JSON.parse(readFileSync(file, "utf8")) as Status);
  const tasksFile = () => (existsSync(data) ? readdirSync(data).find((one) => /^tasks-[0-9a-f]{64}\.json$/.test(one)) : undefined);
  const tasks = () => { const file = tasksFile(); return file === undefined ? [] : JSON.parse(readFileSync(join(data, file), "utf8")) as { id: string; name?: string; prompt: string; lastStatus?: string; runHistory?: unknown[] }[]; };
  // What a failure says: each run's own record, the scheduler's file, and pi's stderr; nothing of the machine beyond these paths.
  explain = () => [
    ...folders().map((dir) => {
      const status = existsSync(join(dir, "status.json")) ? JSON.parse(readFileSync(join(dir, "status.json"), "utf8")) as Status : undefined;
      const steps = (status?.steps ?? []).map((step) => ({ agent: step.agent, status: step.status, error: step.error, exitCode: step.exitCode }));
      return `run ${status?.runId ?? dir} ${status?.mode} ${status?.state} error=${JSON.stringify(status?.error ?? null)} exitCode=${JSON.stringify(status?.exitCode ?? null)} steps=${JSON.stringify(steps)} events: ${tail(join(dir, "events.jsonl"), 6)}`;
    }),
    `tasks: ${JSON.stringify(tasks().map((one) => ({ id: one.id, name: one.name, lastStatus: one.lastStatus })))}`,
    `pi stderr: ${piErr.trimEnd().split("\n").slice(-20).join("\n")}`,
  ].join("\n");
  // Runs of the helper that ended well; one that failed is said at once.
  const done = (count: number) => {
    const failed = statuses().find((status) => /fail|error/i.test(status.state));
    if (failed !== undefined) throw new Error(`run ${failed.runId} ended ${failed.state}\n${explain()}`);
    return statuses().filter((status) => status.state === "complete").length === count ? true : undefined;
  };
  const idOf = (name: string) => tasks().find((one) => one.name === name)!.id;
  const firstHelper = (since: number) => asked.find((one) => one.role === "helper" && one.at > since)?.at;
  const cxBetween = (from: number, to: number) => asked.filter((one) => one.role === "cx" && one.at > from && one.at < to);
  const cxSince = (at: number) => asked.filter((one) => one.role === "cx" && one.at > at);
  const readsOf = (asin: string) => reads.filter((one) => one.task.includes(`of ${asin}`)).map((one) => one.asin);

  send({ type: "get_state" });
  await until(() => frames.find((frame) => frame.type === "response"), 60_000, "pi's start");

  await turn("LIST the helpers.");
  expect(asked.filter((one) => one.role === "cx").at(-1)!.last).toContain("buy-box");
  // The helper's own file stands where the skill tells cx to write the guard's Instructions; a rule cx writes under its head stays.
  const own = join(board, "helpers", "agent-buy-box.md");
  await until(() => (existsSync(own) ? true : undefined), 30_000, "the helper's own file");
  const head = readFileSync(own, "utf8");
  expect(head).toMatch(/^---\nkind: "agent"\nagent: "buy-box"\n/);
  const RULE = "Never go below 19.99.";
  writeFileSync(own, `${head}${RULE}\n`);

  // A: its own time, one minute after it is made, starts the helper; cx's only request is the one its end gives.
  await turn(`GUARD A: ${A}'s Buy Box every minute.`);
  await turn(`GUARD B: ${B}'s Buy Box every Monday at nine.`);
  expect(tasks().map((one) => [one.name, one.prompt])).toEqual([[GUARD_A, guard(A)], [GUARD_B, guard(B)]]);
  const timed = Date.now();
  await until(() => done(1), 120_000, "A's timed run");
  await until(() => (turns(timed) === 1 ? true : undefined), 30_000, "cx's turn at A's end");
  await pause(2_000);
  expect(cxBetween(timed, firstHelper(timed)!)).toEqual([]);
  expect(cxSince(timed)).toHaveLength(1);
  expect(cxSince(timed)[0]!.last).toContain("Nothing to report.");
  expect(readsOf(A)).toEqual([A]);
  expect(readFileSync(own, "utf8")).toBe(`${head}${RULE}\n`);
  expect(told.at(-1)).toContain("helpers/agent-buy-box.md");
  expect(cards("background-tasks").concat(cards("后台任务")).find((card) => card.includes(GUARD_A))).toContain('runner: "buy-box"');
  expect(cards("helpers").concat(cards("帮手")).some((card) => card.includes(`Buy Box check of ${A}`))).toBe(true);

  // B, by ▶: the helper asks, cx answers, and the helper's end gives cx one more turn.
  const pressed = Date.now();
  // ▶ calls the scheduler's own command, which starts no turn of cx's.
  send({ type: "prompt", message: `/cron run ${idOf(GUARD_B)}` });
  await until(() => done(2), 90_000, "B's run, which asks");
  await pause(3_000);
  expect(cxBetween(pressed, firstHelper(pressed)!)).toEqual([]);
  expect(cxSince(pressed).some((one) => /need_decision|supervisor/i.test(one.last))).toBe(true);
  expect(readsOf(B)).toEqual([B]);

  // C: a guard an earlier version made is a turn of cx's; changing its task moves it to the helper, the same task, its id kept.
  await turn(`OLD C: ${C}'s Buy Box every day at nine.`);
  const id = idOf(GUARD_C);
  await turn(`MOVE C ${id}`);
  expect(tasks().find((one) => one.id === id)!.prompt).toBe(guard(C));
  const moved = Date.now();
  send({ type: "prompt", message: `/cron run ${id}` });
  await until(() => done(3), 90_000, "C's run in the helper");
  await pause(2_000);
  expect(cxBetween(moved, firstHelper(moved)!)).toEqual([]);
  expect(readsOf(C)).toEqual([C]);
  expect(readsOf(A).every((asin) => asin === A)).toBe(true);
}, 360_000);
