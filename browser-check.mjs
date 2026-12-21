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
      import { CommentCount, createMargit, MarginNote } from './index.js'
      const root = createRoot(document.querySelector('#app'))
      window.events = []
      const Comments = createMargit({
        repository: { repo: 'owner/blog', repoId: 'r', category: 'Posts', categoryId: 'c' },
        siteId: 'journal', activation: 'click', loadingFallback: 'Loading',
        onLoad: () => events.push('ready'), onError: error => events.push(error.message)
      })
      window.note = (noteId, text = 'Private excerpt and more.') => root.render(createElement(MarginNote, {
        repository: { repo: 'owner/blog', repoId: 'r', category: 'Posts', categoryId: 'c' },
        siteId: 'journal', postId: 'one', noteId
      }, createElement('p', { style: { overflowWrap: 'anywhere' } }, text)))
      window.twoNotes = (permalink = false, edited = false) => root.render(createElement('article', null,
        ...(edited ? ['second', 'first'] : ['first', 'second']).map(noteId => createElement(MarginNote, {
          key: noteId, permalink,
          repository: { repo: 'owner/blog', repoId: 'r', category: 'Posts', categoryId: 'c' },
          siteId: 'journal', postId: 'one', noteId,
          onLoad: () => events.push(noteId)
        }, createElement('p', null, edited ? 'Edited ' + noteId : noteId)))
      ))
      window.localCount = () => root.render(createElement(CommentCount, {
        repository: { repo: 'owner/blog', repoId: 'r', category: 'Posts', categoryId: 'c' },
        siteId: 'journal', postId: 'one', endpoint: '/api/comment-count'
      }))
      window.counts = () => root.render(createElement('section', { style: { paddingTop: 3000 } },
        ...['one', 'one', 'empty', 'broken', 'invalid', 'passage'].map((id, key) =>
          createElement(CommentCount, {
            key, repository: { repo: 'owner/blog', repoId: 'r', category: 'Posts', categoryId: 'c' },
            siteId: 'journal', postId: id === 'passage' ? 'one' : id,
            noteId: id === 'passage' ? 'intro' : undefined,
            loadingFallback: 'Loading', errorFallback: 'Unavailable',
            format: count => count + ' comments'
          })
        )
      ))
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
  await page.evaluate(() => {
    document.querySelector('#app').style.paddingTop = '150vh'
    history.replaceState(null, '', '/article#margit/journal/one/second')
    twoNotes(true)
  })
  const linked = page.locator('[data-margit-note$="/second"]')
  await linked.waitFor()
  await page.waitForFunction(() => scrollY > 0)
  const hash = '#margit/journal/one/second'
  assert.equal(await linked.locator('a').getAttribute('href'), hash)
  await page.evaluate(() => twoNotes(true, true))
  await page.getByText('Edited second').waitFor()
  assert.equal(await linked.evaluate(el => el.previousElementSibling), null)
  assert.equal(await linked.locator('a').getAttribute('href'), hash)
  await page.locator('[data-margit-note$="/first"] a').press('Enter')
  await page.waitForURL('**/article#margit/journal/one/first')
  await page.goBack()
  assert.equal(new URL(page.url()).hash, hash)
  assert.equal(await page.locator('iframe').count(), 0)
  assert.equal(requests.length, 1)
  await page.evaluate(() => {
    document.querySelector('#app').style.paddingTop = ''
    history.replaceState(null, '', '/article')
  })
  await page.evaluate(() => note('intro'))
  const passage = page.locator('[data-margit-note] p')
  await passage.evaluate(p => window.getSelection().setBaseAndExtent(p.firstChild, 0, p.firstChild, 15))
  await page.getByRole('button', { name: 'Discuss selection' }).waitFor()
  assert.equal(requests.length, 1)
  await button.click()
  await page.frameLocator('iframe').locator('main').waitFor()
  assert.equal(await page.locator('blockquote').textContent(), 'Private excerpt')
  assert.equal(requests[1].searchParams.get('term'), 'journal/one/intro')
  assert.doesNotMatch(requests[1].href, /Private/)
  await button.press('Enter')
  await page.locator('iframe').waitFor({ state: 'detached' })
  await page.evaluate(() => window.getSelection().removeAllRanges())
  await page.getByRole('button', { name: 'Discuss this passage' }).press('Space')
  await page.frameLocator('iframe').locator('main').waitFor()
  assert.equal(await page.locator('blockquote').count(), 0)
  assert.equal(requests[2].searchParams.get('term'), 'journal/one/intro')
  await page.evaluate(() => note('conclusion', 'a'.repeat(100)))
  await page.locator('iframe').waitFor({ state: 'detached' })
  assert.equal(await button.getAttribute('aria-expanded'), 'false')
  await page.setViewportSize({ width: 360, height: 800 })
  // A long identifier can fit in the article but overflow a narrower blockquote.
  await passage.evaluate(p => window.getSelection().selectAllChildren(p))
  await page.getByRole('button', { name: 'Discuss selection' }).click()
  await page.frameLocator('iframe').locator('main').waitFor()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360)
  await button.click()
  const reads = []
  let finish
  const held = new Promise(resolve => { finish = resolve })
  await page.route('https://giscus.app/api/discussions?*', async route => {
    const params = new URL(route.request().url()).searchParams
    reads.push(Object.fromEntries(params))
    const term = params.get('term')
    if (term === 'journal/one') await held
    const status = term === 'journal/empty' ? 404 : term === 'journal/broken' ? 429 : 200
    const json = status === 404 ? { error: 'Discussion not found' }
      : { discussion: { totalCommentCount: term === 'journal/invalid' ? -1 : term.endsWith('/intro') ? 2 : 7 } }
    await route.fulfill({ status, json, headers: { 'access-control-allow-origin': '*' } })
  })
  await page.evaluate(() => counts())
  const counts = page.locator('[data-margit-count]')
  await counts.first().waitFor()
  assert.equal(reads.length, 0)
  await counts.first().scrollIntoViewIfNeeded()
  await page.waitForFunction(() => document.body.innerText.includes('2 comments'))
  finish()
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'))
  assert.equal(reads.length, 5)
  assert.deepEqual(reads.find(r => r.term === 'journal/one'), {
    repo: 'owner/blog', category: 'Posts', term: 'journal/one', strict: 'true', first: '1'
  })
  assert.deepEqual(await counts.allTextContents(),
    ['7 comments', '7 comments', '0 comments', 'Unavailable', 'Unavailable', '2 comments'])
  assert.equal(await page.locator('iframe').count(), 0)
  await page.route('https://example.org/api/comment-count?term=journal%2Fone',
    route => route.fulfill({ json: { count: 4 } }))
  await page.evaluate(() => localCount())
  await page.waitForFunction(() => document.querySelector('[data-margit-count]')?.textContent === '4')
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
  await page.evaluate(() => twoNotes())
  for (const id of ['first', 'second']) {
    await page.locator(`[data-margit-note$="/${id}"]`).getByRole('button').press('Enter')
  }
  const first = page.locator('[data-margit-note$="/first"] iframe')
  const second = page.locator('[data-margit-note$="/second"] iframe')
  await page.frameLocator('[data-margit-note$="/first"] iframe').locator('main').waitFor()
  await page.frameLocator('[data-margit-note$="/second"] iframe').locator('main').waitFor()
  const resize = (id, height) =>
    page.frameLocator(`[data-margit-note$="/${id}"] iframe`).locator('main')
      .evaluate((_, resizeHeight) => parent.postMessage({ giscus: { resizeHeight } }, 'https://example.org'), height)
  await resize('first', 310)
  await resize('second', 190)
  await page.waitForFunction(() => events.includes('first') && events.includes('second'))
  assert.equal(await first.evaluate(frame => frame.style.height), '310px')
  assert.equal(await second.evaluate(frame => frame.style.height), '190px')
  for (const id of ['first', 'second']) {
    const request = requests.find(url => url.searchParams.get('term') === 'journal/one/' + id)
    assert.equal(request.searchParams.get('session'), 'test')
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360)
  console.log('Browser checks passed')
} finally {
  await browser.close()
}
