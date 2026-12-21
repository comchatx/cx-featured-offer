import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fauxProvider } from "@earendil-works/pi-ai";
import { createAgentSession, ModelRuntime, SessionManager } from "@earendil-works/pi-coding-agent";
import { expect, it } from "vitest";
import { OLD_TAB, TAB, takeInOld } from "../extensions/buy-box-folder.js";
import { loadPackage, scratch } from "./pi.js";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const declared = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { comchatx: { board: { tab: string; name: { zh: string; en: string } } } }).comchatx.board;
const put = (path: string, text: string, at?: number): void => {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, text);
  if (at !== undefined) utimesSync(path, at / 1000, at / 1000);
};
const names = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).sort() : []);

it("the tab's folder, as the manifest declares it, is an address part of lowercase letters, digits and hyphens; the name shown stays Buy Box", () => {
  expect(declared.tab).toMatch(/^[a-z0-9-]+$/);
  expect([TAB, declared.name]).toEqual([declared.tab, { zh: "Buy Box", en: "Buy Box" }]);
  expect(readFileSync(join(ROOT, "skills", "guard-instruction", "SKILL.md"), "utf8")).toContain(`\`/tenant/board/<person>/${declared.tab}/<marketplaceId>.json\``);
});

it("reads a marketplace's file taken in from the old folder as it read there: the same bytes, time and listings", () => {
  const cwd = scratch();
  const at = Date.UTC(2026, 11, 7, 9, 15);
  const file = JSON.stringify({ marketplace: "ATVPDKIKX0DER", inbox: "inbox", listings: { B000000001: { asin: "B000000001", shares: { "2026-12-06": 71.2 }, problems: [] } } });
  put(join(cwd, "board", "p1", OLD_TAB, "ATVPDKIKX0DER.json"), file, at);
  takeInOld(cwd);
  const now = join(cwd, "board", "p1", TAB, "ATVPDKIKX0DER.json");
  expect([readFileSync(now, "utf8"), statSync(now).mtimeMs, JSON.parse(readFileSync(now, "utf8"))]).toEqual([file, at, JSON.parse(file)]);
});

it("takes in the old folder on every board under cx's folder, a person's and the organisation's, and makes nothing where there is none", () => {
  const cwd = scratch();
  put(join(cwd, "board", "p1", OLD_TAB, "ATVPDKIKX0DER-B000000001.json"), "{}");
  put(join(cwd, "board", "org-1", OLD_TAB, "ATVPDKIKX0DER-B000000002.json"), "{}");
  mkdirSync(join(cwd, "board", "p2"));
  takeInOld(cwd);
  expect([names(join(cwd, "board", "p1")), names(join(cwd, "board", "org-1")), names(join(cwd, "board", "p2"))]).toEqual([[TAB], [TAB], []]);
  expect(names(join(cwd, "board", "p1", TAB))).toEqual(["ATVPDKIKX0DER-B000000001.json"]);
  takeInOld(join(cwd, "nowhere"));
});

it("on the pinned pi, takes in a board's old folder at the reload after an update: the listings' files stand in the tab", async () => {
  const { loader, cwd, agentDir, settingsManager } = await loadPackage(ROOT);
  const faux = fauxProvider();
  const modelRuntime = await ModelRuntime.create({ authPath: join(agentDir, "auth.json"), modelsPath: null, allowModelNetwork: false, refreshOnCreate: false });
  modelRuntime.registerNativeProvider(faux.provider);
  const { session } = await createAgentSession({ cwd, agentDir, modelRuntime, model: faux.getModel(), resourceLoader: loader, settingsManager, sessionManager: SessionManager.inMemory(cwd), noTools: "all" } as never);
  try {
    // The pinned pi emits `session_start` at a reload only for a session with a binding, as cx's always has.
    await session.bindExtensions({ shutdownHandler: () => undefined } as never);
    // The board as the version before left it, laid after the start: only the reload can take it in.
    const board = join(cwd, "board", "p1");
    put(join(board, OLD_TAB, "ATVPDKIKX0DER-B000000001.json"), "{\"asin\":\"B000000001\",\"marketplace\":\"ATVPDKIKX0DER\"}");
    put(join(board, OLD_TAB, "A2EUQ1WTGCTBG2-B000000001.json"), "{\"asin\":\"B000000001\",\"marketplace\":\"A2EUQ1WTGCTBG2\"}");
    expect(existsSync(join(board, OLD_TAB))).toBe(true);
    await session.reload();
    expect([names(board), names(join(board, TAB))]).toEqual([[TAB], ["A2EUQ1WTGCTBG2-B000000001.json", "ATVPDKIKX0DER-B000000001.json"]]);
  } finally {
    session.dispose();
  }
});
