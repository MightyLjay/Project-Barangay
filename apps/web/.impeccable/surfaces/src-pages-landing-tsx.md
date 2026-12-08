---
version: 1
slug: "src-pages-landing-tsx"
primary_target: "src/showcase/Showcase.tsx"
related_targets: []
---

## Surface

Portfolio landing page for the public demo. Mode: **Persuade**. Shown at `/` only in the demo build; a real
LGU build never contains it, and residents there land on the app's Home. In the demo the resident Home moves
to its own address and every link inside the app points there.

## Audience, job, action

- Recruiters and employers arriving from a portfolio or CV link, on a laptop, deciding in a minute whether this
  developer built something real and hard.
- They must leave knowing the full system and what makes it special: a request that survives no signal
  (offline outbox), plain SMS from any phone, the staff dashboard on the other end, and the engineering behind it.
- Actions in working form: **Open the live app** (primary), **Try as admin**, **Try as responder**, **Read the
  code** (GitHub).

## Proof and content

Only true facts (PRODUCT.md → Evidence on Hand): the live demo, live numbers the demo API publishes, 118 API
tests, 10 end-to-end tests (14 runs: the resident and offline ones also run at phone size), the load test (5,000 phones in 60 s, p95 12 / 18 / 11 ms), English and Tagalog, the
real SMS commands and replies. The municipality, people and storm are fictional and labelled so. No personal
details about the developer, no invented partners, users or awards.

## Constraints

Red only on Request Help and 911 (the landing page has no Request Help button of its own: the app's red stays
in the app). Lucide icons, never emoji. No inline styles or scripts (CSP). All text in the i18n files (en, tl).
Lazy-loaded, not precached; nothing added to the resident app's payload. Reduced motion respected.

## Memorable moment

A single help request plotted like a typhoon's track across the municipality: dated points from "saved on the
phone, no signal" to "resolved", read the way every Filipino reads a PAGASA bulletin.

## Unresolved

- Whether the demo build is switched on by a build setting (`VITE_SHOWCASE`) in Cloudflare Pages: needs the
  user to add one variable there.

## Direction contract

THESIS: The project explained as a typhoon bulletin: one help request's life plotted as a dated storm track
over the fictional municipality, from saved offline to resolved. It refuses the category's split hero with a
phone mockup over a row of feature cards.

OWN-WORLD: Bulletin paper white with a committed sea-blue chart field (land pale grey-green, hairline
graticule), ink near-black navy, signal amber for signal tags; red never appears. Parts: issue-time stamps
("As of 1:37 PM"), numbered signal tags, dated track points, bulletin tables with tabular figures, section
numbers like a bulletin's.

STORY: In one screen the visitor sees a request survive no signal, travel by app or text, reach a responder and
come back "seen"; below, "connectivity signals" No. 1–3 explain the offline outbox and SMS fallback, then the
staff side, then the engineering figures; they open the live app or try the admin side.

FIRST VIEWPORT: Full-width sea-blue chart; the municipality's coast and five barangays in pale land; a dashed
track enters from the east with five dated, labelled points. Top-left a bulletin header (name, bulletin number,
issue time) and the headline; under it the action box: Open the live app, Try as admin. Signature interaction:
the track plots point by point on load; pointing at or focusing a point shows that stage's real screen in an
inset. Motion grammar: linear chart plotting, no bounce; static under reduced motion.

FORM: Grounded candidate 1 of 7 (PAGASA tropical cyclone bulletin), IMPECCABLE'S PICK chosen by the user;
seed: df247b0a89dbe78e.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict,
DESIGN.md, and every shipping raster carrying its provenance
