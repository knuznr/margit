export function validateIds(...ids) {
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
