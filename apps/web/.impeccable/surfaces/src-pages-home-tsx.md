---
version: 1
slug: "src-pages-home-tsx"
primary_target: "src/pages/Home.tsx"
related_targets: ["src/components/Layout.tsx","src/index.css","src/pages/HelpStatus.tsx","src/pages/RequestHelp.tsx","src/pages/Safe.tsx","src/pages/Centers.tsx","src/pages/Hotlines.tsx","src/pages/MyInfo.tsx","src/pages/Setup.tsx","src/pages/Privacy.tsx","src/pages/About.tsx","src/pages/NotFound.tsx"]
---

## Surface

The resident app on a laptop or desktop: Home first, then every resident page (Request Help, request
status, I'm Safe, setup, my information, privacy notice, evacuation centers, hotlines, about, not found).
Mode: **Operate**. Part 2 of the interface redesign; the phone layout (part 3) and the staff screens
(part 4) come after, each verified by the user. The shell (masthead, tokens, heading font) is shared, so
staff screens pick up the new colors and heading face now and get their own layout pass later.

## Audience, job, action

- Residents at home on a laptop, people at the barangay hall computer helping others, relatives elsewhere
  checking on family, and portfolio visitors trying the demo.
- Job: ask for help or say you are safe within seconds, then see where your request stands, where the open
  evacuation centers are and how full, the latest alert, and the numbers to call.
- Actions: **Request Help** (primary, red), **I'm Safe**, call 911, open an open request's status.

## Must stay

- Home's order: Request Help, then I'm Safe, then information. A changed privacy notice sits below the
  actions, never above.
- Red only for Request Help and 911. Green stays I'm Safe's color. Lucide icons only. No inline styles or
  scripts. All text in en/tl JSON. Never auto-reload. Large targets (44 px minimum, 48 px controls).
- Honest delivery: "saved on this phone" is never shown as "sent".
- 2G budget: one heading font file (Barlow Condensed 700 latin, about 15 KB), precached so it works offline;
  body text stays in the phone's own font.

## Direction contract

THESIS: Home as a bulletin of your own situation: an open help request is drawn as a dated five-point track
(saved, sent, seen, on the way, resolved), so a resident sees at a glance how far it has come. It refuses
the generic dashboard of equal cards and the old navy-boxes look.

OWN-WORLD: The Typhoon Bulletin carried into a working app. Ink masthead with the house logo and the name in
condensed uppercase; white menu bar with ink underline tabs; paper ground; headings in Barlow Condensed 700
uppercase over a 2px ink rule with an "as of" stamp at the rule's right end; ruled tables with tabular
counts and sea-blue occupancy bars; sea blue for links and information; amber only for the current track
point and a "Full" flag; red only for Request Help and 911; green for I'm Safe. Flat: no card shadows.

STORY: A resident opens Home and reads the current emergency, then (if they asked for help) their
request's track with times, then picks Request Help or I'm Safe, then reads the LGU's latest alert, the
centers with space and the 911 call row. Every other page uses the same heading rule, tables and buttons.

FIRST VIEWPORT (1440×900 and 1280×800): ink masthead (logo, name, language switch, red 911 call), white
menu. Emergency line: "Typhoon: Demo Typhoon" in condensed uppercase over a 2px ink rule, "Current
emergency" stamp at right. With an open request: a white panel, full width, its title row (type, ref,
people, "See details") over the five-point track. Then Request Help and I'm Safe side by side, about 7rem
tall, Request Help solid red, I'm Safe white with an ink border and a green icon. Below, two columns: the
alert with the 911 call row (left), the centers table with its as-of stamp (right), both starting above
the fold at 1440×900. Signature move: the request track, five numbered points on a cased ink line, done
points ink, the current point amber and larger, later points hollow, times in tabular condensed under each;
the same track, vertical, heads the status page. Motion grammar: on first render the ink line fills to the
current point once (linear, 0.6s); static under reduced motion; nothing loops.

FORM: Grounded candidate 5 of 7, the dealt lead (THE ROLL), chosen by the user on the decision page;
seed:4115285f6849523e.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict,
DESIGN.md, and every shipping raster carrying its provenance
