import { threadKey, validateIds } from './keys.js'

function snapshot({ siteId, postId, noteIds }) {
  const post = threadKey(siteId, postId)
  if (!Array.isArray(noteIds)) throw new TypeError('Expected a noteIds array')
  const keys = new Set()
  const duplicates = new Set()
  for (const id of noteIds) {
    validateIds(id)
    const key = post + '/' + id
    if (keys.has(key)) duplicates.add(key)
    keys.add(key)
  }
  return { post, keys, duplicates: [...duplicates] }
}

export function checkThreadHealth(previous, current) {
  const before = snapshot(previous)
  const after = snapshot(current)
  const removed = [...before.keys].filter(key => !after.keys.has(key))
  const added = [...after.keys].filter(key => !before.keys.has(key))
  const postChanged = before.post !== after.post
  return {
    ok: !postChanged && !removed.length && !after.duplicates.length,
    previousPost: before.post,
    currentPost: after.post,
    removed, added, duplicates: after.duplicates
  }
}
