---
name: script
description: Write, read, change or run a Jeraya script - TypeScript that calls Jeraya integrations (#telegram, #gmail, #tables...), runs on a schedule or a trigger, and exposes functions the AI agent can call. Use when the user asks to build, write, fix or run a Jeraya script, or to add a script to a skill.
argument-hint: [script id] [function name]
---

Use the Jeraya MCP connector (its tools have a prefix that depends on the app, such as `mcp__plugin_jeraya_mcp__<tool>` in Claude Code). The tool names below are the bare names.

## Read or run a script
- `$ARGUMENTS` starts with a script id: call `readScript` with it and show the code and the exported function names.
- A second word is the function name: confirm the inputs with the user, then call `runScript` (`script_id`, `scriptName`, `inputs` as an object). `runScript` can have side effects: never run it without that confirmation.
- There is no tool that lists scripts. `skill-details` lists the scripts attached to a skill, with their `script_id`.

## Write a new script or change one
Read [reference.md](reference.md) before writing any code: it is the Jeraya script API, and it is the only source for it. Then follow these phases in order.

1. **Understand the request.** A word with `#` (`#telegram`, `#gmail`) names an integration. Ask the user only for what you cannot look up: table ids, chat ids, the schedule, which skill the script belongs to.
2. **Discover every integration you will call.** Never guess a function name, input or output.
   - `getIntegrationFunctions` with the integration slug lists its actions and triggers (`listIntegrations` lists the slugs).
   - `integrationFunctionDetails` for each function you will use. Its inputs say which keys exist, which are required and their types; its outputs say what to destructure. Only call it for the functions you need.
3. **Write the code** following reference.md.
4. **Save it.**
   - New script for a skill: `createScript` with `name`, `code`, `description` and `skill_id` (the "Skill id" at the end of `skill-details`). The script then shows in the skill's files.
   - New standalone script: `createScript` without `skill_id`.
   - Change a script: `readScript` first, then `updateScript` with the full new `code`. `code` replaces the whole source.
5. **Test it** when the user agrees: `runScript` with realistic inputs. On an error, read the hint in the result (it names the line for compile errors and lists `availableFunctions` for a wrong name), fix it with `updateScript`, and run again.
6. **Report** the `script_id`, the functions the agent can call, and what each needs as inputs.

`deleteScript` removes a script for good: only on the user's explicit request, after confirming which one.
