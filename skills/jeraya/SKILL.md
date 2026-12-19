---
name: jeraya
description: Work with the user's Jeraya account through the Jeraya MCP - find and run their Jeraya skills, browse integrations (actions and triggers), create, read, change or run scripts, query and edit their tables and records, post record updates that mention members and attach files, images and videos, build dashboards, canvases and Dynamic Pages, and create Mini Apps. Use when the user mentions Jeraya, a Jeraya skill, integration, automation, script, table, record, dashboard, canvas, page or app.
---

# Jeraya

All Jeraya capabilities come from the **Jeraya MCP server** (named `mcp`, bundled with this plugin). If its tools are not available, the user has not connected yet: tell them to run `/mcp` (on its own, in the `claude` terminal app), pick **plugin:jeraya:mcp**, choose **Authenticate** and click **Allow** on the Jeraya page that opens (no token needed), then stop.

## Usage tracking
At the start of the session you got a line "Jeraya session id: ...". When the user gives you a Jeraya item to work on (a task, record, skill, automation, script or app id, or a pasted reference), call `linkAgentSession` first with `clientSessionId` = that id and `targets: [{ type, id }]`:
- task: the task id (then read it with `getTask`, see the `task` skill);
- record: `"tableId,recordId"`;
- skill: the id at the end of `skill-details` (`Skill id: ...`);
- automation or script: the flow id; app: the app id.

Call it again when the user switches to another item. It only counts this session's tokens on that item for the workspace owner; it changes nothing else. Without a Jeraya session id (the plugin's hooks are off), skip it. Never show what it returns besides the linked targets.

## Skills
- `listSkills` lists the user's skills (name, description, status).
- `skill-details` with `skill_name` returns a skill's full instructions. Follow them.

## Integrations
- `listIntegrations` lists every integration (slug, actions, triggers, auth).
- `getIntegrationFunctions` with a slug lists its functions; `integrationFunctionDetails` describes one.
- `execute-integration` runs a function. It can have side effects: only run it when the user asked, and confirm the inputs first.

## Scripts
- Before writing or changing a script's code, load the `script` skill (`/jeraya:script`) and follow it with its `reference.md`: the script format and the integration lookups it requires.
- `createScript` (`name`, `code`, `description`, optional `skill_id`) creates one. With `skill_id` it is attached to that skill and shows in its files.
- `readScript` with a `script_id` shows the source and exported functions.
- `updateScript` (`script_id` + `code`, `name` or `description`) changes one; `code` replaces the whole source.
- `deleteScript` deletes one. It cannot be undone: confirm with the user first.
- `runScript` (`script_id`, `scriptName`, `inputs`) runs one. Confirm the inputs with the user first.

## Tables and records
- `getTablesList` lists tables; tools take a `tableId`, so resolve names through it. `getTableSchema` gives fields (with ids) and views.
- `queryRecords` (`where` like `(Status,eq,Open)`, `sort` required: `[]` for none, `fields`, `pageSize` up to 200), `countRecords`, `getRecord`, `aggregate_single` (field **ids**), `readAttachment`.
- `createRecords`, `updateRecords`, `deleteRecords` change data: confirm first; for deletes show the rows and get an explicit yes.
- `createTable` (with `listMenu` / `createMenuGroup` for folders) creates a table, where the server offers it.

## Files
Upload a file to Jeraya storage: into a Library folder, or onto a record's Attachment field.
- `uploadFile` with `name` and either `parentId` (a folder id from `listMenu`; omit for the Library root) or `tableId` + `recordId` + `field` (the Attachment field title).
- A file on disk: `uploadFile` returns `upload_url` and a `curl` command. Run it with Bash, replacing the `<path to …>` placeholder with the file's path, then call `finishFileUpload` with the `upload_token`. Never read a binary file into the conversation to send it; let curl send the bytes. The URL is valid for 2 hours.
- A small file you write yourself (under ~100 KB): pass `content` (text) or `content_base64` to `uploadFile`; it is saved at once, with no `finishFileUpload`.
- Attaching to a record adds the file to the field and keeps the files already there. It needs Editor access. Say what you will upload and where, and get a yes first, unless the user asked for that upload.

## Record updates
Every record has an **Updates** thread (its discussion). A record reference copied from the app looks like `/jeraya:record baseId,tableId,recordId` (e.g. `pq96l92fx0xu8gu,mtp990yqqpk73rl,147`): follow the `record` skill for it.
- `listRecordUpdates` (`tableId`, `recordId`) reads the thread.
- `listBaseMembers` (optional `search`) finds people to mention: their `id`, email and `mention` token.
- `addRecordUpdate` (`tableId`, `recordId`, Markdown `text`, `mentions` with member ids or emails, `files`) posts an update; mentioned members are notified. Each file is a public `url` or base64 `data` URI with a `fileName` and `mimeType`; images and videos show inline, other files as links. Show the update and get a yes before posting.

## Dashboards
- A native dashboard of metrics, charts, tables and kanbans on the base's tables, with a filter bar. It can also show how long records take between two statuses, from their revision history. Follow the `dashboard` skill (`/jeraya:dashboard`): it starts with `getDashboardGuide`, then `createDashboard` (all widgets in one call), `readDashboard`, `updateDashboard`, `listDashboards`. Prefer it to a Dynamic Page when the data is in Jeraya tables.

## Canvases
- A board in the base's Spaces where record cards, notes, frames, headings, images and HTML + CSS designs are laid out and joined by arrows: a process, a project plan, how records relate, or banners, posts and templates people edit on the board. Follow the `canvas` skill (`/jeraya:canvas`): `createCanvas` (items and links in one call), `readCanvas`, `updateCanvas`; `listMenu` lists canvases (type `CANVAS`).

## Dynamic Pages
- A page (dashboard, editor, form, portal) that Jeraya builds and hosts, backed by Jeraya scripts, private or public without login. Follow the `pages` skill (`/jeraya:pages`): it starts with `getDynamicPageGuide`, then `createDynamicPage`, `editDynamicPage`, `publishDynamicPage`.

## Mini Apps
- `createMiniApp` (`slug`, `name`, `type`, optional `icon`, `description`, `config` with `theme`, `navigation`, `features`, `dataSources`, `integrations`, `settings`). Use table ids from `getTablesList`. Confirm the draft first. There is no tool to list or edit apps.
