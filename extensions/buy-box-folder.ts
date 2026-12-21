import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { takeIn } from "@comchatx/take-in";

/** The tab's folder on a board, as the manifest declares it (`comchatx.board.tab`). */
export const TAB: string = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { comchatx: { board: { tab: string } } }).comchatx.board.tab;
/** The tab's folder before 0.3.3, taken in at each session start while one is there. */
export const OLD_TAB = "Buy Box";

/**
 * Each board's old tab under cx's folder taken into the tab: every person's and the organisation's, each file linked in under its own
 * name before it leaves the old folder, nothing written over (`takeIn`, from the library `@comchatx/take-in`). It looks and acts at each session start, and nothing records
 * that it ran.
 */
export function takeInOld(cwd: string): void {
  let boards: string[];
  try {
    boards = readdirSync(join(cwd, "board"), { withFileTypes: true }).filter((one) => one.isDirectory()).map((one) => join(cwd, "board", one.name));
  } catch {
    return;
  }
  for (const board of boards) {
    try { takeIn(join(board, OLD_TAB), join(board, TAB)); } catch { /* what is left is taken in at the next start */ }
  }
}

/** The helper's name as this package gives it, said to cx Helpers once a session on pi's bus. */
export const HELPER_NAME = Object.freeze({ agent: "buy-box", title: Object.freeze({ zh: "Buy Box 帮手", en: "Buy Box helper" }) });

export default function (pi: ExtensionAPI): void {
  pi.on("session_start", (_event, ctx) => { takeInOld(ctx.cwd); });
  // At the session's start, not as the extension loads: the bus keeps nothing for a listener that comes later.
  pi.on("session_start", () => { pi.events.emit("cx-subagents:helper-name:v1", HELPER_NAME); });
}
