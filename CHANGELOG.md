# Changelog

## 0.20.0

- When the latest check of a listing in your store got no answer, for example because Amazon no longer accepts the store's authorization, the page no longer counts that listing as guarded. It counts again once a check gets an answer. Listings known only from other data sources still count as before.
- When you set up a new guard, cx now starts the first check as soon as the setup is done. Before, the first check waited for the scheduled time, and the page stayed empty until then. The schedule itself has not changed.
- The first check still waits for the scheduled time if your board already has a check on record, if cx Helpers is not installed, if the guard was set up paused or to run only once, or if cx restarted during the setup. Listings you add later wait for the scheduled time too.
- While the page loads what cx has just set up, it no longer flashes back to the box that asks what to guard.

- 最近一次从店铺检查某个 listing 没有得到答复时，比如亚马逊不再接受店铺的授权，页面不再把它算进守护中的 listing。等到有一次检查得到答复，再重新算进去。数据只来自别的数据源的 listing，照旧算在内。
- 新的守护设好后，cx 会马上开始第一次检查。以前要等到定时任务的时间才检查，在那之前页面一直是空的。定时任务的时间没有变。
- 有几种情况，第一次检查还是要等到定时任务的时间：看板上已经有检查记录，没有安装「cx 帮手」，守护设成了暂停或只运行一次，或者设置途中 cx 重启过。以后再添加的 listing，也是到了时间才检查。
- 页面载入 cx 刚设好的内容时，不会再闪回询问要守护什么的输入框。

## 0.19.0

- Versions 0.15.0 to 0.18.0 kept a second copy of every message you sent cx, whatever it was about, in the file `buy-box/.said.jsonl` in your board's folder. The file was never cleared, and it stayed when the plugin was removed. After you update to 0.19.0, it is deleted the next time cx starts. The daily copies of cx's computer can hold it for up to 7 more days.
- If you had one of those versions and removed the plugin, the file is still there. You can ask cx to delete it.
- The program that used that file is gone too. When you had said something in the chat and the Instructions (指令) had not been changed since, it held price changes back. Now only the Instructions decide whether a price may change. This rests on cx and the helper reading them and keeping to them; no program enforces it.
- If you have told cx in the chat not to change prices, tell it again after you update, then check that the helper's Instructions say so.
- When none of the guard's scheduled tasks is on, the page now says that 0 listings are guarded and shows no tick beside them. Until now it went on counting every listing it had ever checked. The strips of days and the percentages stay.
- With no store connected and listings known only from other data sources, the page now has a Connect my store button under the sentence on what connecting would bring. It opens Amazon SP-API's settings; if you don't have that plugin yet, you can install it there. Until now there was only the sentence.

- 0.15.0 到 0.18.0 版把你发给 cx 的每条消息，不管说的是什么，都另外存了一份，放在看板文件夹的 `buy-box/.said.jsonl` 里。这个文件一直没有清理过，移除插件后也还在。更新到 0.19.0 后，cx 下次启动时会删除它。cx 的电脑每天的备份里，最多还会留 7 天。
- 装过这几版、后来移除了插件的，这个文件还在，可以请 cx 删除。
- 用到这个文件的那段程序也去掉了。以前，你在对话里说过话、指令还没有跟着改，它就会拦住改价。现在能不能改价只看指令，靠 cx 和帮手自己读、自己遵守，没有程序拦着。
- 在对话里跟 cx 说过别改价的，更新后请再说一次，再看一眼帮手的指令里有没有写上。
- 守护的定时任务一个都没开时，页面现在写明守护中的 listing 是 0 个，也不再打勾。以前只要检查过的都会一直算进去。日期条和百分比不变。
- 没有连接店铺、listing 的数据只来自别的数据源时，页面上说明连接店铺有什么用的那句话下面，现在多了「连接店铺」按钮。点击后打开「亚马逊卖家接口」的设置；还没装这个插件的，可以在那里安装。以前只有那句话。

## 0.18.0

- When a listing has lost the Buy Box, the helper is now asked to name on its card the price of the seller who holds it now and how they deliver, as far as Amazon gives them, and to put a new holder's line in place of the old. Up to 0.17.0 nothing asked for the delivery. This rests on the helper reading and keeping to it; no program enforces it. In our trial, six made-up shops and one model, 22 cards ought to have named the other seller's delivery, and 17 did. The five that did not were all in one shop; two of them said the shipping was not in Amazon's answer, which was not so.

## 0.17.0

- Up to 0.16.0, where the Instructions (指令) let prices follow and name no lowest price, nothing said how low the helper may go. It is now asked to look first whether a minimum price stands at Amazon, which counts as the lowest price, as before. Where it finds none, it is asked to change no price, and to ask you how low it may go. A lowest price in dollars is none for a listing sold in another currency, and is not converted.
- This rests on the helper reading and keeping to it; no program enforces it. Our trial was four runs with one model, one check each; other models and a second check were not tried.

## 0.16.0

- Up to 0.15.0, where an old and a new sentence both stand in the Instructions (指令), the helper may still change the price as the old one says.
- cx is now asked to write whether prices may be changed, and how low, in the Instructions alone, no longer in a listing's own file or in the task, and to take an old sentence out when you say something new. The helper is asked to go by the stricter of two that disagree. This rests on cx and the helper reading and keeping to it; no program enforces it. In our own trial cx promised it and did not write it down, three times of three.
- A guard set up before keeps what stands in its other files until cx next changes it.

## 0.15.0

- Before this version a check could still change a price after you had told cx in the chat not to, where cx had not yet written that into the Instructions (指令). Now, while you have said something in the chat since the words of the Instructions last changed, the guard's helper is refused a change of a listing. It is shown your sentences word for word, and asked to bring the Instructions up to date first or to name the sentences that have nothing to do with the guard.
- Held: a change of a listing or a feed that the helper sends as a command, also where the command does not show for certain what it changes. Where what you said cannot be read, could not be written down, or it is not known whose guard it is, the change is refused, and the helper is asked to tell you.
- Once your wish stands in the Instructions, the program lets go: from then on the helper has to keep to it by reading it there, and the program does not enforce it.
- Not held: a change sent from inside a script file; what cx itself changes in the chat; a wish written into the Instructions wrongly, or left out as something else was written there; a sentence the helper wrongly takes for one that has nothing to do with the guard; an answer you gave on a question card in the chat; what you said before this version was installed; what a colleague said about the same store; and what you said before, if the record of it was lost between two sessions.
- For this the package keeps a second copy of every message you send cx, whatever it is about, in the file `buy-box/.said.jsonl` in your board's folder. The file is never cleared, and it stays when the plugin is removed. Version 0.19.0 deletes it.
- 为此，插件会把你发给 cx 的每条消息，不管说的是什么，都另外存一份，放在看板文件夹的 `buy-box/.said.jsonl` 里。这个文件不会清理，移除插件后也还在。0.19.0 版会删除它。

## 0.14.0

- A single store shown by itself has no Buy Box percentage in its figures and none at the heads of its marketplaces. Its strip of days still gives each day's percentage, and each listing keeps its own.
- With marketplaces or a number of days chosen, the percentage at a store's head is reckoned as on the whole page: from its listings' figures, or, where Amazon has none yet, from the guard's own checks, with their number.
- The page uses the checks to decide which problems are open. It leaves out what looks like the news that the Buy Box came back, when it is clear by the times which check it belongs to and the latest check still finds it held. If no card is open, the newest loss can count again when cx closed it and the last answered check, at or after the closing, still finds the Buy Box lost. Cards you closed stay closed.

## 0.13.0

- You can ask cx to change the Buy Box page: move what stands on it, show another number of days, or add a number of your own. The page is now an arrangement of pieces, `<cx-featured-offer-guard show="…">`. A release goes on changing the pieces and leaves your arrangement as it is. The package's own page comes back when you ask.
- On a wide board the Tab key reaches the helper's card after the board's own card. It came after the listings.
- With an Inbox before 0.12.0, open problems stand in a card of their own under the figures.
- The page draws faster where listings have many checks and no percentage of Amazon's yet.
- The guard is now asked to close the Inbox card when a check finds the Buy Box has come back, even if no one changed anything.
- The page shows Amazon (亚马逊自营) for 16 known Amazon seller IDs. The guard is asked to record a seller’s name when the source gives one, otherwise the ID.

## 0.12.1

- The skill now tells cx to record checks requested in chat and gives the full path the Buy Box page reads.

## 0.12.0

- The page shows what another source than Amazon SP-API saw of a listing: the source's name, who holds the Buy Box since when, and when it last looked, over a strip of its days. It is never counted as a check of the guard's. A day the source did not look at is 「暂无数据」 / No data. Where the guard has checks of its own, the sources are folded under them: 「另有 1 个数据源」 / "1 more data source".
- With no store connected and only such sources, the page says what connecting the store would bring, in place of an empty percentage and strip.
- A listing whose marketplace is not on Amazon's list stands under 「未知站点」 / Unknown marketplace, with the identifier its line has. It had the identifier alone, and nothing where the page had no other marketplace.
- The skill says what can be known of a Buy Box with no store connected, and how a line of another source's finding is written. A source that has not looked at a listing for over a day gives no finding for that check: the line says `failed`, and the page keeps the last finding with its time.

## 0.11.1

- The guard fetches Amazon's own percentages for past days again after days without a check.

## 0.11.0

- With no guard yet, the page has a box to say what to guard in. 「开始」 / Start sends it and the board stays open; it put a sentence in the chat's box. 「连接店铺」 / Connect my store beside it opens Amazon SP-API's settings, where the board says that the store is not connected.
- From 开始 on, the page shows its own outline where the listings and the helper's card will stand, and each part takes its place as it comes. The outline moves only while cx or the helper is at work. The page said 「还没有守护中的 listing」 / No guarded listings yet until the first result.
- What cx asks as it sets a guard up, a run that stopped, and the open problems stand on the page as the Inbox's own cards, and are answered there. This takes Inbox 0.12.0; with an older one the questions stay in the Inbox and the open problems are rows as before.
- Where cx only answered in the chat, or a stopped run's card is put away, the box is back with the seller's words.
- 「添加守护」 / Add guard, under the helper's card, opens the same box beside a guard that stands.
- A store that sells in several marketplaces has a fold for each, those with trouble first. They stood in one.
- A listing not held on any of its days on record says so, with the number of days: 「有记录的 3 天都未持有，目前由其他卖家持有」 / "Not held on any of the 3 days on record. Another seller holds it now."
- With cx's computer off, the page no longer asks for its files every three seconds. It reads them again once the board says that files changed, which it does when the computer comes on.
- Amazon SP-API is named as optional: with Keepa alone cx can still see who holds the Buy Box.
- The ✓ beside a listing, and the ✓ and 「正常」 / "Operational" at a store's head, are drawn only while the Buy Box is held at the latest check. A listing whose card was dismissed or done had them with the Buy Box still at somebody else.
- A listing that could not be checked is news once, and again when the reason changes or a check in between had an answer. Before, each check that failed was news, so a seller with no store connected could get a new card at every check.

## 0.10.3

- The skill says what a listing's floor is: the higher of the figure in the seller's words and the minimum price that stands at Amazon. A check raises that minimum and never lowers it; a new floor from the seller replaces it.
- The skill says that a floor set against a price, such as "5% below today's price", is reckoned once for each listing and kept as Amazon's minimum price. Nothing fixed the day before, so the floor could go down with each cut. Where that minimum is gone, or a listing cannot have one, the price stays and the seller hears it. A guard set before with such words keeps the minimum that stands at Amazon now.
- A card that names no store, where two stores have its listing, is counted once under 「待处理」 / To do and drawn once in the page's lists. It was counted once for each store. It still stands on both stores' listings.
- The skill says that a listing nobody holds is `won: false`. Only its example line showed it.
- The skill says that a held line names the seller's own id, and has no `by` only where Amazon gives none.

## 0.10.2

- The past days of a second region or store begin with its first check, also while another's are being filled. They waited until the other was done, two hours or more, and the page said 「暂无数据」 / No data for them meanwhile.
- The Buy Box page counts a check that found another offer of the seller's own in the Buy Box as held by the store, in the day's percentage, its hours and the ✓. It read as a loss, 0% or 50%, until Amazon's figure for the day came. The hour still says 「你的另一个报价」 / Another offer of yours.
- The bar over all listings shows the guard's own checks on a day Amazon has no figure for: 「12 月 24 日 · 95%（7 次检查）」 / "Dec 24 · 95% (7 checks)". It said 「暂无数据」 / No data. A store with no figure of Amazon's says the same in its row, where it had —. The Buy Box percentage at the top stays Amazon's alone.
- A past day at 0% on the Buy Box page has its date and figure alone. It said ✓ 「正常」 / Operational.

## 0.10.1

- A day of the guard's own checks is headed by its percentage, with the number of checks in brackets: 「12 月 22 日 · 100%（6 次检查）」 / "Dec 22 · 100% (6 checks)", where it read 「6 次检查中赢得 6 次」 / "6 of 6 checks won". An hour with nobody's name says it the same way. Amazon's figure takes the place once it comes, without brackets. A day with one check lost never says 100%.
- The past days fill by themselves. After a check, a program of the guard's own fetches the days the page still lacks, of up to 90, from Amazon, newest first and three every five and a half minutes, with no call to the model; it goes on until none is missing, and after the computer was off, from where it was. Ten listings in one marketplace take about 2 hours 45 minutes. A day more than three days old for which Amazon has no figure is written `null` and drawn as no data. The skill no longer has a check fetch them. It needs cx-amazon-sp-api 0.1.27.
- The skill asks that each listing's line is written, and a loss told, as soon as Amazon has answered for that listing, before its cause or any change. A listing Amazon does not answer can still hold up the others' lines, and word of a loss, for some minutes. The helper is told that the asking is complete when each listing has its line, answered or `failed`.
- The helper is told that where the seller gave a floor and allows price changes, the floor is also written as Amazon's own minimum price, on every listing it covers and also when nothing is lost, and that the seller hears so once. The skill says that a floor is kept in the seller's words, and that the guard leaves Amazon's minimum price alone where they allow no price changes. How Amazon keeps it is in cx-amazon-sp-api 0.1.27.
- The helper is told of Amazon's featured offer expected price, and that going down to a floor above it will most likely not win the Buy Box back. Its path is in cx-amazon-sp-api 0.1.27.
- A listing whose latest check got no answer has no ✓ and is not called 正常 / Operational, nor is its store or that day on its account, until a check is answered. It kept them from the check before.
- What Keepa says of a past time is kept and shown as Keepa's, never as a check of the guard's own.
- An hour that another offer of the seller's own won says 「你的另一个报价」 / "Another offer of yours", where it gave the seller's own code.
- A day whose file could not be read shows its date alone, and its card no percentage, until it is read. It said 暂无数据 / No data, and the card the mean of the other days.
- The helper is told how the seller reads what it returns: a file by its title, a listing as the page names it.

## 0.10.0

- The Buy Box helper is told what the guard is for, whose words hold and what is news to the seller, and how it looks and what it does first are its own. The script that wrote its checks is gone.
- Where nothing changed since the last check, there is no card and no message. Use it with cx Helpers 0.22.3 or later, whose helper keeps one conversation.
- The Buy Box page reads a check as a line of the day's file, `buy-box/<YYYY-MM-DD>.jsonl`, and Amazon's daily figure as a line of the month's, `buy-box/shares/<YYYY-MM>.jsonl`, which the helper writes with any tool. The page reads the files of 0.9.0 and before as well, where they stand, so the days before the update are as they were. A later release stops reading them, and a problem settled before 0.10.0 then loses its line of what cx did.
- Every check leaves its lines, one that found nothing changed too.
- The skill says that a line's time is when Amazon answered, and that a call with no answer saves no reply, so the newest one saved is an earlier check's.
- The skill says again that a day's share is in the report of that day alone, and that a problem cx settled carries `doneAt`. The holder in its example line is a place to fill.
- A day whose checks the page has not read shows its share and no 正常 / Operational; opened, it is read and says what its checks found.
- An hour of a day says what its checks found: held, lost or not checked. In 0.9.0 an hour lost with no card said 正常 / Operational, and an hour when nobody held the Buy Box said 暂无数据 / No data.
- A day the seller opened stays open when a file changes.
- A list opened by 「查看其余 N 项」 / View N more ends in 「收起」 / Show less, which folds it again.
- Switching the Inbox off or on shows on an open page without a reload.
- The page reads sixteen files at once, eight before. The listings keep their places while the problems' cards are read, and take their order once, when all are.
- When an open card goes from the Inbox and its listing's store is folded, the keyboard goes to that store's head. It went to the first store's.
- A helper's background command can be stopped from this page.
- What moved the tab's folder of before 0.3.3 and put `from` on older cards is gone.

## 0.9.0

- The Buy Box page takes a problem's title, how urgent it is and whether it is done from its card in the Inbox, and reads the card again when it changes: a card marked done or given another urgency in the Inbox shows so on the page at once. It took them from a copy in the guard's own file, which a check brought up to date.
- The page reads those cards each time it opens. Until they are read, the days' colours and the counts fill in, and a listing with an open problem moves up when its card is read.
- What cx did to settle a problem is a line of the card's head, `did`. A problem settled before keeps the line its file holds.
- A card the seller set to 常规 / Routine is an open problem still, with the gold mark, and is named so to a screen reader.
- Where the Inbox is off, or a card is not read yet, the page says no more than it knows: no colour under that day, no ✓ on that listing or its store, and 「—」 in place of a count.
- A card gone from the Inbox is not counted, and its day has no colour. Its listing's ✓, and its store's, wait for a check after that problem that found the Buy Box held.
- A card open on the page closes to its listing when it goes from the Inbox, or the Inbox is switched off.
- The helper's card on the page is the one cx Helpers hands out, and its scheduled tasks are cx-schedule's rows, so both change with those plugins: the page no longer carries a copy of either. A job that failed reads 失败 / Failed there, as on the 帮手 tab, where the copy read 出错，已停止 / Stopped by an error.
- The skill names the tool that answers the helper's question, `helper_message`. The one it named was removed in cx Helpers 0.20.0.
- It needs cx Helpers 0.20.0 and 定时任务 0.13.0 or later. Where either does not hand out its part, the page draws without the helper's card.

## 0.8.1

- The skill names the guard's cards' `from` and leaves what it is to the Inbox's own skill (`cx-board-tasks` 0.9.3), which now says it. The cards and the Inbox read as before.

## 0.8.0

- The Buy Box helper is told what the guard is for: find why an offer is at risk or lost, fix what the seller's words allow, and leave the seller a plan for the rest. It writes the cause, what it did and what it asks of the seller in the Inbox card's body, and says so where it found no cause.
- Where the seller's words are silent, whether to change something or ask is left to the helper; the seller's floor still holds for every price.
- A new guard's task states the guard's purpose in its first lines. A guard made before keeps its words; the helper's definition carries the purpose for it.

## 0.7.6

- The helper's card on the Buy Box page is cx Helpers 0.18.0's: it opens as fast with many finished runs as with few.

## 0.7.5

- The script that writes a check names each listing given to it with no result and ends with an error, so the helper gives those again; a listing whose request got no reply, whose reply was cut short, or whose own offer came with no flag is written as failed with that word, named and counted for each marketplace; any other word is no result.

## 0.7.4

- The Buy Box helper reads a reply as the skill says now, also where its scheduled task was written with older words, so a listing nobody holds counts as not held in every guard.

## 0.7.3

- A listing nobody holds, or that cannot be bought at all, counts as not held, not as a check without a result; a program the helper keeps for its checks is read against the skill when the package's version changes.

## 0.7.2

- A large store's Buy Box page opens without stalling.
- A check's lost listing keeps who holds the Buy Box where Amazon gives only the seller's id, and the script counts the lost it wrote with no holder.

## 0.7.1

- The Buy Box page draws the listings it has read and fills in the rest as they come: a file the board does not answer no longer keeps the whole page blank, and a check writing many files no longer keeps it from drawing. A file is read again only where it changed or was refused. A store's head shows ! once an open problem of it is read, and ✓ only when every file is read; the board card's figures stand at — until then. The script `add-check.mjs` takes a whole check in one file and writes each marketplace's file and each day's file once.

## 0.7.0

- The guard's Instructions (指令), on the helper's card, are what the seller told the guard: cx writes each rule the seller gives the guard as a line under the head of the helper's own file, `helpers/agent-buy-box.md`, and the helper reads it at each check. What the seller said of one listing alone stays in that listing's `featured-offer.md`, which the helper reads beside it. A guard of the whole store checks every listing on sale in the store, in the marketplaces it names, and needs no file for each listing. A guard made before this version keeps its words where they are; its card reads 「未设置指令」 until the seller says a rule.
- A problem's row, on the board's card, in 已处理 and in a day's card, opens the problem's card in place, read from the Inbox at the press, with 「← Buy Box」 back to the row; it no longer turns to the Inbox.
- Every marketplace on Amazon's list is named, 「巴西站」 / "Brazil" and the rest, not only the US, Canada and Mexico.
- A rule the seller gives for some marketplaces, stores or listings names them in its line, in either file; a guard of some listings names each one's marketplace, and its store where more than one sells it. A line naming others allows nothing in a check; a conflict, or a line the helper cannot place, changes nothing and asks on the problem's card.
- A day before today that cx checked and Amazon has no figure for yet keeps its colour from its checks, with 「{made} 次检查中赢得 {won} 次」 on its day card, until Amazon's figure for it comes. The listing's figure and the board's card stay Amazon's figures alone.

## 0.6.2

- The day's count is of every check made, also when the guard checks more than once an hour: each check is kept under its own time, `YYYY-MM-DDTHH:MM:SSZ`. A day opened by the hour shows each hour as the share of its checks that found you holding the Buy Box, and who held it at the hour's last check. Checks kept by the hour before this version are read as that hour's one check.
- A check costs the same on the guard's first day and its ninetieth. Its finding is added by the package's script to that day's own file, `checks/<YYYY-MM-DD>.json`, one for all listings, and the helper reads nothing of the checks to add one; before, it read the listing's whole file at each check, and past 50 KB, about six weeks of hourly checks, pi showed it the file cut, without its newest checks. The page reads today's day file, and a day's when it is opened, one read for every listing.
- A listing's file of an earlier version has its checks moved into the day files at its next check, nothing lost, and keeps everything else. A listing that goes to its store's name takes its days with it, by one move of the package's script. Day files older than the 90 days the page shows go.
- Where the board's window has no message box, the empty page shows no 「开始」 / "Start", which would do nothing there.

## 0.6.1

- A listing's strip ends on today drawn from today's own checks, since Amazon's Sales and Traffic report has no figure for today: how many of today's checks found the seller holding the Buy Box, of those made, on the ramp; before the first check of the day it stays no data. Its day card says 「{made} 次检查中赢得 {won} 次」 / "{won} of {made} checks won" ("1 of 1 check won"). A count of checks is not a share of page views, so the card's figure and the board's stay the report's days, and the board's strip of every listing together is as it was.

## 0.6.0

- The Buy Box page shows the `buy-box` helper's own card, which cx Helpers (`@comchatx/cx-subagents` 0.17.1) draws from the 帮手 tab: its instructions, its scheduled tasks with their ▶, switch and × (each sends the scheduler's `cron` once through the board), and its finished jobs, which open inside the card. It stands under the board's card; from a frame 63rem wide it is a column of 24rem at the right, after the listings and 已处理 for the keyboard.
- On a platform older than the reach rule the page shows no helper card. Where the board lets the page reach no 帮手 tab, the page draws as before, with nothing in the card's place.
- `comchatx.board.commands` names `cron`. The page holds cx-schedule's task row and cx Helpers' card byte for byte, filled into its one script by `npm run fill`.
- At each session start the extension names the helper 「Buy Box 帮手」 / "Buy Box helper" on `cx-subagents:helper-name:v1`.
- The head's 上次检查 / Last checked line is gone.
- The guard skill's line in the "/" list reads 「说明 Buy Box 守护怎么设置，指令和检查结果各在哪里。」 / "How a Buy Box guard is set up, and where its instructions and findings are kept."; the try-it sentence's last slot is 【指令】.
- The dev dependencies are `@comchatx/cx-subagents` 0.17.1 and `@comchatx/cx-schedule` 0.10.6, the two whose page files the page holds.
- A listing's card is the sheet's: the mark of its worst open problem before the SKU, the heading heard with its marketplace and level, no problem lines under the strip, and a pressed day's card with the date over a rule and a row a problem, 正常 / Operational on a quiet day.

## 0.5.1

- A problem's card in the Inbox says where it came from: the skill's form puts `from: "@comchatx/cx-featured-offer"` in its head, and at each session start a new extension, `extensions/card-from.ts`, writes it into each card a listing's file names in `problems` that has none, in the folder that file names as `inbox`: cards written before this version, and one the helper wrote without it. A card's other lines and words are kept as they were.
- A Buy Box page shorter than its frame is its own ground to the frame's foot: the page's container moved from the body onto its wrapper (`#page`), since on the body it kept the body's ground from reaching the canvas, and the browser's white showed below the page, in the dark theme a white band.

## 0.5.0

- The Buy Box page opens with the board's card: three figures (Buy Box 百分比 / Buy Box percentage, 守护中的 listing / Guarded listings, 待处理 / To do), the strip of every listing together (a day's figure is the mean of that day's figures, never 100 while one of them is under it), and the problems still open, three and then 查看其余 N 项 / View N more.
- With two or more stores, each store's listings stand under its head, folded until pressed: Amazon's names for the store, side by side where its marketplaces' names differ, the mark of its worst open problem and its percentage. Two heads that would read the same add the marketplaces of their own listings. One store draws no head, and the marketplaces are no longer groups: each card names its own on its line where there are two or more.
- 已处理 / Done lists what was settled, the newest first: what cx settled with its line of what it did and cx's mark, what the seller settled with how and when; 暂无已处理 / Nothing done yet when there is none.
- Every 查看其余 opens the rest of its rows in place, the keyboard on the first of them; a problem's line still opens its card in the Inbox.
- An 引用 / Quote key at the end of each listing's head puts the listing (its SKU, ASIN and marketplace) over the chat's box as a quote titled by its SKU and marketplace.
- The head loses 编辑 / Edit.
- A list or a listing's file the board refuses no longer draws the start: the page draws only a load that read every file, so a fresh open draws nothing yet and an open page keeps what it drew, and it reads again 3 s later.
- The `guard-instruction` skill: a store is one connected Amazon account; where the helper names a connection, a listing's file is `<word>~<marketplaceId>-<ASIN>.json` with `store`, and `stores.json` keeps Amazon's names for each store, read once. A check copies `doneAt` with `done`, and a problem the helper settled itself carries `by: "cx"` and `did` in the listing's file.

## 0.4.0

- The guard's checks are a helper's, `buy-box` (`agents/buy-box.md`), which pi-subagents loads from the package's `pi-subagents` field. A check reads the listings its task names, a guard's ASINs or the whole store, and no other. Each guarded listing's `featured-offer.md` holds the seller's words; the helper's board directory is said in `CX_PERSON_FACTS`; a problem is one Inbox card and the listing's Buy Box file updated; the helper asks cx with `contact_supervisor`, `need_decision`, where the seller's words do not decide, and otherwise ends.
- The `guard-instruction` skill's "A check" says the check is the helper's, not a turn of cx's: a guard is a scheduled task cx makes with `scheduler_create`, its prompt's first line `helper: buy-box` and the guard's scope after it, named in the seller's words and timed as the seller said; its time starts the helper with no turn of cx's, and the check's end gives cx one turn. A time that meets the helper on another check waits and runs in turn; a time missed while cx's computer or the conversation was closed is not run later. cx passes the seller's needs by writing each `featured-offer.md`, answers the helper's ask, and changes a guard with `scheduler_update`. A guard made before, a task whose prompt is a turn of cx's, is moved by `scheduler_update` of its prompt. Without the 帮手 plugin, a task naming the helper comes to cx as a turn.
- `comchatx.builds` names `@comchatx/cx-subagents`.
- The README says a check runs only while cx's computer is on and the conversation the guard was set up in is open, and that a check missed while either was closed is not run later.
- The package is tested on pi 1.8.0, pi-subagents 0.90.0 and pi-task-scheduler 0.1.45, the box's, with `@comchatx/cx-schedule` 0.10.4 and `@comchatx/cx-subagents` 0.16.4 as dev dependencies, the two the pi test hands a guard's run through.

## 0.3.3

- The package holds no name of the Inbox's folder. The skill puts a problem's card in the Inbox's directory as the `cx-board-tasks` skill names it, and a check writes that directory into the listing's file as `inbox`; the Buy Box tab opens a problem's card in the folder the file names. A listing's file written before has no `inbox`, and a problem's line in it opens nothing until the next check writes one.
- The tab's folder is `buy-box`, a plain name in no interface language, in place of `Buy Box`; the tab is still shown as Buy Box. At each session start, a new extension, `extensions/buy-box-folder.ts`, takes each board's old `Buy Box/` into `buy-box/`: each file is linked in under its own name before it leaves the old folder, keeping its name, time and bytes; a name the new folder holds already is not written over, and other bytes come in as `-2`. An old folder left empty is removed; nothing records that the step ran.

## 0.3.2

- `comchatx.builds` no longer lists `cx-feishu`, `cx-amazon-seller`: nothing in the package uses them.

## 0.3.1

- A day or an hour with a problem and no percentage yet is headed by its date or hour alone over the problem, not 暂无数据 / No data; one with neither still says it.

## 0.3.0

- A board page, `page/buybox.html`, in the tab `Buy Box` (`comchatx.board`).
  - Each guarded listing is a card drawn from its file alone:
    - its days as a strip, 15, 30, 60 or 90 by its width, each day shaded by its share;
    - a problem as a band at its day's foot: red for an urgent problem still open, gold for a warning still open, the theme's `--settled` where every problem of the day is handled;
    - the problems still open as lines under the strip, each opening its card in 待办;
    - the label over a day, and a day by the hour in the seller's own time.
  - It reads only its own tab's files. A problem handled in 收件箱 turns purple here at the next check.
  - The head says when the last check ran, with 编辑. With no guarded listing, the page shows 开始.
  - 编辑 and 开始 each put a sentence in the message box and send nothing.
- The listing's file gains:
  - `cards`: each problem's `level`, `title` and `done` beside its name, copied from each open card at each check;
  - `checks`: each check's holder by UTC hour, kept for the days of `shares`;
  - `sku`, and `gone`.
  The skill says so.
- The page keeps at most 8 asks out at once and loads its files one load at a time.
- `comchatx.builds` names `@comchatx/cx-board` and `@comchatx/cx-board-tasks`, which the page runs on.
- The skill no longer says the Inbox writes `written`.
## 0.2.0

- The `guard-instruction` skill says where a check of the guard leaves what it found, and where each source of Buy Box facts says what it gives:
  - a problem is one card in the seller's Inbox, `待办/<time>-buybox-<marketplaceid>-<asin>.md`, with `level` 3 (特急 / Very urgent) or 2 (加急 / Urgent) judged from what the listing's `featured-offer.md` says; the card's `level` and `done` are the authoritative record of the problem;
  - a listing's Buy Box share by day is one file for each listing in each marketplace, `Buy Box/<marketplaceId>-<ASIN>.json` in the seller's board, with its shares by date and its cards by name, which a check adds to;
  - when a scheduled check runs, in `cx-schedule`'s words, and what a helper is given, in `cx-subagents`' words;
  - where cx reads what the Sales and Traffic report, `getListingOffers` and `getItemOffers`, and Keepa's `buyBoxStats` give and cost, and three facts of the Sales and Traffic report that bear on a day's share: one marketplace a report, `WEEK` and `MONTH` widening the dates, and `childAsin` and `sku` present only at their granularities.
  - three facts that bear on what a check concludes from a reply: a `buyBoxPercentage` is a share of page views, not of time; a report without the listing's row or figure leaves its share unknown, not zero; and with `IsBuyBoxWinner` optional and two offers able to win, only the seller's own offer flagged `false` shows a loss.
- `test/check.test.ts` reads a check with the skill on canned files; `test/skill.test.ts` holds each Sales and Traffic and offers fact against Amazon's pinned schemas.

## 0.1.9

- The tile's mark on the Plugins page is the signed drawing.

## 0.1.8

- The `featured-offer-guard` template sends its Try it sentence, word for word, then the words you type after its name.
- A skill, `guard-instruction`, says that a listing's standing instruction is the file `/tenant/listings/<ASIN>/featured-offer.md`, that it holds your own words, and that you can read and change it.
- `guard-instruction` has its line in the `/` list, at `comchatx.skills["guard-instruction"]`: 「说明每个 listing 守住 Buy Box 的要求存在哪里，你可以查看和修改。」 / "Where each listing's Buy Box instructions are kept, for you to read and change."

## 0.1.7

- The README, in English and Chinese, no longer names other plugins, as signed on 2026-11-18: the Overview's first paragraph drops its last sentence ("It needs Amazon Listing Playbook, Amazon SP-API and Scheduled Tasks, which Plugins installs with it."), and the sentence on Keepa and Feishu in the later paragraph is removed. The Plugins page draws what the package builds on from `comchatx.builds`.
- Each optional entry of `comchatx.builds` carries its reason in `why` (`en`, `zh`): `cx-keepa` 「用于让 cx 查原因时也看 Buy Box 的历史。」 / "Lets cx read the Buy Box's history as it looks for why.", `cx-feishu` 「用于让 cx 把检查结果发到你的飞书群。」 / "Sends each check's result to your Feishu group.", and a new optional `cx-amazon-seller` 「用于让 cx 从第一条消息起就知道你在亚马逊开店。」 / "Tells cx from the start that you sell on Amazon.".
- The template's line is the words signed on 2026-11-17, written as the seller's own message: its `description` is "Guard the Buy Box of [ASINs]. What you may change, and the lowest price: [instructions]" and `comchatx.prompts["featured-offer-guard"].zh` is 「守住【ASIN】的 Buy Box，可以改什么、最低价多少：【要求】」.

## 0.1.6

- The card's name is the one signed on 2026-11-17: "Amazon Buy Box Guard" on the English page (`comchatx.name`) and 「亚马逊 Buy Box 守护」 on the Chinese page (`comchatx.nameZh`).
- The README, in English and Chinese, calls each plugin of ours it names by the card's name signed on 2026-11-17.
- The README names each other plugin it speaks of by the card's name in its own language, a link to that plugin's page on npm, never by the npm name.

## 0.1.5

- The card's name is the one signed on 2026-11-11, "Amazon Buy Box Guard", in `comchatx.name`, the same on the Chinese and the English page.
- The README, in English and Chinese, calls each of our plugins by its card's name, not its npm name.

## 0.1.4

- The template's line is the words signed on 2026-11-10: its `description` is "Tell cx which listings' Buy Box to guard and what it may change.", in English only, and `comchatx.prompts["featured-offer-guard"].zh` is 「告诉 cx 守住哪些 listing 的 Buy Box，能改什么。」.
- `comchatx.tryIt` is removed: the template is the package's Try it example.

## 0.1.3

- The card's line and the Overview, in English and Chinese, are the words signed on 2026-11-10: "Has cx guard your Buy Box and fix what you allow when it's lost." as npm's `description`, and 「让 cx 守住 Buy Box，失去时在你允许的范围内修复，再告诉你。」 as `comchatx.about`. They said "Has cx guard your listings' Featured Offer (Buy Box): it fixes what you allowed, then reports." and 「让 cx 守住 Buy Box，失去时在你允许的范围内修复，再告诉你。」.

## 0.1.2

- The README in Chinese, `README.zh-CN.md`, which the Plugins page draws as the Overview in Chinese.
- `comchatx.description` is removed: the Plugins page never drew it, and the card's Chinese line is `about`.

## 0.1.1

- cx-feishu is optional: `comchatx.needs` names `@comchatx/cx-schedule` alone, and `builds` carries `{ "on": "cx-feishu", "need": "optional" }`, so the Plugins page no longer installs cx-feishu unless the seller wants it. Where the seller asked to be told in Feishu and cx-feishu is not installed, the template has cx tell them in the chat and say once that it installs from Plugins.

## 0.1.0

- `/featured-offer-guard`: the seller's standing instruction for guarding a listing's Featured Offer.
