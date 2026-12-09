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
const GUARD = "Buy Box guard for B000000001";

type Part = { text?: string; functionCall?: { name: string; args: unknown }; functionResponse?: { name: string; response: unknown } };
type Body = { contents?: { role: string; parts?: Part[] }[]; systemInstruction?: unknown };
type Asked = { role: "cx" | "helper"; last: string; at: number };

const words = (parts: Part[] | undefined): string => (parts ?? []).map((part) => part.text ?? (part.functionResponse ? `[${part.functionResponse.name}] ${JSON.stringify(part.functionResponse.response)}` : "")).join("\n");
const call = (name: string, args: unknown) => ({ parts: [{ functionCall: { name, args } }] });
const say = (text: string) => ({ parts: [{ text }] });
const made = (body: Body): string[] => (body.contents ?? []).filter((one) => one.role === "model").flatMap((one) => one.parts ?? []).flatMap((part) => (part.functionCall ? [part.functionCall.name] : []));

const asked: Asked[] = [];
let helperAsks = false;
let scheduleId = "";

function cx(body: Body, last: string) {
  if (last.startsWith("LIST")) return call("subagent", { action: "list" });
  if (last.startsWith("START")) return call("subagent", { agent: "buy-box", task: "Buy Box check" });
  if (last.startsWith("GUARD")) return { parts: [
    { text: '```js workflow\nreturn runs.run("main", { agent: "buy-box", task: "Buy Box check" });\n```' },
    { functionCall: { name: "subagent", args: { action: "schedule.create", workflow: true, options: { name: GUARD, every: "1m", quiet: true, sessionOnly: true } } } },
  ] };
  if (last.startsWith("FIRE")) return call("subagent", { action: "schedule.run", id: scheduleId, quiet: true });
  const ask = /"requestId"\s*:\s*"([^"]+)"|replyTo[^A-Za-z0-9_-]+([A-Za-z0-9_-]{6,})|request[ _]id[^A-Za-z0-9_-]+([A-Za-z0-9_-]{6,})/i.exec(last);
  if (ask !== null && /supervisor|need_decision/i.test(last) && !made(body).includes("subagent_supervisor")) {
    return call("subagent_supervisor", { action: "reply", replyTo: ask[1] ?? ask[2] ?? ask[3], message: "Leave the price; the seller answers on the card." });
  }
  return say("Noted.");
}

function helper(body: Body) {
  const steps = made(body);
  if (steps.length === 0) return call("read", { path: "listings/B000000001/featured-offer.md" });
  if (helperAsks && !steps.includes("contact_supervisor")) return call("contact_supervisor", { reason: "need_decision", message: "Another seller holds B000000001's Buy Box; the seller's words do not say whether to match their price." });
  return say(helperAsks ? "Left the price, as cx answered." : "Nothing to report.");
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
async function until<T>(read: () => T | undefined, ms: number, what: string): Promise<T> {
  for (const end = Date.now() + ms; Date.now() < end; await pause(250)) {
    const value = read();
    if (value !== undefined) return value;
  }
  throw new Error(`${what}: not seen in ${ms} ms`);
}

it("cx lists and starts buy-box; a quiet fire that finds nothing gives cx no turn and the Inbox no card, an ask one turn; each fire is one helper card, named by its schedule", async () => {
  const home = scratch();
  const agent = join(home, "agent"), tenant = join(home, "tenant"), sessions = join(tenant, ".pi", "sessions"), board = join(tenant, "board", "p1"), runs = join(home, "data", "pi-subagents");
  for (const directory of [join(agent, "extensions", "subagent"), sessions, join(tenant, "listings", "B000000001"), board, join(home, "tmp")]) mkdirSync(directory, { recursive: true });
  writeFileSync(join(tenant, "listings", "B000000001", "featured-offer.md"), "Keep the Buy Box. The price may go down to 19.99 and no lower.\n");
  const started = await model();
  server = started.server;
  writeFileSync(join(agent, "settings.json"), JSON.stringify({ defaultProvider: "google", defaultModel: "gemini-3.6-flash", transport: "sse", quietStartup: true, defaultProjectTrust: "always", retry: { enabled: false }, packages: PACKAGES }));
  writeFileSync(join(agent, "models.json"), JSON.stringify({ providers: { google: { baseUrl: started.url, apiKey: "placeholder" } } }));
  writeFileSync(join(agent, "extensions", "subagent", "config.json"), JSON.stringify(BOX_CONFIG));
  const facts = `The person in this session has saved no name to be called by: address them without one, never by an id. Their board directory is ${board}/.`;
  const env = { PI_OFFLINE: "1", PI_SKIP_VERSION_CHECK: "1", PI_TELEMETRY: "0", PI_CODING_AGENT_DIR: agent, HOME: agent, PATH: process.env["PATH"] ?? "", TMPDIR: join(home, "tmp"), CX_PERSON_FACTS: facts, PI_SUBAGENTS_TEMP_ROOT: runs };
  pi = spawn(process.execPath, [PI, "--mode", "rpc", "--session-dir", sessions], { cwd: tenant, env, stdio: ["pipe", "pipe", "pipe"], detached: true });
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
  const fires = (state: string) => (existsSync(join(runs, "async-subagent-runs")) ? readdirSync(join(runs, "async-subagent-runs")) : [])
    .map((run) => join(runs, "async-subagent-runs", run, "status.json")).filter(existsSync)
    .map((file) => JSON.parse(readFileSync(file, "utf8")) as { state: string; scheduleOrigin?: unknown })
    .filter((status) => status.scheduleOrigin !== undefined && status.state === state).length;
  const title = (card: string) => JSON.parse(/^title: (.*)$/m.exec(card)![1]!) as string;
  const done = () => cards("帮手").filter((card) => /^state: "done"$/m.test(card)).length;

  send({ type: "get_state" });
  await until(() => frames.find((frame) => frame.type === "response"), 60_000, "pi's start");

  await turn("LIST the helpers.");
  expect(asked.filter((one) => one.role === "cx").at(-1)!.last).toContain("buy-box");
  const start = Date.now();
  await turn("START a Buy Box check now.");
  await until(() => (done() === 1 && turns(start) === 2 ? true : undefined), 60_000, "the started helper's end, and cx's turn on it");
  await pause(1_000);

  await turn("GUARD B000000001's Buy Box every minute.");
  const schedules = join(tenant, ".pi", "subagents", "schedules");
  scheduleId = readdirSync(schedules)[0]!;
  expect(JSON.parse(readFileSync(join(schedules, scheduleId, "schedule.json"), "utf8"))).toMatchObject({ name: GUARD, quiet: true, sessionOnly: true, catchUp: "latest" });
  await pause(1_000);
  const inbox = cards("待办").length;
  const quiet = Date.now();
  const fired = await until(() => (fires("complete") === 1 && done() === 2 ? true : undefined), 90_000, "the first quiet fire");
  expect(fired).toBe(true);
  await pause(3_000);
  expect(asked.filter((one) => one.role === "cx" && one.at > quiet)).toEqual([]);
  expect(turns(quiet)).toBe(0);
  expect(cards("待办")).toHaveLength(inbox);

  helperAsks = true;
  await turn("FIRE the guard now.");
  const ask = Date.now();
  await until(() => (fires("complete") === 2 && done() === 3 ? true : undefined), 90_000, "the fire that asks");
  await pause(3_000);
  expect(turns(ask)).toBe(1);
  expect(asked.filter((one) => one.role === "cx" && one.at > ask).some((one) => /need_decision|supervisor/i.test(one.last))).toBe(true);

  expect(cards("帮手").map(title).sort()).toEqual([GUARD, GUARD, "Buy Box check"].sort());
}, 300_000);
