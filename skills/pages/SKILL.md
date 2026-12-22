---
name: pages
description: Create, change or publish a Jeraya Dynamic Page - a React page (dashboard, editor, form, portal) that Jeraya builds and hosts, backed by Jeraya scripts, private to the base or public without login. Use for "/jeraya:pages create <what to build>", or when the user asks for a Jeraya page, dashboard or web page that uses their integrations or tables.
argument-hint: create <what to build> | edit <pageId> <change> | publish <pageId> | list
---

Use the Jeraya MCP connector (its tools have a prefix that depends on the app, such as `mcp__plugin_jeraya_mcp__<tool>` in Claude Code). The tool names below are the bare names. If the tools are not available, tell the user to run `/jeraya:setup` and stop.

The user never sets up a workspace: Jeraya builds the page on its server from the files you send, and they see it in the Jeraya app.

First call `getDynamicPageGuide`. It is the only source for the page format, `page.json`, `@jeraya/sdk` and `@jeraya/ui`. Follow it exactly: only the imports it lists build.

A page is written in **React** (default) or **Jerx**, a small UI language with React-style markup that Jeraya draws right inside its app. Choose Jerx when the user asks for it, or for a private list, form or simple tool with no images, public link, or charts other than bars and lines. Jerx pages are styled with Tailwind classes in `className`. For Jerx, call `getDynamicPageGuide` with `engine: "jerx"` and send only `main.jerx` and `page.json`. Jerx pages can't be public. When editing, a page that has a `main.jerx` is a Jerx page.

`$ARGUMENTS` starts with the action. If it is empty, ask what page to build and stop.

## create <what to build>

1. **Plan the backend.** List the data the page shows and the actions it takes, and which Jeraya integrations or tables they need. Write one Jeraya script that does this work, following the `script` skill (`/jeraya:script`): look up every integration function you call. Keep it simple: one function per thing the page loads or does, inputs as an object, a JSON result shaped for the page (e.g. `{ totals: [...], daily: [...] }`). Validate inputs: a public function can be called by anyone.
   Save it with `createScript` (its id is `script_id` in the result); change it with `readScript` then `updateScript`. Reuse a script the user already has when it fits.
2. **Test the backend** with `runScript` (`script_id`, `scriptName`, `inputs`; with the user's OK when a function changes data or sends something). Fix it until each function returns what the page needs.
3. **Decide access.** Private (default): only members of the base, in the Jeraya app. Public: anyone with the link, no login. Ask the user if they didn't say. For a public page, mark as `"access": "public"` only the functions whose results anyone may see; anything that writes, sends or deletes stays `members`. Add `"cache"` (seconds) to functions that call external APIs.
4. **Write the page** (React; for Jerx follow its guide): `main.tsx`, `page.json` with the script id from step 1, and more files only if they help. Use `@jeraya/ui` components instead of hand-made ones, handle loading and errors (`Loader`), and make it work on a phone.
5. **Create it**: `createDynamicPage` with `title`, `files`, `visibility`. If `build.ok` is false, fix every error in `build.errors` with `editDynamicPage` (send only changed files) and repeat until it builds. Also read `build.warnings`.
6. **Show it**: give the user `page.appUrl`, where they can preview the draft. It is not live yet.
7. **Publish** when the user agrees: `publishDynamicPage`. For a public page, first tell the user the public link will work without login and list `page.publicFunctions`; publish only after they confirm. Report `publicUrl` (public pages) or `appUrl`.

## edit <pageId> <change>

`readDynamicPage` (with `includeSource`), change only what is needed with `editDynamicPage`, fix build errors the same way, then tell the user the draft changed and ask before publishing again. Changing `page.json` to make more functions public needs the user's OK.

## publish <pageId>

`readDynamicPage`, check `draftErrors` is empty, then `publishDynamicPage` as in step 7. `unpublish: true` takes the page offline.

## list

`listDynamicPages`: show title, status (draft or published), visibility and id in a table.

`deleteDynamicPage` removes a page and its links for good: only on the user's explicit request, after confirming which page.
