# Changelog

## 1.11.0

- `/jeraya:canvas` designs are written in Jerx now: React-style markup with Tailwind classes, checked line by line, so a mistake comes back with its fix instead of a broken design. Designs can be clickable mock-ups too: double-click one on the board to try its buttons and tabs, or open "Edit Jerx code" for the code next to a live preview. `createCanvas` and `updateCanvas` take a new item type, `jerx` (with `code`), and the new `getCanvasDesignGuide` tool explains the language. Existing `html` designs still show and can still be changed.
- The plugin explains how to work outside Claude Code: `/jeraya:setup` and the README now give the steps for chat, Cowork and the Claude side panel in Chrome (add the marketplace to your claude.ai account, then connect the connector on the plugin's page). Claude can also load the setup steps on its own when the Jeraya tools are missing.
- Session linking for usage tracking no longer depends on the tool name Claude Code gives the Jeraya server, so it also works when the tools come from an account connector.

## 1.10.0

- `/jeraya:canvas` makes designs: banners, social posts, cards, slides and templates in HTML and CSS, placed on the canvas at the size you need. Open the canvas and double-click a design to rewrite its words, change its colours and sizes, replace its pictures, or edit its code. `/jeraya:canvas create a 1080×1080 post for our autumn launch` is enough to start. No scripts: designs animate with CSS. `createCanvas` and `updateCanvas` take a new item type, `html`, and `readCanvas` returns its code with the edits people made.

## 1.9.0

- New `/jeraya:canvas`: describe what to map (`/jeraya:canvas create our onboarding flow with the open deals of each step`) and Claude lays it out on a canvas in your Spaces: record cards from your tables, notes, frames, headings and images, joined by labelled arrows. Items are placed for Claude when it gives no position, inside frames that grow to hold them. Change a canvas item by item, lock or unlock it, or ask Claude what is on one. New tools: `createCanvas`, `readCanvas`, `updateCanvas`; `listMenu` now lists canvases.

## 1.8.1

- `/jeraya:dashboard` times a step with the records still waiting in it, next to the completed-only time, so a step where pieces get stuck no longer looks fast. Charts round their values and show the time unit.

## 1.8.0

- `/jeraya:dashboard` can time a process: number and chart widgets show how long records take to go from one status to another (In Review → Scheduled), read from each record's revision history, with no timestamp fields to add. Show the average, median, longest or total time, count records still waiting, and break the time down by any field, by who handed the record over or finished it, or by week. Ask "what makes our review slow?" and Claude builds the dashboard.

## 1.7.0

- New `/jeraya:dashboard`: describe a dashboard (`/jeraya:dashboard create sales by region and month, with this month's total`) and Claude builds a native Jeraya dashboard on your tables: metrics, charts, tables, kanbans and a filter bar, opened in the app's Dashboards. Fields are checked against your tables before saving, and each widget's numbers come back so Claude can fix a wrong one. New tools: `getDashboardGuide`, `listDashboards`, `readDashboard`, `createDashboard`, `updateDashboard`, `deleteDashboard`.

## 1.6.0

- New file upload tools: `uploadFile` and `finishFileUpload` put a local file into a Library folder or onto a record's Attachment field. `uploadFile` returns a signed URL and a `curl` command, so the file's bytes go straight to storage and never through the conversation. Small text files can be passed inline in one call.

- New `/jeraya:pages`: describe a page (`/jeraya:pages create a dashboard of my social media stats`) and Claude writes its Jeraya script backend and a React page, which Jeraya builds and hosts: no dev workspace. Pages are private to the base or public without login, and only call the script functions their `page.json` declares. New tools: `getDynamicPageGuide`, `listDynamicPages`, `readDynamicPage`, `createDynamicPage`, `editDynamicPage`, `publishDynamicPage`, `deleteDynamicPage`.

## 1.5.0

- New `/jeraya:pages`: describe a page (`/jeraya:pages create a dashboard of my social media stats`) and Claude writes its Jeraya script backend and a React page, which Jeraya builds and hosts: no dev workspace. Pages are private to the base or public without login, and only call the script functions their `page.json` declares. New tools: `getDynamicPageGuide`, `listDynamicPages`, `readDynamicPage`, `createDynamicPage`, `editDynamicPage`, `publishDynamicPage`, `deleteDynamicPage`.
- Script tools renamed and completed: `createScript` (pass `skill_id` to add the script to a skill's files), `readScript`, `updateScript` and `deleteScript`. They replace `createScriptModule`, `readScriptModule` and `editScriptModule`. `runScript` takes `script_id` (`module_id` still works).
- `/jeraya:skill` shows how to run a skill's scripts (`runScript` with the `script_id` and function from the skill's Files) and how to add a new script to the skill (`createScript` with its `skill_id`).
- `/jeraya:script` now also writes and fixes Jeraya scripts, and loads on its own when you ask for one. It looks up every integration function before using it and follows the new script API reference (`skills/script/reference.md`).

## 1.4.0

- Usage tracking: a session that works on a Jeraya task, record, skill, automation, script or app is linked to it with the new `linkAgentSession` tool, and the plugin reports the session's token counts at the end of each turn. Owners and admins see them in the base's Usage tab. Only counts are sent, never prompts or replies. Claude Code only.
- New `/jeraya:task`: paste a Focus Center task id to read the task and its comments (new `getTask` tool) and work on it.
- `/jeraya:record` and `/jeraya:skill` link the session to the record or skill they open.

## 1.3.0

- New `/jeraya:record`: paste the reference copied from a record's copy button (`/jeraya:record baseId,tableId,recordId`) to read the record and its Updates thread, post an update, mention members, attach files, images and videos, or change its fields. The skill also loads on its own when you ask to post an update on a record.
- The `jeraya` skill knows the new record update tools: `listRecordUpdates`, `addRecordUpdate` and `listBaseMembers`.

## 1.2.2

- Add the Jeraya icon for the plugin marketplace.

## 1.2.1

- The MCP connection is now named `plugin:jeraya:mcp` (was `plugin:jeraya:jeraya`). Connected users need to sign in again once.
- New `/jeraya:table`: list tables, show a table's fields and records, query, count, aggregate, and create, update or delete records.
- New `/jeraya:app`: create a Mini App wired to your tables and integrations.
- The plugin now lives at the root of [jerayalabs/jeraya-agentkit](https://github.com/jerayalabs/jeraya-agentkit).
