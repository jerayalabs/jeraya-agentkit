---
name: canvas
description: Create, read or change a Jeraya canvas - a board in the base's Spaces where record cards from the user's tables, notes, frames, headings, images and Jerx designs are laid out and joined by arrows - to map a process, a project, an org or how records relate, or to make banners, posts, cards and templates people can edit. Use for "/jeraya:canvas create <what to map or design>", or when the user asks for a Jeraya canvas, board, map, flow or diagram of their records, or for a banner, social post, card, poster, slide or design template in Jeraya. For charts and numbers use the `dashboard` skill instead.
argument-hint: create <what to map or design> | edit <canvasId> <change> | read <canvasId> | list
---

Use the Jeraya MCP connector (its tools have a prefix that depends on the app, such as `mcp__plugin_jeraya_mcp__<tool>` in Claude Code). The tool names below are the bare names. If the tools are not available, tell the user to run `/jeraya:setup` and stop. If the other Jeraya tools are there but `createCanvas` is not, the user's Jeraya server does not have canvases yet: say so and stop. If `createCanvas` is there but `getCanvasDesignGuide` is not, or the `jerx` item type is refused, that server does not have Jerx designs yet: say so, and don't replace the design with notes or text.

`$ARGUMENTS` starts with the action. If it is empty, ask what the canvas should show and stop.

## What a canvas is

A canvas lives in the base's Spaces sidebar, next to tables and dashboards. People open it in the app, drag things around, write on it and connect items; it saves as they go. It holds:

| Item | What it shows | Fields |
|---|---|---|
| `record` | A live card of a record from a table of **this base**: its title, a line of its long text, its select tags and people. Double-click opens the record. | `tableId`, `rowId` (the record's primary key, `Id` in `queryRecords`), `color` |
| `note` | A sticky note with a title and text | `title`, `text`, `color` |
| `frame` | A titled area that groups items, drawn under them | `title`, `width`, `height`, `color` (brand by default), `square`, `solid`, `noBorder`, `transparent` |
| `text` | A heading written on the board | `text` (plain text, new lines kept), `size`: `body`, `heading` (default), `title`, `display` |
| `image` | A picture | `src` (an https URL), `width`, `height`, `name` |
| `jerx` | A design written in Jerx with Tailwind classes: a banner, social post, card, poster, slide, mock screen or small clickable mock-up | `code`, `width`, `height` (600×400 by default), `name` |
| `html` | An older design in HTML and CSS. Read and change the ones already there; make new designs as `jerx`. | `html`, `css`, `width`, `height`, `name` |

**Links** are arrows between two items: optional `label`, `dashed`, `arrow` (`end` by default, `both` or `none`), and the sides they leave from and reach (`fromSide`/`toSide`: `t`, `r`, `b`, `l`, picked from where the items are when left out).

Colours: `none`, `brand`, `red`, `orange`, `yellow`, `green`, `blue`, `purple`, `gray`.

**Locked** canvases are view only for everyone until someone unlocks them. The tools refuse to change a locked canvas unless the call passes `locked: false`, which unlocks it: only do that when the user asked to change that canvas.

## Placing things

Positions are board units: `x` to the right, `y` down, the top-left corner of the item. The board has no edges; negative values are fine.

- **Leave `x`/`y` out** and items are placed for you: in rows of four, left to right in the order you list them, below everything already on the board. Inside a frame (`frame`: the frame's id, or the `key` of a frame added in the same call) they are laid out in the frame, below what is already in it, and the frame grows to hold them. A new frame without `width`/`height` is sized to fit what you put in it.
- **Give `x`/`y`** when the layout carries meaning (a flow, a timeline, columns). Sizes to plan with: record card 280×130, note 260 wide and about 110 high (more with long text), heading 240×44 (`title` about 56 high, `display` about 80), frame 560×360 and design 600×400 unless given. Leave about 120 across and 60 down between items so arrows and their labels have room. Put a frame's items at least 40 inside its edges and 60 below its top, where its title sits.
- Automatic placement ignores arrows: an arrow runs straight across anything placed between its two ends. When items are joined by arrows, give `x`/`y`, or list them so each arrow joins neighbours, and put the notes that explain a card below it (with `x`/`y`) rather than beside it in the row. Check the answer's places before showing the board.
- In one call, give each new item a `key` and use the keys in `links` and `frame`. The answer's `keys` maps each key to the new item's id.
- Moving a frame in the app does not move what is inside it, and the tools don't either: when you move a frame with `update`, move its items by the same amount.

## Designs (`jerx` items)

A design is a small Jerx program: React-style markup with Tailwind v4 classes, drawn by the app at exactly `width`×`height`. Pick the size from its use: 1080×1080 social post, 1200×630 link preview, 1280×720 slide, 600×400 card.

- **Call `getCanvasDesignGuide` first**, once per session: Jerx looks like React and JavaScript but is neither, and only what the guide lists exists. Don't write a design from memory of React.
- The code is one program: optional `const` lines, then the markup at the top level. No `import`, no `export`, no `App` function, no `style`, no `<script>`. Lowercase tags are HTML, capitalized tags are Jerx components.
- Make the top element fill the item: `<div className="h-full w-full ...">`. Size text and boxes in pixels for that screen (`text-[96px]`, `p-20`, `h-[520px]`); media queries (`sm:`, `md:`) measure the person's window, so don't use them.
- Pick your own colours (`bg-slate-900`, `text-[#f5c518]`): the design then looks the same in light and dark mode. Plain HTML tags have no look until you give them classes.
- Write class names whole. `{"bg-" + color}` makes no CSS; `{on ? "bg-emerald-500" : "bg-slate-200"}` does.
- Pictures: `<img src="https://…" alt="" className="h-64 w-full object-cover" />`, with the https address written in the code, or a local file's `url` from `uploadFile`. Classes can't load files: no `bg-[url(...)]`, and no fonts from elsewhere.
- States work, so a design can be a clickable mock-up (tabs, a counter, a form that goes nowhere). It has no modules: it can't read tables, call scripts or save anything.
- The code holds 200,000 characters, and a whole canvas 2 MB.
- Mistakes are refused with their line and the fix, and nothing is saved: correct them all and send the whole call again.
- **People use it on the board**: a double-click lets them try its buttons and tabs; "Edit Jerx code" in its menu opens the code next to a live preview.
- To change a design, read it first with `readCanvas` (it returns `code`): someone may have edited it. Then `update` it by `id` with the whole new `code`; what you leave out (size, name) is kept. Build on the code you read, not on the one you first wrote, or you undo their work. The answers of `createCanvas` and `updateCanvas` leave the code out.
- For variants of a template, or one design per record, add one item per variant with the same code and other words. The words are copied in: they don't follow the record afterwards.
- Older `html` items: change them as before (`update` with the whole new `html` or `css`, building on what `readCanvas` returned), unless the user asks to turn one into a `jerx` design.

```json
{
  "type": "jerx", "key": "promo", "name": "Autumn launch post", "width": 1080, "height": 1080,
  "code": "<div className=\"h-full w-full flex flex-col justify-center gap-10 bg-slate-900 p-20 text-white\">\n  <img src=\"https://…/hero.jpg\" alt=\"\" className=\"h-[520px] w-full rounded-[32px] object-cover\" />\n  <h1 className=\"text-[96px] leading-none font-bold\">Autumn launch</h1>\n  <p className=\"text-4xl opacity-80\">Out on 4 October</p>\n</div>"
}
```

## create <what to map or design>

1. **Find the content.**
   - Records: `getTablesList`, `getTableSchema`, then `queryRecords` (`sort: []`) for the records and their `Id`. Records must be in the canvas's base, and the table tools read only the base the connection belongs to: make record canvases there (leave `baseId` out). Pick the records that matter: a board of 200 cards is unreadable, so filter, or show a summary with notes and offer the rest.
   - Images: a local file goes up with `uploadFile` (Library, see the `jeraya` skill), then its `url` is the `src`. Give `width`/`height` in the image's proportions, about 300 to 500 across.
2. **Plan the layout** in a few lines, and show it to the user if the request was vague:
   - **a process or flow**: steps left to right with arrows, one frame per phase, notes under the steps that need explaining;
   - **a project or plan**: a heading, one frame per stream or week, records as cards inside, arrows for dependencies;
   - **how records relate** (accounts and deals, people and teams): the central records in the middle, related ones around them, labelled arrows (`owns`, `blocks`, `reports to`);
   - **a brainstorm or retro**: one frame per column, notes in each, colours for themes;
   - **a design** (banner, post, slide, template, mock screen): one `jerx` item per design, variants side by side. Take colours and logo from the user's brand when they have given one; otherwise pick them and say so.
   Start a map with a `text` heading (`size: title`) above everything. A single design needs none.
3. **Create it in one call**: `createCanvas` with `name`, `items`, `links` (and `parentId` from `listMenu` to put it in a Spaces folder). A wrong table, a missing record field, a bad image URL or a mistake in a design's code is refused with a message and nothing is created: fix it and call again.
4. **Check the answer**: it lists every item with its place and size. Look for overlaps and for items left outside their frame, and fix them with `updateCanvas`.
5. **Show it**: give the user the `url` and say in one or two lines what is on the board. You can't see how a design looks from the answer: check its sizes add up to its `width`×`height`, and ask the user to open it. Tell them they can double-click it to try it, and edit its code from its menu.

## edit <canvasId> <change>

1. `readCanvas` for the items' ids, places and sizes, and the links' ids.
2. `updateCanvas` with only what changes, all in one call:
   - `add`: new items (same fields as in create, with `key` and `frame`);
   - `update`: `{ id, ...fields }`; only the fields you give change; `x`/`y` move it;
   - `remove`: item ids; their arrows go with them. Removing a record card only takes it off the board: the record stays in its table;
   - `links` to add arrows, `unlink` with arrow ids to remove them;
   - `locked: true` / `false`.
   Changes to items you did not touch are kept, and an edit made in the app between your read and your write is not lost: the tool reads the board again and redoes your changes. One exception: the `code` (or an older design's `html` or `css`) you send replaces a design's whole code, with any edit made to it since you read it. Read it right before you update it.
3. Text written on the board in the app can be rich (bold, sizes, colours). Changing a `text` item's `text` replaces it with plain text: say so when you change one that had formatting.
4. Someone who has the canvas open in the app sees "Someone else changed this canvas" on their next change, and picks a version. "Load their version" drops their last change, "Keep mine" drops yours. An open board does not show your change by itself: tell the user, if they may have it open, to reload it before touching it.

## read <canvasId>

`readCanvas`, then describe the board: its sections (frames), what each holds, and the arrows between them, rather than listing coordinates. For a design, say what it is, its size and its words, not its code. For record cards, `getRecord` gives the record's fields when the user asks about them.

## list

`listMenu` and keep the items of type `CANVAS`: show name, id and the folder they are in.

Canvases are deleted from the app's sidebar (the canvas's menu, Delete canvas): there is no tool for it. Deleting a canvas keeps the records that were on it.
