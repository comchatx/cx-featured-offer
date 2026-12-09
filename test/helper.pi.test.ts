import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { afterAll, expect, it } from "vitest";
import { scratch } from "./pi.js";

// The Buy Box helper on the box's pi and pi-subagents, with the packages a seller's install brings: cx's own pi in RPC mode as the box
// starts it, and a scripted model on loopback in place of the vendor. `CX_SUBAGENTS` names a cx-subagents checkout to load in place of
// the pinned one.
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const MODULES = join(ROOT, "node_modules");
const PI = join(MODULES, "@earendil-works/pi-coding-agent/dist/cli.js");
const PACKAGES = [join(MODULES, "pi-subagents"), process.env["CX_SUBAGENTS"] ?? join(MODULES, "@comchatx/cx-subagents"), join(MODULES, "@comchatx/cx-board-tasks"), ROOT];
const BOX_CONFIG = { asyncByDefault: true, toolActivation: "eager", maxActiveAsyncRunsPerSession: 2, enableSlashCommands: false };
const HELPER = "You are the seller's Buy Box helper";
const [A, B] = ["B000000001", "B000000002"] as const;
const GUARD_A = `Buy Box guard for ${A}`, GUARD_B = `Weekly Buy Box guard for ${B}`;
const script = (asin: string) => `\`\`\`js workflow\nreturn runs.run("main", { agent: "buy-box", task: "Buy Box check of ${asin}" });\n\`\`\``;

type Part = { text?: string; functionCall?: { name: string; args: unknown }; functionResponse?: { name: string; response: unknown } };
type Body = { contents?: { role: string; parts?: Part[] }[]; systemInstruction?: unknown };
type Asked = { role: "cx" | "helper"; last: string; at: number };

const words = (parts: Part[] | undefined): string => (parts ?? []).map((part) => part.text ?? (part.functionResponse ? `[${part.functionResponse.name}] ${JSON.stringify(part.functionResponse.response)}` : "")).join("\n");
const call = (name: string, args: unknown) => ({ parts: [{ functionCall: { name, args } }] });
const say = (text: string) => ({ parts: [{ text }] });
const made = (body: Body): string[] => (body.contents ?? []).filter((one) => one.role === "model").flatMap((one) => one.parts ?? []).flatMap((part) => (part.functionCall ? [part.functionCall.name] : []));

const asked: Asked[] = [];
let fireB = "";
const reads: { task: string; asin: string }[] = [];

function cx(body: Body, last: string) {
  if (last.startsWith("LIST")) return call("subagent", { action: "list" });
  if (last.startsWith("START")) return call("subagent", { agent: "buy-box", task: `Buy Box check of ${A}` });
  if (last.startsWith("GUARD A")) return { parts: [{ text: script(A) }, { functionCall: { name: "subagent", args: { action: "schedule.create", workflow: true, options: { name: GUARD_A, every: "1m", quiet: true, sessionOnly: true } } } }] };
  if (last.startsWith("GUARD B")) return { parts: [{ text: script(B) }, { functionCall: { name: "subagent", args: { action: "schedule.create", workflow: true, options: { name: GUARD_B, every: "week", at: "09:00", on: ["mon"], timezone: "UTC", quiet: true, sessionOnly: true } } } }] };
  if (last.startsWith("FIRE B")) return call("subagent", { action: "schedule.run", id: fireB, quiet: true });
  if (last.startsWith("DROP B")) return call("subagent", { action: "schedule.delete", id: fireB });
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

it("cx lists and starts buy-box; two guards at their own times each check their own listing; a quiet fire that finds nothing gives cx no turn and the Inbox no card, an ask one turn; each fire is one helper card, named by its schedule", async () => {
  const home = scratch();
  const agent = join(home, "agent"), tenant = join(home, "tenant"), sessions = join(tenant, ".pi", "sessions"), board = join(tenant, "board", "p1"), runs = join(home, "data", "pi-subagents");
  for (const directory of [join(agent, "extensions", "subagent"), sessions, join(tenant, "listings", A), join(tenant, "listings", B), board, join(home, "tmp")]) mkdirSync(directory, { recursive: true });
  for (const asin of [A, B]) writeFileSync(join(tenant, "listings", asin, "featured-offer.md"), "Keep the Buy Box. The price may go down to 19.99 and no lower.\n");
  const started = await model();
  server = started.server;
  writeFileSync(join(agent, "settings.json"), JSON.stringify({ defaultProvider: "google", defaultModel: "gemini-3.6-flash", transport: "sse", quietStartup: true, defaultProjectTrust: "always", retry: { enabled: false }, packages: PACKAGES }));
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
  type Status = { runId: string; mode: string; state: string; error?: unknown; exitCode?: unknown; scheduleOrigin?: unknown; parentWorkflowRunId?: string; steps?: { agent?: string; status?: string; error?: unknown; exitCode?: unknown }[] };
  const folders = () => (existsSync(join(runs, "async-subagent-runs")) ? readdirSync(join(runs, "async-subagent-runs")).filter((run) => !run.startsWith(".")).map((run) => join(runs, "async-subagent-runs", run)) : []);
  const statuses = () => folders().map((dir) => join(dir, "status.json")).filter(existsSync).map((file) => JSON.parse(readFileSync(file, "utf8")) as Status);
  const title = (card: string) => JSON.parse(/^title: (.*)$/m.exec(card)![1]!) as string;
  const state = (card: string) => JSON.parse(/^state: (.*)$/m.exec(card)?.[1] ?? '""') as string;
  const schedules = join(tenant, ".pi", "subagents", "schedules");
  // What a failure says: each run's own record, each schedule's history, the cards, and pi's stderr; nothing of the machine beyond these paths.
  explain = () => [
    ...folders().map((dir) => {
      const status = existsSync(join(dir, "status.json")) ? JSON.parse(readFileSync(join(dir, "status.json"), "utf8")) as Status : undefined;
      const steps = (status?.steps ?? []).map((step) => ({ agent: step.agent, status: step.status, error: step.error, exitCode: step.exitCode }));
      return `run ${status?.runId ?? dir} ${status?.mode} ${status?.state} error=${JSON.stringify(status?.error ?? null)} exitCode=${JSON.stringify(status?.exitCode ?? null)} origin=${JSON.stringify(status?.scheduleOrigin ?? null)} parent=${status?.parentWorkflowRunId ?? "-"} steps=${JSON.stringify(steps)}\n  runner.stderr: ${tail(join(dir, "runner.stderr.log"))}\n  output: ${tail(join(dir, "output-0.log"), 10)}`;
    }),
    ...(existsSync(schedules) ? readdirSync(schedules).map((id) => `schedule ${id} history: ${tail(join(schedules, id, "history.json"), 40)}`) : []),
    `cards on 帮手: ${JSON.stringify(cards("帮手").map((card) => [title(card), state(card)]))}`,
    `pi stderr: ${piErr.trimEnd().split("\n").slice(-20).join("\n")}`,
  ].join("\n");
  // A fire has ended when its workflow and every helper it started are no longer running; one that failed is said at once.
  const ended = (count: number) => {
    const failed = statuses().find((status) => /fail|error/i.test(status.state));
    if (failed !== undefined) throw new Error(`run ${failed.runId} ended ${failed.state}\n${explain()}`);
    const fired = statuses().filter((status) => status.scheduleOrigin !== undefined);
    const children = statuses().filter((status) => fired.some((one) => one.runId === status.parentWorkflowRunId));
    return fired.length === count && [...fired, ...children].every((status) => status.state === "complete") && children.length >= count && !cards("帮手").some((card) => ["working", "waiting"].includes(state(card))) ? true : undefined;
  };

  send({ type: "get_state" });
  await until(() => frames.find((frame) => frame.type === "response"), 60_000, "pi's start");

  const stored = () => readdirSync(schedules).map((id) => JSON.parse(readFileSync(join(schedules, id, "schedule.json"), "utf8")) as { id: string; name: string; target: { workflowScript: string }; trigger: unknown });
  const fromA = () => reads.filter((one) => one.task.includes(`of ${A}`));
  const cxSince = (at: number) => asked.filter((one) => one.role === "cx" && one.at > at);

  await turn("LIST the helpers.");
  expect(asked.filter((one) => one.role === "cx").at(-1)!.last).toContain("buy-box");
  const start = Date.now();
  await turn("START a Buy Box check now.");
  await until(() => (statuses().some((status) => status.state === "complete") && turns(start) === 2 && !cards("帮手").some((card) => state(card) === "working") ? true : undefined), 60_000, "the started helper's end, and cx's turn on it");

  await turn(`GUARD A: ${A}'s Buy Box every minute.`);
  await turn(`GUARD B: ${B}'s Buy Box every Monday at nine.`);
  const [a, b] = [GUARD_A, GUARD_B].map((name) => stored().find((one) => one.name === name)!);
  expect(a).toMatchObject({ quiet: true, sessionOnly: true, catchUp: "latest", trigger: { kind: "interval", every: "1m" } });
  expect(b).toMatchObject({ quiet: true, sessionOnly: true, trigger: { kind: "calendar", on: ["mon"] } });
  expect([a!.target.workflowScript, b!.target.workflowScript]).toEqual([script(A), script(B)].map((one) => one.split("\n")[1]));
  fireB = b!.id;
  await pause(1_000);
  const inbox = cards("待办").length;

  const quiet = Date.now();
  await until(() => ended(1), 90_000, "A's first fire");
  await pause(3_000);
  expect(fromA().map((one) => one.asin)).toEqual([A, A]);
  expect(cxSince(quiet)).toEqual([]);
  expect(turns(quiet)).toBe(0);
  expect(cards("待办")).toHaveLength(inbox);

  await turn("FIRE B now.");
  const ask = Date.now();
  await until(() => ended(2), 90_000, "B's fire, which asks");
  await pause(3_000);
  expect(turns(ask)).toBe(1);
  expect(cxSince(ask).some((one) => /need_decision|supervisor/i.test(one.last))).toBe(true);
  expect(reads.filter((one) => one.task.includes(`of ${B}`)).map((one) => one.asin)).toEqual([B]);

  await turn("DROP B.");
  expect(stored().map((one) => one.name)).toEqual([GUARD_A]);
  const after = Date.now();
  const before = cards("待办").length;
  await until(() => ended(3), 90_000, "A's fire after B is gone");
  await pause(3_000);
  expect(fromA().map((one) => one.asin)).toEqual([A, A, A]);
  expect(reads.filter((one) => one.task.includes(`of ${A}`)).every((one) => one.asin === A)).toBe(true);
  expect(cxSince(after)).toEqual([]);
  expect(cards("待办")).toHaveLength(before);

  expect(cards("帮手").map(title).sort(), explain()).toEqual([`Buy Box check of ${A}`, GUARD_A, GUARD_A, GUARD_B].sort());
}, 300_000);
