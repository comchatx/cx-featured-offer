import { createHash, randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { HELPER_NAME } from "./helper-name.js";
import { boardOf } from "./past-days.js";

/**
 * What the seller says in the chat is kept word for word on their own board, each sentence with the 指令 as they stood. While they stand
 * so, the guard's helper is refused a change of a listing and is shown the sentences: cx may have promised and not written it down. A
 * person's words hold that person's guard alone. Whatever cannot be read or told for certain is refused.
 */
const FORMS = { id: /^[0-9a-f]{8}$/, at: /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/, rules: /^[0-9a-f]{64}$/ };
type Said = { readonly id: string; readonly at: string; readonly text: string; readonly rules: string };
/** `said`: a first row that says the record was begun, then a row a sentence. `apart`: the ids of those the helper says do not concern the guard; nobody else writes it. */
const filesOf = (board: string) => ({ said: join(board, "buy-box", ".said.jsonl"), apart: join(board, "buy-box", ".said-apart"), rules: join(board, "helpers", `agent-${HELPER_NAME.agent}.md`) });
/** The mark that something was said here that could not be written down, or whose board is not known. It holds none of the words, and holds every guard on this computer. */
const lostIn = (cwd: string): string => join(cwd, ".guard-said-lost");
/** The 指令 alone, by their hash: cx Helpers writes the head over them for reasons of its own. */
const rulesOf = (raw: string): string => createHash("sha256").update(raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim()).digest("hex");
const orNone = (file: string): string => { try { return readFileSync(file, "utf8"); } catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return ""; throw error; } };

function saidIn(file: string): Said[] {
  const [first, ...rows] = readFileSync(file, "utf8").trimEnd().split("\n").map((line) => JSON.parse(line) as Record<string, unknown> | null);
  if (typeof first?.["begun"] !== "string" || !rows.every((row) => typeof row?.["text"] === "string" && Object.entries(FORMS).every(([name, form]) => typeof row[name] === "string" && form.test(row[name])))) throw new Error("a row not understood");
  return rows as unknown as Said[];
}

/**
 * Whether a command changes a listing, and so maybe its price, as far as it shows: `cx raw` takes no request without `--method` and `--path`.
 * A plain GET is none, nor a write to a path that is plainly another's; what stands in a variable is taken for a change.
 */
export function changes(command: string): boolean {
  const plain = command.replace(/\\\r?\n/g, "").replace(/['"\\]/g, "").replace(/[,[\]()]/g, " ");
  return plain.split(/(?:\bcx|\$\{?\w+\}?)\s+raw\b/).slice(1).some((args) => {
    const method = /--method[\s=]+(\S+)/.exec(args)?.[1], path = /--path[\s=]+(\S+)/.exec(args)?.[1] ?? "";
    if (method === undefined) return /\s[$`]/.test(args.split(/[\n;|&]/)[0]!);
    return !/^(GET|HEAD)\b/i.test(method) && (path.includes("..") || !/^\/(?!listings\/|feeds\/)[a-z][\w-]*\//i.test(path));
  });
}

/** The refusal of a change, none where nothing the seller said stands open. After weeks of chat it holds the newest 20,000 characters. */
function refusal(cwd: string): string | undefined {
  try {
    // Whose words they are has to be known: with no board the next line throws.
    const board = existsSync(lostIn(cwd)) ? undefined : boardOf(cwd);
    const { said, apart, rules } = filesOf(board!), now = rulesOf(readFileSync(rules, "utf8")), named = new Set(orNone(apart).split(/\s+/));
    const open = saidIn(said).filter((one) => one.rules === now && !named.has(one.id));
    if (open.length === 0) return undefined;
    return `Not run: this command can change a listing's price, and the seller has said this in the chat since the Instructions were last written (${open.length} in all, the last lines of \`${said}\`):\n\n${open.map((one) => `- ${one.id}, ${one.at}: ${one.text}`).join("\n").slice(-20_000)}\n\nWhat of it concerns the guard, its listings or their prices goes into the Instructions first, in words, in \`${rules}\`: also a limit or a stop cx has only promised. Only a sentence that has nothing to do with them is named instead, by its id, on a line of its own at the end of \`${apart}\`. Then judge by the Instructions as they are now whether this change is still allowed; if it is, send it again.`;
  } catch { return "Not run: this command can change a listing's price, and what the seller has said since the Instructions were last written cannot be read: the record on their board, `buy-box/.said.jsonl`, or the Instructions are missing or broken, or the file `.guard-said-lost` in the work folder says that a sentence was lost. Change no price at this check, and tell the seller so."; }
}

export default function (pi: ExtensionAPI): void {
  if (process.env["PI_SUBAGENT_CHILD"] !== "1") {
    pi.on("session_start", (_event, ctx) => {
      const board = boardOf(ctx.cwd), said = board === undefined ? undefined : filesOf(board).said;
      if (said === undefined) return;
      mkdirSync(dirname(said), { recursive: true });
      try { writeFileSync(said, `${JSON.stringify({ begun: new Date().toISOString() })}\n`, { flag: "wx" }); } catch { /* it stands, or its lack holds the price */ }
    });
    pi.on("input", ({ source, text }, ctx) => {
      // What a program sends is not the seller's.
      if (source === "extension" || text.trim() === "") return;
      try {
        const { said, rules } = filesOf(boardOf(ctx.cwd)!);
        appendFileSync(said, `${JSON.stringify({ id: randomUUID().slice(0, 8), at: new Date().toISOString(), text, rules: rulesOf(orNone(rules)) })}\n`);
      } catch { writeFileSync(lostIn(ctx.cwd), ""); }
    });
    return;
  }
  let agent: unknown;
  try { agent = (JSON.parse(readFileSync(join(process.env["CX_HELPER_RUN"]!, "job.json"), "utf8")) as { agent?: unknown }).agent; } catch { /* a helper that does not say whose it is counts as the guard's */ }
  if (typeof agent === "string" && agent !== HELPER_NAME.agent) return;
  pi.on("tool_call", ({ input }, ctx) => {
    const { command } = input as { command?: unknown };
    const reason = typeof command === "string" && changes(command) ? refusal(ctx.cwd) : undefined;
    return reason === undefined ? undefined : { block: true, reason };
  });
}
