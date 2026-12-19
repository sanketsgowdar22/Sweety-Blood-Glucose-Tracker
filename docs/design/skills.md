# Sweety – UI Skills: interactive, aesthetic frontend and components

> **Purpose.** This file tells Antigravity (and you) how to turn Sweety's very simple interface into a distinctive, accessible, pleasant one, without changing any behaviour. Save it as `docs/design/skills.md`. It is used by section 23 of `docs/build/BUILD_EXTENDED.md` (`feature/ui-polish`) and by every later UI change (history page, chart, doctor screens).
>
> **If your Antigravity setup has a dedicated "skills" feature** that expects a specific folder or file format, copy this content into that format (check Antigravity's current documentation). The content works as plain instructions too: reference it in your project rules and in each UI prompt.

## 0. Ground rules

1. **Behaviour does not change.** API calls, response shapes and every validation message from `BUILD.md` section 7 stay exactly as they are. UI work only changes how things look, feel and are announced.
   - **Locked contract:** the five validation messages from `BUILD.md` section 7 and the accessible labels `Date`, `Time slot` and `Glucose value (mg/dl)` never change. React Testing Library tests find the controls by these names. If the design seems to need different wording, change the design, not the label.
2. **Plain CSS with CSS variables.** No UI kit (MUI, Chakra, Bootstrap, shadcn). Allowed additions: `lucide-react` (icons), the two font packages in section 4, and `recharts` (already planned).
3. **Mobile first.** Many people will log a reading on a phone, often just after a meal. Design for 390 px wide first, then enlarge.
4. **Accessibility is part of the design,** not a final polish step (section 12).
5. **Spend boldness in one place.** The memorable element is the **Day Rail** (section 6). Everything else is calm and disciplined.

---

## 1. Design direction (plan, reviewed against the brief)

**Subject.** A daily blood glucose log for a person with diabetes. They log up to four readings a day and check trends.

**Audience.** Patients of all ages, including older adults and people with low vision; sometimes the user is tired, in a hurry or anxious about a number. Later, doctors reading a patient's report.

**Primary job.** "Log this reading in under 10 seconds, and see where my day stands."

**Mood.** Calm, clear, trustworthy, not clinical-cold and not playful-childish. Numbers are the hero, so numbers must be large, steady and easy to compare.

**Plan review: defaults rejected and what was chosen instead**

| Default for a health app | Rejected because | Chosen instead |
|---|---|---|
| Cream background, serif display, terracotta accent | A very common generated look, unrelated to this subject | Cool paper background, deep ink, one blueberry accent |
| Dark page with a single neon accent | Hard to read for tired or low-vision users; wrong mood | Light default with a considered dark theme |
| Everything as identical rounded cards with the same shadow | No hierarchy, looks like a template | Mostly lines and spacing; three radii by importance; elevation only for floating things |
| Big number + gradient stat tiles on reports | Generic dashboard look | A **range bar** that shows lowest, average and highest on one line (section 8) |
| Red/green status colours only | Fails for colour-blind users and sounds alarming | Status shown by **icon + words + colour**, with neutral wording |
| Generic font stacks | No personality | Bricolage Grotesque for display, Atkinson Hyperlegible for text |

---

## 2. Design tokens (create `client/src/styles/tokens.css` first)

All colours, sizes and fonts come from variables. Components never use raw hex values. Verify every text/background pair reaches at least **4.5:1** contrast (3:1 for large text and UI borders) with a contrast checker; adjust a token, not a component, if one fails.

```css
:root {
  /* colour: neutrals */
  --paper: #F4F6FA;        /* page background */
  --surface: #FFFFFF;      /* panels, dialog, inputs */
  --ink: #1A2240;          /* main text (deep indigo-navy) */
  --ink-soft: #4B5573;     /* secondary text */
  --line: #D9DEEA;         /* borders and dividers */

  /* colour: brand */
  --brand: #3B3FB5;        /* blueberry: primary actions, links, active nav */
  --brand-strong: #2E3299; /* hover/pressed */
  --on-brand: #FFFFFF;

  /* colour: glucose status (always paired with an icon and a word) */
  --in-range: #0F7A57;   --in-range-bg: #E3F4EE;
  --low: #9A5200;        --low-bg: #FBEFD9;
  --high: #B42A52;       --high-bg: #FBE4EA;

  /* colour: errors reuse the high tones; focus ring is separate */
  --error: #B42A52;      --error-bg: #FBE4EA;
  --focus: #1F6FEB;

  /* chart identity colours, one per time slot (also differ by marker shape) */
  --slot-morning: #3B3FB5;
  --slot-breakfast: #0B7285;
  --slot-lunch: #9C36B5;
  --slot-dinner: #5F6B7A;

  /* type */
  --font-display: 'Bricolage Grotesque Variable', 'Trebuchet MS', system-ui, sans-serif;
  --font-body: 'Atkinson Hyperlegible', 'Segoe UI', system-ui, sans-serif;

  /* spacing (4 px base) */
  --s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 24px; --s-6: 32px; --s-7: 48px; --s-8: 64px;

  /* radius by importance, not one radius for everything */
  --r-sm: 6px;   /* inputs, chips, small buttons */
  --r-md: 12px;  /* rows, panels */
  --r-lg: 20px;  /* dialog / bottom sheet */

  /* elevation: only floating layers get a shadow */
  --shadow-float: 0 8px 28px rgba(26, 34, 64, 0.18);

  --tap: 44px;   /* minimum touch target */
}

@media (prefers-color-scheme: dark) {
  :root {
    --paper: #141A33;  --surface: #1D2442;
    --ink: #E8ECF8;    --ink-soft: #A9B2D0;  --line: #323B63;
    --brand: #9AA0FF;  --brand-strong: #B4B9FF; --on-brand: #141A33;
    --in-range: #5FD3A6; --in-range-bg: #17382F;
    --low: #F0B050;      --low-bg: #3A2E14;
    --high: #FF8FAE;     --high-bg: #3E1B29;
    --error: #FF8FAE;    --error-bg: #3E1B29;
    --focus: #7FB0FF;
    --slot-morning: #9AA0FF; --slot-breakfast: #5CC7D8; --slot-lunch: #D58CE8; --slot-dinner: #A9B4C4;
    --shadow-float: 0 8px 28px rgba(0, 0, 0, 0.5);
  }
}
```

**Glucose status rules.** Put thresholds in `client/src/constants.js` and reuse them for chips and the chart's reference band:

```js
export const RANGE = { LOW_BELOW: 70, HIGH_ABOVE: 180 }; // general reference values, adjustable
export function glucoseStatus(value) {
  if (value < RANGE.LOW_BELOW) return { key: 'low', label: 'Below range' };
  if (value > RANGE.HIGH_ABOVE) return { key: 'high', label: 'Above range' };
  return { key: 'in-range', label: 'In range' };
}
```

These are display aids, not medical advice. Add this line to the README and a small note in the reports UI: "Ranges shown are general references. Follow your doctor's advice." Use **neutral wording** ("Below range", "Above range"). Never use alarm language such as "Danger" or "Bad".

---

## 3. Base styles

```css
*, *::before, *::after { box-sizing: border-box; }
html { color-scheme: light dark; }
body {
  margin: 0; background: var(--paper); color: var(--ink);
  font: 400 1.0625rem/1.55 var(--font-body);   /* 17 px base: easy to read */
  -webkit-text-size-adjust: 100%;
}
h1, h2, h3 { font-family: var(--font-display); line-height: 1.15; margin: 0; letter-spacing: -0.01em; }
p { max-width: 68ch; }                           /* keep lines under about 70 characters */
.num { font-variant-numeric: tabular-nums; }     /* numbers line up in columns */

:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; border-radius: var(--r-sm); }
button, input, select, textarea { font: inherit; color: inherit; }

.visually-hidden {
  position: absolute; width: 1px; height: 1px; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
}
```

---

## 4. Typography

- **Display (headings, large numbers, wordmark):** Bricolage Grotesque.
- **Body and UI text:** Atkinson Hyperlegible, a typeface designed for legibility by people with low vision. It suits a health app and is clearly different from the display face.
- Install self-hosted fonts instead of linking to a font service: `npm i @fontsource-variable/bricolage-grotesque @fontsource/atkinson-hyperlegible` (check the exact package names on npm) and import them in `main.jsx`: the variable font once, and Atkinson weights 400 and 700.
- Always keep the fallback stacks from the tokens, and use `font-display: swap` behaviour (the packages do this).

**Type scale** (ratio about 1.25, 17 px base):

| Role | Size | Font | Weight |
|---|---|---|---|
| Page title (h1) | 2rem (32 px), 1.75rem on mobile | Display | 700 |
| Section title (h2) | 1.5rem | Display | 600 |
| Panel title (h3) | 1.25rem | Display | 600 |
| Reading value | 2rem | Display | 700, tabular numbers |
| Body | 1.0625rem | Body | 400 |
| Secondary / helper | 0.9375rem | Body | 400, `--ink-soft` |
| Button | 1rem | Body | 700 |

Use sentence case everywhere. Do not use all caps for labels, do not put a small label above every heading, and do not highlight a single word of a heading in another colour or style.

---

## 5. Layout and app shell

- Page container: `max-width: 960px; margin-inline: auto; padding: var(--s-5) var(--s-4);`. Breakpoints: 640 px and 1024 px, mobile first.
- **Navigation.**
  - Desktop (from 640 px): a top bar with the "Sweety" wordmark (display font, a small droplet icon), links *Readings*, *History*, *Reports*, and *Log out* on the right.
  - Mobile: a bottom tab bar with icon + text label for each page. Each tab is at least 44 px tall. The current page has `aria-current="page"` and a visible indicator that is **not colour only** (a filled icon or a top border).
  - Pick icons from `lucide-react` (for example Droplet, History, ChartLine); confirm the names exist in the installed version.
- Add a **skip link** ("Skip to content") as the first focusable element, one `<main id="main">` per page, and one `<h1>` per page. On route change set `document.title` (for example "Reports – Sweety") and move focus to the `<h1>`.
- Login and Register: one centred panel on the paper background, a short line under the title ("Log your glucose up to four times a day."), the password rule shown before typing ("At least 8 characters."), and a "Show password" toggle button (`aria-pressed`).

---

## 6. Readings page: the Day Rail (the one bold element)

The four time slots are a real sequence (morning to night), so a vertical **rail** is honest structure, not decoration. A filled node means logged; a hollow node means open.

```
 Thu 15 Oct 2026                         [ ‹ ]  [ Today ]  [ › ]   [ date ▾ ]
 ───────────────────────────────────────────────────────────────────────────
  ●  Morning (fasting)         96 mg/dl   ✓ In range              [Edit]
  │
  ●  After breakfast          182 mg/dl   ▲ Above range           [Edit]
  │
  ○  After lunch              + Add reading
  │
  ○  After dinner             + Add reading
 ───────────────────────────────────────────────────────────────────────────
  2 of 4 readings logged today
```

**Rules**

- The date heading is the h1-level title of the page, in display type. Previous/next day buttons and a native date input (with `max` set to today) control the day. "Next day" is disabled when the selected day is today.
- Each slot row: a time-of-day icon (for example Sunrise, Coffee, Sun, Moon from `lucide-react`), the slot label, then either the value (large, tabular numbers) with a **status chip**, or a quiet "Add reading" button.
- Status chip = icon + word + tinted background from the status tokens. For example: check icon + "In range". Never colour alone.
- Rows are separated by space and the rail line, not boxed in identical cards. Rows use `--r-md` only on hover/focus and when highlighted.
- Row actions: **Edit** and **Delete** as text buttons (`aria-label="Edit After lunch reading"` and so on). Keep both visible on mobile; do not hide them behind hover.
- The summary line "2 of 4 readings logged today" is plain text in `--ink-soft`.
- Clicking **Add reading** on an empty row opens the dialog with that slot and the selected date preselected. A header button "Add reading" opens it with the next empty slot preselected.
- Empty day: the rail still shows the four open slots, and the summary says "No readings for 15 Oct yet."

```jsx
// Illustrative: adapt to the existing components and data shape
function SlotRow({ slot, label, icon: Icon, reading, onAdd, onEdit, onDelete, highlight }) {
  const status = reading ? glucoseStatus(reading.value) : null;
  return (
    <li className={`slot-row ${reading ? 'is-logged' : 'is-open'} ${highlight ? 'just-saved' : ''}`}>
      <span className="slot-node" aria-hidden="true" />
      <Icon aria-hidden="true" size={20} />
      <span className="slot-label">{label}</span>
      {reading ? (
        <>
          <span className="slot-value num">{reading.value}<small> mg/dl</small></span>
          <span className={`chip chip-${status.key}`}>{status.label}</span>
          <button type="button" className="btn-text" onClick={() => onEdit(reading)} aria-label={`Edit ${label} reading`}>Edit</button>
          <button type="button" className="btn-text" onClick={() => onDelete(reading)} aria-label={`Delete ${label} reading`}>Delete</button>
        </>
      ) : (
        <button type="button" className="btn-ghost" onClick={() => onAdd(slot)}>Add reading</button>
      )}
    </li>
  );
}
```

Render the rows inside an ordered list (`<ol>`), because the order matters. Build the rail line with a CSS pseudo-element on the list, not with extra elements.

**Dates:** `new Date('2026-10-15')` is parsed as UTC and can show the wrong day. Parse `YYYY-MM-DD` by splitting it and calling `new Date(y, m - 1, d)`, then format with `Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })`.

---

## 7. Forms and the add/edit dialog

**Dialog.** Use the native `<dialog>` element with `showModal()`. It gives focus trapping and the Escape key for free.

- On desktop: centred, `--r-lg`, `--shadow-float`, max width 480 px. On mobile (under 640 px): a **bottom sheet**: full width, stuck to the bottom, rounded top corners only.
- On open: focus goes to the **value** field. On close (save, cancel or Escape): focus returns to the button that opened it.
- Title: "Add reading" or "Edit reading". Buttons: **Save reading** (create) or **Save changes** (edit), and **Cancel**. The primary button is disabled and shows "Saving…" while the request runs.
- jsdom (used by Vitest) does not implement `showModal`. Add this to `client/src/test/setup.js` so tests can render dialogs:

```js
HTMLDialogElement.prototype.showModal ||= function () { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close ||= function () { this.removeAttribute('open'); };
```

**Fields (always real `<label>` elements; the tests find controls by label)**

- **Date** (`<input type="date" max="{today}">`). Label: "Date".
- **Time slot**: a `<fieldset>` with `<legend>Time slot</legend>` containing four large radio options (a 2 × 2 grid on mobile), each with its time-of-day icon. This replaces a dropdown: it is faster to tap and shows all choices. Slots that already have a reading for that date show a small "Already logged" hint but remain selectable, so the server's message (`You already have an After lunch reading for this date.`) is still what the user sees.
- **Glucose value**: label "Glucose value (mg/dl)", `type="number"`, `inputMode="numeric"`, `min="40"`, `max="600"`, `step="1"`, with large − and + buttons (`aria-label="Decrease value"` and `"Increase value"`, 44 px targets). Arrow keys also change the value.
- Put `noValidate` on the `<form>` so the browser's own pop-up bubbles never replace the server's messages. The server is the source of truth (BUILD.md section 10).

**Errors**

- Show each server message directly under the field named in `error.field`, with `role="alert"`, linked by `aria-describedby`, and set `aria-invalid="true"` on that field. Include an icon so the message is not colour only.
- Errors without a field go in a box at the top of the form. After a failed save, move focus to the first invalid field (or the box).
- Clear a field's error as soon as the user edits that field.
- Use the exact message text from the server. Never rewrite it in the UI.

**Success.** Close the dialog, refresh the list from the server, show the toast "Reading saved." (or "Reading updated."), and flash the changed row once (section 10).

---

## 8. Reports and charts

**Layout.** One date picker at the top. Then:

- **Daily** is the main panel: title with the date, the stats, and the list of that day's readings with slot, value and status chip (same row style as the rail, read-only).
- **Month to date** and **Previous month** sit below it (side by side from 1024 px, stacked on mobile). Each shows its date range as the title (for example "1 Oct – 15 Oct 2026").
- Panels are separated by whitespace and a single `--line` border. Do not give every panel the same shadow.

**Stats: the range bar.** Instead of four equal tiles with big numbers, show one bar from the lowest to the highest reading with a marker at the average:

```
 Lowest 96  ●━━━━━━━━━━━━━◆━━━━━━━━━━━━━━━━●  Highest 182
                      Average 134.3
 12 readings
```

```jsx
function RangeBar({ lowest, highest, average }) {
  const span = highest - lowest;
  const pos = span === 0 ? 50 : ((average - lowest) / span) * 100; // percent along the bar
  return (
    <figure className="range-bar" aria-label={`Lowest ${lowest}, average ${average}, highest ${highest} mg/dl`}>
      <div className="range-track"><span className="range-marker" style={{ left: `${pos}%` }} /></div>
      <figcaption className="num">
        <span>Lowest {lowest}</span><span>Average {average}</span><span>Highest {highest}</span>
      </figcaption>
    </figure>
  );
}
```

Show the average with the large display number, and lowest, highest and the reading count as supporting text. All values are in mg/dl. Use `toFixed(1)` only for display of the average if the API returns a plain number; do not recalculate anything.

**Empty state (count is 0).** Replace the whole stats area with the message from BUILD.md: "No readings for this period yet. Add a reading to see your report." and a button "Add a reading" linking to `/readings`. Never show `0`, `NaN` or `null`.

**Chart (when `feature/reports-chart` is built)**

- One line per slot, with identity from **colour and marker shape** (circle, square, triangle, diamond) and a legend. Use the `--slot-*` variables for strokes (confirm in the browser that `var(--slot-morning)` is applied; if not, read the values with `getComputedStyle`).
- Only horizontal gridlines, in `--line`. Axis text 0.8125rem in `--ink-soft`. Y axis starts at 40.
- The reference band (70–180) is a soft `--in-range-bg` area with a small label "General reference range".
- Tooltip: a `--surface` box with a `--line` border and `--shadow-float`, showing the date and each slot's value with its label.
- A **"View as table"** toggle shows the same data as a real table (`<caption>`, `<th scope>`), for screen-reader and keyboard users.
- The chart container has an explicit height (320 px, 240 px on small screens). Add `role="img"` and an `aria-label` that summarises the range of the data.
- Segmented control **Month to date / Previous month** (a radio group styled as buttons).

---

## 9. States: loading, empty, error, confirmation, toasts

- **Loading:** show placeholders shaped like the real content (four grey rows for the rail, a panel outline for reports), not a spinner on a blank page. Use static blocks; a slow opacity pulse is allowed only when reduced motion is not requested. Mark the area `aria-busy="true"`.
- **Empty:** an empty screen is an invitation to act. One sentence plus one button. Examples are in section 11.
- **Error:** say what happened and how to fix it. Offer a **Retry** button for network errors. Errors do not apologise and are never vague.
- **Confirm delete:** a small dialog (same native `<dialog>` base) titled "Delete this reading?" with text "After lunch, 150 mg/dl on 15 Oct 2026. This cannot be undone." and buttons **Delete reading** (danger style) and **Cancel**. Focus starts on **Cancel**. There is no undo toast: delayed deletion would silently lose the delete if the tab is closed.
- **Toasts:** a stack at the bottom (above the tab bar on mobile), `role="status"` with `aria-live="polite"`, auto-dismiss after 4 s, paused while hovered or focused, with a close button. Keep one toast component and one `useToast` hook.
- **Session ended (401):** redirect to login with the message "Your session ended. Log in again to continue."

---

## 10. Motion and interaction

Motion is welcome only when it answers a person's action and shows what changed. Do **not** add scroll-triggered fade-ins, staggered entrances, or hover lifts on every card.

| Moment | Treatment |
|---|---|
| Open dialog / bottom sheet | Fade + 8 px slide up, 180 ms ease-out. Closing: 120 ms fade |
| Reading saved | The changed row gets a `--brand` tint that fades out over 700 ms, once |
| Value stepper press | Button background changes immediately; the number updates without animation |
| Toast appears | 150 ms fade; no bounce |
| "View as table" toggle | Content swaps; no animation needed |
| Buttons | 100 ms colour transition only |

All of it is removed under `prefers-reduced-motion: reduce` (the base styles in section 3 already do this). The "just saved" highlight must then still be visible: keep a static tint for 2 seconds instead.

**Keyboard and pointer**

- Everything works with the keyboard alone. Tab order follows the visual order.
- Enter submits the dialog form. Escape closes dialogs. Arrow keys move between the slot radios and change the value.
- Buttons are at least 44 × 44 px with 8 px between neighbouring targets.

---

## 11. Copy and microcopy

Write from the user's point of view in plain words, sentence case, active voice. An action keeps the same name in the button, the toast and the empty state.

| Place | Text |
|---|---|
| Add button (header and rail) | Add reading |
| Dialog primary (create / edit) | Save reading / Save changes |
| Delete | Delete reading |
| Toasts | Reading saved. / Reading updated. / Reading deleted. |
| Auth buttons | Log in / Create account / Log out |
| Empty day | No readings for 15 Oct yet. |
| Rail summary | 2 of 4 readings logged today |
| Empty report | No readings for this period yet. Add a reading to see your report. |
| Empty history | Your readings will appear here once you add them. |
| Network error | We couldn't reach the server. Check your connection and try again. |
| Fallback error | Something went wrong. Please try again. |
| Reference note | Ranges shown are general references. Follow your doctor's advice. |

Do not use "Submit", "OK", "Oops", exclamation marks, or jargon (no "payload", "request failed", "401"). Validation messages from the server are shown exactly as received.

---

## 12. Accessibility checklist (part of done)

- [ ] Text contrast at least 4.5:1, large text and UI borders at least 3:1, in both light and dark themes.
- [ ] Status is never colour only: every chip and chart line also has an icon/shape and a word.
- [ ] Every input has a visible `<label>`. Errors are tied with `aria-describedby`, announced with `role="alert"`, and the field has `aria-invalid`.
- [ ] After a failed submit, focus moves to the first invalid field or the error box.
- [ ] Visible focus ring everywhere (3 px, offset), including inside dialogs and on the tab bar.
- [ ] Dialogs trap focus, close with Escape, and return focus to the opener.
- [ ] One `<h1>` per page, headings in order, landmarks (`header`, `nav`, `main`), a skip link, and a unique `document.title` per route.
- [ ] Touch targets at least 44 px. No horizontal scrolling at 320 px wide or at 200% zoom.
- [ ] `prefers-reduced-motion` respected. Nothing flashes.
- [ ] The chart has a text alternative (the table view) and an `aria-label`.
- [ ] Page works with the keyboard alone and makes sense with a screen reader (spot-check with the browser's accessibility tree or a screen reader).

---

## 13. Anti-patterns to avoid

These are common tells of a generated, templated interface. Do not use them unless a section above asks for it.

- A cream page with terracotta accent, or a near-black page with one neon accent.
- Content split into identical rounded cards, all with the same radius and soft grey shadow; gradient washes used as decoration.
- A small all-caps, letter-spaced label above every heading, or all-caps labels in general.
- Highlighting a single word of a heading in another colour or italic.
- Numbered markers (01, 02, 03) on things that are not a sequence.
- Meta text joined with middle dots (`A · B · C`), spaced em-dash labels, or an arrow (→) added to every button.
- Monospace type for small labels, tinted near-black used as pure black.
- Fade-and-slide-up on every section, or a hover lift on every card.
- Placeholder copy such as "Lorem ipsum", "Welcome back!" with an exclamation mark, or apologetic errors.

**Restraint test.** Before finishing, take a screenshot and remove one thing that does not help the user: a border, an icon, a colour, a line of text.

---

## 14. Working process for Antigravity

1. **Plan first.** Before any code, show a short design plan: the colour tokens, the type roles, an ASCII wireframe for the page being changed, and how it follows sections 1–13. Wait for approval.
2. **Review the plan** against section 13. If any part looks like a default, change it and say what changed.
3. **Build in small steps**, one prompt below at a time, committing after each step on the `feature/ui-polish` branch (Conventional Commits, for example `feat: add design tokens and base styles`).
4. **Look at the result.** If Antigravity can open the running app in a browser, ask it to take screenshots at **390 px** and **1280 px** wide, in light and dark mode, and to critique them against sections 6–13. If it cannot, run the app yourself and check by hand. Put before/after screenshots in the PR.
5. **Run the tests** after every step. Existing tests must still pass. If a test fails because a label or text changed, restore the label rather than editing the test (the labels in sections 7 and 11 are the contract).

**Prompts (paste one at a time)**

```
U1. Read docs/design/skills.md. Show me a short design plan for Sweety (tokens, type roles, an ASCII wireframe of the Readings page) and wait for my approval. Then create client/src/styles/tokens.css and base.css exactly from sections 2 and 3, install and import the two fonts from section 4, and build the app shell from section 5 (top bar, mobile tab bar, skip link, route titles). Do not change any behaviour or API call.
```

```
U2. Following section 6 of docs/design/skills.md, rebuild the Readings page as the Day Rail with SlotRow components, the date controls and the summary line. Keep all existing data fetching. Keep Edit and Delete working. Commit when it works and show me how to check it at 390 px and 1280 px.
```

```
U3. Following section 7, turn the reading form into the native-dialog add/edit form (bottom sheet on mobile) with the radio slot picker, the number stepper, noValidate, inline field errors and the exact button labels. Keep every server error message unchanged. Add the dialog polyfill from section 7 to the test setup if Vitest is present. Run all tests.
```

```
U4. Following section 8, redesign the Reports page: the Daily panel, the two range panels, the RangeBar component, and the empty state with the exact BUILD.md message. Use the status tokens and the reference note. Do not recalculate any number; display what the API returns.
```

```
U5. Following sections 9 and 10, add placeholder loading states, error states with Retry, the confirm-delete dialog, the toast system with useToast, the single "just saved" row highlight, and reduced-motion handling. No scroll or hover animations.
```

```
U6. Do the accessibility pass from section 12 of docs/design/skills.md: audit the app against every checkbox, list what fails, fix it, and report what you changed. Then critique the final screenshots against section 13 and remove one unnecessary element.
```

For the chart, use the prompt in `BUILD_EXTENDED.md` section 25 together with section 8 of this file. For the doctor screens (BUILD_EXTENDED.md section 30), reuse the same components and add a visible "Viewing {name}'s data. Read-only." banner.

---

## 15. Definition of done for UI work

- [ ] Looks right and works at 390 px and 1280 px, light and dark.
- [ ] Only tokens used for colour, spacing, radius and type; no stray hex values in components.
- [ ] The Day Rail is the one bold element; the rest is quiet.
- [ ] Section 12 accessibility checklist passes, including keyboard-only use.
- [ ] Every validation message is exactly the server's text.
- [ ] No behaviour or API changes; all server and client tests pass.
- [ ] Before/after screenshots are in the PR description, and the README has an updated screenshot.
