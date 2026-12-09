import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { takeIn } from "./take-in.js";

/** The tab's folder on a board, as the manifest declares it (`comchatx.board.tab`). */
export const TAB: string = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { comchatx: { board: { tab: string } } }).comchatx.board.tab;
/** The tab's folder before 0.4.1, taken in at each session start while one is there. */
export const OLD_TAB = "Buy Box";

/**
 * Each board's old tab under cx's folder taken into the tab: every person's and the organisation's, each file linked in under its own
 * name before it leaves the old folder, nothing written over (`take-in.ts`). It looks and acts at each session start, and nothing records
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

export default function (pi: ExtensionAPI): void {
  pi.on("session_start", (_event, ctx) => { takeInOld(ctx.cwd); });
}
