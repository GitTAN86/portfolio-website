# Gemini image prompt pack: travel world

For Nano Banana Pro (Gemini image model). Every image is part of one set; the shared style block goes at the start of each prompt. Text on the site stays live HTML, so **no image may contain words, letters or numbers** (image models misspell them, and they can't be translated).

## Shared style (prefix every prompt)

> Premium 3D render, cinematic and modern, photoreal materials with a slightly stylised clean finish. Night palette: deep navy and near-black (#04070f to #0a1124) with electric atlas blue (#4d8bff) light and warm gold (#e7c27d) accents; holographic highlights in soft cyan, magenta and lime only where noted. Soft volumetric light, shallow depth of field, crisp edges, no grain, no lens dirt. No text, no letters, no numbers, no logos, no people. Wide dynamic range; dark areas stay clean and smooth so the website can place text over them.

## Assets

| # | File | Where | Size (export) | Prompt (after the shared style) | Keep empty |
|---|---|---|---|---|---|
| 1 | `passport-cover.webp` | The passport opening (start of About) | 1600×2200, portrait, transparent or night background | A modern biometric passport, closed, lying at a slight 3D angle, navy textured polycarbonate cover with a gold-foil globe emblem embossed at the centre and a holographic security sheen sweeping across one corner. Studio rim light in atlas blue from behind. | The area below the emblem stays plain navy (the name is set there in HTML). |
| 2 | `globe-emblem.webp` | Header brand mark, favicon source, loading state | 1024×1024, square, transparent | A small sculpted globe made of clear glass with fine gold meridian lines and a softly glowing gold core, floating, top-down three-quarter view. | Whole background transparent. |
| 3 | `terminal-night.webp` | Behind the departures board (Projects) | 2560×1440, 16:9, plus a 1080×1920 phone crop | Inside a modern airport terminal at night, huge glass wall, an aircraft silhouette outside under blue apron lights, polished floor reflecting gold and blue light, very soft bokeh, the scene blurred and dark. | The centre 70 % stays dark and low-detail (the board sits there). |
| 4 | `gate-window.webp` | Behind the departure gate (Contact) | 2560×1440, 16:9, plus a 1080×1920 phone crop | View through a tall gate window at night, a widebody aircraft at the gate lit by warm gold floodlights, runway lights trailing into the distance, faint city glow on the horizon, reflections of the terminal on the glass. | The left 50 % (right in Persian, we mirror in CSS) stays dark for the gate text. |
| 5 | `star-field.webp` | Behind the whole page | 2048×2048, tileable | A very subtle deep-space star field, tiny stars of varying brightness, a faint blue-violet nebula haze in one corner, mostly black. Must tile seamlessly. | Everything: 90 % near-black. |
| 6 | `share-image.jpg` | Link preview on LinkedIn/WhatsApp (Open Graph) | 1200×630 | The modern passport (as in 1) open, floating beside a dotted digital globe glowing atlas blue, gold route lines arcing between points on the globe, night background. | The left third stays dark (name and title are added in HTML/OG text). |

## Optional motion (Veo, only if it earns its weight)

| # | File | Where | Spec | Prompt |
|---|---|---|---|---|
| 7 | `gate-loop.mp4` | Contact background, fast connections only | 6 s seamless loop, 1920×1080, no audio, under 2 MB after compression | Locked-off shot through the gate window (as in 4): an aircraft slowly taxis past from left to right under gold floodlights, runway lights shimmer, nothing else moves. |

## After generating

- Pick the version whose darks are cleanest and whose light matches the set.
- I convert to AVIF/WebP, make phone and desktop sizes, load them lazily, and check the page weight and text contrast over them.
