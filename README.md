# Margit

**GitHub Discussions for React blogs.** Give each post a comment thread that stays with it when you change its URL.

[![npm version](https://img.shields.io/npm/v/margit.svg)](https://www.npmjs.com/package/margit)
[![MIT license](https://img.shields.io/badge/license-MIT-6441d9.svg)](https://github.com/knuznr/margit/blob/main/LICENSE)

[Try the demo](https://knuznr.github.io/margit/) · [Quick start](#install-from-npm) · [Comment counts](#comment-counts) · [Margin Notes](#margin-notes) · [Thread Health](#thread-health) · [Shared settings](#share-settings-across-posts) · [Styling](#customize-comments) · [Moving a post](#keep-the-same-thread-after-a-move) · [API](#api) · [Contribute](https://github.com/knuznr/margit/blob/main/CONTRIBUTING.md)

[![Two paragraphs with independent discussion buttons, a theme picker and React code preview](https://raw.githubusercontent.com/knuznr/margit/main/docs/preview.png?v=0.4.0-next.0)](https://knuznr.github.io/margit/)

Try **Margin Notes** in the [playground](https://knuznr.github.io/margit/). Select a sentence, open its discussion and add a comment. Switch to **Counts** to see which total changed. The sample discussions stay in your browser and reset on refresh.

Choose Margit, Paper, Midnight, Light or Dark. Open **Customize example** to change the IDs, editor position and reactions. **Code** generates a copyable React component for those settings. Replace the sample repository values before using it. The three custom presets include downloadable CSS.

For a full Next.js example, [Swiss Folio](https://github.com/knuznr/swiss-folio) includes Margit as an optional integration. See [how the blog connects each post](https://github.com/knuznr/swiss-folio/blob/main/app/components/blog-comments.tsx) or [try the live integration](https://kaanuzuner.dev/blog/time-complexity#comments).

## How it works

Margit wraps [@giscus/react](https://github.com/giscus/giscus-component). You supply a site ID and a post ID. Margit combines them into a discussion title, uses strict matching, and loads the widget when the comment section comes within 400 pixels of the viewport.

Readers can browse public comments without signing in. [giscus](https://giscus.app/) handles GitHub sign-in and creates a discussion on the first comment or reaction. You moderate it on GitHub. Your blog needs no comment database or OAuth secret.

## Install from npm

In a React 18+ project, run the command for your package manager.

```sh
npm install margit
# or
pnpm add margit
```

### Connect a repository

1. Enable **Discussions** in a public GitHub repository you manage.
2. Install the [giscus GitHub App](https://github.com/apps/giscus) on that repository.
3. Enter the repository in the [giscus configurator](https://giscus.app/) and select a category. An announcements category lets readers reply while limiting who can start threads.
4. Copy the four values from the generated script into your component. The attributes `data-repo`, `data-repo-id`, `data-category` and `data-category-id` correspond to the fields below. Margit supplies the script integration.

### Add a thread below your post

```tsx
import { Comments, type Repository } from 'margit'

const repository: Repository = {
  repo: 'owner/blog',
  repoId: 'YOUR_REPO_ID',
  category: 'Announcements',
  categoryId: 'YOUR_CATEGORY_ID',
}

export function PostFooter({ postId }: { postId: string }) {
  return (
    <Comments
      repository={repository}
      siteId="journal"
      postId={postId}
    />
  )
}
```

Render `<PostFooter postId="hello-world" />` below the article. Scroll to the footer and look for the GitHub sign-in button. A new post can show zero comments before its discussion exists.

## Comment counts

Use `CommentCount` in a blog index card. Reuse the repository, site ID and permanent post ID from the article.

```tsx
import { CommentCount } from 'margit'

<CommentCount
  repository={repository}
  siteId="journal"
  postId={post.commentsId}
  endpoint="/api/comment-count"
  loadingFallback="…"
  errorFallback="—"
/>
```

The component renders a number in a `span`. For custom labels, pass `format={n => n === 1 ? '1 comment' : n + ' comments'}` in a client component. Add `noteId="invalidation"` to count one [Margin Note](#margin-notes) separately.

A count includes top-level comments only. Replies and other passages are excluded. A missing discussion returns zero. A failed or rate-limited request shows `errorFallback` instead. Both fallbacks are empty by default.

For production, provide a same-origin route such as `/api/comment-count`. Margit sends a GET with `?term=journal%2Fcaching` and expects JSON such as `{ "count": 4 }`. Validate the term against your published posts, use a fixed repository and category, and cache results. Return zero only for an empty or missing thread. Use a non-2xx status for other errors.

For a Next.js App Router example, choose **Counts → Code → Show Next.js route** in the [playground](https://knuznr.github.io/margit/). Save the handler as `app/api/comment-count/route.ts`, set the same repository and category as your component, and replace the example keys with your published IDs.

Without `endpoint`, Margit queries the [giscus discussions endpoint](https://github.com/giscus/giscus/blob/main/pages/api/discussions/index.ts) directly. This works only on origins allowed by giscus CORS. Concurrent reads for the same URL share one request. Counts refresh on remount. No iframe or browser token is required.

Counts load within 400 pixels of the viewport, independently of the editor's click-to-load setting. For consent-based loading, pass `disabled={!hasConsent}` or mount the counter after consent.

## Margin Notes

Wrap a paragraph or a short section in `MarginNote` to give it its own discussion. Place the component **around** the paragraph so the button and thread sit below it.

```tsx
import { MarginNote } from 'margit'

<MarginNote
  repository={repository}
  siteId="journal"
  postId="caching"
  noteId="invalidation"
  permalink
  compact
>
  <p>We invalidate a cached result whenever its source changes.</p>
</MarginNote>
```

Select text entirely inside the passage and choose **Discuss selection**. The quote appears locally above the editor. Margit never sends the selection to giscus or inserts it into the comment. To include a quote in a public reply, copy and paste it yourself. Readers can also open the whole passage with the button using Enter or Space.

[![A local quote and its paragraph discussion in the Midnight theme](https://raw.githubusercontent.com/knuznr/margit/main/docs/margin-note.png?v=0.4.0-next.0)](https://knuznr.github.io/margit/)

Every selection in this passage shares `journal/caching/invalidation`. The article's main thread remains `journal/caching`. Use a unique, permanent `noteId` per passage with the same character rules as `postId`. Keep it when editing or reordering paragraphs. Reusing it elsewhere in the same post shares the discussion.

The widget mounts only after the reader opens the passage and it approaches the viewport. Closing removes the iframe and the local quote. Save any unfinished reply before closing. After a sign-in redirect, reopen the passage to resume.

### Link to a passage

With `permalink`, readers can copy **Link to passage** using the browser’s link menu. Following it scrolls to the passage and leaves the discussion closed. The fragment contains only the three IDs. The browser keeps the current page URL, including its query string.

To send readers directly from a blog index to the passage, combine the current article path with `noteHash` in a client component.

```jsx
import { noteHash } from 'margit'

<a href={'/posts/caching' + noteHash('journal', 'caching', 'invalidation')}>
  Jump to cache invalidation
</a>
```

The result is `/posts/caching#margit/journal/caching/invalidation`. Keep the IDs when rewriting or moving a paragraph. If you split it, keep the old ID on the part that still fits the discussion and give the other part a new one. Use each linked ID once per page. Redirect old article URLs if the path changes. Leave `permalink` off if your router uses the URL fragment for navigation.

```css
[data-margit-permalink] { margin-inline-start: 0.75rem; }
[data-margit-note]:target { outline: 2px solid currentColor; }

[data-margit-note] > button {
  color: #5834ba;
  background: transparent;
  border: 1px solid currentColor;
  border-radius: 0.5rem;
  padding: 0.5rem 0.75rem;
  cursor: pointer;
}

[data-margit-note] blockquote {
  margin-inline: 0;
  border-inline-start: 3px solid #6441d9;
  padding-inline-start: 1rem;
}
```

## Thread Health

Before publishing an edit, compare the IDs from the published article with the draft. Generate both snapshots from the same data you pass to Margit. Use one JSON file per revision of a single post.

```json
{ "siteId": "journal", "postId": "caching", "noteIds": ["intro", "invalidation"] }
```

Save the published version as `previous.json`. In `current.json`, try changing `invalidation` to `expiry`. With Margit installed, run the check locally or in CI.

```sh
npx --no-install margit-check previous.json current.json
```

The JSON report lists `journal/caching/invalidation` under `removed` and `journal/caching/expiry` under `added`. Restore the original ID to keep the discussion. Review intentional removals before updating the baseline.

| Exit code | Meaning |
| --- | --- |
| 0 | Existing keys preserved. Reordering and additions are fine. |
| 1 | Site or post key changed, a passage key disappeared, or the draft contains duplicate IDs. |
| 2 | Invalid arguments, unreadable file, invalid JSON or malformed IDs. |

For a custom build script, import the standalone helper directly.

```js
import { checkThreadHealth } from 'margit/health.js'

const previous = { siteId: 'journal', postId: 'caching', noteIds: ['intro', 'invalidation'] }
const current = { ...previous, noteIds: ['intro', 'expiry'] }
const report = checkThreadHealth(previous, current)
if (!report.ok) console.warn(report)
```

The check runs offline. It compares IDs only, so it cannot detect reused IDs on unrelated text, repository changes or whether a discussion has comments. It never moves or deletes discussions.

## Share settings across posts

Call `createMargit` once at module scope with the repository from the setup example. It returns a React component. Each post must supply its own `postId` and can override any shared setting.

```tsx
'use client'

import { createMargit } from 'margit'
import { repository } from './repository'

const BlogComments = createMargit({
  repository,
  siteId: 'journal',
  activation: 'click',
  activateLabel: 'Join the discussion',
  inputPosition: 'bottom',
  loadingFallback: <p role="status">Loading comments…</p>,
})

export function PostFooter({ postId }: { postId: string }) {
  return (
    <BlogComments
      postId={postId}
      title="Discussion"
      prompt="What would you do differently?"
      reactions={false}
    />
  )
}
```

In Next.js, call the factory inside a client module. Keep it outside the render function so React can preserve the widget between renders.

### Choose when to load

- **Lazy (default)** mounts the widget within 400 pixels of the viewport, immediately after a giscus sign-in redirect or when IntersectionObserver is unavailable.
- **Click** renders a native button. Margit waits for a click before mounting giscus, even on sign-in return. A new thread or remount requires another click. The default GitHub link remains available separately. Pass `fallback={false}` to hide it.
- **Disabled** renders nothing, including the fallback. It leaves the GitHub discussion open on GitHub.

## Customize comments

### Style the wrapper

Pass `className` and `style` to the existing `div[data-margit]`. Your site's CSS can control spacing, width and the GitHub link below the widget.

```tsx
<Comments
  repository={repository}
  siteId="journal"
  postId={postId}
  className="post-comments"
  style={{ marginTop: '3rem' }}
  theme="light"
/>
```

```css
.post-comments {
  max-width: 44rem;
  margin-inline: auto;
}

.post-comments > a {
  color: #5834ba;
}
```

### Style the editor and replies

The editor and replies live in a separate iframe. Page styles stop at its boundary. To change colors inside it, replace `theme="light"` above with `theme="https://your-site.example/margit.css"`, using your own absolute HTTPS URL.

1. Copy a file from `node_modules/margit/themes/` to your site's public assets. Choose [Margit](https://github.com/knuznr/margit/blob/main/themes/margit.css) for violet accents, [Paper](https://github.com/knuznr/margit/blob/main/themes/paper.css) for warm neutrals or [Midnight](https://github.com/knuznr/margit/blob/main/themes/midnight.css) for dark blue and teal. Each imports a giscus base theme. Use the matching filename in the URL.
2. Serve the file as `text/css` without authentication. Allow the iframe to load it with `Access-Control-Allow-Origin: https://giscus.app` or `*` for a public stylesheet.
3. Scroll to the thread and check the stylesheet request in your browser's Network panel. If you see a CORS error, check the response headers on the CSS file.

Use a stylesheet you trust. See the [giscus custom theme guide](https://github.com/giscus/giscus/blob/main/ADVANCED-USAGE.md#data-theme). A fixed light theme stays light. To follow your site's switch, pass `theme={isDark ? 'dark' : 'light'}` or switch between two CSS URLs.

## Keep the same thread after a move

**A thread follows its IDs.** Margit passes `mapping="specific"`, `term={threadKey(siteId, postId)}` and `strict="1"` to giscus. The key is the literal string `siteId/postId`. Margit never reads the pathname to build it.

Suppose your footer uses `siteId="journal"` and originally passed the slug `hello` as its post ID. Before renaming the file to `welcome.mdx`, save the **old** slug in its front matter.

```yaml
---
title: Welcome
commentsId: hello
---
```

Pass the saved value through the footer from the example above. Your blog reads the front matter. Margit receives only the resulting ID.

```tsx
<PostFooter postId={post.commentsId ?? post.slug} />
```

The slug fallback works until you rename a post. For new posts, assign a permanent ID on day one. Keep the GitHub repository, category and site ID unchanged.

| Page | Site ID | Post ID | Discussion title |
| --- | --- | --- | --- |
| Original article at `/notes/hello` | `journal` | `hello` | `journal/hello` |
| Same article at `/writing/welcome` | `journal` | `hello` | `journal/hello` |
| A separate documentation page | `docs` | `hello` | `docs/hello` |

Check the wrapper’s `data-margit` attribute before and after the move. Both pages should produce `journal/hello`. Two different posts with that same key in the same repository and category will share comments.

### Moving from pathname-based giscus

Margit does not migrate existing discussions automatically. With [strict matching](https://github.com/giscus/giscus/blob/main/ADVANCED-USAGE.md#data-strict), giscus looks for the SHA-1 hash of the expected title in the discussion body. Renaming a discussion alone can leave the old hash in place.

1. Find the original discussion and record its URL. Confirm that it belongs to the repository and category you configured.
2. Run this command with your exact Margit key. It prints a hidden Markdown comment containing the hash, without hashing a trailing newline.

   ```sh
   node -e "console.log('<!-- ' + require('node:crypto').createHash('sha1').update(process.argv[1]).digest('hex') + ' -->')" 'journal/hello'
   ```

3. Add the printed line to the original discussion body, preserving its contents. Keep the old marker while the old site still uses it.
4. After GitHub indexes the edit, open the new page and verify that the original replies appear **before** posting or reacting. If the thread looks empty, recheck the key and category first. A new interaction could create a second discussion.

## API

### `<CommentCount />`

Use the same `repository`, `siteId` and `postId` as `Comments`. Optional props include `endpoint`, `noteId`, `className`, `style`, `disabled`, `loadingFallback`, `errorFallback` and `format`. The formatter receives a nonnegative integer and returns a React node. Requests time out after 15 seconds. The span exposes its thread key through `data-margit-count`.

### `<MarginNote />`

Accepts the [Comments props](#comments) except `activation`. The passage always starts closed. `className` and `style` target the inner thread. Use `[data-margit-note]` for the entire passage. Missing configuration or `disabled` preserves the article content without controls.

| Prop | Type | Behavior |
| --- | --- | --- |
| `noteId` | `string` | Required. Stable passage identifier within a post. |
| `children` | `ReactNode` | Required. The passage to discuss. |
| `activateLabel` | `ReactNode` | Defaults to “Discuss this passage”. |
| `permalink` | `boolean` | Add a fragment target and a native link. Defaults to `false`. |
| `permalinkLabel` | `ReactNode` | Defaults to “Link to passage”. |
| `selectionLabel` | `ReactNode` | Defaults to “Discuss selection”. |
| `closeLabel` | `ReactNode` | Defaults to “Close discussion”. |

### `<Comments />`

| Prop | Type | Behavior |
| --- | --- | --- |
| `repository` | `Repository` | Required. All four fields in the example must be present. |
| `siteId` | `string` | Required. Distinguishes sites sharing a discussion category. |
| `postId` | `string` | Required. Identifies a post within the site. |
| `title` | `ReactNode` | Optional heading inside an `h2`. |
| `prompt` | `ReactNode` | Optional discussion question inside a paragraph. |
| `inputPosition` | `'top'` or `'bottom'` | Editor position. Defaults to `'top'`. |
| `reactions` | `boolean` | Show discussion reactions. Defaults to true unless compact. |
| `compact` | `boolean` | Hide discussion reactions and the default link. Explicit `reactions` and `fallback` take priority. |
| `disabled` | `boolean` | Skip the entire section. Defaults to false. |
| `activation` | `'lazy'` or `'click'` | Defaults to `'lazy'`. |
| `activateLabel` | `ReactNode` | Click-mode button content. Defaults to “Load comments”. |
| `loadingFallback` | `ReactNode` | Optional skeleton or status message shown after activation until the first size report, error or timeout. |
| `onLoad` | `() => void` | Called once on the widget's first positive height report. |
| `onError` | `(error: Error) => void` | Reports giscus errors and a 30-second startup timeout. |
| `className` | `string` | CSS classes for the outer div. |
| `style` | `CSSProperties` | Inline React styles for the outer div. |
| `theme` | giscus theme or HTTPS CSS URL | Styles the iframe. Defaults to `preferred_color_scheme`. |
| `lang` | giscus language | Defaults to `en`. Use `tr` for Turkish. |
| `fallback` | `ReactNode` | Replaces the permanent GitHub Discussions link below the widget. Pass `false` to hide it. |

If repository fields are missing, Margit renders only the supplied fallback, or nothing. The fallback also appears when the widget loads successfully. It does not detect network failures.

A size report indicates that the frame has rendered. It does not guarantee that all replies have loaded. Margit ignores the expected “Discussion not found” message on fresh posts. A timeout leaves the frame mounted, so a slow widget can still trigger `onLoad` later. Margit cannot identify every network failure inside the iframe.

### `threadKey(siteId, postId)`

```ts
import { threadKey } from 'margit'

threadKey('journal', 'hello-world') // 'journal/hello-world'
```

Both IDs must start with an ASCII letter or digit. Subsequent characters can also include dots, hyphens and underscores. Invalid IDs throw a `TypeError`. Pass a stable identifier instead of a full URL.

## Troubleshooting

- **Only a link appears.** In click mode, press the load button. Otherwise scroll near the footer and check whether the browser blocks giscus.app. In lazy mode, on a GitHub sign-in return, Margit loads immediately when the query contains `giscus`.
- **The thread is empty after a rename.** Compare the wrapper’s `data-margit` value with the original discussion title. Restore the previous IDs and category.
- **GitHub cannot find the repository.** Check app access, repository visibility and the two IDs in the configurator. If you restrict [allowed origins](https://github.com/giscus/giscus/blob/main/ADVANCED-USAGE.md), include the exact site origin.

## Roadmap

**Planned** · Expose thread data through `useComments()` and highlight active discussions.

**Exploring** · Reading reactions and Margit Studio, a visual theme builder.

[Open an issue](https://github.com/knuznr/margit/issues/new) to suggest a feature or share how you'd use it.

## Contributing

See [CONTRIBUTING.md](https://github.com/knuznr/margit/blob/main/CONTRIBUTING.md) for local setup, package tests and the demo workflow. [Report a bug](https://github.com/knuznr/margit/issues/new) with a minimal reproduction and redacted configuration.

[MIT](https://github.com/knuznr/margit/blob/main/LICENSE) · Built on [giscus](https://github.com/giscus/giscus).
