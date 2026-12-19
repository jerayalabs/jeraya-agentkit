<img src=".claude-plugin/icon.png" alt="Jeraya" width="96" height="96">

# Jeraya Agent Kit

Bring [Jeraya](https://jeraya.com) into your AI tools: a plugin that connects Claude Code to the Jeraya MCP server, plus skills to work with your Jeraya skills, integrations, scripts, tables and apps.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## Installation

### Claude Code

Inside Claude Code:

```text
/plugin marketplace add jerayalabs/jeraya-agentkit
/plugin install jeraya@jeraya
```

Or from a terminal:

```bash
claude plugin marketplace add jerayalabs/jeraya-agentkit
claude plugin install jeraya@jeraya --scope user
```

Then connect your account. There is no URL or token to copy:

1. In a terminal, run `claude`, then `/mcp` (no arguments). Pick **plugin:jeraya:mcp** and choose **Authenticate**.
2. Your browser opens the Jeraya **Connect** page. Pick a base and click **Allow**.
3. You are sent back to Claude Code and the Jeraya tools are ready.

`/jeraya:setup` walks you through the same steps. Claude Code stores the OAuth token and refreshes it. Revoke access by deleting the token in the base's MCP settings.

To get new versions automatically: run `/plugin`, open **Marketplaces**, select `jeraya`, then **Enable auto-update**. Or update by hand:

```bash
claude plugin marketplace update jeraya
claude plugin update jeraya@jeraya
```

### Claude Desktop and claude.ai

Settings > Connectors > **Add custom connector**, URL `https://api.jeraya.com/mcp`, then **Connect**.

### Other agents

The skills install into other coding agents (Gemini CLI, OpenCode, Cursor, Codex...) with [`npx skills`](https://github.com/vercel-labs/skills):

```bash
npx skills add jerayalabs/jeraya-agentkit -g -a <agent>
```

Then add the Jeraya MCP server (`https://api.jeraya.com/mcp`, OAuth) in that agent's MCP settings. This path carries the skills only.

## Features

### MCP server

The plugin connects to Jeraya's hosted MCP server at `https://api.jeraya.com/mcp`:

- **Skills**: list your Jeraya skills and load their instructions
- **Integrations**: browse integrations, their actions and triggers, and run them
- **Scripts**: read script modules and run their functions
- **Tables**: list tables, read schemas, query, count and aggregate records, create, update and delete them
- **Record updates**: read a record's Updates thread and post updates that mention members and attach files, images and videos
- **Automations**: create, update and run flows
- **Dashboards**: build native dashboards of your tables (metrics, charts, tables, kanbans, filter bar, time between statuses) and change them widget by widget
- **Canvases**: lay out record cards, notes, frames, headings and images on a board in your Spaces, joined by arrows, and change them item by item; make banners, posts, slides and templates in HTML and CSS that people edit on the board
- **Apps**: create Mini Apps
- **Tasks**: open a Focus Center task and its comments
- **Usage tracking**: the tokens of a session that works on a Jeraya item are counted on that item (see below)

### Commands

| Command | What it does |
|---|---|
| `/jeraya:setup` | Connect your Jeraya account |
| `/jeraya:skill [name]` | List your skills, or load one |
| `/jeraya:integration [name]` | List integrations, or show one's functions |
| `/jeraya:script <module id> [function]` | Read a script module, or run a function |
| `/jeraya:table [name] [request]` | List tables, show one, query, count, aggregate or edit records |
| `/jeraya:record baseId,tableId,recordId [request]` | Open a record from its copied reference, read its updates, post an update (mentions, files, images, videos) or edit it |
| `/jeraya:dashboard create <what to show>` | Build a dashboard of your tables, or `edit <id> <change>`, `list` |
| `/jeraya:canvas create <what to map or design>` | Map a process, project or how records relate on a canvas, or design a banner, post or template, or `edit <id> <change>`, `read <id>`, `list` |
| `/jeraya:app <name> [purpose]` | Create a Mini App wired to your tables and integrations |
| `/jeraya:task <task id> [request]` | Open a Focus Center task, link the session to it and work on it |

The `jeraya` skill loads on its own whenever you mention Jeraya, so you can also just ask.

### Usage tracking

When you give Claude a Jeraya task, record, skill, automation, script or app to work on, the session is linked to it (`linkAgentSession`). From then on, at the end of each turn the plugin reads the session's transcript on your computer and sends the token counts of each reply to Jeraya. Base owners and admins see them in the base's **Usage** tab, per member and per item, with an equivalent cost.

- **Only counts are sent**: reply id, model, time and token numbers. Never your prompts, Claude's replies, or file contents.
- **Only linked sessions** are reported. A session that never touches a Jeraya item sends nothing.
- Tokens used before the link in the same session count on the first item.
- The plugin keeps a per-session report key in its data folder (readable only by you). It can only add usage for that session, and it expires after 30 days.
- Claude Code only (terminal, desktop app, IDEs): Claude Desktop chat and claude.ai have no plugin hooks.
- To turn it off, disable the plugin's hooks, or uninstall the plugin.

## Layout

```
.claude-plugin/
  marketplace.json   the jeraya marketplace (this repo)
  plugin.json        the jeraya plugin manifest
.mcp.json            the Jeraya MCP server (OAuth, no token in the config)
skills/              setup, skill, integration, script, table, record, task, app, pages, dashboard, canvas, jeraya
hooks/hooks.json     SessionStart: re-sync skills (only if ~/.jeraya/config.json exists), give Claude its session id
                     PostToolUse (linkAgentSession), Stop, SessionEnd: report token use
scripts/
  sync-skills.mjs    sync your Jeraya skills; --dir <path> for other agents
  usage-hook.mjs     token usage reporting for linked sessions
  lib/               agent-neutral config + MCP client
```

## Uninstall

```bash
claude plugin uninstall jeraya@jeraya
claude plugin marketplace remove jeraya
rm -rf ~/.jeraya ~/.claude/skills/jeraya-*
```

## License

[MIT](LICENSE)
