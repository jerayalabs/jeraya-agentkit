---
name: dashboard
description: Create or change a native Jeraya dashboard - metric numbers, bar/line/pie charts, tables and kanbans of the user's Jeraya tables, with a filter bar, and how long records take between two statuses (read from revision history) - that users open in the Jeraya app's Dashboards. Use for "/jeraya:dashboard create <what to show>", or when the user asks for a Jeraya dashboard, report, KPIs or charts of their tables. For a custom React page or one that calls integrations, use the `pages` skill instead.
argument-hint: create <what to show> | edit <dashboardId> <change> | list
---

Use the Jeraya MCP connector (its tools have a prefix that depends on the app, such as `mcp__plugin_jeraya_mcp__<tool>` in Claude Code). The tool names below are the bare names. If the tools are not available, tell the user to run `/jeraya:setup` and stop.

First call `getDashboardGuide`. It is the only source for the widget format: follow it exactly.

`$ARGUMENTS` starts with the action. If it is empty, ask what the dashboard should show and stop.

## create <what to show>

1. **Find the data.** `getTablesList`, then `getTableSchema` for each table you need: field titles, types and views. If a needed table or field does not exist, say so and ask; don't invent one.
2. **Plan** in a few lines and show it to the user if the request was vague: a row of metrics (totals, counts) at the top, charts under them (by category, over time with `dateBucket`), then a table or kanban of the records, and a filter bar (a date range, a select field) when it helps.
   - **Questions about time or speed** ("how long does review take", "what makes the process slow", "where do pieces get stuck") are answered with a `duration` (time between two values of a Status or select field, from the records' revision history), not with a date field the table doesn't have. Don't ask the user to add timestamp fields or automations for this.
   - For a process, time each handoff that matters (one widget per pair of steps, e.g. Writing → In Review, In Review → Scheduled), then show where the time goes:
     - metrics: the average time per step **with `includeOpen: true`**, so records still stuck in the step count (an average of finished records only hides the slow ones), next to the completed-only average (`includeOpen: false`): together they show whether the step is slow to do or slow to be picked up. Add the longest current wait (`includeOpen` + `max`, filtered to records in the step);
     - charts: the time per record still in the step (groupBy the title, `max`, `includeOpen`), by a category field (Format, owner…) or by `$started_by` / `$ended_by` (who handed it over, who finished it), with `includeOpen`; and over time by `$ended_at` with `dateBucket` week or month (completed records only);
     - say in each title whether it includes records still waiting;
     - a table or kanban of the records still in the slow step, so the user can act on them.
   - Pick the unit from the numbers: `hours` for steps done the same day, `days` for longer ones.
3. **Create it in one call**: `createDashboard` with `name`, `widgets` and `filters` (and `parentId` from `listMenu` to put it in a Spaces folder). Fields are given by title. Leave out widget `id` and `layout`: the server fills them in.
4. **Check the answer.** It is refused with a list of problems if a table, view or field is wrong: fix them and call again. Once saved, `data` shows each data widget's numbers: fix any widget with an `error` with `updateDashboard`, and look for numbers that make no sense (an empty chart, a total of 0). A timed widget with a count of 0 means no record went from "from" to "to" in Jeraya (wrong pair of steps, or the history starts after these changes): say so rather than showing an empty widget.
5. **Show it**: give the user `appUrl` and say in one line what each widget shows.

## edit <dashboardId> <change>

`readDashboard` (with `includeData` to see the numbers), then `updateDashboard` with only what changes: `upsertWidgets` (with the widget's `id` to change it; fields you leave out are kept; without `id` to add one), `removeWidgetIds`, `filters` (replaces the filter bar), `name`. Check `data` the same way.

## list

`listDashboards`: show name, id and appUrl in a table.

`deleteDashboard` removes a dashboard for good: only on the user's explicit request, after confirming which one.
