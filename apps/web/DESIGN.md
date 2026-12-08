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
rounded:
  chip: '3px'
  tag: '4px'
  control: '6px'
  panel: '8px'
  point: '50%'
spacing:
  frame-pad: 'clamp(1rem, 4vw, 3rem)'
  frame-max: '90rem'
  section: 'clamp(3.5rem, 7vw, 6rem)'
  cell-block: '1.25rem'
  cell-gap: '1.5rem'
  target: '2.75rem'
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
---

# Design System: Project Barangay

This file covers the **visual design only**. The product and system design (roles, roadmap, database
schema, API, SMS commands, offline sync) is `docs/DESIGN.md` at the repository root, a different document.
Product context for interface work is `apps/web/PRODUCT.md`.

**Where this system applies today.** Only the public demo's portfolio page at `/` (demo build,
`VITE_SHOWCASE=true`) is drawn in this world: `src/showcase/Showcase.tsx`, `TrackChart.tsx`,
`StageInset.tsx`, styled by `src/showcase/showcase.css` and `fonts.css`. The resident app, the phone layout
and the staff/admin screens still use the older formal navy Tailwind look in `src/index.css` (and
`docs/DESIGN.md` §9 still describes that look). They are the next surfaces to move into this world, one at a
time, each verified by the user before the next. Until a screen has moved, do not describe it as following
this file, and do not mix the two looks on one screen.

## Overview

**Creative North Star: "The Typhoon Bulletin"**

The system reads like a PAGASA tropical cyclone bulletin, the document every Filipino already knows how to
read during a storm: a committed sea-blue chart field with pale land, a dated track, numbered signal tags,
issue-time stamps, and ruled tables with tabular figures, all on bulletin-paper white with near-black navy
ink. Information is presented the way a weather office presents it: plotted, timed, ruled and labelled, never
decorated.

Density is moderate and calm. Big condensed uppercase headlines carry the voice; everything else is plain
Barlow at reading size. Depth is almost absent: the page is flat paper, flat sea and flat ink bands, with one
floating panel (the moment's screen) lifted over the open sea. Motion happens once, when the track plots
itself point by point, and then the page is still.

**Key Characteristics:**

- Three flat fields: paper (`paper`), sea (`sea`) with a hairline graticule, and ink bands (`ink`).
- Condensed uppercase display type over a plain sans body.
- Every time, count and figure in tabular numerals; every live number carries its own "as of" stamp.
- Tables with a 2px ink head rule and 1px hairline row rules instead of cards.
- Amber means "this one": the chosen point, a full center, hover on the primary action, selected text.
- Red appears only in the house logo here; in the app it stays reserved for Request Help and 911.

## Colors

A cool, committed palette: one saturated sea blue, a near-black navy ink, a pale grey-green land, and a
single warm accent (amber) used sparingly.

### Primary

- **Bulletin Sea** (`sea`): the hero chart field, with a 6rem graticule of white lines at 7% opacity. Also
  the river on the land, outgoing text bubbles in the moment's screen, the live table's bar fill and the
  board list's icons.
- **Chart Ink** (`ink`): text on paper, the masthead and closing band, the track line, track points,
  evacuation-center marks, table head rules, the focus ring.

### Secondary

- **Signal Amber** (`amber`): the selected track point and its number in the readout and inset, the "full"
  flag on a center, the primary button's hover, and text selection. Always with `ink` text on it.

### Tertiary

- **Signal ramp** (`signal-1`, `signal-2`, `signal-3`): one hue, light to dark, for the three connectivity
  signals. The worse the connection, the darker the tag. `signal-1` takes ink text; 2 and 3 take white.

### Neutral

- **Bulletin Paper** (`paper`): page background and the live bulletin card.
- **White** (`white`): the board section's background, buttons on the sea, point chips, the moment's inset,
  the white casing under the track.
- **Pale Land** (`land`) with **Land Edge** (`land-edge`), **Land Ink** (`land-ink`) for place names, and
  **Boundary** (`boundary`) for barangay borders, dash pattern `7 4 1.5 4`.
- **Sea Ink** (`sea-ink`): secondary text on the sea (lead, fine print, stamp, legend) and the live bar's
  empty track.
- **Ink 2** (`ink-2`): secondary text on paper and white (intros, column heads, quiet cells, notes).
- **Soft Ink** (`ink-soft`): secondary text on ink bands.
- **Rule** (`rule`): 1px hairlines between rows, sections and device frames.

### Named Rules

**The Red Is Not Ours Rule.** This world has no red of its own. The only red is the house logo's base line
(in `public/logo.svg`). In the app, red stays reserved for Request Help and 911 and never appears elsewhere,
and a red cross never appears anywhere.

**The Amber Means This One Rule.** Amber marks the one selected or exceptional item on screen (the chosen
point, a full center). It is never a background for a section or a general accent color.

**The Ramp Not Rainbow Rule.** Severity is shown with one blue hue stepping darker, never with a traffic-light
set of hues, and never by color alone: the tag text always says "Signal No. 1/2/3".

## Typography

**Display Font:** Barlow Condensed 600/700 (with Arial Narrow, sans-serif), self-hosted as "Showcase Barlow
Condensed".
**Body Font:** Barlow 400/500/600 (with system-ui, sans-serif), self-hosted as "Showcase Barlow".

**Character:** A weather-office pairing. The condensed face does the bulletin's shouting in uppercase; the
regular Barlow keeps body text plain and readable in English and in longer Tagalog.

### Hierarchy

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

## Layout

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

Flat by default. Depth comes from field changes (paper, sea, ink), the white casing under the track, and
white rings around marks so they read on any field. There is exactly one lifted surface.

### Shadow Vocabulary

- **Floating panel** (`box-shadow: 0 12px 32px -10px rgb(14 27 44 / 0.5), 0 2px 6px rgb(14 27 44 / 0.18)`):
  the moment's inset over the sea. Nothing else floats.
- **Mark ring** (`box-shadow: 0 0 0 3px #fff` on points; `outline: 2px solid #fff` on center marks): a
  separation ring, not elevation.

### Named Rules

**The One Float Rule.** Only the moment's screen floats. Cards, tables and buttons are flat; use rules and
fields to separate things.

## Shapes

Mostly square-cornered and ruled. Corners are small and come in a short scale: 3px for chips, flags and the
readout; 4px for signal tags and the chart's title box; 6px for buttons, the language switch, the live card and
device frames; 8px for the floating inset. Track points and the selected number are circles. Evacuation
centers are 0.75rem solid ink squares with a white outline, as on a printed map. Lines carry meaning: 2px ink
for a table's head, 1px `rule` between rows, dashed `boundary` between barangays, a cased ink track (3px over
8px white).

## Components

### Buttons

Plain, confident and large.

- **Shape:** gently rounded (6px), min height 3rem, 1.25rem side padding, 2px border, Barlow 600 at 1rem,
  optional Lucide icon at 1.25rem.
- **Primary (on the sea):** white with ink text; hover turns amber.
- **Quiet (on the sea):** transparent with a white border at 70%; hover full white border and a 12% white
  wash.
- **Ink (on paper):** ink with white text; hover a slightly lighter navy.
- **Focus (everywhere):** 3px ink outline, 2px offset, plus a 2px white ring, so it reads on sea, land, paper
  and ink.
- **Transitions:** background, border and color at 0.15s ease-out.

### Chips (signal tags, point chips, flags)

- **Signal tag:** condensed 700 uppercase at 0.9375rem, 0.06em tracking, 4px corners, filled from the signal
  ramp.
- **Point chip:** white, 3px corners, the time in condensed 700 tabular over the stage in Barlow 500 at
  0.75rem. The selected point's chip turns ink with white text.
- **Full flag:** amber, ink text, condensed 700 uppercase, beside a center's count.
- **Example tag:** 1px `rule` border, condensed 600 at 0.6875rem, marks the inset's screen as an example.

### Cards / Containers

- **Live bulletin:** `paper` card, 1px `rule` border, 6px corners, 1.5rem padding (1.25rem 1rem on phones);
  a 2px ink rule under its title and stamp; a ruled table of centers with an SVG bar (width set by SVG
  attributes, not styles) and tabular counts.
- **Moment's inset:** the floating panel (8px, white). Head: amber number circle, time and stage in condensed
  uppercase. Body: a miniature device frame (1px rule, 6px) showing that stage's real screen.

### Tables

The bulletin's main container. Full width, collapsed borders, 2px ink head rule, column heads in the Label
style, cells padded 1.25rem block and 1.5rem inline-end, 1px `rule` under each row, row headers in 600.

### Navigation

- **Masthead:** ink band, house logo at 2rem, product name in condensed 700 uppercase, a "Live demo" note
  after a hairline divider (hidden on phones).
- **Language switch:** EN / TL pressed-state buttons, each at least 2.75rem square, inside a 1px white border at
  35%; the pressed one is white with ink text.
- **Link:** white, 600, underlined on hover; on phones the GitHub link collapses to its icon with a
  screen-reader label.

### Track Chart (signature)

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

- **Do** use `ink` text on `amber`, `white` and `signal-1`; use `white` text on `sea`, `ink`, `signal-2` and
  `signal-3`; use `sea-ink` for secondary text on the sea and `ink-soft` on ink.
- **Do** set every time, count and figure in tabular numerals and stamp every live number with its "as of"
  time.
- **Do** separate content with ruled tables (2px ink head, 1px `rule` rows) and field changes, not cards and
  shadows.
- **Do** keep every touch target at least 2.75rem (44px); buttons are 3rem high.
- **Do** use Lucide line icons at 1.25rem (1rem small), aligned with the text.
- **Do** position chart overlays with classes and size bars with SVG attributes; the CSP forbids inline styles
  and scripts.
- **Do** put every string in the i18n JSON in English and Tagalog, and check layouts with the longer Tagalog.
- **Do** keep the world's files named `showcase-*` and out of the service-worker precache, so the resident
  app's 2G payload does not grow.
- **Do** keep motion inside `prefers-reduced-motion: no-preference`, linear for plotting and ease-out for
  state, played once.

### Don't:

- **Don't** use red anywhere except the house logo, Request Help and 911, and never draw a red cross.
- **Don't** use amber as a section background or a general accent; it marks the one chosen or full item.
- **Don't** add section numbers: they read as the same numbering as "Signal No. 1–3".
- **Don't** put a small uppercase label above a headline as an eyebrow; the Label style is for column heads,
  data labels and stamps.
- **Don't** use emoji, icon fonts or text glyphs as icons.
- **Don't** add shadows to cards, tables or buttons; only the moment's screen floats.
- **Don't** auto-reload the page or loop an animation.
- **Don't** replace the house logo or restyle it; it is the one binding brand asset.
