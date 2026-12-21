import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { transform } from 'esbuild'
import { chromium } from 'playwright-core'

const capture = process.argv.includes('--screenshots')
const version = JSON.parse(await readFile('package.json', 'utf8')).version
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 860 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  await page.route(/^https?:/, route => {
    errors.push('Unexpected outbound request: ' + route.request().url())
    return route.abort()
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.copied = text } }
    })
  })
  const $ = selector => page.locator(selector)
  const click = selector => $(selector).click()
  const mode = name => click('[data-mode="' + name + '"]')
  const open = async () => {
    await page.goto(new URL('./docs/index.html', import.meta.url).href)
    await page.evaluate(() => document.fonts.ready)
  }
  const copy = async () => {
    await click('#copy')
    const source = await page.evaluate(() => window.copied)
    assert.equal(source, await $('pre code').textContent())
    await transform(source, { loader: 'tsx' })
    return source
  }
  const choose = name => $('#theme').selectOption(name)
  const selectText = async () => {
    await $('.passage p').first().evaluate(p => {
      const start = p.textContent.indexOf('Time complexity')
      getSelection().setBaseAndExtent(p.firstChild, start, p.firstChild, p.textContent.length)
    })
    await page.getByRole('button', { name: 'Discuss selection' }).waitFor()
  }
  const fit = async () => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Horizontal overflow at ' + page.viewportSize().width)
  }

  await open()
  assert.equal(await $('.version').textContent(), ' React · v' + version)
  if (capture) await page.screenshot({ path: 'docs/preview.png' })
  await choose('midnight')
  await selectText()
  await click('[data-note="growth"] button.discuss')
  assert.equal(await $('#thread-growth blockquote').textContent(),
    'Time complexity tells you how that time grows as you give it more work.')
  if (capture) {
    await page.evaluate(() => {
      getSelection().removeAllRanges()
      document.activeElement.blur()
    })
    await page.mouse.move(1, 1)
    await $('.stage').screenshot({ path: 'docs/margin-note.png' })
  }
  const submit = async (id, text) => {
    await $('#thread-' + id + ' textarea').fill(text)
    await click('#thread-' + id + ' button[type="submit"]')
    assert.equal(await $('#thread-' + id + ' article p').first().textContent(), text)
  }
  await submit('growth', '<b>Local only</b>')
  assert.equal(await $('#thread-growth article p b').count(), 0)
  const like = $('#thread-growth .like').first()
  await like.click()
  assert.equal(await like.textContent(), '♥ 1')
  await like.click()
  assert.equal(await like.textContent(), '♡ 0')
  await mode('counts')
  assert.deepEqual(await $('#totals b').allTextContents(), ['2 comments', '2 comments', '0 comments'])
  await $('#totals button').last().click()
  await submit('search', 'Seven guesses!')
  await mode('counts')
  assert.deepEqual(await $('#totals b').allTextContents(), ['2 comments', '2 comments', '1 comment'])
  await click('#source')
  assert.match(await copy(), /CommentCount .*noteId="search"/)
  await click('#route')
  const route = await copy()
  assert.match(route, /journal\/time-complexity\/growth/)
  const js = await transform(route, { loader: 'ts', format: 'esm' })
  const { GET } = await import('data:text/javascript,' + encodeURIComponent(js.code))
  const read = key => GET(new Request('https://example.org/api/comment-count?term=' + key))
  const original = globalThis.fetch
  try {
    globalThis.fetch = async () => { throw new Error('Unknown terms should not reach giscus') }
    assert.equal((await read('not-allowed')).status, 404)
    globalThis.fetch = async () => Response.json({ discussion: { totalCommentCount: 6 } })
    assert.deepEqual(await (await read('journal/time-complexity/search')).json(), { count: 6 })
    globalThis.fetch = async () => Response.json({ error: 'Discussion not found' }, { status: 404 })
    assert.deepEqual(await (await read('journal/time-complexity')).json(), { count: 0 })
    globalThis.fetch = async () => Response.json({}, { status: 429 })
    assert.equal((await read('journal/time-complexity')).status, 502)
  } finally {
    globalThis.fetch = original
  }
  await click('#route')
  await mode('comments')
  await click('summary')
  await $('#position').selectOption('bottom')
  await click('#click')
  await click('#reactions')
  await $('#site').fill('demo')
  await $('#post').fill('one')
  const source = await copy()
  for (const text of ["siteId: 'demo'", "postId: 'one'", "inputPosition: 'bottom'",
    'reactions: false', "activation: 'click'"]) assert.ok(source.includes(text))
  await $('#site').fill('bad/id')
  assert.ok(await $('#copy').isDisabled())
  await $('#site').fill('demo_1')
  await click('#preview')
  assert.ok(await $('#thread-post').isHidden())
  await click('#load')
  assert.ok(await $('#thread-post .posts + form').isVisible())
  assert.equal(await $('.like:visible').count(), 0)
  await submit('post', 'One more comment')
  await mode('counts')
  assert.equal(await $('#totals b').first().textContent(), '3 comments')
  await mode('notes')
  await click('#source')
  const colors = new Set()
  for (const theme of ['margit', 'paper', 'midnight', 'dark', 'light']) {
    await choose(theme)
    colors.add(await $('.panel').evaluate(p => getComputedStyle(p).getPropertyValue('--accent')))
    const code = await copy()
    assert.match(code, /MarginNote .*noteId="growth" permalink/)
    assert.doesNotMatch(code, /activation:|Local only/)
    if (['light', 'dark'].includes(theme)) {
      assert.ok(code.includes("theme: '" + theme + "'"))
      assert.ok(await $('#css').isHidden())
    } else {
      assert.ok(code.includes('/themes/' + theme + '.css'))
      assert.deepEqual(await readFile(new URL(await $('#css').evaluate(a => a.href))),
        await readFile('themes/' + theme + '.css'))
    }
  }
  assert.equal(colors.size, 5)
  await click('#install')
  assert.equal(await page.evaluate(() => window.copied), 'pnpm add margit')
  await open()
  assert.equal(await $('#thread-growth article').count(), 1)
  for (const width of [320, 375, 768, 800, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    for (const name of ['notes', 'comments', 'counts']) {
      await mode(name)
      await click('#preview')
      await fit()
      await click('#source')
      await fit()
    }
  }
  await page.setViewportSize({ width: 360, height: 800 })
  await mode('notes')
  await click('#preview')
  const button = $('.discuss').first()
  await button.press('Enter')
  await submit('growth', 'x'.repeat(500))
  await fit()
  await button.press('Space')
  assert.ok(await $('#thread-growth').isHidden())
  await click('[data-note="search"] .permalink')
  assert.equal(new URL(page.url()).hash, '#margit/journal/time-complexity/search')
  assert.ok(await $('#thread-search').isHidden())
  await mode('counts')
  await page.evaluate(() => { location.hash = 'margit/journal/time-complexity/growth' })
  await $('[data-note="growth"]:target').waitFor()
  await page.reload()
  await $('[data-note="growth"]:target').waitFor()
  assert.ok(await $('#thread-growth').isHidden())
  assert.deepEqual(errors, [])
  console.log('Demo checks passed')
} finally {
  await browser.close()
}
