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


## Used on the site (December 2026)

Model `gemini-3-pro-image` (Nano Banana Pro), 2K, one image per call. Every
candidate was reviewed by an independent design critic against its brief
before the owner saw it; rejected candidates are not kept.

| File | Source prompt | Treatment |
|---|---|---|
| `public/images/travel/terminal-1920.webp`, `terminal-720.webp` | `terminal-night` below | WebP q70; phone gets a portrait crop of the left (aircraft) side. Shown behind the departures board under a 40 % navy layer, faded into the page at top and bottom. |
| `public/images/travel/gate-1920.webp`, `gate-720.webp` | `gate-window` below | WebP q70; mirrored in CSS (not in Persian) so the aircraft stands under the headline; dark at the top behind the text, faded towards the documents' side. |
| `src/app/opengraph-image.jpg` (link preview, 1200×630) | `globe-route` below, plus the owner's photo | Composited in code, not generated in one shot (the model kept merging objects). Name and titles are set in Space Grotesk / Outfit, never drawn by the model. Photo and name sit inside the centre 630 px so WhatsApp's square crop keeps them. |

Rules learned: describe the scene as prose; reserve empty space in words
("the left half … reserved for headline text"); generate separate objects
separately and composite; keep all text out of the image.

### `terminal-night` (16:9)

```
A photorealistic cinematic still of the interior of a modern airport terminal at night, used as a quiet background plate behind a website's departures board.

Composition: wide shot at eye level from the middle of a long, empty departures concourse. A floor-to-ceiling curved glass wall runs along the left edge of the frame; through it, the tail and wing of a widebody aircraft are softly visible under cool blue apron lights. Slender brushed-steel columns rise on the right edge, with a warm gold light strip along a mezzanine. The centre of the frame, roughly the middle seventy percent, is open, dark, softly out-of-focus space: polished dark stone floor fading into shadow, with only faint long reflections of gold and blue light.

Lighting: blue hour after dark, cool atlas-blue light (#4d8bff) from outside, warm gold (#e7c27d) practical lights inside, low overall exposure, deep clean navy shadows (#04070f to #0a1124).

Style: shot on a 35mm lens at f/2, shallow depth of field, everything softly blurred, smooth and noise-free, quiet, premium, empty.

The concourse is completely empty of people. No signage text, no letters, no numbers, no logos, no watermark.
```

### `gate-window` (16:9)

```
A photorealistic cinematic still looking out through the tall glass window of an airport departure gate at night, used as a background plate behind a website's contact section.

Composition: the left half of the frame is the dark interior wall of the gate area, smooth near-black navy (#04070f) with a faint reflection on glass, calm and empty, reserved for headline text. The right half is the window: a single white widebody aircraft parked at the gate, seen from the front three-quarter, with a jet bridge attached, lit by warm gold (#e7c27d) floodlights; behind it a runway with rows of blue and white edge lights trailing into the distance, and a faint warm city glow on the horizon under a deep navy sky.

Lighting: night, warm gold floodlight on the aircraft, cool atlas-blue (#4d8bff) runway lights, low overall exposure, soft reflections of the terminal on the glass.

Style: shot on a 50mm lens at f/2.8, gentle depth of field, aircraft sharp, background softly blurred, smooth clean darks, premium and calm.

No people. No text on the aircraft, no airline livery, no letters, no numbers, no logos, no watermark.
```

### `globe-route` (1:1)

```
A premium 3D render of a single digital globe floating alone in the centre of the frame against a perfectly flat, uniform near-black navy background (#04070f) that is the same colour edge to edge.

The globe is built from thousands of tiny glowing atlas-blue (#4d8bff) dots that trace the continents on a faint dark glass sphere. It is turned so that both Southeast Asia and Europe face the camera: the Malay Peninsula sits in the lower right of the visible face and Europe in the upper left. Exactly one route is drawn on it: a single thin warm-gold (#e7c27d) arc that starts at a bright glowing gold point on the southern Malay Peninsula, at Kuala Lumpur, rises in a smooth high curve over India and the Middle East, and lands at a second gold point in central Europe, in Germany. There are no other arcs and no other points.

Composition: the globe fills about seventy percent of the frame height, centred, with even empty margins around it.

Lighting: a soft atlas-blue rim glow around the sphere's edge, a faint blue haze close to the globe only, the background itself stays perfectly flat and clean.

Style: cinematic 3D render, crisp tiny dots, smooth noise-free darks.

The globe is the only object in the image. No text, no letters, no numbers, no logos, no watermark.
```

