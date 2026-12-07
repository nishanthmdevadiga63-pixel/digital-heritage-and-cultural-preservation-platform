---
version: 1
slug: "frontend-src-app-jsx"
primary_target: "frontend/src/App.jsx"
related_targets: []
---

# Surface brief: heritage website (React frontend)

Scope: every public page (home, explore, place, districts, district, dynasties, dynasty, map, condition, about). Mode: read, with a photographic home.
Audience: students and public, tourists, college evaluators. First action: find a place, then read and locate it.
Content: 140 places from the catalogue API (sourced, openly licensed photos). Show only what exists; hide empty sections.
User constraints: clean, minimal, little text per screen, curved and soft rather than straight lines, modelled on state tourism sites (Kerala Tourism) and Karnataka heritage sites, with unique heritage components. Reference sites are references only; copy nothing.

## Direction contract

THESIS: Photography carries the site: every page opens on a real place photograph and the interface stays out of its way; it refuses the dark ruled bands, boxed text and dense frieze of the previous build.
OWN-WORLD: White and warm limestone grounds, near-black ink, turmeric #f0b323 for kickers and active marks, laterite #b4472a for actions on light grounds. Tiro Kannada serif for titles, Anek Kannada for everything else. 20px rounded photos, pill controls, frosted caption cards over photos, soft shadows, one dark band per long page.
STORY: The visitor sees a place, picks a kind of heritage, opens a place, reads a short sourced story, sees the photos, and leaves with directions.
FIRST VIEWPORT: Home is a full-screen photograph of a featured place with a dark scrim; transparent header with white nav and an outline "Plan a visit" pill; Kannada kicker, two-line serif headline and one sentence at left; white "Explore places" pill; category tabs along the bottom that switch the featured places; a frosted card at bottom right naming the current place with Read more and previous/next arrows.
FORM: Cinematic Postcard, IMPECCABLE’S PICK chosen by the user in the decision round, position 1 of the grounded list. seed:b689d61e124a40b8
SIGNATURE: The frosted caption card over a full-bleed photograph, reused for the home hero, place heroes and district heroes; motion grammar: slow crossfade with a gentle zoom on the hero photo, cards lift on hover, nothing else moves.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
