const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const passages = all('.passage')
const themes = ['margit', 'paper', 'midnight']
const titles = { post: 'Whole post', growth: 'Time complexity', search: 'Guessing a number' }
const examples = {
  post: [
    ['Mina', 'Can I move a post to a new URL without losing the comments?', '2h ago', 4, '#ffc99f'],
    ['Kai', 'Yes! Keep the same postId and the thread follows you.', '1h ago', 2, '#c6b4ff']
  ],
  growth: [['Jo', 'So two programs can take the same time today and scale very differently?', '8m ago', 3, '#8ee5c8']],
  search: []
}
let mode = 'notes'
let showingCode = false
let showingRoute = false
const threads = new Map()

function addComment(thread, [name, text, time, likes, color], first = false) {
  const article = $('#comment-template').content.firstElementChild.cloneNode(true)
  const avatar = article.querySelector('.avatar')
  avatar.textContent = name[0]
  avatar.style.background = color
  article.querySelector('b').textContent = name
  article.querySelector('.meta span').textContent = time
  article.querySelector('p').textContent = text
  const like = article.querySelector('button')
  like.setAttribute('aria-label', 'Like comment by ' + name)
  like.textContent = '♡ ' + likes
  like.onclick = () => {
    const active = like.ariaPressed !== 'true'
    like.ariaPressed = String(active)
    like.textContent = active ? '♥ ' + (likes + 1) : '♡ ' + likes
  }
  const posts = thread.querySelector('.posts')
  if (first) posts.prepend(article)
  else posts.append(article)
  const n = posts.childElementCount
  thread.querySelector('.count').textContent = n + (n === 1 ? ' comment' : ' comments')
}

function setupThread(id, samples) {
  const thread = $('#thread-' + id)
  thread.append($('#thread-template').content.cloneNode(true))
  const form = thread.querySelector('form')
  const input = thread.querySelector('textarea')
  const row = document.createElement('button')
  row.innerHTML = '<span></span><b></b>'
  row.querySelector('span').textContent = titles[id]
  $('#totals').append(row)
  const count = thread.querySelector('.count')
  count.textContent = '0 comments'
  samples.forEach(sample => addComment(thread, sample))
  const passage = thread.closest('.passage')
  const toggle = passage?.querySelector('.discuss')
  const updateCount = () => {
    row.querySelector('b').textContent = count.textContent
    if (toggle) toggle.querySelector('.badge').textContent = thread.querySelector('.posts').childElementCount
  }
  if (toggle) {
    toggle.innerHTML = '<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 3h14v11H9l-5 4v-4H3z" stroke-linejoin="round"/></svg><span></span><b class="badge"></b>'
    const label = toggle.querySelector('span')
    const paragraph = passage.querySelector('p')
    const quote = thread.querySelector('blockquote')
    let selected = ''
    const update = () => {
      const selection = document.getSelection()
      selected = selection.rangeCount === 1 && paragraph.contains(selection.anchorNode) &&
        paragraph.contains(selection.focusNode) ? selection.toString().trim() : ''
      label.textContent = !thread.hidden ? 'Close discussion' : selected ? 'Discuss selection' : 'Discuss this passage'
    }
    document.addEventListener('selectionchange', update)
    toggle.onmousedown = event => { if (selected) event.preventDefault() }
    toggle.onclick = () => {
      thread.hidden = !thread.hidden
      toggle.setAttribute('aria-expanded', String(!thread.hidden))
      quote.textContent = thread.hidden ? '' : selected
      quote.hidden = !quote.textContent
      toggle.focus()
      update()
    }
    update()
  }
  updateCount()
  row.onclick = () => {
    show(id === 'post' ? 'comments' : 'notes', false)
    if (toggle && thread.hidden) toggle.click()
    if (thread.hidden) $('#load').focus()
    else input.focus()
  }
  input.oninput = () => { form.querySelector('button').disabled = !input.value.trim() }
  form.onsubmit = event => {
    event.preventDefault()
    if (!input.value.trim()) return
    addComment(thread, ['You', input.value.trim(), 'Just now', 0, '#8ee5c8'], true)
    updateCount()
    input.value = ''
    input.oninput()
    input.focus()
  }
  threads.set(id, thread)
}

Object.entries(examples).forEach(([id, samples]) => setupThread(id, samples))

function countRoute() {
  const post = $('#site').value + '/' + $('#post').value
  const allowed = [post, ...passages.map(p => post + '/' + p.dataset.note)]
  return `// app/api/comment-count/route.ts
const terms = new Set(${JSON.stringify(allowed, null, 2)})

export async function GET(request: Request) {
  const term = new URL(request.url).searchParams.get('term')
  if (!term || !terms.has(term)) {
    return new Response(null, { status: 404 })
  }

  const query = new URLSearchParams({
    repo: 'owner/blog',
    category: 'Announcements',
    term, strict: 'true', first: '1'
  })
  try {
    const res = await fetch('https://giscus.app/api/discussions?' + query, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000)
    })
    const data = await res.json()
    const missing = res.status === 404 && data?.error === 'Discussion not found'
    const count = missing ? 0 : data?.discussion?.totalCommentCount
    if ((!res.ok && !missing) || !Number.isSafeInteger(count) || count < 0) {
      return new Response(null, { status: 502 })
    }
    return Response.json({ count }, {
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' }
    })
  } catch {
    return new Response(null, { status: 502 })
  }
}`
}

function generate() {
  $('#route').hidden = mode !== 'counts'
  $('#route').textContent = showingRoute ? 'Show React component' : 'Show Next.js route'
  if (showingRoute) {
    $('#filename').textContent = 'route.ts'
    $('#setup').textContent = 'Set your repository and category. Add published post and passage keys to the allowlist.'
    return countRoute()
  }
  const component = { notes: 'MarginNote', comments: 'Comments', counts: 'CommentCount' }[mode]
  const theme = $('#theme').value
  const custom = themes.includes(theme)
  const value = custom ? 'https://knuznr.github.io/margit/themes/' + theme + '.css' : theme
  const props = [
    '  repository,',
    "  siteId: '" + $('#site').value + "',",
    "  postId: '" + $('#post').value + "',"
  ]
  if (mode !== 'counts') {
    props.push("  theme: '" + value + "',", "  inputPosition: '" + $('#position').value + "',",
      '  reactions: ' + $('#reactions').checked + ',')
    if (mode === 'comments' && $('#click').checked) props.push("  activation: 'click',")
  } else {
    props.push("  endpoint: '/api/comment-count',", "  errorFallback: '—',")
  }
  let body = '    <Comments {...props} />'
  if (mode !== 'comments') {
    const rows = passages.map(passage => {
      const id = passage.dataset.note
      return mode === 'counts'
        ? '      <p>' + titles[id] + ' <CommentCount {...props} noteId="' + id + '" /></p>'
        : '      <MarginNote {...props} noteId="' + id + '" permalink>\n        <p>' + passage.querySelector('p').textContent + '</p>\n      </MarginNote>'
    })
    if (mode === 'counts') rows.unshift('      <p>Whole post <CommentCount {...props} /></p>')
    body = ['    <>', ...rows, '    </>'].join('\n')
  }
  const name = { comments: 'PostFooter', notes: 'Article', counts: 'PostCounts' }[mode]
  $('#filename').textContent = name + '.tsx'
  $('#css').hidden = !custom || mode === 'counts'
  $('#css').href = 'themes/' + theme + '.css'
  $('#setup').textContent = mode === 'counts'
    ? 'Replace the repository values and add the matching route below.'
    : 'Replace the repository values with your giscus settings.'
  return `import { ${component} } from 'margit'

const repository = {
  repo: 'owner/blog',
  repoId: 'YOUR_REPO_ID',
  category: 'Announcements',
  categoryId: 'YOUR_CATEGORY_ID',
} as const

const props = {
${props.join('\n')}
} as const

export default function ${name}() {
  return (
${body}
  )
}`
}

function displayCode(text) {
  const output = $('pre code')
  output.replaceChildren()
  // Keep the exact copyable source, including whitespace, in text nodes.
  const tokens = text.split(/('[^'\n]*'|\b(?:import|export|default|function|from|const|return|async|await|true|false|as)\b)/g)
  tokens.forEach((part, i) => {
    if (i % 2 === 0) output.append(part)
    else {
      const token = document.createElement('span')
      token.textContent = part
      token.className = part.startsWith("'") ? 'literal' : 'keyword'
      output.append(token)
    }
  })
}

function render() {
  const valid = $('#site').validity.valid && $('#post').validity.valid
  $('#invalid').hidden = valid
  $('#copy').disabled = !valid
  $('.panel').dataset.theme = $('#theme').value
  $('.theme-picker').dataset.theme = $('#theme').value
  $('#editor').hidden = mode === 'counts'
  $('#privacy').hidden = mode !== 'comments'
  $('.panel').classList.toggle('no-reactions', !$('#reactions').checked)
  for (const thread of threads.values()) {
    const form = thread.querySelector('form')
    const posts = thread.querySelector('.posts')
    const bottom = $('#position').value === 'bottom'
    if (bottom && posts.previousElementSibling === form) posts.after(form)
    if (!bottom && posts.nextElementSibling === form) posts.before(form)
  }
  if (valid) displayCode(generate())
  else {
    $('#filename').textContent = 'Invalid ID'
    $('#css').hidden = $('#route').hidden = true
    $('#setup').textContent = ''
    displayCode('Check your site and post IDs below.')
  }
  $('#copy').textContent = 'Copy code'
}

function show(next, code) {
  showingRoute = false
  $('pre').scrollTop = 0
  mode = next
  showingCode = code
  for (const button of all('[data-mode]')) {
    const active = button.dataset.mode === mode
    button.ariaPressed = String(active)
    $('#' + button.dataset.mode).hidden = !active
  }
  $('#preview').ariaPressed = String(!code)
  $('#source').ariaPressed = String(code)
  $('#demo').hidden = code
  $('#code').hidden = !code
  render()
}

for (const button of all('[data-mode]')) button.onclick = () => show(button.dataset.mode, showingCode)
$('#preview').onclick = () => show(mode, false)
$('#source').onclick = () => show(mode, true)
$('#route').onclick = () => {
  showingRoute = !showingRoute
  $('pre').scrollTop = 0
  render()
}
$('#theme').onchange = render
$('#settings').oninput = render
$('#click').onchange = () => {
  $('#load').hidden = !$('#click').checked
  $('#thread-post').hidden = $('#click').checked
}
$('#load').onclick = () => {
  $('#load').hidden = true
  $('#thread-post').hidden = false
  $('#thread-post textarea').focus()
}

async function copy(button, text) {
  try {
    await navigator.clipboard.writeText(text)
    $('#status').textContent = 'Copied to clipboard'
    const original = button.getAttribute('aria-label') || 'Copy code'
    if (button === $('#copy')) button.textContent = 'Copied!'
    clearTimeout(button.reset)
    button.reset = setTimeout(() => {
      $('#status').textContent = ''
      if (button === $('#copy')) button.textContent = original
    }, 1600)
  } catch {
    window.prompt('Copy this text', text)
  }
}
$('#install').onclick = () => copy($('#install'), $('#install code').textContent)
$('#copy').onclick = () => copy($('#copy'), $('pre code').textContent)
show('notes', false)
window.addEventListener('hashchange', () => {
  const target = passages.find(p => '#' + p.id === location.hash)
  if (target && (mode !== 'notes' || showingCode)) {
    show('notes', false)
    target.scrollIntoView()
  }
})
