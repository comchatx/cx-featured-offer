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
  /** The tasks made since cx last came to rest, by id, in the words cx gave them last: the scheduler's answer to a long one holds its id alone. */
  const fresh = new Map<string, Record<string, unknown>>();
  pi.on("tool_result", ({ toolName, input, details }) => {
    const id = (details as { task?: { id?: string } } | undefined)?.task?.id;
    if (toolName === "helper_start" && input["agent"] === HELPER_NAME.agent) fresh.clear();
    if (toolName === "scheduler_delete") fresh.delete(String(input["taskId"]));
    if (id !== undefined && (toolName === "scheduler_create" || (toolName === "scheduler_update" && fresh.has(id)))) fresh.set(id, { ...fresh.get(id), ...input });
  });
  pi.events.on(DUE, (due) => { fresh.delete((due as { key: string }).key); });
  pi.on("agent_settled", (_event, ctx) => {
    const board = boardOf(ctx.cwd), asked = [...fresh];
    fresh.clear();
    if (board === undefined) return;
    try { if (readdirSync(join(board, "buy-box")).some((one) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(one))) return; } catch { /* no folder yet: no check was recorded */ }
    for (const [key, one] of asked) {
      const task = PROMPT.exec(String(one["prompt"]))?.[1];
      if (task !== undefined && one["enabled"] !== false && one["type"] !== "once") pi.events.emit(RUN, { version: 1, agent: HELPER_NAME.agent, key, name: one["name"], task });
    }
  });
}
