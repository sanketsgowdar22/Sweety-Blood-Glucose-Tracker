# Sweety – UI Polish Design Plan (`feature/ui-polish`, PR 12)

> Design specification derived from [docs/design/skills.md](skills.md) and [docs/build/BUILD_EXTENDED.md](../build/BUILD_EXTENDED.md) Section 23.
> Behaviour, API contracts, accessible form labels, and the 5 exact server validation messages from [docs/build/BUILD.md](../build/BUILD.md) Section 7 remain unchanged.

---

## 1. Design Direction & Anti-Patterns Avoided

- **Primary job:** *"Log this reading in under 10 seconds, and see where my day stands."*
- **Mood:** Calm, high-legibility, trustworthy health log—numbers are large and tabular (`tabular-nums`), while chrome stays quiet.
- **Defaults rejected (per `skills.md` Section 1 & 13):**
  - No cream/terracotta or near-black/neon palettes.
  - No identical shadowed card grids everywhere—spacing and hairline borders (`--line`) structure panels; shadows (`--shadow-float`) are reserved strictly for floating `<dialog>` modals and toasts.
  - No colour-only status indicators—glucose status always pairs **icon + neutral wording + tinted token background**.
  - No all-caps micro-labels, no middle-dot metadata chains (`A · B · C`), no `→` arrows on buttons, no scroll-triggered fade-ins, and no hover lifts.

---

## 2. Colour Tokens (`client/src/styles/tokens.css`)

All component styles consume CSS custom properties (no raw hex values inside components).

| Token | Light Mode | Dark Mode (`prefers-color-scheme: dark`) | Purpose |
|---|---|---|---|
| `--paper` | `#F4F6FA` | `#141A33` | Page background |
| `--surface` | `#FFFFFF` | `#1D2442` | Panels, dialogs, inputs |
| `--ink` | `#1A2240` | `#E8ECF8` | Primary text |
| `--ink-soft` | `#4B5573` | `#A9B2D0` | Secondary / helper text |
| `--line` | `#D9DEEA` | `#323B63` | Hairline borders & dividers |
| `--brand` | `#3B3FB5` | `#9AA0FF` | Primary actions, links, active nav |
| `--brand-strong` | `#2E3299` | `#B4B9FF` | Hover / pressed brand state |
| `--on-brand` | `#FFFFFF` | `#141A33` | Text on brand fill |
| `--in-range` / `--in-range-bg` | `#0F7A57` / `#E3F4EE` | `#5FD3A6` / `#17382F` | In-range status (`70–180 mg/dl`) |
| `--low` / `--low-bg` | `#9A5200` / `#FBEFD9` | `#F0B050` / `#3A2E14` | Below-range status (`< 70 mg/dl`) |
| `--high` / `--high-bg` | `#B42A52` / `#FBE4EA` | `#FF8FAE` / `#3E1B29` | Above-range (`> 180 mg/dl`) & errors |
| `--focus` | `#1F6FEB` | `#7FB0FF` | 3px focus ring outline |

Chart slot identity tokens (`--slot-morning`, `--slot-breakfast`, `--slot-lunch`, `--slot-dinner`) are defined alongside `--s-1`..`--s-8` (4px spacing scale), `--r-sm: 6px`, `--r-md: 12px`, `--r-lg: 20px`, and `--tap: 44px`.

---

## 3. Typography & Dependencies (`client/package.json`)

Allowed additions per `skills.md`:
- `@fontsource-variable/bricolage-grotesque` — Display headings, reading values, and wordmark.
- `@fontsource/atkinson-hyperlegible` (weights `400`, `700`) — Body and UI text designed for low-vision legibility.
- `lucide-react` — Icons (`Droplet`, `Sunrise`, `Coffee`, `Sun`, `Moon`, `Check`, `ArrowDown`, `ArrowUp`, `AlertCircle`, `Plus`, `ChevronLeft`, `ChevronRight`, `Eye`, `EyeOff`, `X`, etc.).

| Role | Size | Font | Weight |
|---|---|---|---|
| Page title (`h1`) | `2rem` (`1.75rem` `< 640px`) | Bricolage Grotesque | `700` |
| Section title (`h2`) | `1.5rem` | Bricolage Grotesque | `600` |
| Panel title (`h3`) | `1.25rem` | Bricolage Grotesque | `600` |
| Reading value | `2rem` (`tabular-nums`) | Bricolage Grotesque | `700` |
| Body | `1.0625rem` (`17px`) | Atkinson Hyperlegible | `400` |
| Secondary / helper | `0.9375rem` (`--ink-soft`) | Atkinson Hyperlegible | `400` |
| Button | `1rem` | Atkinson Hyperlegible | `700` |

---

## 4. Layout Shell & Auth Pages

- **Container:** `max-width: 960px`, mobile-first (`390px` baseline; breakpoints at `640px` and `1024px`).
- **Landmarks & Navigation:**
  - First focusable element: `Skip to content` link targeting `<main id="main">`.
  - Desktop (`>= 640px`): top bar with Sweety wordmark + droplet icon, *Readings*, *Reports*, user greeting, and *Log out*.
  - Mobile (`< 640px`): fixed bottom tab bar (`>= 44px` tap targets) with icon + label and non-colour active indicator (`aria-current="page"`).
  - Route transitions update `document.title` (`"<Page> – Sweety"`) and move focus to the page `<h1>`.
- **Login & Register:** Centred single panel, `"Log your glucose up to four times a day."` subtitle, upfront `"At least 8 characters."` rule on Register, and a `"Show password"` toggle (`aria-pressed`).

---

## 5. Readings Page — The Day Rail & Add/Edit `<dialog>`

```text
Thu 15 Oct 2026                         [ ‹ ]  [ Today ]  [ › ]   [ date ▾ ]
───────────────────────────────────────────────────────────────────────────
 ●  Morning (fasting)         96 mg/dl   ✓ In range       [Edit] [Delete]
 │
 ●  After breakfast          182 mg/dl   ▲ Above range    [Edit] [Delete]
 │
 ○  After lunch              + Add reading
 │
 ○  After dinner             + Add reading
───────────────────────────────────────────────────────────────────────────
 2 of 4 readings logged today
```

- **Readings header date picker:** Accessible label `"Go to day"` (`<input type="date" max={today}>`), leaving `"Date"` unambiguously reserved for the add/edit dialog field.
- **Day Rail (`<ol>` + `SlotRow.jsx`):**
  - Rendered as an ordered list (`<ol>`) with the vertical rail line built via CSS pseudo-element.
  - Header date controls: Previous day (`‹`), Today, Next day (`›`, disabled when viewing today), native `<input type="date" max={today}>`, plus primary `Add reading` button (pre-selects next open slot).
  - Filled rows show time-of-day icon, slot label, large tabular value, status chip (`Below range`, `In range`, `Above range` with icon), and always-visible `Edit` / `Delete` text buttons (`aria-label="Edit After lunch reading"`).
  - Open rows show a hollow node and quiet `Add reading` button (pre-selects that slot).
  - Empty day still renders the 4 open slots with summary `"No readings for 15 Oct yet."`

- **Add/Edit Dialog (`ReadingForm.jsx`):**
  - Native `<dialog>` via `showModal()` (centred `--r-lg` modal on desktop; bottom sheet `< 640px`).
  - Focus moves to the **value** field on open and returns to the trigger button on close/Escape.
  - Accessible `<label>` controls kept compatible with Section 26 RTL tests:
    - `Date` (`<input type="date" max={today}>`)
    - `<fieldset><legend>Time slot</legend>` 2×2 radio grid (already-logged slots display `"Already logged"` hint but remain selectable so server `409` messages still surface accurately).
    - `Glucose value (mg/dl)` (`type="number"`, `inputMode="numeric"`, `min={40}`, `max={600}`, `step={1}`) paired with `44px` `−` / `+` stepper buttons (`aria-label="Decrease by 1"` / `"Increase by 1"`, keeping label queries for `Glucose value` unambiguous).
  - `<form noValidate>` ensures server validation messages appear under the right field (`role="alert"`, `aria-describedby`, `aria-invalid="true"`) and focus moves to the first invalid field.
  - Save labels: `Save reading` (create) / `Save changes` (edit) → `Saving…` while disabled.

---

## 6. Reports Page — RangeBar & States

```text
Lowest 96  ●━━━━━━━━━━━━━◆━━━━━━━━━━━━━━━━●  Highest 182
                     Average 134.3
12 readings
```

- **Layout:** Date picker bar at top (`Select date`, `max={today}`). **Daily** panel leads (stats + read-only slot rows); **Month to date** and **Previous month** sit side-by-side (`>= 1024px`, stacked `< 1024px`).
- **RangeBar (`RangeBar.jsx`):** Shows `Lowest`, `Average`, and `Highest` on one track (`figure` + `figcaption`), handling `lowest === highest` safely (`span === 0 ? 50 : ...`) to avoid division by zero, plus large display `average` (formatted with `Number(average).toFixed(1)` only for display—never recalculated client-side) and reading count.
- **Empty State (`count === 0`):** Displays `"No readings for this period yet. Add a reading to see your report."` + `"Add a reading"` button linking to `/readings`.
- **Reference Note:** `"Ranges shown are general references. Follow your doctor's advice."`

---

## 7. States, Dialogs, Toasts & Accessibility

- **Skeleton Loading:** Content-shaped static/reduced-motion-safe placeholders (`4` rail rows on `/readings`, panel outlines on `/reports`) with `aria-busy="true"`.
- **Network Errors:** Clear message (`"We couldn't reach the server. Check your connection and try again."`) with a **Retry** button.
- **Delete Confirmation (`ConfirmDialog.jsx`):** Native `<dialog>` titled `"Delete this reading?"` showing `"<Slot>, <value> mg/dl on <DD Mon YYYY>. This cannot be undone."`, buttons **Delete reading** and **Cancel** (focus starts on `Cancel`).
- **Toasts (`ToastContext.jsx`, `Toast.jsx`):** `role="status"` `aria-live="polite"` bottom stack (`Reading saved.`, `Reading updated.`, `Reading deleted.`), 4s auto-dismiss paused on hover/focus, with close button.
- **Just-Saved Highlight:** Single-row `--brand` tint fading over 700ms (or static 2s tint under `prefers-reduced-motion`).
- **401 Session Expiry:** Only the 401 redirect/session-expired message (`"Your session ended. Log in again to continue."`) changes in `api/client.js` / `AuthContext.jsx` (no request or URL changes).
- **Route Focus & Reduced Motion:** Global `@media (prefers-reduced-motion: reduce)` rule in `base.css`, and every page `<h1>` receives `tabIndex={-1}` for route-change focus.

---

## 8. Files Planned for PR 12

- **Install in `client/`:** `lucide-react`, `@fontsource-variable/bricolage-grotesque`, `@fontsource/atkinson-hyperlegible`
- **New files:**
  - `client/src/styles/tokens.css`
  - `client/src/styles/base.css`
  - `client/src/context/ToastContext.jsx`
  - `client/src/components/Toast.jsx`
  - `client/src/components/ConfirmDialog.jsx`
  - `client/src/components/SlotRow.jsx`
  - `client/src/components/RangeBar.jsx`
- **Modified files:**
  - `client/package.json`, `client/package-lock.json`, `client/src/main.jsx`, `client/src/styles.css`
  - `client/src/constants.js`, `client/src/utils/dates.js`, `client/src/api/client.js`, `client/src/context/AuthContext.jsx`
  - `client/src/App.jsx`, `client/src/components/Navbar.jsx`, `client/src/components/ErrorMessage.jsx`
  - `client/src/pages/Login.jsx`, `client/src/pages/Register.jsx`
  - `client/src/pages/Readings.jsx`, `client/src/components/ReadingForm.jsx`, `client/src/components/ReadingList.jsx`
  - `client/src/pages/Reports.jsx`, `client/src/components/ReportCard.jsx`
  - `README.md` (add UI polish to *Bonus done*)

---

## 9. Verification Plan

1. `cd client && npm run build` — verify zero build errors and bundle output.
2. `cd server && npm test` — verify all 6 backend suites (38/38 tests) remain green.
3. Contrast audit in both light and dark modes (>= 4.5:1 text, >= 3:1 borders/large text).
4. Confirm `git diff --stat main` shows zero changes under `server/`.
5. Commit per step (U1–U5), pause for review after **U2** and **U3**, split Reports/states into a follow-up PR if diff exceeds ~600 lines, and attach before/after screenshots (`390 px` and `1280 px`) to the PR.
