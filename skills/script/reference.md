# Jeraya script API reference

A Jeraya script is a TypeScript module with one `export default class`. Jeraya compiles it with esbuild and runs it in a sandbox. The class holds:

- Public methods: the functions the AI agent and the user can run with `runScript`. Every public method is runnable, with or without `@LlmMeta`.
- Trigger declarations: `@Schedule`, `@OnTrigger` and `@Webhook` on a method make that method run on a schedule, an integration event or a webhook call, once the script is activated.
- Helper methods: anything else, named with a leading `_` so they are not offered as runnable functions.

```typescript
export default class Main {
  @Schedule("0 8 * * *") // every day at 08:00
  async morningReport() {
    // Runs on the schedule
  }

  @LlmMeta({
    name: "Notify Managers",
    description: "Send a notification to the managers",
    inputSchema: { message: z.string() },
  })
  async notifyManagers(inputs) {
    // Business logic
  }
}
```

## Structure rules
- Always `export default class <Name> { ... }`. Not standalone exported functions, not `export default { ... }`.
- Every public method takes one argument: the `inputs` object passed to `runScript`, or, for a method with a trigger declaration, the trigger's data. Return a plain JSON-serialisable object.
- Names starting with `_` are left out of the script's function list: use them for helpers (`async _formatRow(row) {}`), never for a method the agent must call.
- Don't put logic in a `constructor`: it runs before `this._app` is attached.

## What `this` gives you
The runtime attaches these to the class instance before calling any method:

| API | Use |
|---|---|
| `this._app.importTools(...slugs)` | Load integrations. Returns an object keyed by slug. |
| `this._app.describe(title, description, data?)` | Log a step in the run's log. Call it before every integration call. |
| `this._app.import(name)` | Load an allowed npm module: `lodash`, `zod`, `date-fns`, or the `agentic` tool. Anything else throws. |
| `this._payload` | The payload the run started with (webhooks, triggers). |

`this._importTools(...)` and `this._describe(...)` are shortcuts for the same two calls. Prefer the `this._app.` form.

Globals available without importing: `z` (zod), `fetch`, `URLSearchParams`, `FormData`, `console` (its output is returned with the run), and the Node builtins `path`, `url`, `util` and `querystring`. No file system, no `process`, no other `require`.

### Importing integrations
```typescript
const { telegram, gmail } = await this._app.importTools("telegram", "gmail");

// A slug with a hyphen needs an alias
const { "google-search": googleSearch } = await this._app.importTools("google-search");
```
Only import the integrations the method actually calls.

### Logging steps
```typescript
await this._app.describe("Fetch pending orders", "Reading orders with status Pending");
```

## Calling integration functions
Before writing a call, look the function up with `integrationFunctionDetails`:

1. **Inputs are strict.** Pass exactly the keys in the function's inputs, with their types (a `number` stays a number: Telegram's `chat_id` is a number, not a string). An unknown key fails the call with an `Input Error`.
2. **Outputs.** Destructure what the outputs describe: `tables.getRecords` returns `{ list }`, `gemini.generate` returns `{ text }`.
3. **Auth.** An integration that needs an account uses the base's connection for it. When the user has several connections and gives you one's id, add it as a top-level `auth_id` key; it is removed before the inputs are checked.
4. **Guard empty results** right after reading data, before using it.

```typescript
const { list: orders } = await tables.getRecords({
  tableId: "tbl_123",
  where: "(Status,eq,Pending)",
});

if (!orders || orders.length === 0) {
  await this._app.describe("No orders", "Nothing to process, stopping");
  return { status: "skipped", reason: "no_orders" };
}
```

## Triggers
Declare a trigger on the method it should run. Activating the script registers every declaration; deactivating it removes them. Each declared method is a trigger of its own: a script can have several schedules, webhooks and events, each running its own method.

| Declaration | Runs the method | The method receives |
|---|---|---|
| `@Schedule("0 8 * * *")` | On a cron schedule (minute hour day month weekday; a 6th leading field adds seconds) | `{ timestamp, cronExpression }` |
| `@OnTrigger("tables.onRecordCreated", { tableId: "tbl_123" })` | When an integration trigger fires: `"<integration>.<trigger>"` plus that trigger's inputs | The trigger's output |
| `@Webhook()` | When the script's webhook URL is called | The request body |

One method can carry several declarations, for example to run on both new and updated records:

```typescript
@OnTrigger("tables.onRecordUpdated", { tableId: "tbl_123" })
@OnTrigger("tables.onRecordCreated", { tableId: "tbl_123" })
async onOrderChange(data) { … }
```

```typescript
export default class OrdersBot {
  @Schedule("0 8 * * 1-5") // weekdays at 08:00
  async weekdayReport() { … }

  @OnTrigger("tables.onRecordCreated", { tableId: "tbl_123" })
  async onNewOrder(record) { … }

  @Webhook()
  async onPayment(body) { … }
}
```

- **Find the trigger first.** `getIntegrationFunctions` lists an integration's triggers next to its actions, and `integrationFunctionDetails` gives a trigger's inputs and its output (what the method receives). A name that is not a trigger fails activation with the list of real ones.
- **Declarations go on public methods only:** not on `setup`, `constructor` or `_` helpers.
- **A scheduled or triggered method gets the trigger's data, not your inputs.** To reuse a public method on a schedule, give the schedule its own small method that calls it with fixed values (see the complete example).
- **Webhook URL:** activating the script returns `triggers` with each declaration; a `@Webhook` entry has `info.webhookUrl`.
- **Deactivate before you change a declaration.** Deactivating removes the triggers declared in the code *as it is then*: each trigger's cleanup runs (a table trigger deletes the webhook it created on the table). So to remove a declaration, rename its method or change its inputs (another `tableId`), deactivate the script first, then change the code, then activate it again. Changed the other way round, the old trigger stays and keeps firing.
- **Don't activate twice in a row.** Deactivate between two activations, or an event trigger can be registered twice and run its method twice.

`setup()` is still called on activation and deactivation (before the declarations) for one-off work. Don't register triggers by hand in it: a trigger registered there does not know which method to run, so when it fires Jeraya runs a method named `workflow`, and fails with `Function "workflow" not found in script` when there is none.

**Moving an older script to declarations** (its `setup()` calls `tables.onRecordUpdated(...)` or similar): deactivate the script while it still has the old code, so those triggers are removed; replace the calls in `setup()` with declarations on the method that should run (and delete `setup()` and any `workflow` method that only forwarded to it); then activate it again.

## `@LlmMeta`
Describes a public method for the AI agent: a readable name, what it does, and its inputs as zod fields (`z` is already declared). It is documentation only: it doesn't decide what can be called (every public method can be, and `_` helpers can't), and nothing checks inputs against it.

```typescript
@LlmMeta({
  name: string,
  description: string,
  inputSchema?: Record<string, ZodType>,
})
```
Put it on the methods the agent or the user calls with inputs. Leave it off a method that only runs from `@Schedule`, `@OnTrigger` or `@Webhook`: it gets the trigger's data, not inputs. Since `inputSchema` is not enforced, check the required inputs at the top of the method:

```typescript
if (!inputs?.channelId) throw new Error("channelId is required");
```

## Complete example
```typescript
const ARTICLES_TABLE = "tbl_123";
const DIGEST_CHAT = 5427110905;

export default class DailyDigest {
  // Every day at 08:00, publish the digest to the team chat
  @Schedule("0 8 * * *")
  async everyMorning() {
    return this.publishDailyDigest({ tableId: ARTICLES_TABLE, chatId: DIGEST_CHAT });
  }

  @LlmMeta({
    name: "Publish Daily Digest",
    description: "Summarises the articles marked Ready with Gemini and posts the digest to a Telegram chat",
    inputSchema: {
      tableId: z.string().describe("Table that holds the articles"),
      chatId: z.number().describe("Telegram chat id"),
    },
  })
  async publishDailyDigest(inputs) {
    const { tableId, chatId } = inputs ?? {};
    if (!tableId || !chatId) throw new Error("tableId and chatId are required");

    const { tables, gemini, telegram } = await this._app.importTools("tables", "gemini", "telegram");

    await this._app.describe("Fetch articles", "Reading the articles marked Ready");
    const { list: articles } = await tables.getRecords({ tableId, where: "(Status,eq,Ready)" });

    if (!articles || articles.length === 0) {
      await this._app.describe("Nothing to send", "No article is ready");
      return { status: "skipped", reason: "no_articles" };
    }

    await this._app.describe("Summarise", `Summarising ${articles.length} articles with Gemini`);
    const { text: summary } = await gemini.generate({
      prompt: `Summarise these articles into a short digest:\n${JSON.stringify(articles)}`,
    });

    await this._app.describe("Send to Telegram", `Posting the digest to chat ${chatId}`);
    await telegram.sendMessage({ chat_id: chatId, text: summary });

    return { status: "sent", articles: articles.length };
  }
}
```

## Checklist before saving
1. `export default class`, one per script.
2. Every integration and function was looked up with `getIntegrationFunctions` and `integrationFunctionDetails`; inputs use exactly the listed keys and types.
3. `this._app.describe(...)` before each integration call.
4. A guard right after each read that can come back empty.
5. `@LlmMeta` on each method the agent calls (not on trigger-only methods), and the required inputs checked at its top.
6. Triggers are declared with `@Schedule`, `@OnTrigger` or `@Webhook` on the method they run, each checked with `integrationFunctionDetails`; nothing is registered by hand in `setup()`. When changing the declarations of an active script, tell the user to deactivate it first.
7. Only the integrations a method calls are imported; helpers start with `_`.
8. Saved with `createScript` (with `skill_id` when it belongs to a skill) or `updateScript`.
