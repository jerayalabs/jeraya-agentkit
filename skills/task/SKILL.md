---
name: task
description: Work on a Jeraya Focus Center task from its id (/jeraya:task taskId [what to do]). Reads the task and its comments, links this session to it so the tokens used are counted on the task, then does the work. Use when the user pastes a Jeraya task id or asks to work on a Jeraya task.
argument-hint: taskId [what to do]
---

Use the Jeraya MCP connector. If its tools are not available, tell the user to run `/jeraya:setup` and stop.

## 1. Link the session

`$ARGUMENTS` starts with the task id, then an optional request: `8b77377f-39ed-4516-bb3b-6f969fee3c2b finish the draft`. A leading `/jeraya:task` may be pasted too: ignore it.

Call `linkAgentSession` first, with:
- `clientSessionId`: the Jeraya session id from the start of this session (the line "Jeraya session id: ...").
- `targets`: `[{ "type": "task", "id": "<taskId>" }]`.

This counts the tokens of this session on the task, for the workspace owner's usage dashboard. If there is no Jeraya session id (the plugin hooks are off), skip this step. If the tool says the task is not found, say so and stop.

## 2. Read it

Call `getTask` with `taskId`. Show the title, status, priority, due date and the last 3 comments, then:
- With a request in `$ARGUMENTS`, do it.
- Without one, ask what to do.

## Notes

- The session can only be linked to a task the user can see in Jeraya.
- When the user moves on to another task, record, skill or automation, call `linkAgentSession` again with the new target.
- Never show the report key or other fields the link returns; the plugin handles them.
