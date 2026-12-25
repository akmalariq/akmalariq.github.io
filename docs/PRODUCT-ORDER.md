# Live-products order

The gallery is ordered by real project-update times, not by hand-numbering.

- Source of truth: `data/product-updates.json`.
- Runtime: `js/product-order.js` sorts all `.pf-card`s by the manifest and puts the
  six newest in the main grid; the rest go behind **more**.
- The script also renumbers cards and rewrites the **more** summary names.
- Static HTML remains the no-JS fallback.
- Dates were seeded from each app's newest source file on the box.
- When a product ships, bump its date in `data/product-updates.json`; the next page load
  reorders it. This is a manifest, not a live activity feed: no project exposes a reliable
  public "last updated" API, and scraping deploy times would be noise.

Do not restore hardcoded 01–12 order. The number is a presentation counter, not identity.
