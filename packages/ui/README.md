# @tradebridge/ui

TradeBridge's own components and design tokens. Every TradeBridge site builds its pages from this package and nothing else.

## Rules

- **Tokens only.** Colours, radii and shadows come from `src/styles/tokens.css`. No hex values or arbitrary sizes in pages. Sizes sit on the 4px grid.
- **No native `<select>` or `<input type="date">`.** Use `ChoiceCards` or `Segmented` for a choice, and `DatePicker` for a day. ESLint enforces the select rule.
- **Status is tone + icon + word** (`StatusBadge`), never colour alone.
- **Every data view has all its states:** loading, empty, error and filled (`kit/states`).
- **Phones first.** It works at 360px with no sideways scroll. Inputs are 16px on phones so iOS does not zoom.
- **Money is integer minor units** (cents), shown through `formatMoney` or `Money`.
- **Dates and times go through `lib/format`:**
  - A calendar day is a `'YYYY-MM-DD'` string, shown with `formatDay`. It never becomes a local `Date`, so no time zone can move it to the day before.
  - An instant is an ISO timestamp, shown with `formatDateTime`, which names the time zone.
  - Day arithmetic (`addDays` and the rest of `kit/date-picker/dates`) is done in UTC on those strings.

## Credits

The look started from the author's earlier design work. Base UI (MIT) and shadcn (MIT) supply the primitives and the Tailwind variants. Fonts: Poppins and JetBrains Mono (OFL), Tex Gyre Adventor (GUST licence).
