import type { ReactNode } from 'react'
import type { Repo, Theme, AvailableLanguage } from '@giscus/react'

export interface Repository {
  repo: Repo
  repoId: string
  category: string
  categoryId: string
}
export interface CommentsProps {
  repository: Repository
  siteId: string
  postId: string
  theme?: Theme
  lang?: AvailableLanguage
  fallback?: ReactNode
}
export declare function threadKey(siteId: string, postId: string): string
export declare function Comments(props: CommentsProps): ReactNode
