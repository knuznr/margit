import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

// Bundle the actual React adapter. Only the remote iframe content is simulated.
const { outputFiles } = await build({
  bundle: true, write: false,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { createElement } from 'react'
      import { createRoot } from 'react-dom/client'
      import { createMargit } from './index.js'
      const root = createRoot(document.querySelector('#app'))
      window.events = []
      const Comments = createMargit({
        repository: { repo: 'owner/blog', repoId: 'r', category: 'Posts', categoryId: 'c' },
        siteId: 'journal', activation: 'click', loadingFallback: 'Loading',
        onLoad: () => events.push('ready'), onError: error => events.push(error.message)
      })
      window.render = props => root.render(createElement(Comments, { postId: 'one', ...props }))
      render({ inputPosition: 'bottom', reactions: false, theme: 'https://example.org/paper.css' })
    `
  }
})
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const requests = []
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === 'https://example.org') {
      return route.fulfill({ contentType: 'text/html', body: '<div id="app"></div>' })
    }
    requests.push(url)
    return route.fulfill({ contentType: 'text/html', body: '<main>Comments</main>' })
  })
  await page.goto('https://example.org/?giscus=test')
  await page.addScriptTag({ content: outputFiles[0].text })
  const button = page.getByRole('button')
  await button.waitFor()
  assert.equal(requests.length, 0)
  await button.click()
  const frame = await page.waitForSelector('iframe', { state: 'attached' })
  const widget = await frame.contentFrame()
  await widget.locator('main').waitFor()
  const params = requests[0].searchParams
  for (const [key, value] of Object.entries({
    term: 'journal/one', strict: '1', inputPosition: 'bottom', reactionsEnabled: '0',
    theme: 'https://example.org/paper.css', session: 'test'
  })) assert.equal(params.get(key), value)
  assert.equal(new URL(page.url()).searchParams.has('giscus'), false)
  assert.equal(new URL(params.get('origin')).searchParams.has('giscus'), false)
  await page.evaluate(() => window.dispatchEvent(new MessageEvent('message', {
    origin: 'https://giscus.app', source: window, data: { giscus: { resizeHeight: 150 } }
  })))
  assert.match(await page.locator('#app').innerText(), /Loading/)
  const send = data => widget.evaluate(giscus => parent.postMessage({ giscus }, 'https://example.org'), data)
  await send({ error: 'Discussion not found' })
  await send({ resizeHeight: 150 })
  await send({ resizeHeight: 250 })
  await send({ error: 'Test error' })
  await page.waitForFunction(() => events.includes('Test error'))
  assert.deepEqual(await page.evaluate(() => events), ['ready', 'Test error'])
  await page.getByText('Loading').waitFor({ state: 'hidden' })
  await page.evaluate(() => render({ postId: 'two' }))
  await button.waitFor()
  assert.equal(await page.locator('iframe').count(), 0)
  assert.equal(requests.length, 1)
  await page.setViewportSize({ width: 360, height: 800 })
  await page.clock.install()
  await page.evaluate(() => render({ postId: 'two', activation: 'lazy', compact: true }))
  await page.frameLocator('iframe').locator('main').waitFor()
  assert.equal(requests.at(-1).searchParams.get('reactionsEnabled'), '0')
  assert.equal(requests.at(-1).searchParams.get('term'), 'journal/two')
  await page.clock.fastForward(31000)
  assert.match(await page.evaluate(() => events.at(-1)), /30 seconds/)
  await page.getByText('Loading').waitFor({ state: 'hidden' })
  await page.evaluate(() => render({ disabled: true }))
  await page.locator('[data-margit]').waitFor({ state: 'detached' })
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360)
  console.log('Browser checks passed')
} finally {
  await browser.close()
}
