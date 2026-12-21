export interface ThreadSnapshot {
  siteId: string
  postId: string
  noteIds: readonly string[]
}

export interface ThreadHealth {
  ok: boolean
  previousPost: string
  currentPost: string
  removed: string[]
  added: string[]
  duplicates: string[]
}

export declare function checkThreadHealth(previous: ThreadSnapshot, current: ThreadSnapshot): ThreadHealth
