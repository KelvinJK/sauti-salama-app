# UX audit — 2026-12-20

Baseline screenshots: `docs/qa/before/site` and `docs/qa/before/app` (live site, 320–1440px, guest view).
Method: `design-qa` (Playwright + axe WCAG 2.2 AA), manual review, product spec
*SautiSalama Master Product Requirements v3*, and `~/AI-Design-Library` standards.
Admin screens and signed-in states were not captured (no test account on production).

## Scorecard
| # | Area | Score 0–5 | Evidence |
|---|---|---|---|
| 1 | Typography & readability | 4 | 16px body, Raleway headings; spec asks for Arimo body (Manrope today); privacy and safety notes set at 12–13px |
| 2 | Visual hierarchy | 4 | Clear page titles and cards; orange eyebrow labels compete with titles |
| 3 | Information architecture | 4 | 5 tabs (Home, Learn, Track, Care, Menu) match spec modules; Menu duplicates Care entries |
| 4 | Mobile usability | 3 | Header wraps to two rows when Quick exit shows; native selects and date inputs |
| 5 | Navigation | 3 | No active tab on 12 sub-pages (growth, children, pregnancy, journal/new…) |
| 6 | Consistency | 3 | Header changes height page to page; website `/find-care` says no facilities, app lists them |
| 7 | Accessibility | 2 | Contrast failures on every page; 35 calendar-day naming errors on `/app/cycle` |
| 8 | Interaction quality | 4 | Clear empty states and bilingual errors; PIN flow is solid |
| 9 | Responsiveness | 4 | Calendar overflows 320px by 5px; otherwise clean 320–1440 |
| 10 | Performance | 4 | Not measured in depth; fonts from Google CSS (render-blocking) |
| 11 | Functional correctness | 4 | Login fixed in PR #9; assistant answers from bundled reviewed content only (no server call, matching its copy) |
| 12 | Brand alignment | 4 | Official logo and palette used; seasonal Santa art on hero and logo |

## Critical failures
1. **Orange text fails contrast everywhere** (3.2:1, needs 4.5:1). `text-secondary` (#f95801) is used for
   text: logo word "Salama" in the website header, eyebrow labels, "Clinical review pending", the
   "A little care, every day" line. Fill/brand use of the orange is fine; text use is not.
2. **Cycle calendar** (`/app/cycle`): day buttons' accessible names don't include the visible number
   (35 errors); outside-month days at 1.8:1 contrast; grid overflows 320px screens.

## Findings by area
### Typography
- Spec v3: Raleway display + **Arimo** body. App loads Manrope. Switching is a token change in `src/styles.css`.
- Safety-critical text ("Always consult a qualified health worker…", "Records stay on this device only")
  is metadata size; it should be at least 14px.

### Spacing & density
- Orange "Clinical review pending" label on every card adds noise; one notice per list is enough.
- Website hero: gradient text on "Your voice." (flagged by design hook) and seasonal sleigh art.

### Navigation
- Bottom tab and sidebar only highlight exact routes. Sub-pages should light their parent tab:
  Track ← cycle, journal, check-ins; Care ← pregnancy, antenatal, postnatal, children, growth,
  nutrition, find-care, referrals, assistant; Learn ← learn.
- Quick exit appears only on some pages and pushes the header into two rows on phones.

### Colour & contrast
- Add a text-safe orange token (≈ #C2410C, 5.2:1 on white) for orange text; keep #f95801 for fills and the logo mark.

### Layout & responsiveness
- Calendar: fixed cell widths overflow at 320px.
- Native `<select>` and date inputs look unlike the rest of the form controls.

## Top fixes (priority order)
1. Text-safe orange token; replace `text-secondary` on text.
2. Calendar: accessible day names, outside-day contrast, fit 320px.
3. Parent-tab highlighting on sub-pages (bottom nav and sidebar).
4. One-row phone header: Quick exit as an icon button, same on every private page.
5. Safety/privacy notes at 14px minimum.
6. Arimo body font (per spec), self-hosted.
7. Styled select and date controls.
8. Align website `/find-care` with the app's verified facility list.
