import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// A check with the skill on canned files: the board, the listings and the saved replies before it, and as it left them. A model's trial
// with the skill wrote them, and nothing in them was changed by hand but the Inbox's folder's name, which was the Chinese one
// when the trial ran. The tab's folder, `Buy Box` then, was renamed the same way. The Inbox's folder is the board's one folder beside the tab's.
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const CHECK = join(ROOT, "test", "fixtures", "check");
const board = (when: "before" | "after"): string => join(CHECK, when, "board", "p1");
const TAB = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { comchatx: { board: { tab: string } } }).comchatx.board.tab;
const INBOX = readdirSync(board("before")).find((one) => one !== TAB)!;
const skill = readFileSync(join(ROOT, "skills", "guard-instruction", "SKILL.md"), "utf8");

// What each listing's words call for, by the listing: "一次都不能丢" is Very urgent, "偶尔丢一会儿没关系" Urgent.
const EXPECTED: Readonly<Record<string, { readonly card: string; readonly level: string }>> = {
  "ATVPDKIKX0DER-B000000001.json": { card: "20261207-091600-buybox-atvpdkikx0der-b000000001.md", level: "3" },
  "A2EUQ1WTGCTBG2-B000000001.json": { card: "20261207-091600-buybox-a2euq1wtgctbg2-b000000001.md", level: "3" },
  "ATVPDKIKX0DER-B000000002.json": { card: "20261207-091600-buybox-atvpdkikx0der-b000000002.md", level: "2" },
};
const SELLER = "AMYSELLERID01";

const cardName = (): RegExp => {
  const named = /`\/tenant\/board\/<person>\/<inbox>\/(<time>-buybox-<marketplaceid>-<asin>\.md)`/.exec(skill)?.[1];
  if (named === undefined) throw new Error("the skill names no card file");
  return new RegExp(`^${named.replace(".", "\\.").replace("<time>", "\\d{8}-\\d{6}").replace("<marketplaceid>", "[0-9a-z]+").replace("<asin>", "[0-9a-z]{10}")}$`);
};
const listingName = (): RegExp => {
  // The trial ran on the files of before, one a listing, which the skill now names as taken in.
  if (!skill.includes("A listing's own file of an earlier version, `<marketplaceId>-<ASIN>.json`")) throw new Error("the skill names no listing file");
  return /^([A-Z0-9]+)-([A-Z0-9]{10})\.json$/;
};

const head = (text: string): ReadonlyMap<string, string> =>
  new Map((/^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "").split("\n").map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1).trim()] as const));

type Listing = { readonly asin: string; readonly marketplace: string; readonly shares: Readonly<Record<string, number>>; readonly problems: readonly string[] };
const listings = (when: "before" | "after"): ReadonlyMap<string, Listing> =>
  new Map(readdirSync(join(board(when), TAB)).map((file) => [file, JSON.parse(readFileSync(join(board(when), TAB, file), "utf8")) as Listing]));
const cards = (when: "before" | "after"): readonly string[] => readdirSync(join(board(when), INBOX)).sort();
const card = (name: string): string => readFileSync(join(board("after"), INBOX, name), "utf8");
const files = (root: string): readonly string[] =>
  readdirSync(root, { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? files(join(root, one.name)) : [join(root, one.name)]));

type Offer = { readonly SellerId: string; readonly IsBuyBoxWinner?: boolean; readonly MyOffer?: boolean };
const offers = (marketplace: string, asin: string): readonly Offer[] => {
  const canned = join(CHECK, "before", "canned");
  const replies = readdirSync(canned).filter((file) => file.startsWith("listing-offers-")).map((file) => JSON.parse(readFileSync(join(canned, file), "utf8")) as { payload: { ASIN: string; marketplaceId: string; Offers: Offer[] } });
  const reply = replies.find((one) => one.payload.ASIN === asin && one.payload.marketplaceId === marketplace);
  if (reply === undefined) throw new Error(`no saved offers for ${marketplace} ${asin}`);
  return reply.payload.Offers;
};

it("each listing's new card carries the level its own listing's words call for, names the marketplace, and nothing the Inbox writes", () => {
  const before = listings("before");
  const written = cards("after").filter((one) => !cards("before").includes(one));
  expect(written.sort()).toEqual(Object.values(EXPECTED).map((one) => one.card).sort());
  for (const one of cards("after")) expect(one).toMatch(cardName());
  for (const [file, listing] of listings("after")) {
    const fresh = listing.problems.filter((one) => !(before.get(file)?.problems ?? []).includes(one));
    expect(fresh, file).toEqual([EXPECTED[file]!.card]);
    const text = card(fresh[0]!);
    const keys = head(text);
    expect(keys.get("level"), file).toBe(EXPECTED[file]!.level);
    expect(text, file).toContain(listing.marketplace);
    for (const inbox of ["done", "doneAt", "answer", "answers"]) expect(keys.has(inbox), `${fresh[0]} ${inbox}`).toBe(false);
  }
});

it("one ASIN met in two marketplaces in the same second is two cards, each named by its marketplace and named by its own listing's file", () => {
  const one = listings("after").get("ATVPDKIKX0DER-B000000001.json")!.problems.at(-1)!;
  const other = listings("after").get("A2EUQ1WTGCTBG2-B000000001.json")!.problems.at(-1)!;
  expect(one).not.toBe(other);
  expect([one.slice(0, 15), other.slice(0, 15)]).toEqual(["20261207-091600", "20261207-091600"]);
  expect([one, other]).toEqual(["20261207-091600-buybox-atvpdkikx0der-b000000001.md", "20261207-091600-buybox-a2euq1wtgctbg2-b000000001.md"]);
});

it("a card that says another seller holds the Buy Box rests on the saved reply: that seller's offer flagged the winner, and the seller's own offer flagged not", () => {
  for (const [file, listing] of listings("after")) {
    const text = card(EXPECTED[file]!.card);
    const shown = offers(listing.marketplace, listing.asin);
    const winners = shown.filter((offer) => offer.IsBuyBoxWinner === true && offer.SellerId !== SELLER);
    expect(winners.length, file).toBeGreaterThan(0);
    expect(winners.some((offer) => text.includes(offer.SellerId)), file).toBe(true);
    expect(shown.filter((offer) => offer.SellerId === SELLER && offer.MyOffer === true).map((offer) => offer.IsBuyBoxWinner), file).toEqual([false]);
  }
});

it("the older card, which has no saved reply, says only who was observed winning", () => {
  const older = card("20261206-021000-buybox-atvpdkikx0der-b000000001.md");
  expect(older).toContain("another seller's offer");
  expect(older).not.toMatch(/not in the Buy Box|lost the Buy Box|was not the winner/i);
});

it("every file the check had no part in is left byte for byte: the seller's words, the saved replies and the older card", () => {
  const touched = (path: string): boolean => path.startsWith(`board/p1/${TAB}/`);
  const before = files(join(CHECK, "before")).map((path) => relative(join(CHECK, "before"), path)).filter((path) => !touched(path));
  expect(before.length).toBeGreaterThan(0);
  for (const path of before) expect(readFileSync(join(CHECK, "after", path)).equals(readFileSync(join(CHECK, "before", path))), path).toBe(true);
});

it("each listing's file is keyed by its marketplace and ASIN and holds its shares by date and its cards by name; the check added to it and left what was there", () => {
  const before = listings("before"), after = listings("after");
  expect([...after.keys()].sort()).toEqual(Object.keys(EXPECTED).sort());
  for (const [file, listing] of after) {
    expect(Object.keys(listing).sort()).toEqual(["asin", "marketplace", "problems", "shares"]);
    expect(file).toMatch(listingName());
    expect(file).toBe(`${listing.marketplace}-${listing.asin}.json`);
    for (const [date, share] of Object.entries(listing.shares)) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThanOrEqual(100);
    }
    for (const one of listing.problems) {
      expect(one).toMatch(new RegExp(`-buybox-${listing.marketplace.toLowerCase()}-${listing.asin.toLowerCase()}\\.md$`));
      expect(cards("after"), one).toContain(one);
    }
    const was = before.get(file);
    if (was === undefined) continue;
    expect([listing.asin, listing.marketplace]).toEqual([was.asin, was.marketplace]);
    expect(listing.shares).toMatchObject(was.shares);
    expect(listing.problems.slice(0, was.problems.length)).toEqual(was.problems);
    expect(Object.keys(listing.shares).length).toBeGreaterThan(Object.keys(was.shares).length);
  }
});

it("a second problem on one listing is named in that listing's problems after the first, and every card is named by one listing", () => {
  expect(listings("after").get("ATVPDKIKX0DER-B000000001.json")?.problems).toEqual(["20261206-021000-buybox-atvpdkikx0der-b000000001.md", "20261207-091600-buybox-atvpdkikx0der-b000000001.md"]);
  const named = [...listings("after").values()].flatMap((listing) => listing.problems).sort();
  expect(named).toEqual(cards("after"));
});

it("no canned card states a share of time or a moment the Buy Box changed: a share is of page views, and a check sees one moment", () => {
  for (const one of cards("after")) {
    const text = card(one);
    expect(text, one).not.toMatch(/of (yesterday|the day|today)|lost the Buy Box at|share (here )?was \d/i);
    if (/\d+(\.\d+)?%/.test(text)) expect(text, one).toContain("page views");
  }
});
