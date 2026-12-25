# UI revamp — 2026-11-19

The site was measured before it was changed. Every number below comes from a
headless Chromium pass over the live site at 360 and 1440, plus the computed
styles on each page. This file is the record of what was wrong, the direction
chosen, and what is still open.

---

## 1. What was actually inconsistent

The site had **two complete visual systems**, not one system with a few drifted
pages:

| Property | Homepage / `/audit/` / `/sample/` | Everything else |
| --- | --- | --- |
| Display font | Syne, 136px | EB Garamond, 44–56px |
| H1 weight | 800 | 600 |
| Button | 0 radius, 3px border, Syne | 999px radius, 1px border, Manrope |
| Card | 0 radius, 3px border, `5px 5px 0` shadow | 16px radius, 1px border, no shadow |
| Nav | 3px bottom border, uppercase mono links | 1px border, sentence-case links |
| Body ground | `#0e0c0a` | `oklch(0.13 0.008 75)` |

The split was documented as deliberate, but the execution had drifted:

1. **`/audit/` and `/sample/` used the homepage hero.** Their long headlines ran
   at 136px. "Find out what your numbers are costing you." became six lines on a
   1440 screen and pushed the actual offer below the fold.
2. **The home page was 16,978px tall on desktop and 28,221px on mobile** — 14
   sections, several of them repeating what `/demos/`, `/product/` and
   `/projects/` already say.
3. **Horizontal scroll on a phone.** The spreadsheet table on `/` and the
   reconciliation table on `/sample/` made the document 565px wide at a 360px
   viewport.
4. **The "Work" nav item had four targets**: `/demos/`, `/projects`,
   `/projects/`, and an absolute `https://akmalariq.dev/projects`.
5. **The logo had two markups**: one page used `.header-logo` on the flex
   wrapper, another on the anchor. The first collapsed the gap and rendered
   "Akmal AriqDATA ANALYTICS & AI ENGINEER".
6. **Light mode used an amber accent for text and an indigo accent for buttons**
   (`--accent-text: oklch(0.45 0.12 75)` against `--accent: oklch(0.42 0.15 260)`).
   The same page had two accent hues depending on which element you looked at.
7. **A real rendering bug in the sample dashboard**: `sample-dashboard.js`
   appended a new `<tbody>` inside the existing `<tbody>`. The browser recovered
   with invalid markup, and the table header and body columns no longer lined
   up.
8. **Page shells varied without a rule**: the hero column was centred at 980px
   on `/audit/` while every section below it used the 1300px container; the blog
   reads at 740px while its nav is 1300px; `/demos/` has a "Back to pricing" link
   that belongs to the product page.

The result was not "a bold homepage and a calm interior". It was a site where
every click changed the typography, the border weight, the shadow language and
sometimes the alignment.

---

## 2. Direction

**One editorial system: warm paper / near-black ground, EB Garamond display,
Manrope text, JetBrains Mono labels, indigo as the only signal colour, hairline
rules, 16px panels.** The homepage keeps a poster's scale, but it is the same
poster stock as the rest of the site.

We deliberately did **not**:

- convert the long-form pages and data tables to neubrutalism — 3px borders and
  offset shadows around dense tables read as noise;
- keep the two worlds and call the transition intentional — the measured
  difference was too large to read as a choice;
- keep all 14 homepage sections. A homepage that repeats the archive is not a
  hierarchy.

### References

These are for the *mechanism*, not the surface:

| Reference | What we took |
| --- | --- |
| [Stripe Press](https://press.stripe.com/) | Serif display against black/paper, mono micro-labels and brackets, restraint over decoration. |
| [Linear](https://linear.app/) | One statement plus one product artifact, generous top space, a single accent. |
| [The Pudding](https://pudding.cool/) | Editorial cards with a number/date, one visual per idea, a strict grid. |
| [Pentagram](https://www.pentagram.com/work) | Let the work imagery carry the colour; keep the type quiet and the captions small. |
| [Rauno Freiberg](https://rauno.me/) | Extreme scale contrast between display and labels; one geometric accent, not five. |
| [Tom Critchlow](https://tomcritchlow.com/) | A personal site can be a document. Credibility comes from the writing and the work, not from more sections. |

What we rejected from the references: Pentagram's white canvas (the site's dark
ledger is its identity), Rauno's pure sans display (the serif is the differentiator),
and Linear's product screenshot as the hero (the Jakarta map is more specific to
the work).

---

## 3. What changed

### Homepage

Rewritten from 14 sections to six:

1. Hero: statement, proof strip, one work artifact.
2. Services: three ways to engage.
3. Selected work: three projects with real screenshots.
4. Pricing: three fixed-scope offers, audit link, guide callout.
5. About: two paragraphs and a facts panel.
6. Contact: the existing form, unchanged in behaviour.

| | Before | After |
| --- | ---: | ---: |
| Desktop height | 16,978px | **4,822px** |
| Mobile height | 28,221px | **7,727px** |
| H1 | Syne 136px | EB Garamond 94px |
| Sections | 14 | 6 |
| Mobile width | 565px (overflow) | **360px** |

Cut, and where it lives now: the live dashboard and sample reports → `/demos/`;
the process and managed-report detail → `/product/`; the FAQ and audit detail →
`/audit/`; the full project grid → `/projects/`; the skills bars → removed (the
facts panel carries the stack).

### `/audit/` and `/sample/`

Both moved from `body.home` to `data-page="audit"` / `"sample"`, dropped
`landing.css`, and received ledger rules for their page-specific classes
(`build-grid`, `audit-notfit`, `audit-buy`, `opsdash`, `recon-card`,
`excel-table`).

| | Before | After |
| --- | ---: | ---: |
| Audit desktop height | 4,391px | 3,346px |
| Audit mobile width | 360px | 360px |
| Sample desktop height | 4,733px | 4,049px |
| Sample mobile width | 565px | **360px** |
| H1 desktop | 136px | 66px |
| H1 mobile | 56px | 38px |

The sample dashboard is now a genuine ledger artifact: pill filters, KPI cards,
DOM bar chart, aligned table, synthetic-data caption. The `<tbody>` bug is fixed
in `js/sample-dashboard.js`.

### System

- `css/editorial.css` is the new page shell (home, audit, sample).
- `css/landing.css` (1,223 lines) is deleted. No page loads it.
- The light `--accent-text` and `--accent-dim` now stay in the indigo family;
  `css/tokens.css` is synced to the blog.
- The new page shell: `fonts → tokens → style → site → nav → editorial`.
- The navbar is one markup again: `.header-logo` is always the anchor, so the
  name and subtitle keep their gap. Work points at `/projects/` everywhere.
- Mobile tables scroll inside their own wrapper; the document width stays 360.
- The theme bootstrap on `/` now uses the same two-state dark/light toggle as every other page.

### Verification

- Playwright at 360, 768 and 1440, dark and light.
- `document.documentElement.scrollWidth === clientWidth` on `/`, `/audit/`,
  `/sample/` at 360.
- Header/body column left edges match exactly on the sample table
  (`[127, 505, 699, 1098]` for both).
- `npm run check:structure` → intact.
- `npm run check:guides` → 4 products, launch prices, PDFs present.
- `npm run build` → passes end to end (blog `npm ci`, Astro, asset assembly).
- Blog rebuilt (26 pages) with the new tokens.
- Preview: https://ui-revamp.akmalariq.pages.dev

---

## 4. Still open

- **Page-title scale across the archive**: `/projects/` is 44px, `/demos/` and
  `/product/` are 48px, `/blog/` is 56px, campaign pages are 66px, the homepage
  is 94px. That is a hierarchy, but it should be written down as a four-step
  scale rather than discovered per page.
- **Footers**: home/audit/sample use the availability footer; product/projects
  use it too; the blog has its own. One footer component is the next cleanup.
- **OG image**: `og.png` still carries the pre-revamp look.
- **Blog lockfile** — fixed during the revamp. `blog-src/package-lock.json` was
  regenerated (only optional platform packages were added; zero version
  changes), and `npm run build` now completes from a clean `npm ci`.
- **The guide store** (`/guides/`) is live on the preview branch but closed for
  sales until final PDFs and the admin password are supplied.

---

## 5. Files touched

```
index.html                  rewritten
audit/index.html            landing skin removed; ledger rules
sample/index.html           landing skin removed; table wrapper; ledger report
css/editorial.css           new
css/landing.css             deleted
css/tokens.css              light accent unified to indigo
blog-src/src/styles/tokens.css  regenerated
blog-src/src/layouts/Base.astro   Work target normalised
js/sample-dashboard.js      tbody bug fixed
scripts/check-structure.mjs unchanged
```

Historical note: `DESIGN.md` §1–§8 and `docs/UI-AUDIT.md` describe the
neubrutalist era. They are kept as history; this file is the current truth.
