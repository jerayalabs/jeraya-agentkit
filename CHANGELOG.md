# Changelog

## 1.5.0

- New `/jeraya:pages`: describe a page (`/jeraya:pages create a dashboard of my social media stats`) and Claude writes its Jeraya script backend and a React page, which Jeraya builds and hosts: no dev workspace. Pages are private to the base or public without login, and only call the script functions their `page.json` declares. New tools: `getDynamicPageGuide`, `listDynamicPages`, `readDynamicPage`, `createDynamicPage`, `editDynamicPage`, `publishDynamicPage`, `deleteDynamicPage`.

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
