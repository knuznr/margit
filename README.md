# Margit

GitHub-powered conversations for React blogs. Readers can follow along without signing in and use their GitHub account to reply. Each post gets its own public Discussion through [giscus](https://giscus.app/).

[Try the interactive demo](https://knuznr.github.io/margit/) · [Set up your repository](https://giscus.app/)

[![Margit local comment editor and example thread](docs/preview.png)](https://knuznr.github.io/margit/)

## Install from GitHub

```sh
pnpm add github:knuznr/margit#v0.1.0
```

Enable Discussions on a public repository you control. Install the [giscus app](https://github.com/apps/giscus) on that repository and copy the repository and category IDs from [the configurator](https://giscus.app/). Choose an announcement category so only maintainers and the app start threads.

```tsx
import { Comments } from 'margit'

const repository = {
  repo: 'owner/blog',
  repoId: 'YOUR_REPO_ID',
  category: 'Announcements',
  categoryId: 'YOUR_CATEGORY_ID',
} as const

export function PostFooter({ slug }: { slug: string }) {
  return <Comments repository={repository} siteId="journal" postId={slug} />
}
```

## Keep conversations attached

Margit uses a strict, explicit discussion title. The first reaction or comment creates the thread. Use one stable ID per post, even when you change the URL. For example, journal/hello and docs/hello are independent threads. IDs start with an ASCII letter or digit and can also contain dots, hyphens and underscores.

The widget loads within 400 pixels of the viewport or immediately on an OAuth return. Set theme to light or dark for a manual switch, or omit it to follow the OS. Set lang to tr for Turkish. Pass a fallback React node to customize the permanent Discussions link.

Comments are public. GitHub handles moderation and giscus handles sign-in. [Restrict allowed origins](https://github.com/giscus/giscus/blob/main/ADVANCED-USAGE.md) in the discussion repository. No tokens belong in your component.

## Development

Run npm ci and npm test. Open docs/index.html for the interactive, local-only example. Requires React 18+ and a browser for the widget.

MIT
