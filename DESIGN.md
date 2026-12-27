---
name: XSTK·AI
description: Gia sư Xác suất Thống kê printed in the visual language of xổ số kiến thiết.
colors:
  ultra: "#1B2A8C"
  ultra-2: "#2637A8"
  ultra-deep: "#121D66"
  ultra-fill: "#1B2A8C"
  rail: "#1B2A8C"
  ultra-ink: "#EEF1FF"
  ultra-dim: "#AEB9F2"
  ultra-wash: "#E9ECFA"
  red: "#D7263D"
  red-ink: "#AE1B2F"
  red-wash: "#FDECEE"
  gold: "#F2B705"
  gold-ink: "#7A5A00"
  gold-wash: "#FFF5D1"
  green: "#0E9F6E"
  green-ink: "#08704D"
  green-wash: "#E2F5EC"
  ink: "#141833"
  ink-2: "#3E4570"
  ink-3: "#5A6185"
  ink-fill: "#141833"
  placeholder: "#6E7598"
  paper: "#F4F6FB"
  sheet: "#FFFFFF"
  rule: "#DCE1F2"
  rule-2: "#C2C9E6"
  row-rule: "#EEF0F8"
  drop-border: "#8E99D3"
  drop-bg: "#FAFBFE"
  preview-empty: "#7A80A0"
  on-gold: "#141833"
  ok-fill: "#08704D"
  err-fill: "#AE1B2F"
  c5-wash: "#EFE6FB"
  c5-ink: "#5B2A9E"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(64px, 7vw, 92px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(34px, 4vw, 50px)"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "0.005em"
  title:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0.01em"
  section:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.02em"
  numeral:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "tnum"
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "15.5px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4
  tier:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "13.5px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0.14em"
  serial:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "12.5px"
    fontWeight: 700
    letterSpacing: "0.2em"
rounded:
  r: "4px"
spacing:
  2xs: "6px"
  xs: "8px"
  sm: "10px"
  md: "14px"
  lg: "18px"
  xl: "24px"
  panel: "clamp(18px, 2vw, 26px)"
components:
  button-primary:
    backgroundColor: "{colors.ultra-fill}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.r}"
    padding: "10px 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.ultra-2}"
  button-ticket:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.on-gold}"
    rounded: "{rounded.r}"
    padding: "10px 16px"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ultra}"
    rounded: "{rounded.r}"
    padding: "10px 16px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.ultra-wash}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.r}"
    padding: "10px 16px"
    height: "44px"
  button-danger:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.red-ink}"
    rounded: "{rounded.r}"
    padding: "10px 16px"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
    padding: "12px 14px"
    height: "46px"
  panel:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.r}"
    padding: "{spacing.panel}"
  rail:
    backgroundColor: "{colors.rail}"
    textColor: "{colors.ultra-ink}"
    width: "248px"
  nav-item-active:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ultra}"
    rounded: "{rounded.r}"
    padding: "8px 12px"
  tag-mistake:
    backgroundColor: "{colors.red-wash}"
    textColor: "{colors.red-ink}"
    rounded: "6px"
    padding: "4px 9px"
  tag-topic:
    backgroundColor: "{colors.ultra-wash}"
    textColor: "{colors.ultra}"
    rounded: "6px"
    padding: "4px 9px"
  step-ticket:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink-3}"
    rounded: "6px"
    padding: "10px 12px 10px 18px"
  step-ticket-current:
    backgroundColor: "{colors.gold-wash}"
    textColor: "{colors.ink}"
  score-odometer:
    textColor: "{colors.red}"
    typography: "{typography.display}"
  result-row-value:
    textColor: "{colors.ink}"
    typography: "{typography.numeral}"
  stepper-key:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ultra}"
    typography: "{typography.numeral}"
    width: "44px"
    height: "44px"
  stepper-value:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    width: "64px"
    height: "44px"
  data-row-delete-hover:
    backgroundColor: "{colors.red-wash}"
    textColor: "{colors.red-ink}"
    width: "44px"
  toast:
    backgroundColor: "{colors.ink-fill}"
    textColor: "{colors.sheet}"
    rounded: "10px"
    padding: "12px 18px"
  lookup-cell-hit:
    backgroundColor: "{colors.gold-wash}"
    textColor: "{colors.gold-ink}"
    typography: "{typography.numeral}"
---

# Design System: XSTK·AI

## Overview

**Creative North Star: "The Lottery Ticket"**

The tutor speaks the visual language of Vietnam's xổ số kiến thiết, the probability every Vietnamese already reads daily: guilloche security rosettes, printed serial numbers, prize-tier result boards. A committed ultramarine rail carries a live hypotrochoid rosette; the working area is cool paper with white sheets ruled in 1px hairlines. Scores are not badges, they are drawn: digits roll into place like a draw-cage odometer and land in special-prize red.

Density is that of a printed result board: condensed heavy numerals and uppercase labels, tight tiered rows, tabular figures, generous body leading for long Vietnamese math explanations. Surfaces are flat and square-shouldered (4px), separated by rules rather than shadows. The color world is four inks on paper: ultramarine for structure and action, red for scores and errors, gold for focus and serials, green for correct.

The world rejects the white-sidebar edtech card grid: no soft floating cards, no pastel gradients, no rounded pill dashboards.

The site changes its whole look with the student's chosen intelligence; see Adaptive modes under Colors. The base described here is what every mode starts from, and the whole look of the first version, kept in `v1/` and no longer served.

**Key Characteristics:**
- Ultramarine shell rail (248px) with a live guilloche rosette that reseeds per section.
- Prize-tier result board rows: tracked uppercase tier label, value, condensed numeral.
- Graded results printed as a ticket: wave security band on top, gold serial in the corner.
- Motion that draws or prints: the score odometer, the 3D draw cage, the home ticket being issued.
- Learning steps as four notched ticket stubs: gold for the current one, a stamp on each finished one.
- Hairline 1px rules, 4px corners, no panel shadows; the primary button alone has a printed ridge.
- Barlow Condensed for headings and numerals, Be Vietnam Pro for every word of reading.

## Colors

Four inks on cool paper, named after what they do on a printed ticket.

### Primary
- **Ticket Ultramarine** (ultra): the structural ink. The shell rail, the primary action ("Chấm điểm"), links, chart bars, step numbers, section headings inside panels, the mobile top bar. Its hover step is **Pressed Ultramarine** (ultra-2), used only on the primary button. **Ultramarine Wash** (ultra-wash) is the selected/hover fill for outline buttons, chosen options, drop zone hover and topic tags. **Rail Ink** (ultra-ink) and **Rail Dim** (ultra-dim) are text on the rail only.

### Secondary
- **Special-Prize Red** (red): the score and the error. The odometer score, the top-tier row value, highlighted chart bars, the Galton balls and normal curve, wrong answers, mistake-frequency bars. **Red Ink** (red-ink) for red text on wash; **Red Wash** (red-wash) behind errors and mistake tags.

### Tertiary
- **Serial Gold** (gold): focus and the security print. Every focus ring, text selection, the current step ticket, the gold strand in the ticket band and rosette, the rail serial, the call to action on the home ticket (with **On Gold** ink, on-gold). **Serial Gold Ink** (gold-ink) is gold as readable text on paper: ticket serials, session serial tags, the dotted underline of key terms, the fourth mind-map branch. **Gold Wash** (gold-wash) behind gold tags.
- **Correct Green** (green): right answers only. **Green Ink** (green-ink) and **Green Wash** (green-wash) for correct options, correct pager dots, ok tags, finished step tickets and their stamp.

### Neutral
- **Board Ink** (ink): body text, row values, toast background.
- **Second Ink** (ink-2): field labels, secondary text, ghost buttons.
- **Third Ink** (ink-3): muted text, tier labels, ledes, chart text.
- **Cool Paper** (paper): page ground; also the inset fill for previews, reveals, details and the math toolbar.
- **Sheet White** (sheet): panels, inputs, buttons.
- **Hairline** (rule): light dividers between steps and around inset blocks.
- **Hairline Strong** (rule-2): panel borders, input borders, waiting step tickets, chart axes, Galton pegs.
- **Row Rule** (row-rule): the faint divider between result-board rows, mistakes and plan items.
- **Fill tokens** (ultra-fill, rail, ink-fill): the surfaces that carry white text (primary button, the rail and mobile top bar, toast and bubbles; ok-fill and err-fill for voice bubbles that report success or failure). In light they equal ultra and ink; they exist so the dark theme can keep them deep while ultra and ink turn light. **Deep Ultramarine** (ultra-deep) is the ridge under the primary button and the text of a key idea.
- **Field neutrals** (placeholder, preview-empty, drop-border, drop-bg): placeholder text, the empty formula preview, the dashed drop-zone border and its faint fill.

### Group and topic colours
- **Menu groups:** Học takes ultramarine, Luyện gold, Hỏi green, Theo dõi red. The colour tints the group's icons; on the dark rail the tints are lighter.
- **Topic tags:** topics fall into five families, each with one fixed colour on every page: ultramarine, green, gold, red, and violet (c5-wash, c5-ink) for the fifth.

### Named Rules
**The Four Inks Rule.** Every mark is ultramarine, red, gold or green on paper, plus the ink neutrals. Charts, canvases and the mind map draw from the same inks; the mind map's branch palette is exactly ultra, red, green, gold-ink, cycled. Two exceptions only: the violet tag of the fifth topic family, and the robot tutor, a character with its own two accents.

**The Red Is Earned Rule.** Red marks a score, a mistake or a rejection region, never decoration or a generic call to action. The one red control is a microphone while it listens. The primary action is ultramarine.

**The Gold Is Focus Rule.** Gold signals where you are (focus ring, current step, selection) and what was printed (serials). What suits the chosen intelligence is outlined in a pale ultramarine instead. One exception: the single call to action on the home ticket is gold, because it sits on ultramarine. No other page has a gold primary button. Gold text on paper always uses gold-ink, never raw gold.

### Dark theme
The same four inks on a dark ground, for studying at night. `index.html` sets `data-theme` on `<html>` before the first paint: the student's choice (header moon/sun button, stored as `xstk.theme`), else the system's. Every colour is a token, so the dark set is only token values in `app.css`:
- **Ground and surfaces:** paper #0D1029, sheet #151A3B, rule #262D5C, rule-2 #3A4280, row-rule #20264F.
- **Text:** ink #E7EAFA, ink-2 #C3C9E8, ink-3 #A3AAD0.
- **Inks lifted for a dark ground:** ultra #9AA8FF (text, lines, curves), red #FF5D72 / red-ink #FF9AA8, gold-ink #F5CD4A, green #2FC48D / green-ink #6EDDB3; washes darken (ultra-wash #1F2757, red-wash #3A1522, gold-wash #3A3010, green-wash #0F3328).
- **Fills that carry white text keep their own tokens** so they stay deep enough: ultra-fill #3346C4 (primary button, own message), rail #141C5E (rail, home ticket, draw cage), ink-fill #2B3266 (toast, bubbles). The mobile top bar becomes sheet.
- **Textures:** the drop-zone waves sit just above the ground (#1E2550), never light lines on dark; the select chevron and ticket band take the light ultramarine.
- Canvases (Galton board, 3D mind map) and the 2D mind map read the inks from CSS and repaint on `themechange`. The handwriting board stays white paper in both themes.

### Adaptive modes
Each of Gardner's eight intelligences has its own world, with every feature in all of them. This is deliberate: do not pull these palettes back to the four inks. Tokens keep the same names, with values per mode and theme in `public/css/modes.css`; modes are listed in `public/js/mi.js`.

| Mode | Primary fill | Ground, light / dark | Heading and body type | Radius, control / panel | Opens in |
|---|---|---|---|---|---|
| Không gian | #3B5BFF | #F7F8FC / #12141B | Space Grotesk, Plus Jakarta Sans | 12 / 18px | light |
| Logic | #5E6AD2 | #FAFAFB / #0F1014 | IBM Plex Sans, JetBrains Mono for figures | 6 / 8px | dark |
| Ngôn ngữ | #1A8917 | #FFFFFF / #161616 | Newsreader, Be Vietnam Pro, Literata for reading | 4 / 6px | light |
| Âm nhạc | #0E7A38, dark #1ED760 | #F3F1F7 / #121212 | Lexend | 14 / 18px | dark |
| Vận động | #2A8000, dark #58CC02 | #FFFFFF / #131F24 | Nunito | 14 / 18px | light |
| Xã hội | #5865F2 | #F2F3F5 / #313338 | Be Vietnam Pro | 8 / 8px | dark |
| Nội tâm | #557363 | #F4F2F7 / #1B1A21 | Quicksand | 16 / 22px | light |
| Thiên nhiên | #2F6B3A | #F1F4EC / #141A14 | Bricolage Grotesque, Be Vietnam Pro | 14 / 24px | light |

- **Shared by all eight:** page titles are sentence case at 700, not uppercase; the header keeps its hairline frame but no fill and no picture; the focus halo is a tint of the mode's primary. Only Vận động keeps a ridge (4px) under the primary button. Each lesson keeps one colour in every mode.
- **Theme:** a mode opens in the theme above until the student picks light or dark. That pick (`xstk.v2.theme`) then holds in all eight modes.
- **One filled button:** on a mode's home page only «Bắt đầu / Học tiếp» is filled; the buttons in the hero are outlined.
- **Side column:** from 1280px it is open by itself only on pages where one reads or works on a problem (everywhere in Nội tâm). «Ẩn công cụ / Hiện công cụ» in the mode bar changes it, remembered per page.
- **Menu:** on a computer the groups after «Công cụ của bạn» are folded, so the menu fits an 800px screen; the group of the current page is open, and what the student opens is remembered. The phone's sheet shows everything. Each tool has an icon of its own.
- **Page introduction:** on a phone it is one line with «Xem thêm».
- **Smallest text on screen:** 12px.
- **Hero:** each mode opens with one scene that shows its way of learning. Thiên nhiên grows a plant with the student's progress, chosen from twelve kinds. Each is one ink-and-watercolour picture (`public/img/cay`) that `public/js/plants.js` cuts into stems, leaves and flowers: they unfold in one unbroken growth, and a stage is that growth held part of the way. With reduced motion the plant stands still.

## Typography

**Display Font:** Barlow Condensed, weights 600-800
**Body Font:** Be Vietnam Pro, weights 400-700
**Loading:** every font is served from `public/fonts`. Until one arrives, its «tạm» stand-in in `fonts.css` shows: Arial or Times New Roman stretched to the same width and line height. Never fall back to Georgia or Arial Narrow: on Windows they break Vietnamese letters.

**Character:** A condensed, heavy numeral face straight off a result board, paired with a Vietnamese-first humanist sans that carries every diacritic cleanly through long explanations.

### Hierarchy
- **Display** (800, clamp(64px, 7vw, 92px), 1): the score odometer only; tabular figures, red. A 40px small variant sits inside result rows.
- **Headline** (800, clamp(34px, 4vw, 50px), 1.08, uppercase): the page title. 28px on mobile. The home ticket sets its headline larger, at clamp(38px, 4.6vw, 64px) on a line-height of 1, and 36px on mobile.
- **Title** (700, 24px, 1.1): panel headings.
- **Section** (700, 18px, 1.2, 0.02em, uppercase, ultramarine): headings inside panels and step headers. Rich-text h4 is a 17px ink-2 variant.
- **Numeral** (800, 24px, 1, tabular): result-board row values; the same face at 46px numbers practice questions, at 15-18px fills step and option keys and pager dots.
- **Body** (400, 15.5px, 1.6; rich AI text at 1.7): all reading. Ledes cap at 100ch, the home lede at 58ch.
- **Label** (600, 14px): form field labels. Tags are 600 12.5px.
- **Tier** (700, 13.5px, 0.14em, uppercase, ink-3): the left column of result-board rows; the 11px toolbar group labels use the same treatment.
- **Serial** (700, 12.5-13px, 0.2em): rail serial, ticket serial, session serial tags.

### Named Rules
**The Condensed Numbers Rule.** Every number that is a result (score, tier value, question number, step number, heatbar count) is set in Barlow Condensed 700-800 with tabular figures. Prose numbers stay in body.

**The Reading Is Vietnamese Rule.** Anything a student reads at length is Be Vietnam Pro. Barlow Condensed never sets a sentence.

## Layout

A two-column shell: a sticky ultramarine rail (248px) and a fluid main column (padding 32px top, clamp(20px, 3.4vw, 48px) sides, 104px bottom to clear the floating microphone) whose views cap at 1320px. The page opens with a header card, and pages that teach or solve in steps follow it with a row of four step tickets marking the Polya / learning stage. Work views split into two columns (input 1fr, result 1.08fr, 24px gap) with the result column sticky at 24px.

Spacing rhythm steps 6, 8, 10, 14, 18, 24px; panels pad clamp(18px, 2vw, 26px); stacks gap 18px. Practice is a one-question-per-frame horizontal pager with scroll snap and square numbered dots.

Responsive: from 1101px the page header shows its group picture; at 1100px the work columns stack. At 960px the home ticket and the draw cage panel go to one column. At 860px the rail becomes a fixed bottom bar of five places and the microphone, and the whole menu moves into a sheet above it; the rosette hides. The page header becomes an ultramarine top bar: logo link and actions on one row, then the title across the full width, then the lede. Step tickets go to 2 columns and row label columns narrow to 84px. The toast moves to the top so it never covers the button just pressed. Safe-area insets are respected top and bottom.

## Elevation & Depth

Flat. Panels, inputs, rows, tickets and messages sit on the page with a 1px hairline and no shadow; depth comes from the paper/sheet tonal step and from rules. Only layers that genuinely float over content cast a shadow.

### Shadow Vocabulary
- **Bottom bar lift** (`box-shadow: 0 -8px 24px -12px rgba(20, 24, 51, .5)`): the fixed mobile tab bar only.
- **Toast lift** (`box-shadow: 0 12px 32px -8px rgba(20, 24, 51, .45)`): the status toast and the medal notice.
- **Dialog lift** (`box-shadow: 0 24px 60px -20px rgba(20, 24, 51, .5)`): the consent and camera dialogs, over a dimmed page.
- **Small float** (`box-shadow: 0 1px 2px rgba(20, 24, 51, .05), 0 8px 24px -12px rgba(20, 24, 51, .12)`): voice buttons and bubbles, and the note on the 3D mind map. The microphone itself uses `0 8px 22px -6px rgba(20, 24, 51, .5)`.
- **Focus ring** (`box-shadow: 0 0 0 2px var(--ink)` inside the 2px gold outline): every focused control. Gold alone is too faint on light paper.
- **Focus halo** (`box-shadow: 0 0 0 3px rgba(242, 183, 5, .45)`): text fields on focus, a gold halo with an ultramarine border.
- **Button ridge** (`box-shadow: 0 3px 0 var(--ultra-deep)`, 1px while pressed): the primary button only.
- **Current dot underline** (`box-shadow: inset 0 -3px 0 var(--ultra)`): the current pager dot.

### Named Rules
**The Hairline Not Shadow Rule.** A surface is separated by a 1px rule (rule-2 for panels, row-rule between rows), never by a drop shadow. Shadows belong only to fixed or transient overlays. The ridge under the primary button is hard-edged print relief that shows it can be pressed, not a shadow; nothing else takes it.

## Shapes

Square-shouldered: 4px on panels, buttons, inputs, nav items, inset blocks and the drop zone. Small printed pieces (tags, step tickets) take 6px. Layers that float take a little more: 8px for the consent dialog and voice bubbles, 10px for the toast and medal notice. Step numbers inside a solution are hard squares bordered 1.5px ultramarine. Circles are reserved for the answer-option key letters (A/B/C/D, like drawn balls), the microphone, profile stamps, pen colours and the file-remove control. Tickets are cut, not rounded: half-circle notches at the sides of a step ticket (7px) and at the ends of the home ticket's tear line (11px). Interactive borders are 1.5px; structural borders are 1px. Dashed borders mean "drop here" or "preview here" (drop zone, formula preview). Fine sine-wave security print appears as a texture on the drop zone and as the ticket band.

## Components

### Buttons
Printed, firm, ultramarine-outlined.
- **Shape:** 4px radius, 1.5px border, min-height 44px, padding 10px 16px, 600 14.5px.
- **Primary:** filled ultramarine (ultra-fill) with white text and a 3px ridge; hover to ultra-2; pressing moves it down 2px onto a 1px ridge. One per action group ("Chấm điểm").
- **Ticket call to action:** gold with on-gold text, on the home ticket only, beside a transparent button with a white border.
- **Outline (default):** sheet with ultramarine border and text; hover fills ultra-wash.
- **Ghost:** transparent, rule-2 border, ink-2 text; hover takes the ultramarine border and text.
- **Danger:** red border, red-ink text, red-wash hover.
- **Hover / Focus / Active:** 0.2s on the house ease; active nudges other buttons down 1px; focus is the global 2px gold outline at 2px offset with a 2px ink ring inside it. Disabled at 45% opacity, without the ridge.

### Chips (Tags)
- **Style:** filled wash with matching ink, 600 12.5px, padding 4px 9px, 6px radius, no border.
- **Variants:** mistake (red-wash/red-ink), topic (its family colour), ok (green), gold (serial context). Paired with a session serial tag in the serial type.
- **Choice chips** (`.chip`, tabs of a page): the chosen one takes ultra-wash with ultramarine text and a 2px ultramarine edge. Only buttons that act are filled.

### Cards / Containers (Panels)
- **Corner Style:** 4px.
- **Background:** sheet on paper.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 1px rule-2.
- **Internal Padding:** clamp(18px, 2vw, 26px). Inset blocks (reveal, details, feedback, preview) use paper fill with a rule border.

### Inputs / Fields
- **Style:** sheet, 1.5px rule-2 border, 4px radius, padding 12px 14px, min-height 46px; ultramarine caret; custom ultramarine chevron on selects.
- **Focus:** border turns ultramarine with the 3px gold halo.
- **Math toolbar:** every text field can carry a paper toolbar fused to its top edge, holding 36px symbol keys grouped under tier-style labels, with a dashed KaTeX preview beneath.
- **Drop zone:** 176px min, dashed border, wave-line security texture; hover/drag turns ultra-wash with an ultramarine border.

### Navigation
- **Rail:** ultramarine, 248px, sticky full height, the menu scrolls when short; wordmark in 800 34px condensed with an uppercase tracked subtitle. Items sit in four groups under 700 11px tracked uppercase rail-dim labels (Học, Luyện, Hỏi, Theo dõi); each item has a 20px stroke icon (1.7 stroke) tinted by its group, 500 15px text; hover is a 9% white wash; active item inverts to paper with ultramarine 600 text and its icon takes the group ink; the session serial ("SERI …") sits in gold at the foot.
- **Page header:** a sheet card with a hairline border, padding 18px 22px: title and actions on one row, the lede below. From 1101px a 200 by 80px picture of the menu group sits at the right (a graph for Học, bars for Luyện, a speech bubble for Hỏi, a progress chart for Theo dõi). On the home page the ticket is the title, so only the actions show.
- **Header actions:** sound (speaker, crossed when off), moon/sun theme, EN/VI language (800 15px condensed) and profile, 44px tall; on mobile 40px, white on the bar.
- **Mobile:** fixed bottom bar with Trang chủ, Lộ trình, Luyện tập, Ôn tập, Thêm (icon over an 11px label) and a 46px microphone. «Thêm» opens a sheet with every feature in its groups, two columns, «Hợp với bạn» first; Esc, a tap outside or a choice closes it; the header is an ultramarine bar with white text.

### Result Board
The prize-tier table that presents every outcome. Rows are a three-column grid (112px tier label, content, value) on baseline alignment, 12px vertical padding, separated by row-rule. The top-tier row centers, takes a rule-2 underline and carries the red odometer as its value. Used for grades, oral summaries, profile overview and the session log.

### Ticket Frame
A graded result is printed like a lottery ticket: a 10px repeating double sine band (ultramarine at 55% and gold, crossing) across the top, 22px top padding, and the session serial in gold-ink serial type in the top-right corner. Wraps the board on grade, practice summary, reveal and profile overview.

### Score Odometer (signature motion)
Each digit is a 0-9 column that rolls to its value over 1.4s on the house ease (cubic-bezier(.16, 1, .3, 1)), staggered 120ms per digit, followed by a muted "/10". Red, display type; 40px variant in rows. Settles instantly under reduced motion. The loading indicator is its sibling: three digit columns stepping continuously in ultramarine.

### Step Tickets
Four lottery-ticket stubs (class `.detents`), 10px apart, each notched at both sides, with a 22px condensed number over a 600 13.5px label. Waiting: sheet with a rule-2 border. Current: gold-wash with a gold border. Done: green border and text, plus a tilted "Đã xong" stamp that lands once in .45s. A 6px bar below fills from green to gold with progress. Where the steps can be opened one by one (practice, hypothesis test) the tickets are buttons; on the hypothesis test, picking one marks it done and highlights its result-board row in gold-wash, without a stamp.

### Guilloche Rosette
Five layered hypotrochoids at 0.7px, alternating gold (22%) and ultra-dim (32%), slowly counter-rotating on the rail at half opacity so the menu stays readable; reseeded per section. The home ticket carries a second one. Paused when the tab is hidden or motion is reduced; hidden on the mobile bar.

### Home Ticket
The home page opens with the ticket itself: rail ultramarine with the rosette behind, an uppercase headline whose key words are gold, one gold call to action, and a 300px paper stub with the four steps behind a dashed tear line. Each time the page opens the ticket is issued: it prints from the left in .9s, words rise, the stub tears in, its numbers roll. The finished ticket is the default state, so it stays complete without scripts or motion.

### Draw Cage and Galton Board (3D lab)
Two three.js scenes with React controls (`lab/`, styles in `public/css/lab.css`, colour tokens in `public/css/app.css`). 3D is used only for an object that shows probability happening: the lottery draw cage of the first version (one bar per digit, settling toward a dashed red line at 0.1), and the Galton board in the Không gian mode (200 balls forming B(10, p)). Colours come from the page's CSS variables. A scene draws only while something moves and is on screen, loads after the page, shows its end state at once under reduced motion, and has a flat fallback without WebGL. Never add 3D as background decoration.

### AI Answers
Answers are sheet cards with a hairline; the student's own messages are ultra-fill, aligned right. The first paragraph of a longer answer is lifted as the key idea: ultra-wash, 600 weight, under an 11px tracked "Ý chính". Bold terms read as highlighter: gold-wash over the lower part of the line and a dotted gold-ink underline.

### Voice Controls
A 52px ultramarine microphone fixed at the bottom right (in the bottom bar on mobile, with the two pills at the foot of the «Thêm» sheet), red and pulsing while it listens, with two 34px pills for always-on listening and help, which show only while it is pointed at, focused or listening. What was heard appears in a small dark bubble: green for done, red for failed, gold when it needs a spoken confirmation.

### Stamps and Medal
Progress is stamped, not scored with badges. The profile shows 112px dashed circular stamps, slightly turned; unearned ones are dotted at 40%. A newly finished step brings a dark notice with a gold medal, and a short chime if the student turned sound on.

### Data Rows and Stepper
Sample data is entered one value per row, never as a comma list in one box. Each row is a grid: a 28px condensed ink-3 index, the value field, a fused − n + stepper (44px keys, 64px value, shared 1.5px borders, only the outer corners rounded) for the frequency, and a 44px delete key that turns red-wash/red-ink on hover so it never reads as part of the stepper. Enter moves to the next row; a pasted list splits into rows. A freshly filled field flashes gold-wash with a gold border once. Below 420px the stepper narrows to 40/48/40px.

### Lookup Table
Statistical tables (Φ, Student, χ², Fisher) are a hairline grid: paper header row and first column in tracked 700 13px ink-3, values in 700 17px condensed tabular numerals right-aligned. The looked-up cell is gold-wash with gold-ink text and a 1.5px inset gold outline. A looked-up value in a tool's result board is ultramarine, not prize red.

### Range Field
Sliders use the native range input in ultramarine accent (32px tall) under a label row whose live value is an 800 20px ultramarine condensed numeral.

### Charts
SVG and canvas illustrations in the four inks: ultramarine bars and curves on rule-2 axes, red for the highlighted region or the comparison, 600 11px ink-3 labels; bars grow from the baseline in 0.9s, curves draw on in 1.2s.

## Do's and Don'ts

### Do:
- **Do** separate surfaces with 1px hairlines (rule-2 for panels, row-rule between rows) at a 4px radius.
- **Do** present any outcome as a result-board row, and wrap graded results in the ticket frame with their serial.
- **Do** set every result number in Barlow Condensed 700-800 with tabular figures; scores land through the odometer in red.
- **Do** use gold for focus (2px outline, 2px offset, 2px ink ring inside) and gold-ink for serial text.
- **Do** keep charts, canvases and the mind map in the four inks (ultra, red, green, gold-ink).
- **Do** make page titles uppercase condensed 800.
- **Do** take sample data one value per row with a stepper for frequencies, not a comma list in one field.
- **Do** honor reduced motion: odometer settles instantly, rosette stops, the 3D scenes show their end state, entrance animations collapse.
- **Do** change a mode through its tokens in `public/css/modes.css`, and check it in both themes.

### Don't:
- **Don't** put drop shadows on panels, cards, rows or messages; shadows are for layers that float: the mobile bar, toast, voice controls and dialogs.
- **Don't** add another signature motion; the odometer, the draw cage and the home ticket being issued are the moments that animate for meaning.
- **Don't** use a gold primary button anywhere but the home ticket, or a ridge under anything but the primary button.
- **Don't** use red for decoration or primary actions; it is the score and the error.
- **Don't** set sentences in Barlow Condensed or numbers-as-results in Be Vietnam Pro.
- **Don't** round panels, buttons or inputs beyond 4px or fall back to the white-sidebar edtech card grid.
- **Don't** introduce hues outside the four inks and their washes in the base; the violet topic tag is the only one.
