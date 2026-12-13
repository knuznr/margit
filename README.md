# Margit

**GitHub Discussions for React blogs.** Give each post a comment thread that stays with it when you change its URL.

[![npm version](https://img.shields.io/npm/v/margit.svg)](https://www.npmjs.com/package/margit)
[![MIT license](https://img.shields.io/badge/license-MIT-6441d9.svg)](https://github.com/knuznr/margit/blob/main/LICENSE)

[Try the demo](https://knuznr.github.io/margit/) · [Quick start](#install-from-npm) · [Moving a post](#keep-the-same-thread-after-a-move) · [API](#api) · [Contribute](https://github.com/knuznr/margit/blob/main/CONTRIBUTING.md)

[![Margit demo with a comment editor, reactions and a switch between preview and code](https://raw.githubusercontent.com/knuznr/margit/main/docs/preview.png)](https://knuznr.github.io/margit/)

The demo runs locally in your browser. Try writing a comment, then switch to **Code** to see the React example. Refreshing clears your changes.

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

### Keep the same thread after a move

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

#### Moving from pathname-based giscus

Margit does not migrate existing discussions automatically. With [strict matching](https://github.com/giscus/giscus/blob/main/ADVANCED-USAGE.md#data-strict), giscus looks for the SHA-1 hash of the expected title in the discussion body. Renaming a discussion alone can leave the old hash in place.

1. Find the original discussion and record its URL. Confirm that it belongs to the repository and category you configured.
2. Run this command with your exact Margit key. It prints a hidden Markdown comment containing the hash, without hashing a trailing newline.

   ```sh
   node -e "console.log('<!-- ' + require('node:crypto').createHash('sha1').update(process.argv[1]).digest('hex') + ' -->')" 'journal/hello'
   ```

3. Add the printed line to the original discussion body, preserving its contents. Keep the old marker while the old site still uses it.
4. After GitHub indexes the edit, open the new page and verify that the original replies appear **before** posting or reacting. If the thread looks empty, recheck the key and category first. A new interaction could create a second discussion.

## API

### `<Comments />`

| Prop | Type | Behavior |
| --- | --- | --- |
| `repository` | `Repository` | Required. All four fields in the example must be present. |
| `siteId` | `string` | Required. Distinguishes sites sharing a discussion category. |
| `postId` | `string` | Required. Identifies a post within the site. |
| `theme` | giscus theme | Defaults to `preferred_color_scheme`. Pass `light` or `dark` to follow your site switch. |
| `lang` | giscus language | Defaults to `en`. Use `tr` for Turkish. |
| `fallback` | `ReactNode` | Replaces the permanent GitHub Discussions link below the widget. Pass `false` to hide it. |

If repository fields are missing, Margit renders only the supplied fallback, or nothing. The fallback also appears when the widget loads successfully. It does not detect network failures.

### `threadKey(siteId, postId)`

```ts
import { threadKey } from 'margit'

threadKey('journal', 'hello-world') // 'journal/hello-world'
```

Both IDs must start with an ASCII letter or digit. Subsequent characters can also include dots, hyphens and underscores. Invalid IDs throw a `TypeError`. Pass a stable identifier instead of a full URL.

## Troubleshooting

- **Only a link appears.** Scroll near the footer and check whether the browser blocks giscus.app. On a GitHub sign-in return, Margit loads immediately when the query contains `giscus`.
- **The thread is empty after a rename.** Compare the wrapper’s `data-margit` value with the original discussion title. Restore the previous IDs and category.
- **GitHub cannot find the repository.** Check app access, repository visibility and the two IDs in the configurator. If you restrict [allowed origins](https://github.com/giscus/giscus/blob/main/ADVANCED-USAGE.md), include the exact site origin.

## Contributing

See [CONTRIBUTING.md](https://github.com/knuznr/margit/blob/main/CONTRIBUTING.md) for local setup, package tests and the demo workflow. [Report a bug](https://github.com/knuznr/margit/issues/new) with a minimal reproduction and redacted configuration.

[MIT](https://github.com/knuznr/margit/blob/main/LICENSE) · Built on [giscus](https://github.com/giscus/giscus).
