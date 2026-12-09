---
version: 1
slug: "src-pages-home-tsx"
primary_target: "src/pages/Home.tsx"
related_targets: ["src/components/Layout.tsx"]
---

## Surface

The residents' frame (masthead, menu, status notices, footer, 911) and the Home page. Mode: **Operate**.
Laptop first; phones get the same look in their current one-column layout (part 3 redesigns that layout).
Staff screens keep the old navy masthead and look until part 4. Other resident pages move next round.

## Audience, job, action

- Residents during a typhoon or flood, many elderly, often on 2G or offline. On a laptop: a family member or
  barangay helper at a desk, or someone checking for others.
- Job on Home: see what the LGU is saying now and how old that information is, then act: Request Help,
  I'm Safe, call a hotline, find a center with space.
- Actions: Request Help (the one red action), I'm Safe, call 911 / LGU numbers, see all centers / hotlines.

## Content and states

Incident (may be none), LGU alerts (0 to 5, last 72 h, newest first, optional Tagalog), the time the
phone last saved the information (may be "never"), the resident's open requests (queued or sent), centers
with capacity and headcount (open, full, closed), hotlines. Offline, pending, update and offline-ready
notices. Demo strip on the public demo.

## Constraints

Red only for Request Help and 911; never a red cross. Lucide icons only. No inline styles or scripts (CSP).
All text in en.json and tl.json. 18 px base. 44 px targets. One web font for residents: Barlow Condensed
700 (latin, about 15 KB, precached); body text in the system font. Never auto-reload.

## Memorable moment

The day's bulletins drawn as a storm track: the emergency's start, each LGU alert, and "now" (when this
phone last saved the information) as dated points on a cased ink line over the sea; the newest alert is
already open.

## Unresolved

- Next round: Centers, Hotlines, Request Help, I'm Safe, help status, My information, setup, About, Privacy,
  Not found.

## Direction contract

THESIS: Home is the latest bulletin for your barangay: the emergency's alerts plotted as a dated track on
the sea, with the actions straight under it. It refuses the category's grid of coloured action tiles and
side cards.

OWN-WORLD: Typhoon Bulletin (apps/web/DESIGN.md): bulletin paper, one sea-blue band, chart ink, amber only
for the selected point and a FULL center, red only for Request Help and 911. Condensed uppercase headings,
tabular times and counts, ruled tables with a 2px ink head rule, "as of" stamps.

STORY: A resident reads the newest alert and when it was issued, sees how fresh the phone's copy is, and
acts: Request Help, I'm Safe, call, or go to a center with space.

FIRST VIEWPORT: Ink masthead (logo, name, EN/TL, red 911 Call) and a white menu with Request Help in red.
Under it a full-width sea band: incident title in condensed uppercase at left with its "as of" stamp; the
track across the band, its points dated (start, alerts, now), and at right a white panel with the selected
point's text, the newest alert by default. Below on paper: Request Help (solid red) and I'm Safe (ink
outline) side by side, then the stamped centers table with space bars beside the hotlines table.
Signature interaction: choosing a point (pointer, tap, arrow keys) opens its bulletin in the panel. Motion
grammar: none on load (a working screen); colour and scale changes only, 0.2s ease-out.

FORM: Structure "alerts as a track", dealt lead (index 7 of 7, degraded roll, user chose it); seed:92e2d1a88c1b84f1.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
