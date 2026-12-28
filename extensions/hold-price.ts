import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { HELPER_NAME } from "./helper-name.js";
import { boardOf } from "./past-days.js";

/**
 * What the seller says in the chat is kept word for word, each with the 指令 as they stood. While they stand so, the guard's helper is
 * refused a change of a listing, and is shown the sentences: cx may have promised and not written it down.
 */
/** The most characters of the sentences a refusal holds: after weeks of chat the older ones are left to their file. */
const MOST = 20_000;
type Said = { readonly at?: string; readonly text?: string; readonly rules?: string | null; readonly read?: true };
const filesOf = (board: string) => ({ said: join(board, "buy-box", ".said.jsonl"), rules: join(board, "helpers", `agent-${HELPER_NAME.agent}.md`) });
/** The 指令 alone, by their hash: cx Helpers writes the head over them for reasons of its own. */
const rulesOf = (file: string): string => createHash("sha256").update(readFileSync(file, "utf8").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim()).digest("hex");
const orNull = <T>(value: () => T): T | null => { try { return value(); } catch { return null; } };
/** A line cut off is a sentence nobody can place: it is shown as it is. */
const lineOf = (line: string): Said => orNull(() => JSON.parse(line) as Said) ?? { text: line, rules: null };
const linesIn = (file: string): Said[] => { try { return readFileSync(file, "utf8").split("\n").filter(Boolean).map(lineOf); } catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return []; throw error; } };

/** Whether a command changes a listing, and so maybe its price, as far as the command itself shows it. */
export const changes = (command: string): boolean => /\bcx\s+raw\b/.test(command) && ((/\b(PATCH|PUT|POST)\b/i.test(command) && /\/listings\//.test(command)) || (/\bPOST\b/i.test(command) && /\/feeds\//.test(command)));

/** The refusal of a change, none where nothing is open. Shown once, the same sentences are settled by the helper saving the 指令, changed or not. */
export function holder(board: string | undefined): () => string | undefined {
  let shown: { readonly lines: number; readonly saved: number } | undefined;
  return () => {
    try {
      const { said, rules } = filesOf(board!), now = rulesOf(rules), saved = statSync(rules).mtimeMs, all = linesIn(said);
      const open = all.slice(all.findLastIndex((one) => one.read) + 1).filter((one) => one.rules === null || one.rules === now);
      if (open.length === 0) return undefined;
      if (shown?.lines === all.length && shown.saved !== saved) { appendFileSync(said, `${JSON.stringify({ read: true })}\n`); return undefined; }
      shown = { lines: all.length, saved };
      const words = open.map((one) => `- ${one.at ?? "?"}: ${one.text}`).join("\n"), cut = words.length > MOST;
      return `Not run: this command can change a listing's price, and the seller has said this in the chat since the Instructions were last written:\n\n${cut ? `(The newest of it; read the rest in \`${said}\`, its last ${open.length} lines.)\n…${words.slice(-MOST)}` : words}\n\nWhat of it concerns the guard goes into \`${rules}\` first, also a limit or a stop cx has only promised. Where none of it does, save that file as it stands (\`touch\`). Then judge by the Instructions as they are now whether this change is still allowed; if it is, send it again.`;
    } catch { return "Not run: this command can change a listing's price, and what the seller has said since the Instructions were last written cannot be read. Change no price; tell the seller why."; }
  };
}

export default function (pi: ExtensionAPI): void {
  if (process.env["PI_SUBAGENT_CHILD"] !== "1") {
    pi.on("input", ({ source, text }, ctx) => {
      const board = boardOf(ctx.cwd);
      // What a program sends is not the seller's.
      if (source === "extension" || text.trim() === "" || board === undefined) return;
      const { said, rules } = filesOf(board);
      mkdirSync(dirname(said), { recursive: true });
      appendFileSync(said, `${JSON.stringify({ at: new Date().toISOString(), text, rules: orNull(() => rulesOf(rules)) })}\n`);
    });
    return;
  }
  const job = orNull(() => JSON.parse(readFileSync(join(process.env["CX_HELPER_RUN"]!, "job.json"), "utf8")) as { agent?: unknown });
  if (job !== null && job.agent !== HELPER_NAME.agent) return;
  let held: (() => string | undefined) | undefined;
  pi.on("tool_call", ({ input }, ctx) => {
    const { command } = input as { command?: unknown };
    if (typeof command !== "string" || !changes(command)) return;
    const reason = (held ??= holder(boardOf(ctx.cwd)))();
    return reason === undefined ? undefined : { block: true, reason };
  });
}
