---
name: Project Barangay
description: Offline-first disaster response for Philippine barangays, drawn as a typhoon bulletin.
colors:
  sea: '#1d5fa8'
  sea-ink: '#d6e4f5'
  land: '#dde3d3'
  land-edge: '#a9b49b'
  land-ink: '#46533b'
  boundary: '#7d8a70'
  ink: '#0e1b2c'
  ink-2: '#3a4a5e'
  ink-soft: '#b9c6d6'
  paper: '#f7f8fa'
  white: '#ffffff'
  amber: '#e2a23b'
  rule: '#c9d1db'
  signal-1: '#a9cbee'
  signal-2: '#2e6ab5'
  signal-3: '#0f3466'
  help: '#b42318'
  help-dark: '#912018'
  safe: '#067647'
  safe-tint: '#e7f4ee'
  info-tint: '#eaf1fa'
  mark-tint: '#fdf3e1'
  field: '#6b7a8c'
typography:
  display:
    fontFamily: "'Showcase Barlow Condensed', 'Arial Narrow', sans-serif"
    fontSize: 'clamp(2.5rem, 1.25rem + 4.5vw, 4.25rem)'
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: '-0.005em'
  headline:
    fontFamily: "'Showcase Barlow Condensed', 'Arial Narrow', sans-serif"
    fontSize: 'clamp(1.875rem, 1.1rem + 2.4vw, 3rem)'
    fontWeight: 700
    lineHeight: 1
  title:
    fontFamily: "'Showcase Barlow Condensed', 'Arial Narrow', sans-serif"
    fontSize: '1.625rem'
    fontWeight: 700
    lineHeight: 1.1
  figure:
    fontFamily: "'Showcase Barlow Condensed', 'Arial Narrow', sans-serif"
    fontSize: '1.3125rem'
    fontWeight: 600
    lineHeight: 1.2
    fontFeature: 'tnum'
  lead:
    fontFamily: "'Showcase Barlow', system-ui, sans-serif"
    fontSize: '1.125rem'
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "'Showcase Barlow', system-ui, sans-serif"
    fontSize: '1.0625rem'
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "'Showcase Barlow Condensed', 'Arial Narrow', sans-serif"
    fontSize: '0.875rem'
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: '0.08em'
  place:
    fontFamily: "'Showcase Barlow Condensed', 'Arial Narrow', sans-serif"
    fontSize: '0.8125rem'
    fontWeight: 600
    lineHeight: 1
    letterSpacing: '0.14em'
  app-emergency:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif"
    fontSize: '2.75rem'
    fontWeight: 700
    lineHeight: 1
    letterSpacing: '0.01em'
  app-page-title:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif"
    fontSize: '2.5rem'
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: '0.01em'
  app-action:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif"
    fontSize: '2.125rem'
    fontWeight: 700
    lineHeight: 1
    letterSpacing: '0.01em'
  app-section:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif"
    fontSize: '1.625rem'
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: '0.01em'
  app-submit:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif"
    fontSize: '1.5rem'
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: '0.03em'
  app-nav:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif"
    fontSize: '1.125rem'
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: '0.03em'
  app-track:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif"
    fontSize: '1.125rem'
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: '0.01em'
  app-label:
    fontFamily: "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif"
    fontSize: '0.875rem'
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: '0.08em'
  app-body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', sans-serif"
    fontSize: '1rem'
    fontWeight: 400
    lineHeight: 1.5
rounded:
  chip: '3px'
  tag: '4px'
  control: '6px'
  panel: '8px'
  point: '50%'
  app-control: '0.375rem'
spacing:
  frame-pad: 'clamp(1rem, 4vw, 3rem)'
  frame-max: '90rem'
  section: 'clamp(3.5rem, 7vw, 6rem)'
  cell-block: '1.25rem'
  cell-gap: '1.5rem'
  target: '2.75rem'
  app-frame: '72rem'
  app-form-column: '48rem'
  app-phone-column: '36rem'
  app-target: '2.75rem'
  app-control: '3rem'
  app-submit: '4rem'
  app-track-dot: '2.25rem'
components:
  button-primary:
    backgroundColor: '{colors.white}'
    textColor: '{colors.ink}'
    rounded: '{rounded.control}'
    padding: '0 1.25rem'
    height: '3rem'
  button-primary-hover:
    backgroundColor: '{colors.amber}'
    textColor: '{colors.ink}'
  button-quiet:
    textColor: '{colors.white}'
    rounded: '{rounded.control}'
    padding: '0 1.25rem'
    height: '3rem'
  button-ink:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.white}'
    rounded: '{rounded.control}'
    padding: '0 1.25rem'
    height: '3rem'
  signal-tag-1:
    backgroundColor: '{colors.signal-1}'
    textColor: '{colors.ink}'
    rounded: '{rounded.tag}'
    padding: '0.4375rem 0.625rem'
  signal-tag-2:
    backgroundColor: '{colors.signal-2}'
    textColor: '{colors.white}'
    rounded: '{rounded.tag}'
    padding: '0.4375rem 0.625rem'
  signal-tag-3:
    backgroundColor: '{colors.signal-3}'
    textColor: '{colors.white}'
    rounded: '{rounded.tag}'
    padding: '0.4375rem 0.625rem'
  track-point:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.white}'
    rounded: '{rounded.point}'
    size: '1.625rem'
  track-point-selected:
    backgroundColor: '{colors.amber}'
    textColor: '{colors.ink}'
  point-chip:
    backgroundColor: '{colors.white}'
    textColor: '{colors.ink}'
    rounded: '{rounded.chip}'
    padding: '0.3125rem 0.4375rem 0.375rem'
  point-chip-selected:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.white}'
  chart-title-box:
    backgroundColor: '{colors.sea}'
    textColor: '{colors.white}'
    rounded: '{rounded.tag}'
    padding: '0.5rem 0.75rem 0.5625rem'
  moment-inset:
    backgroundColor: '{colors.white}'
    textColor: '{colors.ink}'
    rounded: '{rounded.panel}'
    padding: '0.75rem 0.875rem 0.875rem'
  live-bulletin:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    rounded: '{rounded.control}'
    padding: '1.5rem'
  full-flag:
    backgroundColor: '{colors.amber}'
    textColor: '{colors.ink}'
    rounded: '{rounded.chip}'
    padding: '0.1875rem 0.375rem'
  app-action-help:
    backgroundColor: '{colors.help}'
    textColor: '{colors.white}'
    typography: '{typography.app-action}'
    rounded: '{rounded.app-control}'
    padding: '1rem 1.5rem'
    height: '7rem'
  app-action-help-hover:
    backgroundColor: '{colors.help-dark}'
    textColor: '{colors.white}'
  app-action-safe:
    backgroundColor: '{colors.white}'
    textColor: '{colors.ink}'
    typography: '{typography.app-action}'
    rounded: '{rounded.app-control}'
    padding: '1rem 1.5rem'
    height: '7rem'
  app-action-safe-hover:
    backgroundColor: '{colors.safe-tint}'
    textColor: '{colors.ink}'
  app-submit-help:
    backgroundColor: '{colors.help}'
    textColor: '{colors.white}'
    typography: '{typography.app-submit}'
    rounded: '{rounded.app-control}'
    padding: '0 1rem'
    height: '{spacing.app-submit}'
  app-submit-safe:
    backgroundColor: '{colors.safe}'
    textColor: '{colors.white}'
    typography: '{typography.app-submit}'
    rounded: '{rounded.app-control}'
    padding: '0 1rem'
    height: '{spacing.app-submit}'
  app-button-ink:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.white}'
    rounded: '{rounded.app-control}'
    padding: '0 1rem'
    height: '{spacing.app-control}'
  app-button-outline:
    backgroundColor: '{colors.white}'
    textColor: '{colors.ink}'
    rounded: '{rounded.app-control}'
    padding: '0 1rem'
    height: '{spacing.app-control}'
  app-call-911:
    backgroundColor: '{colors.help}'
    textColor: '{colors.white}'
    rounded: '{rounded.app-control}'
    padding: '0 1rem'
    height: '{spacing.app-target}'
  app-nav-tab:
    textColor: '{colors.ink-2}'
    typography: '{typography.app-nav}'
    padding: '0 0.75rem'
    height: '3.5rem'
  app-nav-tab-active:
    textColor: '{colors.ink}'
  app-nav-tab-help:
    textColor: '{colors.help}'
  app-track-done:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.white}'
    rounded: '{rounded.point}'
    size: '{spacing.app-track-dot}'
  app-track-current:
    backgroundColor: '{colors.amber}'
    textColor: '{colors.ink}'
    rounded: '{rounded.point}'
    size: '{spacing.app-track-dot}'
  app-track-todo:
    backgroundColor: '{colors.white}'
    textColor: '{colors.ink-2}'
    rounded: '{rounded.point}'
    size: '{spacing.app-track-dot}'
  app-request-panel:
    backgroundColor: '{colors.white}'
    textColor: '{colors.ink}'
    rounded: '{rounded.app-control}'
    padding: '0.75rem 1.5rem 1.25rem'
  app-status-flag-full:
    backgroundColor: '{colors.amber}'
    textColor: '{colors.ink}'
    typography: '{typography.app-label}'
    rounded: '{rounded.chip}'
    padding: '0.125rem 0.375rem'
  app-notice-warning:
    backgroundColor: '{colors.mark-tint}'
    textColor: '{colors.ink}'
    rounded: '{rounded.app-control}'
    padding: '0.75rem 1rem'
  app-notice-info:
    backgroundColor: '{colors.info-tint}'
    textColor: '{colors.ink}'
    rounded: '{rounded.app-control}'
    padding: '0.75rem 1rem'
  app-notice-success:
    backgroundColor: '{colors.safe-tint}'
    textColor: '{colors.ink}'
    rounded: '{rounded.app-control}'
    padding: '0.75rem 1rem'
  app-input:
    backgroundColor: '{colors.white}'
    textColor: '{colors.ink}'
    typography: '{typography.app-body}'
    rounded: '{rounded.app-control}'
    padding: '0 0.75rem'
    height: '{spacing.app-control}'
---

# Design System: Project Barangay

This file covers the **visual design only**. The product and system design (roles, roadmap, database
schema, API, SMS commands, offline sync) is `docs/DESIGN.md` at the repository root, a different document.
Product context for interface work is `apps/web/PRODUCT.md`.

**Where this system applies today.** Two surfaces are drawn in this world:

1. **The resident app** (the main user): every resident screen on laptop-sized screens (Home, Request Help,
   the request's status page, I'm Safe, setup, my information, privacy notice, evacuation centers,
   hotlines, about, not found), with the shared shell (ink masthead, menu bar, footer). Tokens and type
   utilities live in `src/index.css`; the heading face is **Barlow Condensed** 700 (Latin, about 15 KB,
   `src/fonts/barlow-condensed-700-latin.woff2` with its `OFL.txt`), precached by the service worker.
2. **The public demo's portfolio page** at `/` (demo build, `VITE_SHOWCASE=true`): `src/showcase/Showcase.tsx`,
   `TrackChart.tsx`, `StageInset.tsx`, styled by its own `src/showcase/showcase.css` and `fonts.css` with
   self-hosted "Showcase Barlow" and "Showcase Barlow Condensed", kept out of the precache.

Not yet designed in this world: **the phone layout** of the resident app (part 3 of the redesign; phones
already get the new tokens, type and components, but their layout has not had its own pass) and **the
staff and admin screens** (part 4; they share the masthead, tokens and heading face, but their layout still
carries the older look, with Tailwind slate, amber-50 and rounded-lg panels). Do not describe either as
following this file until its pass lands and the user has verified it. `docs/DESIGN.md` §9 still describes
the older navy palette; where the two disagree on visual detail, this file describes what ships.

**One palette, two names.** The two stylesheets share their values. The app's `src/index.css` names them
differently from this file's keys, which follow the portfolio page:

| This file  | App token (`--color-*`) | Portfolio (`--sc-*`) |
| ---------- | ----------------------- | -------------------- |
| `ink`      | `ink`                   | `ink`                |
| `ink-2`    | `muted`                 | `ink-2`              |
| `ink-soft` | `ink-soft`              | `ink-soft`           |
| `sea`      | `info`                  | `sea`                |
| `sea-ink`  | `sea-ink`               | `sea-ink`            |
| `amber`    | `mark`                  | `amber`              |
| `paper`    | `surface`               | `paper`              |
| `rule`     | `line`                  | `rule`               |

The app-only colors (`help`, `help-dark`, `safe`, `safe-tint`, `info-tint`, `mark-tint`, `field`) keep the
app's names.

## Overview

**Creative North Star: "The Typhoon Bulletin"**

The system reads like a PAGASA tropical cyclone bulletin, the document every Filipino already knows how to
read during a storm: a committed sea-blue chart field with pale land, a dated track, numbered signal tags,
issue-time stamps, and ruled tables with tabular figures, all on bulletin-paper white with near-black navy
ink. Information is presented the way a weather office presents it: plotted, timed, ruled and labelled, never
decorated.

Density is moderate and calm. Big condensed uppercase headlines carry the voice; everything else is plain
text at reading size. Depth is almost absent: the page is flat paper, flat sea and flat ink bands, with one
floating panel (the portfolio's moment's screen) lifted over the open sea. Motion happens once, when a track
plots itself point by point, and then the page is still.

In the resident app the bulletin is about your own situation. The current emergency heads Home over a 2px
ink rule; an open help request is drawn as a dated five-point track (saved, sent, seen, on the way,
resolved); then the two actions, Request Help in solid red and I'm Safe in white with a green icon; then the
LGU's alert, the 911 call rows and the centers as a ruled table with sea-blue bars. The app carries the
world without the sea field or the map: ink, paper, rules, condensed headings and the track.

**Key Characteristics:**

- Three flat fields: paper (`paper`), sea (`sea`) with a hairline graticule, and ink bands (`ink`). The
  app uses paper and ink only, with white panels and a white menu bar.
- Condensed uppercase display type over a plain sans body (Barlow on the portfolio page, the phone's own
  font in the app).
- Every time, count and figure in tabular numerals; every live number carries its own "as of" stamp.
- Tables and ruled rows with a 2px ink head rule and 1px hairline row rules instead of cards.
- Amber means "this one": the chosen point, the current step of a request, a full center, a warning,
  selected text.
- Red is reserved for Request Help and 911 (and the house logo's base line); green for I'm Safe and success.

## Colors

A cool, committed palette: one saturated sea blue, a near-black navy ink, a pale grey-green land, a single
warm accent (amber) used sparingly, and in the app two reserved action colors, emergency red and safe green.

### Primary

- **Bulletin Sea** (`sea`; `info` in the app): on the portfolio page the hero chart field, with a 6rem
  graticule of white lines at 7% opacity, the river, outgoing text bubbles, the live table's bar fill and the
  board list's icons. In the app: links ("See details", "Back", "See all centers"), the occupancy bars, the
  info notice's icon and the "Sort by nearest" outline button.
- **Chart Ink** (`ink`): text on paper, the masthead and footer bands, the track line, done track points,
  evacuation-center marks, table and section head rules, primary buttons in the app, the focus ring, and a
  full center's bar.

### Secondary

- **Signal Amber** (`amber`; `mark` in the app): the selected track point and its number, the current step
  of a help request, the "full" flag on a center, the warning notice's icon and border, a queued or rejected
  request's status icon, the portfolio's primary-button hover, and text selection. Always with `ink` text
  on it. **Mark Tint** (`mark-tint`) is the warning notice's and the demo strip's ground.

### Tertiary

- **Signal ramp** (`signal-1`, `signal-2`, `signal-3`): one hue, light to dark, for the three connectivity
  signals on the portfolio page. The worse the connection, the darker the tag. `signal-1` takes ink text; 2
  and 3 take white.

### Reserved action colors (app)

- **Emergency Red** (`help`, pressed `help-dark`): the Request Help action card and submit button, the
  Request Help menu tab with its icon, the masthead's 911 button, the phone's sticky 911 strip, and the 911
  row in the hotline list. Nothing else.
- **Safe Green** (`safe`, tint `safe-tint`): the I'm Safe icon circle and submit button, the success notice,
  the I'm Safe card's hover tint.

### Neutral

- **Bulletin Paper** (`paper`; `surface` in the app): page background, the portfolio's live bulletin card,
  quiet button hover.
- **White** (`white`): panels in the app (the open request, the status card, the menu bar, inputs), the
  portfolio's board section, buttons on the sea, point chips, the moment's inset, the white casing under a
  track.
- **Pale Land** (`land`) with **Land Edge** (`land-edge`), **Land Ink** (`land-ink`) for place names, and
  **Boundary** (`boundary`) for barangay borders, dash pattern `7 4 1.5 4` (portfolio map only).
- **Sea Ink** (`sea-ink`): secondary text on the sea, and the empty part of every bar.
- **Ink 2** (`ink-2`; `muted` in the app): secondary text on paper and white (intros, column heads, stamps,
  quiet cells, notes, inactive menu tabs, later track points).
- **Soft Ink** (`ink-soft`): secondary text on ink bands.
- **Rule** (`rule`; `line` in the app): 1px hairlines between rows, sections, panels and device frames;
  the track line ahead of the current point.
- **Field** (`field`): form-control borders, hollow track points and the "closed" flag outline. A border
  color only (4.4:1 on white, above the 3:1 non-text minimum); never body text.
- **Info Tint** (`info-tint`): the info notice's ground and the outline button's hover.

### Named Rules

**The Red Is Not Ours Rule.** This world has no red of its own. The only red is the house logo's base line
(in `public/logo.svg`). In the app, red stays reserved for Request Help and 911 and never appears elsewhere,
and a red cross never appears anywhere.

**The Amber Means This One Rule.** Amber marks the one selected or exceptional item on screen (the chosen
point, the current step of a request, a full center, a warning). It is never a background for a section or a
general accent color.

**The Green Is Safe Rule.** Green belongs to I'm Safe and to success messages. It never marks a link, an
information panel or a status that is merely "open".

**The Ramp Not Rainbow Rule.** Severity is shown with one blue hue stepping darker, never with a traffic-light
set of hues, and never by color alone: the tag text always says "Signal No. 1/2/3".

## Typography

**Display Font:** Barlow Condensed 700 (with Arial Narrow, system-ui, sans-serif). The app self-hosts it as
"Barlow Condensed" (700 only, Latin subset); the portfolio page self-hosts 600/700 as "Showcase Barlow
Condensed".
**Body Font:** in the app, the phone's own font (`system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans',
sans-serif`); on the portfolio page, Barlow 400/500/600 self-hosted as "Showcase Barlow".

**Character:** A weather-office pairing. The condensed face does the bulletin's shouting in uppercase; the
body stays plain and readable in English and in longer Tagalog.

The app's root size is 112.5% (18px by default, still following the phone's font setting), so every rem in
the app tokens is 18px.

### Hierarchy (resident app)

Two utilities carry the face: a **heading** style (condensed 700, uppercase, 0.01em tracking, line-height
1.05, balanced wrap) and a **label** style (condensed 700, 0.875rem, uppercase, 0.08em tracking).

- **Emergency** (`app-emergency`; 1.75rem on phones, 2rem from 40rem, 2.75rem on laptops): the current
  emergency's line at the top of Home.
- **Page title** (`app-page-title`; 1.875rem, 2.5rem on laptops): every page except Home, under the Back
  link.
- **Action** (`app-action`; 1.75rem, 2.125rem on laptops): the titles of Request Help and I'm Safe.
- **Section** (`app-section`; 1.5rem, 1.625rem on laptops): section heads over the 2px ink rule; the open
  request's title row and the status card's head use 1.25 to 1.5rem.
- **Submit** (`app-submit`): the Request Help and I'm Safe submit buttons; the setup and privacy
  buttons use 1.25rem.
- **Menu** (`app-nav`): the menu bar's tabs; the masthead name uses the heading style at 1.5rem with 0.03em
  tracking (1rem to 1.25rem on phones).
- **Track** (`app-track`; 1.0625rem on phones): each track point's step name, in heading style.
- **Label** (`app-label`): column heads, stamps ("As of 2:31 AM", "Current emergency", "Ref. #1016"), detail
  terms, the track's times and "Waiting", the footer's column heads, the "Full" and "Closed" flags.
- **Body** (`app-body`): everything else, at 1rem (18px); notes and meta lines at 0.875rem; the LGU alert's
  text at 1.125 to 1.25rem semibold.

### Hierarchy (portfolio page)

- **Display** (700, `clamp(2.5rem, 1.25rem + 4.5vw, 4.25rem)`, 3.25rem at ≥80rem, 4rem at ≥90rem, line-height
  0.95, uppercase, balanced wrap): the hero headline only.
- **Headline** (700, `clamp(1.875rem, 1.1rem + 2.4vw, 3rem)`, line-height 1, uppercase, max 26ch): section
  titles.
- **Title** (700, 1.625rem, uppercase): the live bulletin's title. The chart's title box uses 700 at
  0.9375rem with 0.08em tracking.
- **Figure** (condensed 600, 1.3125rem, tabular): engineering readings in the readings table.
- **Lead** (400, 1.125rem, line-height 1.55, max 40rem): the hero lead and section intros.
- **Body** (400, 1.0625rem, line-height 1.6): everything else. Small text never goes below 0.75rem.
- **Label** (condensed 600, 0.875rem, 0.08em tracking, uppercase): table column heads, phone data labels,
  stamps, the stack line's label.
- **Place** (condensed 600, 0.8125rem, 0.14em tracking, uppercase, `land-ink`): place names on the land;
  0.6875rem and 0.08em on phones.

### Named Rules

**The Tabular Figures Rule.** Every time, count, ratio and measurement uses `font-variant-numeric:
tabular-nums`, so columns of numbers line up like a bulletin's.

**The Stamp Rule.** A live number never stands alone: it carries an "as of" time stamp in its own title box or
table head.

**The One Heading File Rule.** The resident app ships one font file: Barlow Condensed 700, Latin, about 15 KB,
precached so headings work offline. Body text stays in the phone's own font. No second weight, no body web
font, on a 2G budget.

## Layout

### Resident app

- **Frame:** one phone-width column (36rem) until the screen is laptop-sized; from 64rem the content is up to
  72rem wide with 2rem side padding (1rem on phones). Forms and the privacy notice (Request Help, I'm Safe,
  setup, my information, privacy) sit in a 48rem column on laptops so a line stays under about 90 characters.
- **Order of fields:** optional amber demo strip → ink masthead (logo, name and subtitle; language switch;
  red 911 on laptops) → white menu bar with a hairline under it (laptops) → status notices → paper content →
  ink footer → on phones and tablets, a sticky white 911 strip at the bottom.
- **Home:** the emergency line, then any open request (a full-width white panel with its title row and the
  track across), then Request Help and I'm Safe side by side from 64rem (stacked on phones, 7rem tall on
  laptops), then two columns (`1fr` / `1.2fr`, gaps 3.5rem across and 2.25rem down): the LGU's alert and the
  hotline rows on the left, the centers table on the right. On phones the information is a list of links.
- **Rhythm:** page sections 1.5 to 1.75rem apart; content starts 2rem under the menu on laptops, with 3.5rem
  under the last section.
- **Lists:** centers and relief points are ruled rows, three columns on laptops (place, occupancy or
  schedule, buttons `minmax(0, 17rem)`), stacked on phones.
- **Breakpoints in use:** 40rem (`sm`), 48rem (`md`, the track shows step names), 64rem (`lg`, menu bar,
  two columns, masthead 911).

### Portfolio page

- **Frame:** content width up to 90rem, centred, with side padding `clamp(1rem, 4vw, 3rem)`.
- **Rhythm:** sections have `clamp(3.5rem, 7vw, 6rem)` block padding and a 1px `rule` top border. The first
  section after the hero starts closer (`clamp(2rem, 3vw, 2.25rem)`) so its heading shows above the fold at
  1440×900 and 1280×800.
- **Order of fields:** ink masthead (min 3.75rem) → sea hero with the chart → paper and white sections → ink
  closing band → ink footer.
- **Hero:** one column on phones and tablets; from 80rem two columns, text `minmax(0, 21rem)` then the chart
  (28rem text column from 90rem).
- **Chart:** fixed 1000×700 drawing ratio; labels, markers and points are positioned as percentages of that
  drawing with classes (CSP forbids inline styles). From 48rem the chart's title box sits over the open sea at
  top left and every point shows its time and stage chip; on phones the title sits above the chart and a single
  readout at top right shows the chosen point. From 56.25rem the moment's inset floats over the sea at top
  right (`clamp(17.5rem, 38%, 21rem)` wide, never lower than point 1).
- **Board section:** two columns from 64rem (`1.1fr` / `1fr`, gap 4rem).
- **Tables:** below 48rem each row becomes a block, each cell under its column's name (from `data-label`);
  the live table puts each center's name on its own line with bar and count under it, every count in one
  9.5rem column so the bars compare.
- **Breakpoints in use:** 40rem, 48rem, 56.25rem, 64rem, 80rem, 90rem.

## Elevation & Depth

Flat by default. Depth comes from field changes (paper, sea, ink, white panels on paper), the white casing
under a track, and white rings around marks so they read on any field. The app has no lifted surface at all;
the portfolio page has exactly one.

### Shadow Vocabulary

- **Floating panel** (`box-shadow: 0 12px 32px -10px rgb(14 27 44 / 0.5), 0 2px 6px rgb(14 27 44 / 0.18)`):
  the portfolio's moment's inset over the sea. Nothing else floats.
- **Mark ring** (`box-shadow: 0 0 0 3px #fff` on portfolio points, a 4px white ring on app track points;
  `outline: 2px solid #fff` on center marks): a separation ring that cuts the line around a point, not
  elevation.
- **Focus ring** (`outline: 3px solid` ink, `outline-offset: 2px`, plus `box-shadow: 0 0 0 2px #fff`): on the
  ink bands it flips to a white outline over an ink gap.

### Named Rules

**The One Float Rule.** Only the portfolio's moment's screen floats. Cards, panels, tables and buttons are
flat; use rules and fields to separate things.

## Shapes

Mostly square-cornered and ruled. Corners are small and come in a short scale: 3px for chips, flags and the
readout; 4px for signal tags, the chart's title box and the language switch's keys; 6px for buttons, inputs,
panels, notices, the language switch, the live card and device frames (in the app this is Tailwind's
0.375rem, 6.75px at the 18px root); 8px for the portfolio's floating inset. Track points, icon circles and the
selected number are circles. Evacuation centers on the map are 0.75rem solid ink squares with a white
outline, as on a printed map. Lines carry meaning: 2px ink under a section head or a table's head, 1px `rule`
between rows, 3px under the active menu tab, a 3px track line (ink where done, `rule` ahead), dashed
`boundary` between barangays, a cased ink track on the map (3px over 8px white). Bars are 8px tall with
fully rounded ends, drawn as SVG.

## Components

### Buttons

Plain, confident and large.

- **Shape:** gently rounded (6px), at least 3rem high, 1rem to 1.25rem side padding, 2px border where
  outlined, semibold body text at 1rem, optional Lucide icon at 1.25rem.
- **Ink (app primary):** ink with white text; hover ink at 85%. Directions, Send by text, Save, Back to Home.
- **Outline (app secondary):** white or transparent with a 2px ink border and ink text; hover paper. The
  quieter "Cancel request" and "No, keep it" use a `field` border. The location button uses a `sea` border and
  text with an `info-tint` hover.
- **Submit (Request Help, I'm Safe):** 4rem high, heading style at 1.5rem, Request Help in `help` (hover
  `help-dark`), I'm Safe in `safe`. Setup and privacy submit in ink at 3.5rem.
- **Portfolio, on the sea:** Primary is white with ink text and turns amber on hover; Quiet is transparent
  with a white border at 70%, hover full white border and a 12% white wash; Ink on paper hovers a slightly
  lighter navy.
- **Focus (everywhere):** 3px ink outline, 2px offset, plus a 2px white ring, so it reads on sea, land, paper,
  red and green; on ink bands a white outline over an ink gap.
- **Disabled:** 50 to 70% opacity.
- **Transitions:** background, border and color at 0.15s ease-out.

### Action Cards (Home)

The two big choices. At least 6rem tall (7rem on laptops), 2px border, 6px corners, a 3.25 to 3.5rem icon
circle, the title in the Action style over a one-line hint, and a chevron at the right.

- **Request Help:** the one solid red block on the screen: `help` ground and border, white text, the icon in
  a white-outlined circle; hover and press `help-dark`.
- **I'm Safe:** white with an ink border and ink text, the icon in a solid `safe` circle; hover `safe-tint`.

### Chips and Flags

- **Status flag (app and portfolio):** only the exceptions get one. "Full" is amber with ink text, label
  style, 3px corners; "Closed" is a 1px `field` outline with `ink-2` text. Open centers carry no flag.
- **Signal tag (portfolio):** condensed 700 uppercase at 0.9375rem, 0.06em tracking, 4px corners, filled
  from the signal ramp.
- **Point chip (portfolio):** white, 3px corners, the time in condensed 700 tabular over the stage in Barlow
  500 at 0.75rem. The selected point's chip turns ink with white text.
- **Example tag (portfolio):** 1px `rule` border, condensed 600 at 0.6875rem, marks the inset's screen as an
  example.

### Cards / Containers

- **Section head (app):** heading style title over a 2px ink rule, with its stamp (label style, `ink-2`,
  tabular) or its link at the right end of the rule. Every Home and status-page section opens with one.
- **Request panel (app):** white, 1px `rule` border, 6px corners, padded 0.75 to 1.5rem; the open request on
  Home (title row with type, ref and people, "See details" link, the track across) and the status card on the
  request page (head over a 2px ink rule with the ref as its stamp, a status line with its icon circle, the
  track down, the buttons).
- **Notice (app):** a tinted strip with a 1px border, 6px corners, 0.75rem by 1rem padding and its icon in a
  filled 2.25rem circle: warning on `mark-tint` with an amber circle and border, info on `info-tint` with a sea
  circle, success on `safe-tint` with a green circle. The demo strip above the masthead is `mark-tint` with an
  amber hairline.
- **Link list (app, phones):** white panel, 1px `rule` border, rows divided by hairlines, a 3rem icon square
  (`info-tint` or `paper`), heading-style title, hint, chevron.
- **Live bulletin (portfolio):** `paper` card, 1px `rule` border, 6px corners, 1.5rem padding (1.25rem 1rem on
  phones); a 2px ink rule under its title and stamp; a ruled table of centers with an SVG bar and tabular
  counts.
- **Moment's inset (portfolio):** the floating panel (8px, white). Head: amber number circle, time and stage
  in condensed uppercase. Body: a miniature device frame (1px rule, 6px) showing that stage's real screen.

### Tables and Ruled Rows

The bulletin's main container. Full width, collapsed borders, a 2px ink rule above the column heads, column
heads in the Label style in `ink-2`, 1px `rule` under each row, row headers in semibold.

- **Centers table (Home):** center and barangay, then an SVG bar (`sea` fill, `sea-ink` track, ink when
  full; width set by SVG attributes, not styles) about a third of the row wide, then the tabular count
  ("35 / 400") with any flag. Space first, then full, then closed; most free places first; four rows and a
  "See all" link.
- **Hotline rows (Home, Hotlines):** a 2.5rem icon circle (red for 911, ink for the rest), the label over the
  number in heading style at 1.5rem tabular (red for 911), and a "Call" key in the label style with a 2px
  border that fills on hover. Each row at least 4rem tall.
- **Facility rows (Centers):** ruled rows (see Layout) with the name, flag, place, distance in sea, an
  "Updated …" line, occupancy with its bar, and the Directions and Call buttons.
- **Detail rows (request page):** a definition list with the term in the label style and a hairline under
  each row.
- **Portfolio tables:** cells padded 1.25rem block and 1.5rem inline-end.

### Inputs / Fields

- **Style:** white, 1px `field` border, 6px corners, 3rem high, 0.75rem side padding, 1rem text in ink.
- **Choice tiles (help type):** white, 2px `rule` border, at least 4rem tall, a 1.75rem icon; hover `field`
  border; the selected tile takes the Request Help red border and icon.
- **Focus:** the global focus ring; tiles show it around the whole tile.
- **Error:** an amber border on the invalid control and the message in dark amber, never red.

### Navigation

- **Masthead:** ink band, house logo at 2.25 to 2.5rem, product name in the heading style, subtitle in
  `ink-soft`; on laptops the red 911 button (Phone icon, "911" tabular, "Call") at the right end after the
  language switch. Staff screens share this band.
- **Menu bar (app, laptops):** white with a hairline under it; tabs in the Menu style, 3.5rem tall, a 3px
  underline: ink under the current page, `rule` on hover, inactive tabs in `ink-2`. Request Help is always
  red with its LifeBuoy icon, underlined red when current.
- **Language switch:** two pressed-state buttons, each at least 2.75rem square, inside a 1px white border at
  35 to 40%; the pressed one is white with ink text. Short codes on phones, full names from 40rem.
- **911 strip (app, phones and tablets):** sticky at the bottom, white with a hairline above; a red-outlined
  row at least 4rem tall with a red icon circle, "Emergency hotline" label and "911" in the heading style.
- **Footer (app):** ink band, three columns on laptops: the LGU name with the logo and a description, the
  text-message fallback, and the links (About, Privacy, Staff sign-in), column heads in the label style over
  a white hairline at 20%. Links are white, underlined at 40%, full on hover.
- **Links:** semibold `sea` text, underlined on hover, with a chevron or arrow icon when they lead on.

### Request Track (app signature)

A help request drawn as a dated track, like a storm's on a weather bulletin. Across the page in the open
request on Home; down the page on the request's own page. Steps: saved on this phone, sent to responders,
seen by responders, responders on the way, resolved (or saved, sent, cancelled).

- **Points:** 2.25rem circles in the heading face, tabular, each cut out of the line by a 4px white ring.
  Done: ink with a white check. Current: amber with its number in ink, scaled to 1.18, its time slot reading
  "Waiting" (or "Waiting for signal" while it is only saved on the phone). Later: white with a 2px `field`
  border and its number in `ink-2`.
- **Line:** 3px, ink between reached points, `rule` ahead. Each point draws the line to the next one with a
  pseudo-element, so no position needs an inline style.
- **Text:** the step name in the Track style under (across) or beside (down) the point, its time in the
  label style, tabular. On phones Home hides the names and shows a one-line summary ("Step 3 of 5: …").
- **Motion:** inside `prefers-reduced-motion: no-preference` only, each reached segment plots once, linear,
  0.18s, one after another (delays 0.18s, 0.36s, 0.54s). Static under reduced motion. Nothing loops.

**The Words Too Rule.** A track point never says its state by color alone: done points carry a check, the
current one its number and "Waiting", and each point has a screen-reader "done" or "not yet".

### Track Chart (portfolio signature)

An SVG map of the fictional municipality on the sea: pale land with a 1.5px edge, a soft white shoal halo,
the river in `sea`, dashed barangay boundaries, evacuation-center squares with live counts, and the help
request's track entering from the east with the tropical-cyclone symbol. Five numbered points are a tabs
pattern controlling the inset's tabpanel; each point's hit area is 2.75rem, its dot 1.625rem (1.375rem on
phones). Hover scales the dot to 1.12; the selected dot turns amber at 1.25.

**Motion.** Inside `prefers-reduced-motion: no-preference` only: the track and its casing plot once with a
stroke-dash animation (2.4s, linear); the points pop in (0.5s, `cubic-bezier(0.16, 1, 0.3, 1)`) at delays
matched to track length (0.74s, 1.15s, 1.46s, 1.93s, 2.4s); dots change color in 0.2s and scale in 0.25s.
Under reduced motion everything is static. Nothing loops or bounces.

## Do's and Don'ts

### Do:

- **Do** use `ink` text on `amber`, `white` and `signal-1`; use `white` text on `sea`, `ink`, `help`, `safe`,
  `signal-2` and `signal-3`; use `sea-ink` for secondary text on the sea and `ink-soft` on ink. Every text
  pair meets WCAG AA (4.5:1).
- **Do** set every time, count and figure in tabular numerals and stamp every live number with its "as of"
  time.
- **Do** open each section with the condensed title over a 2px ink rule, its stamp or link at the rule's right
  end.
- **Do** separate content with ruled tables and rows (2px ink head, 1px `rule` rows) and field changes, not
  cards and shadows.
- **Do** draw a help request's progress as the track, with the current step in amber and every state also in
  words.
- **Do** keep every touch target at least 2.75rem (44px at a 16px root; about 50px in the app's 18px root);
  controls are 3rem high and the submit buttons 4rem.
- **Do** use Lucide line icons at 1.25rem (1rem small), aligned with the text; circles hold them when they
  carry a color meaning.
- **Do** position overlays and track lines with classes and size bars with SVG attributes; the CSP forbids
  inline styles and scripts.
- **Do** put every string in the i18n JSON in English and Tagalog, and check layouts with the longer Tagalog.
- **Do** keep the app's payload tiny for 2G: one heading font file, precached; the portfolio page's files
  named `showcase-*` and out of the service-worker precache.
- **Do** keep motion inside `prefers-reduced-motion: no-preference`, linear for plotting and ease-out for
  state, played once.

### Don't:

- **Don't** use red anywhere except the house logo, Request Help and 911, and never draw a red cross.
- **Don't** use green for anything but I'm Safe and success.
- **Don't** use amber as a section background or a general accent; it marks the one chosen, current, full or
  warning item.
- **Don't** add section numbers: they read as the same numbering as "Signal No. 1–3" and the track's steps.
- **Don't** put a small uppercase label above a headline as an eyebrow; the Label style is for column heads,
  data labels and stamps.
- **Don't** use emoji, icon fonts or text glyphs as icons.
- **Don't** add shadows to cards, panels, tables or buttons; only the portfolio's moment's screen floats.
- **Don't** auto-reload the page or loop an animation.
- **Don't** add a body web font or another heading weight to the app.
- **Don't** replace the house logo or restyle it; it is the one binding brand asset.
