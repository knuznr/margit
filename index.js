'use client'

import { createElement, useEffect, useRef, useState } from 'react'
import Giscus from '@giscus/react'

export function threadKey(siteId, postId) {
  for (const id of [siteId, postId]) {
    if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9._-]*$/i.test(id)) {
      throw new TypeError('Use letters, digits, dots, underscores or hyphens for Margit IDs')
    }
  }
  return siteId + '/' + postId
}

export function Comments({ repository, siteId, postId, theme = 'preferred_color_scheme', lang = 'en', fallback }) {
  const container = useRef(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!container.current) return
    if (new URLSearchParams(location.search).has('giscus') || !window.IntersectionObserver) {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true)
        observer.disconnect()
      }
    }, { rootMargin: '400px' })
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [repository?.repo, postId])

  if (!repository?.repo || !repository.repoId || !repository.category || !repository.categoryId) {
    return fallback ?? null
  }
  const term = threadKey(siteId, postId)
  return createElement('div', { ref: container, 'data-margit': term },
    visible && createElement(Giscus, {
      key: [repository.repoId, repository.categoryId, term].join(':'),
      repo: repository.repo, repoId: repository.repoId,
      category: repository.category, categoryId: repository.categoryId,
      mapping: 'specific', strict: '1', term, lang, theme,
      inputPosition: 'top', reactionsEnabled: '1', loading: 'eager'
    }),
    fallback ?? createElement('a', {
      href: 'https://github.com/' + repository.repo + '/discussions'
    }, 'GitHub Discussions')
  )
}
