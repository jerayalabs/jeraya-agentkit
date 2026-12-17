---
name: skill
description: List Jeraya skills, load one by name, run its scripts, or add a new script to it
argument-hint: [skill name]
disable-model-invocation: true
---

Use the Jeraya MCP connector (`plugin:jeraya:mcp`).

- If `$ARGUMENTS` is empty: call `listSkills` (no arguments) and show a markdown table (Name, Description, Status, Updated), newest first, with the total count below.
- If `$ARGUMENTS` is set: call `skill-details` with `skill_name` = `$ARGUMENTS`. If it is not found, call `listSkills` and suggest the closest names. Before following the skill's instructions, link the session to it so its tokens are counted there: call `linkAgentSession` with `clientSessionId` = the Jeraya session id from the start of this session and `targets: [{ "type": "skill", "id": "<the skill's id>" }]` (skip when there is no Jeraya session id). Then follow the instructions.

## The skill's files and scripts
`skill-details` ends with a "Files" section and the line `Skill id: <id>`. Each Jeraya script in Files has a `script_id` and the names of its functions.

- Read a file or a script's code: `readSkillFile` with `skill_name` and the file name.
- References in the skill's text look like `<file://ID name="…" />` (a file) and `<skill://ID name="…" />` (another skill: load it with `skill-details` and that name).

## Run a script of the skill
1. Pick the script and the function from the Files section. When the skill's instructions say which to use and with what, follow them.
2. If the inputs are unclear, `readScript` with the `script_id` shows the code: the function's `@LlmMeta` describes its inputs.
3. Confirm the inputs with the user, unless the skill's instructions already give them. A script can send messages or change data.
4. Call `runScript` with `script_id`, `scriptName` = the function name and `inputs` as an object (not a string), e.g. `{ "chatId": 42 }`.
5. Show the result. On an error, the result has a hint (for a wrong name it lists `availableFunctions`). If the script itself is broken and the user wants it fixed, follow "Add or change a script" below.

## Add or change a script
When the user asks to add a script to the skill, or the skill needs one that does not exist yet:

1. Load the `script` skill (`/jeraya:script`) and its `reference.md`. Write the code exactly as it says, and look up every integration function with `getIntegrationFunctions` and `integrationFunctionDetails` first.
2. New script: `createScript` with `name`, `code`, `description` and `skill_id` = the skill's id (the `Skill id` line of `skill-details`). Use a short name not already in the Files section; the tool refuses a name the skill already has.
3. Existing script: `readScript`, then `updateScript` with `script_id` and the full new `code`.
4. Call `skill-details` again: the script is now in the Files section with its functions. Offer to test it with `runScript` (see above).
5. If the skill's instructions should tell future runs when to use the script, give the user the sentence to add in the skill editor (they can drag the script from the Files panel into the text). Don't rewrite the skill's content with `updateFlow`: it is stored as editor blocks, not the Markdown you read, and replacing it can break the skill.

If the connector is not available, say the Jeraya MCP is not connected and stop.
