import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fauxProvider } from "@earendil-works/pi-ai";
import { createAgentSession, ModelRuntime, SessionManager } from "@earendil-works/pi-coding-agent";
import { expect, it } from "vitest";
import { TAB } from "../extensions/buy-box-folder.js";
import { FROM, stampCards, stamped } from "../extensions/card-from.js";
import { loadPackage, scratch } from "./pi.js";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const put = (path: string, text: string): void => {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, text);
};
const read = (path: string): string => readFileSync(path, "utf8");
const listing = (inbox: string | undefined, problems: readonly string[]): string =>
  JSON.stringify({ asin: "B000000001", marketplace: "ATVPDKIKX0DER", ...(inbox === undefined ? {} : { inbox }), problems });

it("names the package, and the skill's form of a card carries it", () => {
  expect(FROM).toBe("@comchatx/cx-featured-offer");
  expect(read(join(ROOT, "skills", "guard-instruction", "SKILL.md"))).toContain('Its head carries `from: "@comchatx/cx-featured-offer"`');
});

it("leaves what `from` is to the Inbox's skill: the guard's names its own value and points there", () => {
  const skill = read(join(ROOT, "skills", "guard-instruction", "SKILL.md"));
  expect(skill).toContain('Its head carries `from: "@comchatx/cx-featured-offer"`, this package\'s name, as the `cx-board-tasks` skill says.');
  expect(skill).not.toContain("which the Inbox shows as where the card came from");
});

it("puts from first in a card's head, gives a card with no head one, and leaves a head that names one", () => {
  expect(stamped('---\ntitle: "A"\nlevel: 3\n---\n\nWords\n')).toBe(`---\nfrom: "${FROM}"\ntitle: "A"\nlevel: 3\n---\n\nWords\n`);
  expect(stamped('---\r\ntitle: "A"\r\n---\r\nWords\r\n')).toBe(`---\nfrom: "${FROM}"\ntitle: "A"\r\n---\r\nWords\r\n`);
  expect(stamped("Words\n")).toBe(`---\nfrom: "${FROM}"\n---\nWords\n`);
  expect(stamped('---\ntitle: "A"\nfrom: "@comchatx/cx-schedule"\n---\n')).toBeUndefined();
});

it("reads a head as the Inbox reads it: past a byte-order mark, and to a closing fence with spaces after it, so a card keeps one head", () => {
  expect(stamped('\uFEFF---\ntitle: "A"\n---\nWords\n')).toBe(`---\nfrom: "${FROM}"\ntitle: "A"\n---\nWords\n`);
  expect(stamped('---\ntitle: "A"\n---  \nWords\n')).toBe(`---\nfrom: "${FROM}"\ntitle: "A"\n---  \nWords\n`);
  expect(stamped('\uFEFF---\ntitle: "A"\nfrom: "@comchatx/cx-schedule"\n---\t\n')).toBeUndefined();
});

it("on every board, stamps each card a listing names in its inbox, and touches nothing else", () => {
  const cwd = scratch();
  const one = join(cwd, "board", "p1"), org = join(cwd, "board", "o1");
  const old = '---\ntitle: "Another seller holds the Buy Box"\nlevel: 3\ndone: read\ndoneAt: "2026-12-09T10:00:00Z"\n---\n\nWords as written.\n';
  const has = `---\nfrom: "${FROM}"\ntitle: "B"\n---\n`;
  put(join(one, TAB, "ATVPDKIKX0DER-B000000001.json"), listing("inbox", ["20261209-091500-buybox-atvpdkikx0der-b000000001.md", "20261210-091500-buybox-atvpdkikx0der-b000000001.md", "gone.md"]));
  put(join(one, "inbox", "20261209-091500-buybox-atvpdkikx0der-b000000001.md"), old);
  put(join(one, "inbox", "20261210-091500-buybox-atvpdkikx0der-b000000001.md"), has);
  put(join(one, "inbox", "20261211-120000-answer.md"), '---\ntitle: "cx\'s own"\n---\n');
  put(join(one, TAB, "A2EUQ1WTGCTBG2-B000000002.json"), listing(undefined, ["20261211-091500-buybox-a2euq1wtgctbg2-b000000002.md"]));
  put(join(one, "inbox", "20261211-091500-buybox-a2euq1wtgctbg2-b000000002.md"), '---\ntitle: "No inbox yet"\n---\n');
  put(join(one, TAB, "broken.json"), "{");
  put(join(org, TAB, "ATVPDKIKX0DER-B000000003.json"), listing("inbox", ["20261212-091500-buybox-atvpdkikx0der-b000000003.md"]));
  put(join(org, "inbox", "20261212-091500-buybox-atvpdkikx0der-b000000003.md"), '---\ntitle: "C"\n---\n');
  stampCards(cwd);
  expect(read(join(one, "inbox", "20261209-091500-buybox-atvpdkikx0der-b000000001.md"))).toBe(`---\nfrom: "${FROM}"\n${old.slice(4)}`);
  expect(read(join(one, "inbox", "20261210-091500-buybox-atvpdkikx0der-b000000001.md"))).toBe(has);
  expect(read(join(one, "inbox", "20261211-120000-answer.md"))).toBe('---\ntitle: "cx\'s own"\n---\n');
  expect(read(join(one, "inbox", "20261211-091500-buybox-a2euq1wtgctbg2-b000000002.md"))).toBe('---\ntitle: "No inbox yet"\n---\n');
  expect(read(join(org, "inbox", "20261212-091500-buybox-atvpdkikx0der-b000000003.md"))).toBe(`---\nfrom: "${FROM}"\ntitle: "C"\n---\n`);
  expect(readdirSync(join(one, "inbox")).sort()).toEqual(["20261209-091500-buybox-atvpdkikx0der-b000000001.md", "20261210-091500-buybox-atvpdkikx0der-b000000001.md", "20261211-091500-buybox-a2euq1wtgctbg2-b000000002.md", "20261211-120000-answer.md"]);
  stampCards(join(cwd, "nowhere"));
});

it("on the pinned pi, stamps a card at each session start: one the helper wrote without from after the first is stamped at the reload", async () => {
  const { loader, cwd, agentDir, settingsManager } = await loadPackage(ROOT);
  const faux = fauxProvider();
  const modelRuntime = await ModelRuntime.create({ authPath: join(agentDir, "auth.json"), modelsPath: null, allowModelNetwork: false, refreshOnCreate: false });
  modelRuntime.registerNativeProvider(faux.provider);
  const { session } = await createAgentSession({ cwd, agentDir, modelRuntime, model: faux.getModel(), resourceLoader: loader, settingsManager, sessionManager: SessionManager.inMemory(cwd), noTools: "all" } as never);
  try {
    await session.bindExtensions({ shutdownHandler: () => undefined } as never);
    const board = join(cwd, "board", "p1");
    put(join(board, TAB, "ATVPDKIKX0DER-B000000001.json"), listing("inbox", ["20261216-091500-buybox-atvpdkikx0der-b000000001.md"]));
    put(join(board, "inbox", "20261216-091500-buybox-atvpdkikx0der-b000000001.md"), '---\ntitle: "A"\n---\n');
    await session.reload();
    expect(read(join(board, "inbox", "20261216-091500-buybox-atvpdkikx0der-b000000001.md"))).toBe(`---\nfrom: "${FROM}"\ntitle: "A"\n---\n`);
  } finally {
    session.dispose();
  }
});
