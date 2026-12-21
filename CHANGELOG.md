# Changelog

## 0.4.0 (2026-12-21)

- Check article revisions offline with `margit-check` or `checkThreadHealth`. Review missing passage keys, duplicate IDs and post identity changes before publishing.

- Link directly to a passage with `<MarginNote permalink>` or build a link from a blog index with `noteHash(siteId, postId, noteId)`. Following the link leaves the discussion closed.

## 0.3.0 (2026-12-15)

- Open a paragraph discussion with `MarginNote`. A stable passage ID keeps the thread attached as the article changes. Selected text appears as a local quote.
- Show top-level comment counts in blog cards with `CommentCount`. Pass a passage ID to count a Margin Note separately.
- Connect a same-origin count endpoint for sites where the browser cannot query giscus directly.
- Try the interactive playground with separate sample threads, five themes, downloadable CSS and generated React and Next.js examples.
- Existing post discussions keep their keys. Both additions are opt-in.

## 0.2.0

- Added custom styling, three CSS themes, shared settings, click-to-load comments and editor controls.
