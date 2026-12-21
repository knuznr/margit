import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CommentCount, Comments, createMargit, MarginNote, noteHash, threadKey } from './index.js'

test('stable, isolated discussion titles', () => {
  assert.equal(threadKey('notes', 'hello'), 'notes/hello')
  assert.equal(new Set(['notes/hello', 'notes/hello-2', 'other/hello'].map(id => threadKey(...id.split('/')))).size, 3)
})
test('rejects empty, ambiguous and URL-derived IDs', () => {
  for (const id of ['', 'a/b', 'hello#intro', 'a?b', undefined]) {
    assert.throws(() => threadKey('notes', id), TypeError)
    assert.throws(() => threadKey(id, 'hello'), TypeError)
  }
})

function renderComments(props) {
  return renderToStaticMarkup(createElement(Comments, {
    repository: { repo: 'owner/blog', repoId: 'repo', category: 'Posts', categoryId: 'posts' },
    siteId: 'notes', postId: 'hello', ...props
  }))
}

test('keeps the default wrapper and link before lazy loading', () => {
  assert.equal(renderComments(),
    '<div data-margit="notes/hello"><a href="https://github.com/owner/blog/discussions">GitHub Discussions</a></div>')
})

test('applies React styles and classes to the existing thread wrapper', () => {
  const html = renderComments({
    className: 'comments compact', style: { marginTop: 32 },
    theme: 'https://example.org/comments.css', fallback: 'Read on GitHub'
  })
  assert.match(html, /^<div [^>]*>Read on GitHub<\/div>$/)
  assert.match(html, / class="comments compact"/)
  assert.match(html, / style="margin-top:32px"/)
  assert.match(html, / data-margit="notes\/hello"/)
  assert.doesNotMatch(html, /comments\.css/)
})

test('missing configuration still renders the fallback alone', () => {
  assert.equal(renderComments({ repository: {}, className: 'comments', fallback: 'Offline' }), 'Offline')
})

test('click mode renders a button and waits before showing loading content', () => {
  const html = renderComments({
    activation: 'click', activateLabel: 'Show replies', loadingFallback: 'Loading',
    title: 'Comments', prompt: 'What would you change?', compact: true
  })
  assert.equal(html, '<div data-margit="notes/hello"><h2>Comments</h2><p>What would you change?</p><button type="button">Show replies</button></div>')
})

test('disabled threads render nothing, including when unconfigured', () => {
  assert.equal(renderComments({ disabled: true, fallback: 'Offline' }), '')
  assert.equal(renderComments({ disabled: true, repository: null, fallback: 'Offline' }), '')
})

test('configured components isolate posts and allow per-post overrides', () => {
  const BlogComments = createMargit({
    repository: { repo: 'owner/blog', repoId: 'repo', category: 'Posts', categoryId: 'posts' },
    siteId: 'journal', compact: true, title: 'Replies'
  })
  const render = props => renderToStaticMarkup(createElement(BlogComments, props))
  assert.equal(render({ postId: 'one', title: 'Notes', fallback: 'More' }),
    '<div data-margit="journal/one"><h2>Notes</h2>More</div>')
  assert.equal(render({ postId: 'two' }),
    '<div data-margit="journal/two"><h2>Replies</h2></div>')
})

function renderNote(props) {
  return renderToStaticMarkup(createElement(MarginNote, {
    repository: { repo: 'owner/blog', repoId: 'repo', category: 'Posts', categoryId: 'posts' },
    siteId: 'journal', postId: 'one', noteId: 'intro', ...props
  }, createElement('p', null, 'A paragraph.')))
}

test('passages have stable keys and start closed without a widget', () => {
  const html = renderNote({ activateLabel: 'Discuss' })
  assert.match(html, /data-margit-note="journal\/one\/intro"/)
  assert.match(html, /aria-expanded="false"/)
  assert.match(html, />Discuss<\/button>/)
  assert.doesNotMatch(html, /data-margit=|github.com|iframe/)
  assert.throws(() => renderNote({ noteId: 'intro/part' }), TypeError)
  assert.throws(() => renderNote({ noteId: undefined }), TypeError)
})

test('passage links are opt-in and validated', () => {
  const hash = noteHash('journal', 'one', 'intro')
  assert.equal(hash, '#margit/journal/one/intro')
  assert.doesNotMatch(renderNote({}), /href=|id="margit[/]/)
  const html = renderNote({ permalink: true, permalinkLabel: 'Bağlantı' })
  assert.ok(html.includes('id="' + hash.slice(1) + '"'))
  assert.ok(html.includes('href="' + hash + '"'))
  assert.ok(html.includes('>Bağlantı</a>'))
  assert.ok(renderNote({ permalink: true }).includes('>Link to passage</a>'))
  assert.notEqual(hash, noteHash('journal', 'two', 'intro'))
  assert.notEqual(hash, noteHash('other', 'one', 'intro'))
  for (const id of ['a/b', '', '#', undefined]) {
    assert.throws(() => noteHash('journal', 'one', id), TypeError)
  }
  assert.equal(renderNote({ disabled: true, permalink: true }), '<p>A paragraph.</p>')
})

test('disabled or unconfigured notes preserve the article', () => {
  assert.equal(renderNote({ disabled: true }), '<p>A paragraph.</p>')
  assert.equal(renderNote({ repository: null }), '<p>A paragraph.</p>')
})

test('counts render a loading placeholder for the correct post or passage on the server', () => {
  const render = props => renderToStaticMarkup(createElement(CommentCount, {
    repository: { repo: 'owner/blog', repoId: 'r', category: 'Posts', categoryId: 'c' },
    siteId: 'journal', postId: 'one', loadingFallback: 'Loading', errorFallback: 'Unavailable', ...props
  }))
  assert.match(render(), /data-margit-count="journal\/one" aria-busy="true">Loading/)
  assert.match(render({ noteId: 'intro' }), /data-margit-count="journal\/one\/intro"/)
  assert.equal(render({ disabled: true }), '')
  assert.equal(render({ repository: null }), 'Unavailable')
  assert.throws(() => render({ noteId: 'bad/id' }), TypeError)
})
