---
name: setup
description: Connect the Jeraya plugin to your Jeraya account, in chat, Cowork, the Chrome side panel or Claude Code (one click in the browser, no token to copy). Use when the Jeraya tools are missing or need another base.
---

Connect the user to Jeraya. The plugin already includes the Jeraya MCP server (`https://api.jeraya.com/mcp`); it signs in with OAuth, so the user never copies a URL or a token.

If the Jeraya MCP tools are already available, call `listSkills` to confirm the connection works, tell the user they are connected, and stop. If they want another base, give the steps below to disconnect and connect again.

Otherwise give the user only the steps for the app they are in, in a few short lines. If you can't tell which one it is, ask.

**Chat, Cowork, or the Claude side panel in Chrome**

1. Open https://claude.ai/customize/plugins/yours (in the desktop app: **Plugins**, or **Customize > Plugins**) and open **jeraya**.
2. Under **Connectors**, add or connect the Jeraya connector. On Team and Enterprise plans an Owner adds it for the organization first.
3. The Jeraya "Connect" page opens (sign in to Jeraya first if asked): pick a base and click **Allow**.
4. Start a new chat or task: plugins and connectors load when it starts.

**Claude Code**

1. In a terminal, run `claude`, then type `/mcp` on its own (no arguments). In the list, pick **plugin:jeraya:mcp** and choose **Authenticate**. (In the desktop app's Code tab, `/mcp` only takes `reconnect`, `enable` or `disable`, so use the terminal for this step. The sign-in is shared with the Code tab.)
2. The browser opens the Jeraya "Connect" page (sign in to Jeraya first if asked): pick a base and click **Allow**.
3. Back in Claude, the Jeraya tools are ready (in the Code tab, start a new session or run `/mcp reconnect plugin:jeraya:mcp`). Try `/jeraya:skill`.

You cannot start the sign-in yourself; only the user can. Never ask for a token or a callback URL.
