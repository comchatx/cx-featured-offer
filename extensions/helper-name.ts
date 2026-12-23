import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

/** The helper's name as this package gives it, said to cx Helpers once a session on pi's bus. */
export const HELPER_NAME = Object.freeze({ agent: "buy-box", title: Object.freeze({ zh: "Buy Box 帮手", en: "Buy Box helper" }) });

export default function (pi: ExtensionAPI): void {
  // At the session's start, not as the extension loads: the bus keeps nothing for a listener that comes later.
  pi.on("session_start", () => { pi.events.emit("cx-subagents:helper-name:v1", HELPER_NAME); });
}
