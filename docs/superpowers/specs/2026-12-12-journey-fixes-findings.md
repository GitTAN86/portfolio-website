# Journey: findings from three reviews, merged

Sources: **A** = external audit (14 findings), **B** = independent Claude QA (14 findings), **C** = external UI/UX report (12 defects + 3 recommendations). My own earlier screenshots are marked **M**.
All three reviewed the same site files (`claude/journey-globe`, unchanged by the history clean-up).

51 raw findings reduce to **38 distinct issues**. They group into **7 fix areas** because most share a few root causes.

Severity: 🔴 blocker / high · 🟠 medium · 🟡 low. "Agree" means how many reviews found it independently.

---

## 1. The Journey does not end where About begins (root cause: one CSS rule, plus nothing closes the card on exit)

| # | Issue | Agree | Sev |
|---|---|---|---|
| 1.1 | Globe, chapter rail, labels and any open card stay pinned for one extra screen on top of About and Skills | A UI-001, B, C DEF-02 | 🔴 |
| 1.2 | Leaving the Journey (scroll or nav link) leaves the card open; it later covers the hero buttons | A UI-002, C DEF-04 | 🔴 |
| 1.3 | Journey controls stay clickable / tabbable after About is reached | A UI-001 | 🔴 |

## 2. Several "current chapter" states drift apart (root cause: the selected chapter, the requested destination, the scroll position and the open card are tracked separately)

| # | Issue | Agree | Sev |
|---|---|---|---|
| 2.1 | Fast scrolling up/down leaves the rail highlighting the wrong chapter | C DEF-03, A ANIM-008 | 🔴 |
| 2.2 | Turning Lite view on/off throws you to About / the timeline end | A LOGIC-004, B | 🔴 |
| 2.3 | Reload mid-page lands on a different or half-covered chapter | A LOGIC-005, C DEF-09 | 🔴 |
| 2.4 | Rotating a phone / resizing moves you to another section | A LOGIC-003, C DEF-09 | 🔴 |
| 2.5 | Scrolling inside an open card scrolls the page behind it; the card silently switches chapter while you read | B | 🔴 |
| 2.6 | Scrolling against a long jump makes it resume toward the old target | A ANIM-009 | 🟠 |
| 2.7 | Nav "Journey" link lands with the heading cut off; two nav pills active at once | C DEF-04 | 🔴 |

## 3. Card and tiles

| # | Issue | Agree | Sev |
|---|---|---|---|
| 3.1 | Long cards (SAP, AI) run below the screen and under the Feedback button; no cue that they scroll | B, M | 🔴 |
| 3.2 | Count-up shows false values ("80→8%", "2+") and tiles change width while counting | B | 🔴 |
| 3.3 | Persian shows "80→95%" as "95%→80", "−45%" as "45%-" | B | 🟠 |
| 3.4 | English fallback text in Persian layout puts punctuation on the wrong side (".plans", "?Next destination") | M, C DEF-10 | 🟠 |
| 3.5 | Phone/tablet card hides all bullet points (CSS rule meant for teaser panels also hits the card) | B | 🔴 |
| 3.6 | Clicking a boarding pass removes its PDF stub for good | B | 🟠 |
| 3.7 | Phone bottom sheet: swiping it moves the page; dragging the handle does not close it; can be clipped at the bottom | B, C DEF-09 | 🟠 |

## 4. Chapter rail (the numbered buttons)

| # | Issue | Agree | Sev |
|---|---|---|---|
| 4.1 | Buttons slide sideways as the active label expands | A ANIM-006 | 🟠 |
| 4.2 | Long names cut mid-word ("…Senior Customer Ca") | A ANIM-007 | 🟠 |
| 4.3 | Two labels visible during a jump (old one fading) | C DEF-12 | 🟡 |
| 4.4 | Phone/tablet rail covers the top line of chapter text | B, C DEF-05 | 🔴 |
| 4.5 | Phone targets 32–36 px, crowded | A RESP-012 | 🟠 |
| 4.6 | Persian mid-journey: globe stays on the wrong side until next stop; active label clipped | B | 🟡 |
| 4.7 | Give every button a fixed accessible name (C says inactive ones have none; the text is in the DOM, but a fixed label is safer) | C DEF-07 | 🟡 |

## 5. Screen sizes and floating buttons

| # | Issue | Agree | Sev |
|---|---|---|---|
| 5.1 | Landscape phone: header and rail collide, brand truncated, Lite button wraps | A RESP-010 | 🔴 |
| 5.2 | Feedback and lock buttons cover text (Projects, About, Skills, cards) | A RESP-011, B, C DEF-05, M | 🟠 |
| 5.3 | Feedback button sits above the dimmed backdrop when its own dialog is open | C DEF-08 | 🟡 |
| 5.4 | Greeting words and a pin sit on the hero buttons and "Start the journey" | B, C REC-02, M | 🟠 |
| 5.5 | 320×568: hero buttons below the fold | C DEF-05 | 🟠 |
| 5.6 | Text shows through the translucent header while scrolling | C DEF-08 | 🟡 |

## 6. Keyboard and accessibility

| # | Issue | Agree | Sev |
|---|---|---|---|
| 6.1 | Escape returns focus to a button off-screen | A A11Y-013 | 🔴 |
| 6.2 | Tab after "Start the journey" goes to the previous chapter; Enter sends you back | A A11Y-014 | 🟠 |
| 6.3 | Tab out of an open card jumps the page to the top | B | 🟠 |
| 6.4 | Arrow and number keys only work once focus is inside the Journey | B | 🟡 |
| 6.5 | `<main>` wraps only the footer; the skip link target sits outside it (C said the target is missing: it exists, but the landmark is wrong) | C DEF-01 | 🟠 |

## 7. Other sections and polish (mostly older code, not the Journey)

| # | Issue | Agree | Sev |
|---|---|---|---|
| 7.1 | Skill cards stay invisible while already on screen | B | 🟠 |
| 7.2 | Footer social icons squashed into ovals at 320 px | C DEF-06 | 🟡 |
| 7.3 | ~2 px sideways scroll on phones; large empty gap above the footer | C DEF-11 | 🟡 |
| 7.4 | Hard colour seam between the navy Journey and the slate sections | C REC-01, A visual | 🟡 |
| 7.5 | Project title tight to the card edge | C DEF-12 | 🟡 |
| 7.6 | Language menu default says "Espanol" | C DEF-10 | 🟡 |
| 7.7 | Feedback button and dialog are English-only in every language | C DEF-10 | 🟡 |

---

## Not code bugs (owner content or by design)

- **About slide 1 ends with "operations ;l."**: this is your text in the CMS. Fix it in Admin → About.
- **Persian stop texts in English**: no translations saved yet. Run Auto-Translate in Admin → Journey after the fixes (3.4 makes the fallback look right meanwhile).
- **Hero photo `alt=""`**: intentional. The name is the heading right below it, so a screen reader would read it twice. Keep.
- **Reduced motion (C REC-03)**: already handled. Visitors who ask for reduced motion get Lite view (no globe). I'll add a test that proves it.
- **Next.js "N" badge over the lock button**: only appears in `npm run dev`, never on the live site.

## Tested and working (all three agree)

Plain scrolling forward, rail clicks at every size, globe pins and drag, closing cards with ✕/Escape/another stop, postcard → feedback dialog, About carousel, Skills/Projects/Contact links, the phone menu, German, Lite view itself, no console errors.
