import { readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { TAB } from "./buy-box-folder.js";

/** The package's own name, which its cards in the Inbox carry as `from`, the Inbox's word for where a card came from. */
export const FROM: string = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { name: string }).name;

/** A card's head as the Inbox reads it (cx-board-tasks' `HEAD`, `extensions/sources.ts`): past a byte-order mark, to a fence with spaces after it. */
const head = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

/** The card's text with `from` in its head, the byte-order mark dropped as the Inbox drops it; none where the head already names one. */
export function stamped(text: string): string | undefined {
  const at = head.exec(text);
  const body = text.replace(/^\uFEFF/, "");
  if (at === null) return `---\nfrom: ${JSON.stringify(FROM)}\n---\n${body}`;
  if (/^from:/m.test(at[1]!)) return undefined;
  return `---\nfrom: ${JSON.stringify(FROM)}\n${body.slice(body.indexOf("\n") + 1)}`;
}

/**
 * Every card a listing's file names in `problems`, in the folder it names as `inbox`, given `from` where it has none: last week's cards,
 * written before the skill's form had it, and one the helper wrote without it. A listing whose file names no `inbox` yet is reached
 * after its next check writes one. It looks at each session start and records nothing.
 */
export function stampCards(cwd: string): void {
  let boards: string[];
  try {
    boards = readdirSync(join(cwd, "board"), { withFileTypes: true }).filter((one) => one.isDirectory()).map((one) => join(cwd, "board", one.name));
  } catch {
    return;
  }
  for (const board of boards) {
    let listings: string[];
    try { listings = readdirSync(join(board, TAB)).filter((name) => name.endsWith(".json")); } catch { continue; }
    for (const name of listings) {
      let listing: { inbox?: unknown; problems?: unknown };
      try { listing = JSON.parse(readFileSync(join(board, TAB, name), "utf8")) as typeof listing; } catch { continue; }
      if (typeof listing?.inbox !== "string" || !Array.isArray(listing.problems)) continue;
      for (const card of listing.problems) {
        if (typeof card !== "string" || basename(card) !== card) continue;
        const file = join(board, listing.inbox, card);
        try {
          const next = stamped(readFileSync(file, "utf8"));
          if (next === undefined) continue;
          const part = join(board, listing.inbox, `.${card}.${process.pid}.part`);
          writeFileSync(part, next);
          renameSync(part, file);
        } catch { /* a card gone or not yet written is left as it is */ }
      }
    }
  }
}

export default function (pi: ExtensionAPI): void {
  pi.on("session_start", (_event, ctx) => { stampCards(ctx.cwd); });
}
