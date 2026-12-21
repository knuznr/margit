'use client'

import { createElement, useEffect, useId, useRef, useState } from 'react'
import Giscus from '@giscus/react'

function validateIds(...ids) {
  for (const id of ids) {
    if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9._-]*$/i.test(id)) {
      throw new TypeError('Use letters, digits, dots, underscores or hyphens for Margit IDs')
    }
  }
}

export function threadKey(siteId, postId) {
  validateIds(siteId, postId)
  return siteId + '/' + postId
}

export function createMargit(defaults) {
  return function ConfiguredComments(props) {
    return createElement(Comments, { ...defaults, ...props })
  }
}

function configured(repository) {
  return repository?.repo && repository.repoId && repository.category && repository.categoryId
}

export function Comments({ repository, siteId, postId, disabled, activation = 'lazy', ...props }) {
  if (disabled) return null
  if (!configured(repository)) return props.fallback ?? null
  const term = threadKey(siteId, postId)
  // A new discussion or activation policy starts with fresh consent and load state.
  return createElement(Thread, {
    ...props, repository, term, activation,
    key: JSON.stringify([repository.repo, repository.repoId, repository.categoryId, term, activation])
  })
}

function useActivation(container, activation, eagerOnReturn = false) {
  const [active, setActive] = useState(false)
  useEffect(() => {
    if (activation === 'click' || active) return
    if (!window.IntersectionObserver || (eagerOnReturn && new URLSearchParams(location.search).has('giscus'))) {
      setActive(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setActive(true)
    }, { rootMargin: '400px' })
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [activation, active, eagerOnReturn, container])

  return [active, setActive]
}

function Thread({
  repository, term, activation, activateLabel = 'Load comments',
  theme = 'preferred_color_scheme', lang = 'en', inputPosition = 'top',
  compact = false, reactions = !compact, title, prompt, className, style,
  fallback, loadingFallback, onLoad, onError
}) {
  const container = useRef(null)
  const [active, setActive] = useActivation(container, activation, true)
  const [loading, setLoading] = useState(true)
  const callbacks = useRef({ onLoad, onError })
  useEffect(() => {
    callbacks.current = { onLoad, onError }
  }, [onLoad, onError])

  useEffect(() => {
    if (!active) return
    let ready = false
    const timeout = setTimeout(() => {
      setLoading(false)
      callbacks.current.onError?.(new Error('Margit received no response from giscus within 30 seconds'))
    }, 30000)

    function receive(event) {
      if (event.origin !== 'https://giscus.app' || !event.source) return
      const widget = container.current?.querySelector(':scope > giscus-widget')
      const frame = widget?.shadowRoot?.querySelector('iframe')
      if (event.source !== frame?.contentWindow) return
      const data = event.data?.giscus
      if (!data) return
      if (!ready && Number.isFinite(data.resizeHeight) && data.resizeHeight > 0) {
        ready = true
        clearTimeout(timeout)
        setLoading(false)
        callbacks.current.onLoad?.()
      }
      // giscus creates a missing discussion on the first interaction.
      if (typeof data.error === 'string' && !data.error.includes('Discussion not found')) {
        clearTimeout(timeout)
        setLoading(false)
        callbacks.current.onError?.(new Error(data.error))
      }
    }
    // giscus 3.1's widget listens globally and otherwise applies one iframe's
    // resize to every open widget. Scope only the listener owned by this instance.
    let unbind
    function isolateWidget() {
      const widget = container.current?.querySelector(':scope > giscus-widget')
      const original = widget?.messageEventHandler
      if (unbind || typeof original !== 'function') return
      window.removeEventListener('message', original)
      function scoped(event) {
        const frame = widget.shadowRoot?.querySelector('iframe')
        if (frame && event.source === frame.contentWindow) original(event)
      }
      window.addEventListener('message', scoped)
      unbind = () => window.removeEventListener('message', scoped)
    }
    const observer = new MutationObserver(isolateWidget)
    observer.observe(container.current, { childList: true })
    isolateWidget()
    window.addEventListener('message', receive)
    return () => {
      clearTimeout(timeout)
      observer.disconnect()
      unbind?.()
      window.removeEventListener('message', receive)
    }
  }, [active])

  return createElement('div', { ref: container, className, style, 'data-margit': term },
    title != null && createElement('h2', null, title),
    prompt != null && createElement('p', null, prompt),
    !active && activation === 'click' && createElement('button', {
      type: 'button', onClick: () => setActive(true)
    }, activateLabel),
    active && loading && loadingFallback,
    active && createElement(Giscus, {
      repo: repository.repo, repoId: repository.repoId,
      category: repository.category, categoryId: repository.categoryId,
      mapping: 'specific', strict: '1', term, lang, theme,
      inputPosition, reactionsEnabled: reactions ? '1' : '0', loading: 'eager'
    }),
    fallback ?? (!compact && createElement('a', {
      href: 'https://github.com/' + repository.repo + '/discussions'
    }, 'GitHub Discussions'))
  )
}

function noteKey(siteId, postId, noteId) {
  validateIds(noteId)
  return threadKey(siteId, postId) + '/' + noteId
}

function passageId(term) {
  return 'margit/' + term
}

export function noteHash(siteId, postId, noteId) {
  return '#' + passageId(noteKey(siteId, postId, noteId))
}

export function MarginNote({ repository, siteId, postId, noteId, disabled, children, ...props }) {
  if (disabled || !configured(repository)) return children ?? null
  const term = noteKey(siteId, postId, noteId)
  return createElement(Passage, {
    ...props, repository, term, children,
    key: JSON.stringify([repository.repo, repository.repoId, repository.categoryId, term])
  })
}

function Passage({
  children, term, permalink = false, permalinkLabel = 'Link to passage',
  activateLabel = 'Discuss this passage',
  selectionLabel = 'Discuss selection', closeLabel = 'Close discussion', ...props
}) {
  const content = useRef(null)
  const panelId = useId()
  const [selection, setSelection] = useState('')
  // null means closed. An empty quote opens the whole passage.
  const [quote, setQuote] = useState(null)
  const open = quote !== null
  const id = permalink ? passageId(term) : undefined

  // Client rendering can miss the browser's initial fragment scroll.
  useEffect(() => {
    if (!id) return
    const wrapper = content.current.parentElement
    if (wrapper.ownerDocument.location?.hash === '#' + id && !wrapper.matches(':target')) {
      wrapper.scrollIntoView()
    }
  }, [id])

  useEffect(() => {
    const element = content.current
    const doc = element.ownerDocument
    function update() {
      const range = doc.getSelection()
      const inside = range && !range.isCollapsed && range.rangeCount === 1 &&
        element.contains(range.anchorNode) && element.contains(range.focusNode)
      setSelection(inside ? range.toString().trim() : '')
    }
    doc.addEventListener('selectionchange', update)
    return () => doc.removeEventListener('selectionchange', update)
  }, [])

  return createElement('div', { 'data-margit-note': term, id },
    createElement('div', { ref: content }, children),
    createElement('button', {
      type: 'button', 'aria-expanded': open, 'aria-controls': panelId,
      // Keep the selection intact until the click captures it.
      onMouseDown: event => { if (!open && selection) event.preventDefault() },
      onClick: event => {
        setQuote(open ? null : selection)
        event.currentTarget.focus()
      }
    }, open ? closeLabel : selection ? selectionLabel : activateLabel),
    permalink && createElement('a', { href: '#' + id, 'data-margit-permalink': '' }, permalinkLabel),
    createElement('div', { id: panelId, hidden: !open },
      quote && createElement('blockquote', { style: { overflowWrap: 'anywhere' } }, quote),
      open && createElement(Thread, { ...props, term, activation: 'lazy' })
    )
  )
}

// Share simultaneous reads, but never retain a stale count across later visits.
const pendingCounts = new Map()

async function readCount(url) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)
  try {
    return await requestCount(url, controller.signal)
  } finally {
    clearTimeout(timeout)
  }
}

async function requestCount(url, signal) {
  const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  const data = await response.json()
  if (response.status === 404 && data?.error === 'Discussion not found') return 0
  const count = data?.discussion?.totalCommentCount ?? data?.count
  if (!response.ok || !Number.isSafeInteger(count) || count < 0) {
    throw new Error('Could not read the giscus comment count')
  }
  return count
}

export function CommentCount({ repository, siteId, postId, noteId, disabled, endpoint, ...props }) {
  if (disabled) return null
  if (!configured(repository)) return props.errorFallback ?? null
  const term = noteId === undefined ? threadKey(siteId, postId) : noteKey(siteId, postId, noteId)
  const params = new URLSearchParams({
    repo: repository.repo, category: repository.category, term, strict: 'true', first: '1'
  })
  const url = endpoint
    ? endpoint + '?' + new URLSearchParams({ term })
    : 'https://giscus.app/api/discussions?' + params
  return createElement(Count, { ...props, key: url, url, term })
}

function Count({ url, term, className, style, format, loadingFallback, errorFallback }) {
  const container = useRef(null)
  const [active] = useActivation(container, 'lazy')
  const [count, setCount] = useState(undefined)

  useEffect(() => {
    if (!active) return
    let mounted = true
    if (!pendingCounts.has(url)) {
      pendingCounts.set(url, readCount(url).finally(() => pendingCounts.delete(url)))
    }
    pendingCounts.get(url).then(
      value => { if (mounted) setCount(value) },
      () => { if (mounted) setCount(null) }
    )
    return () => { mounted = false }
  }, [active, url])

  let content = loadingFallback
  if (count === null) content = errorFallback
  else if (count !== undefined) content = format ? format(count) : count
  return createElement('span', {
    ref: container, className, style, 'data-margit-count': term,
    'aria-busy': count === undefined
  }, content)
}
