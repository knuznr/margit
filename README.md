# Margit

**GitHub Discussions for React blogs.** Give each post a comment thread that stays with it when you change its URL.

[![npm version](https://img.shields.io/npm/v/margit.svg)](https://www.npmjs.com/package/margit)
[![MIT license](https://img.shields.io/badge/license-MIT-6441d9.svg)](https://github.com/knuznr/margit/blob/main/LICENSE)

[Try the demo](https://knuznr.github.io/margit/) · [Quick start](#install-from-npm) · [API](#api) · [Contribute](https://github.com/knuznr/margit/blob/main/CONTRIBUTING.md)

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

| Page | Site ID | Post ID | Discussion title |
| --- | --- | --- | --- |
| Original article at `/notes/hello` | `journal` | `hello` | `journal/hello` |
| Same article at `/writing/welcome` | `journal` | `hello` | `journal/hello` |
| A separate documentation page | `docs` | `hello` | `docs/hello` |

Store a permanent ID in front matter if your slugs change. Keep the repository and category stable too. Two posts with identical IDs in the same site and category share a conversation.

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
