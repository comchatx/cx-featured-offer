import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { HELPER_NAME } from "./helper-name.js";
import { boardOf } from "./past-days.js";

/** cx Helpers' own event for another package's job, and cx-schedule's word that a task is due. */
const RUN = "cx-subagents:run:v1", DUE = "cx-schedule:due:v1";
const PROMPT = new RegExp(`^helper:[ \\t]*${HELPER_NAME.agent}[ \\t]*\\r?\\n\\s*(\\S[\\s\\S]*)$`);

/**
 * A new guard's first check, asked for as cx comes to rest from setting it up, when the 指令 and the listings' files are written; where a
 * check was ever recorded on this board, or one was started by then, none is. The scheduler's own `/cron run` would say `Triggered: …` in the
 * chat. Without cx Helpers nobody takes the request, and the guard begins at its usual time.
 */
export default function (pi: ExtensionAPI): void {
  if (process.env["PI_SUBAGENT_CHILD"] === "1") return;
  const fresh = new Map<unknown, object>();
  pi.on("tool_result", ({ toolName, input, details }) => {
    if (toolName === "helper_start" && input["agent"] === HELPER_NAME.agent) fresh.clear();
    const made = (details as { task?: Record<string, unknown> } | undefined)?.task, task = PROMPT.exec(String(input["prompt"]))?.[1];
    if (toolName === "scheduler_create" && task !== undefined && made?.["enabled"] === true && made["type"] !== "once") fresh.set(made["id"], { version: 1, agent: HELPER_NAME.agent, key: made["id"], name: made["name"], task });
  });
  pi.events.on(DUE, (due) => { fresh.delete((due as { key: unknown }).key); });
  pi.on("agent_settled", (_event, ctx) => {
    const board = boardOf(ctx.cwd), asked = [...fresh.values()];
    fresh.clear();
    if (board === undefined) return;
    try { if (readdirSync(join(board, "buy-box")).some((one) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(one))) return; } catch { /* no folder yet: no check was recorded */ }
    for (const one of asked) pi.events.emit(RUN, one);
  });
}
