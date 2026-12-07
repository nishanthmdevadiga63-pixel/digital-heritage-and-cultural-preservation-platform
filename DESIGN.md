---
name: Digital Heritage Preservation Platform
description: Cinematic postcard. Full-bleed photographs of the places, with calm, rounded reading surfaces between them.
colors:
  white: "#ffffff"
  limestone: "#f4f2ee"
  limestone-deep: "#e9e6df"
  ink: "#16181a"
  ink-soft: "#3d4246"
  muted: "#5f6469"
  line: "#e2e0da"
  night: "#121416"
  laterite: "#b4472a"
  laterite-deep: "#8f3520"
  turmeric: "#f0b323"
typography:
  display:
    fontFamily: "'Tiro Kannada', Georgia, serif"
    fontSize: "clamp(2.75rem, 5vw, 4rem)"
    fontWeight: 400
    lineHeight: 1.12
  title:
    fontFamily: "'Tiro Kannada', Georgia, serif"
    fontSize: "clamp(2rem, 3.4vw, 2.75rem)"
    fontWeight: 400
    lineHeight: 1.12
  body:
    fontFamily: "'Anek Kannada Variable', system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.65
rounded:
  sm: "14px"
  md: "20px"
  pill: "999px"
spacing:
  gutter: "clamp(20px, 5vw, 80px)"
  max: "1280px"
  section: "72px"
components:
  button-primary:
    backgroundColor: "{colors.laterite}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    padding: "12px 26px"
  button-primary-hover:
    backgroundColor: "{colors.laterite-deep}"
  button-light:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  glass-card:
    backgroundColor: "rgb(22 24 26 / 0.34)"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
---

# Design System: Digital Heritage Preservation Platform

## Overview

**Creative North Star: "Cinematic Postcard"**

Every place is first seen as a photograph that fills the screen, the way a postcard or a film still shows it. Text that belongs to a photograph sits on it in a frosted card. Reading happens on calm white and limestone surfaces between the photographs, with soft, rounded edges throughout.

**Key Characteristics:**
- Full-bleed photo heroes under a see-through header (home, place, district, dynasty, profile)
- Frosted "glass" caption cards over photographs
- Rounded cards and panels; pill-shaped buttons, chips and tabs
- Serif headings (Tiro Kannada), sans body (Anek Kannada); both scripts share one voice
- A six-second promo with an original score that plays by itself, once per visit

## Colors

Neutral grounds, near-black ink, and two warm accents taken from Karnataka's stone and spice.

- **White** and **Limestone** (limestone, limestone-deep): page ground and soft panels (facts, FAQ, forms, tables).
- **Ink** (ink, ink-soft): headings and body text. **Muted**: captions, labels, secondary lines (4.5:1 or better on limestone).
- **Night**: footer, dark bands, the intro film, waiting heroes.
- **Laterite** (laterite, laterite-deep): primary actions, kickers on light ground, focus rings, timeline dots.
- **Turmeric**: Kannada kickers and highlights on dark ground or photographs; the member avatar.

### Named Rules
**The Dark Ground Rule.** Turmeric text appears only on night or on a scrimmed photograph.
**The Scrim Rule.** Text over a photograph always has a gradient scrim behind it (top for the header, left and bottom for the hero body), dark enough for 4.5:1.

## Typography

**Headings:** Tiro Kannada, weight 400, slight negative tracking, balanced wrapping.
**Body and interface:** Anek Kannada variable, 1.0625rem / 1.65.

Kannada names appear as a small kicker above English titles. Reading text is held to about 32em, because Anek Kannada is condensed and `ch` lets lines run long.

## Layout

Content sits in `.wrap` (max 1280px with a fluid gutter). Sections are spaced about 72px apart and open with a `.sectionHead`: a title on the left and one link or note on the right. Document pages (About, Condition, Privacy, Terms) use a single 860px sheet. The sign-in page splits into a rounded photograph and a form, stacking below 900px. The navigation folds into a menu below 900px.

## Elevation & Depth

Depth comes from photographs, scrims and frosted glass, with two soft shadows (`--shadow`, `--shadow-lift`) for cards that lift on hover. No hard borders on cards.

## Shapes

Radius 20px for cards and panels (28px for large feature panels), 14px for inputs and small panels, and pills for buttons, chips, tabs and the header actions. Avatars and round buttons are circles.

## Motion

`--ease-out` (cubic-bezier(0.16, 1, 0.3, 1)) for every transition. Photographs settle slowly (scale 1.06 to 1 over 9 to 24s). Hero slides crossfade. The intro film pushes into each shot for 0.9s, captions rise, and a turmeric progress line fills. With reduced motion, motion stops but the state changes stay (cuts instead of pushes).

## Components

- **Buttons:** `.button` (laterite pill), `.buttonGhost` (outlined, inherits colour), `.buttonLight` (white pill on photographs), `.roundButton` (circular arrows).
- **Glass card:** frosted caption over photographs (hero card, sign-in visual, place facts).
- **Place card:** photograph above, serif name and one line of detail below; "portrait" variant lays the title over a tall photograph.
- **Header:** see-through with a dark scrim over photo pages, solid white elsewhere. Right side: search, "Plan a visit", then "Sign in" (laterite pill) or the member's turmeric initials avatar.
- **Forms:** 52px fields with a 1.5px line border, 14px radius and a laterite focus ring; the +91 prefix is joined to the number field; errors sit in a soft laterite box with role="alert".
- **Profile hero:** photograph of the member's native place, initials avatar, name, native town and district.
- **Intro promo:** plays by itself on opening: six shots with captions, then a closing title card. Browsers hold back sound until the first tap or key press, so a "Tap anywhere for sound" pill shows until then. "Skip intro" is always present and Escape skips. Shown once per browser session; never to automated visitors.

## Do's and Don'ts

### Do:
- **Do** credit every photograph where it appears at reading size.
- **Do** show missing data as missing, never filled in.
- **Do** keep the team's field-visit photographs on the administrator's profile only.
- **Do** state status with words, never colour alone.

### Don't:
- **Don't** put text on a photograph without a scrim.
- **Don't** use turmeric text on a light ground.
- **Don't** invent condition ratings, observations or survey results.
- **Don't** copy text, images or identity from the reference tourism sites.
