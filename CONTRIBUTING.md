# Contributing to Margit

A small reproduction is a useful contribution. If you see the wrong thread, include the IDs before and after navigation, the expected discussion title and the title you saw. For a new public prop, open an [issue](https://github.com/knuznr/margit/issues) with a usage example so we can discuss the API first.

## Run the package locally

Fork the repository and replace YOUR_USERNAME below. Use a current Node.js LTS release with npm.

```sh
git clone https://github.com/YOUR_USERNAME/margit.git
cd margit
npm ci
npm test
```

The tests use Node’s built-in test runner. They exercise thread keys, input validation and server-rendered markup without a GitHub account. Run `npm run test:browser` with Chrome installed or set `CHROME_PATH` to a Chromium executable. This check mounts the real React adapter and intercepts the iframe request locally to exercise activation, message handling and timeout behavior. The package ships directly from source.

| File | What belongs here |
| --- | --- |
| `index.js` | Client component, lazy loading and discussion mapping |
| `index.d.ts` | Public React props and function signatures |
| `index.test.js` | Regression tests for thread identity, invalid inputs and wrapper styling |
| `docs/` | Static GitHub Pages demo, screenshot and font license |

## Test a change

**Package behavior.** Add a regression test where possible. Run `npm test` and `npm pack --dry-run`. Check that the package includes the implementation, declarations, package manifest, README, theme stylesheets and license. Keep demo assets out of the tarball.

**React integration.** Run `npm pack` in the repository. Install the resulting tarball in a separate React app with `npm install /absolute/path/to/margit-0.4.0-next.0.tgz`, adjusting the filename to the version npm printed. Use the [README example](README.md#add-a-thread-below-your-post) with a test repository. Remove the generated tarball after testing.

- Scroll to a post footer and check that its widget loads.
- Navigate to a different post and back. Check the title in `data-margit` and verify that comments stay with their post.
- For appearance changes, switch themes and navigate with a keyboard. For sign-in changes, check the OAuth return on an allowed origin.
- Use a dedicated test category for any real comments. Comments are public.

**Demo changes.** Open `docs/index.html` in a browser. The demo uses local sample data and does not mount the npm package. Try adding a comment, toggling a reaction, switching themes and copying the code. Check narrow and wide screens. Run `npm run test:demo` to check all three modes, local counts, theme files, code generation, keyboard controls and narrow screens. If a theme changes, copy the updated file from `themes/` to `docs/themes/` so GitHub Pages can serve it. After visual changes run `npm run test:demo -- --screenshots` to refresh the clean 1440 × 860 preview and the Midnight discussion screenshot. Check both images and their versioned README links.

## Submit a pull request

1. Keep the diff focused. Update declarations and README examples alongside any API change.
2. Run `git diff --check` and the checks relevant to the change. Leave version bumps and release tags to the maintainer.
3. Describe the user-visible change, how you tested it and anything you could not verify. Include before and after screenshots for visible changes.

Keep tokens, cookies and OAuth callback URLs out of issues, logs and screenshots. For a suspected vulnerability, use GitHub’s private reporting option if available and avoid posting sensitive details publicly.
