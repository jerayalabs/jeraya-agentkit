---
name: canvas
description: Create, read or change a Jeraya canvas - a board in the base's Spaces where record cards from the user's tables, notes, frames, headings, images and HTML + CSS designs are laid out and joined by arrows - to map a process, a project, an org or how records relate, or to make banners, posts, cards and templates people can edit. Use for "/jeraya:canvas create <what to map or design>", or when the user asks for a Jeraya canvas, board, map, flow or diagram of their records, or for a banner, social post, card, poster, slide or design template in Jeraya. For charts and numbers use the `dashboard` skill instead.
argument-hint: create <what to map or design> | edit <canvasId> <change> | read <canvasId> | list
---

Use the Jeraya MCP connector (`plugin:jeraya:mcp`; in Claude Code its tools are named `mcp__plugin_jeraya_mcp__<tool>`). The tool names below are the bare names. If the tools are not available, tell the user to run `/jeraya:setup` and stop. If the other Jeraya tools are there but `createCanvas` is not, the user's Jeraya server does not have canvases yet: say so and stop. If `createCanvas` is there but refuses the `html` item type, that server does not have designs yet: say so, and don't replace the design with notes or text.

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
| `html` | A design in HTML and CSS: a banner, social post, card, poster, slide, mock screen | `html`, `css`, `width`, `height` (600×400 by default), `name` |

**Links** are arrows between two items: optional `label`, `dashed`, `arrow` (`end` by default, `both` or `none`), and the sides they leave from and reach (`fromSide`/`toSide`: `t`, `r`, `b`, `l`, picked from where the items are when left out).

Colours: `none`, `brand`, `red`, `orange`, `yellow`, `green`, `blue`, `purple`, `gray`.

**Locked** canvases are view only for everyone until someone unlocks them. The tools refuse to change a locked canvas unless the call passes `locked: false`, which unlocks it: only do that when the user asked to change that canvas.

## Placing things

Positions are board units: `x` to the right, `y` down, the top-left corner of the item. The board has no edges; negative values are fine.

- **Leave `x`/`y` out** and items are placed for you: in rows of four, left to right in the order you list them, below everything already on the board. Inside a frame (`frame`: the frame's id, or the `key` of a frame added in the same call) they are laid out in the frame, below what is already in it, and the frame grows to hold them. A new frame without `width`/`height` is sized to fit what you put in it.
- **Give `x`/`y`** when the layout carries meaning (a flow, a timeline, columns). Sizes to plan with: record card 280×130, note 260 wide and about 110 high (more with long text), heading 240×44 (`title` about 56 high, `display` about 80), frame 560×360 and `html` design 600×400 unless given. Leave about 120 across and 60 down between items so arrows and their labels have room. Put a frame's items at least 40 inside its edges and 60 below its top, where its title sits.
- Automatic placement ignores arrows: an arrow runs straight across anything placed between its two ends. When items are joined by arrows, give `x`/`y`, or list them so each arrow joins neighbours, and put the notes that explain a card below it (with `x`/`y`) rather than beside it in the row. Check the answer's places before showing the board.
- In one call, give each new item a `key` and use the keys in `links` and `frame`. The answer's `keys` maps each key to the new item's id.
- Moving a frame in the app does not move what is inside it, and the tools don't either: when you move a frame with `update`, move its items by the same amount.

## Designs (`html` items)

Write a design as you would a small page, for a screen of exactly `width`×`height`. Pick the size from its use: 1080×1080 social post, 1200×630 link preview, 1280×720 slide, 600×400 card.

- `html` is what goes inside `<body>`; `css` is the stylesheet. `body`, `:root`, `vh` and `vw` mean the item, not the board. Media queries still measure the person's window: don't use them.
- **No scripts**: a `<script>` is refused, and event handlers, iframes and forms are removed. Animate with CSS `@keyframes`.
- Fonts: `@import` a Google Fonts URL at the top of `css`. Other imports are dropped.
- Pictures: https URLs, or a local file's `url` from `uploadFile`. Prefer `<img>` over a CSS background: it is easier to replace. Give it a fixed size and `object-fit: cover`, so a replacement of another shape fits. Never embed pictures as `data:` URIs: the `html` and the `css` hold 200,000 characters each, and a whole canvas 2 MB.
- **People edit it on the board**: they double-click, then write over any text, change its size, weight, alignment and colours, replace pictures or delete a part. An "Edit HTML and CSS" option opens the code. So keep each piece of text in its own element (`<h1>`, `<p>`, `<span>`), real text rather than text in an SVG or in CSS `content`, and nothing laid over it. Leave room for longer words, and don't use `!important`: the changes people make are inline styles, which it would beat.
- To change a design, read it first with `readCanvas` (it returns `html` and `css`): someone may have edited it. Then `update` it by `id` with the whole new `html` or `css`; what you leave out is kept. Build on the `html` you read, not on the one you first wrote, or you undo their work. Looks set on the board are in `style` attributes: to change one of those, change it there, not in the `css`. The answers of `createCanvas` and `updateCanvas` leave the code out.
- For variants of a template, or one design per record, add one item per variant with the same `css` and other words. The words are copied in: they don't follow the record afterwards.

```json
{
  "type": "html", "key": "promo", "name": "Autumn launch post", "width": 1080, "height": 1080,
  "css": "@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap');\nbody { height: 100vh; padding: 80px; display: flex; flex-direction: column; justify-content: center; gap: 40px; background: #0f172a; color: #fff; font-family: Inter, sans-serif; }\nimg { width: 100%; height: 520px; object-fit: cover; border-radius: 32px; }\nh1 { margin: 0; font: 700 96px/1.05 'Playfair Display', serif; animation: rise 0.8s both; }\np { margin: 0; font-size: 36px; opacity: 0.8; }\n@keyframes rise { from { opacity: 0; transform: translateY(24px); } }",
  "html": "<img src=\"https://…/hero.jpg\" alt=\"\"><h1>Autumn launch</h1><p>Out on 4 October</p>"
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
   - **a design** (banner, post, slide, template): one `html` item per design, variants side by side. Take colours, fonts and logo from the user's brand when they have given one; otherwise pick them and say so.
   Start a map with a `text` heading (`size: title`) above everything. A single design needs none.
3. **Create it in one call**: `createCanvas` with `name`, `items`, `links` (and `parentId` from `listMenu` to put it in a Spaces folder). A wrong table, a missing record field, a bad image URL or a script in a design is refused with a message and nothing is created: fix it and call again.
4. **Check the answer**: it lists every item with its place and size. Look for overlaps and for items left outside their frame, and fix them with `updateCanvas`.
5. **Show it**: give the user the `url` and say in one or two lines what is on the board. You can't see how a design looks from the answer: check its sizes add up to its `width`×`height`, and ask the user to open it. Tell them they can double-click it to edit it.

## edit <canvasId> <change>

1. `readCanvas` for the items' ids, places and sizes, and the links' ids.
2. `updateCanvas` with only what changes, all in one call:
   - `add`: new items (same fields as in create, with `key` and `frame`);
   - `update`: `{ id, ...fields }`; only the fields you give change; `x`/`y` move it;
   - `remove`: item ids; their arrows go with them. Removing a record card only takes it off the board: the record stays in its table;
   - `links` to add arrows, `unlink` with arrow ids to remove them;
   - `locked: true` / `false`.
   Changes to items you did not touch are kept, and an edit made in the app between your read and your write is not lost: the tool reads the board again and redoes your changes. One exception: the `html` or `css` you send replaces a design's whole code, with any edit made to it since you read it. Read it right before you update it.
3. Text written on the board in the app can be rich (bold, sizes, colours). Changing a `text` item's `text` replaces it with plain text: say so when you change one that had formatting.
4. Someone who has the canvas open in the app sees "Someone else changed this canvas" on their next change, and picks a version. "Load their version" drops their last change, "Keep mine" drops yours. An open board does not show your change by itself: tell the user, if they may have it open, to reload it before touching it.

## read <canvasId>

`readCanvas`, then describe the board: its sections (frames), what each holds, and the arrows between them, rather than listing coordinates. For a design, say what it is, its size and its words, not its code. For record cards, `getRecord` gives the record's fields when the user asks about them.

## list

`listMenu` and keep the items of type `CANVAS`: show name, id and the folder they are in.

Canvases are deleted from the app's sidebar (the canvas's menu, Delete canvas): there is no tool for it. Deleting a canvas keeps the records that were on it.
