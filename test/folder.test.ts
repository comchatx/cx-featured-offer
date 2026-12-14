import { existsSync, linkSync, mkdirSync, readdirSync, readFileSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fauxProvider } from "@earendil-works/pi-ai";
import { createAgentSession, ModelRuntime, SessionManager } from "@earendil-works/pi-coding-agent";
import { expect, it } from "vitest";
import { OLD_TAB, TAB, takeInOld } from "../extensions/buy-box-folder.js";
import { nth, takeIn } from "../extensions/take-in.js";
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
  expect(readFileSync(join(ROOT, "skills", "guard-instruction", "SKILL.md"), "utf8")).toContain(`\`/tenant/board/<person>/${declared.tab}/<marketplaceId>-<ASIN>.json\``);
});

it("names a file's second copy before its extension", () => {
  expect([nth("A-B.json", 2), nth("notes", 3)]).toEqual(["A-B-2.json", "notes-3"]);
});

it("takes a folder in with each file's name, time and bytes, writes over nothing, and takes up a move stopped half way", () => {
  const root = scratch();
  const at = Date.UTC(2026, 11, 7, 9, 15);
  put(join(root, "old", "ATVPDKIKX0DER-B000000001.json"), "mine", at);
  put(join(root, "old", "b.json"), "B");
  put(join(root, "old", "same.json"), "S");
  put(join(root, "new", "ATVPDKIKX0DER-B000000001.json"), "theirs");
  put(join(root, "new", "same.json"), "S");
  linkSync(join(root, "old", "b.json"), join(root, "new", "b.json"));
  takeIn(join(root, "old"), join(root, "new"));
  const read = (name: string): string => readFileSync(join(root, "new", name), "utf8");
  expect([names(join(root, "new")), existsSync(join(root, "old"))]).toEqual([["ATVPDKIKX0DER-B000000001-2.json", "ATVPDKIKX0DER-B000000001.json", "b.json", "same.json"], false]);
  expect([read("ATVPDKIKX0DER-B000000001.json"), read("ATVPDKIKX0DER-B000000001-2.json"), statSync(join(root, "new", "ATVPDKIKX0DER-B000000001-2.json")).mtimeMs]).toEqual(["theirs", "mine", at]);
  expect(takeIn(join(root, "old"), join(root, "new")).size).toBe(0);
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
