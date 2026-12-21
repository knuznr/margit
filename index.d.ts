import type { CSSProperties, ReactNode } from 'react'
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
  /** Class on the outer div, outside the giscus iframe. */
  className?: string
  /** Inline styles for the outer div. */
  style?: CSSProperties
  /** Built-in giscus theme or an absolute HTTPS stylesheet URL for the iframe. */
  theme?: Theme
  lang?: AvailableLanguage
  title?: ReactNode
  prompt?: ReactNode
  inputPosition?: 'top' | 'bottom'
  reactions?: boolean
  /** Hide the default link and reactions unless explicitly overridden. */
  compact?: boolean
  disabled?: boolean
  activation?: 'lazy' | 'click'
  activateLabel?: ReactNode
  loadingFallback?: ReactNode
  /** First positive size report from this widget. */
  onLoad?: () => void
  /** A giscus error or a 30-second startup timeout. */
  onError?: (error: Error) => void
  fallback?: ReactNode
}
export declare function threadKey(siteId: string, postId: string): string
export declare function Comments(props: CommentsProps): ReactNode

export type MargitDefaults = Omit<CommentsProps, 'postId'>
export declare function createMargit(defaults: MargitDefaults): (
  props: Partial<MargitDefaults> & Pick<CommentsProps, 'postId'>
) => ReactNode

export interface MarginNoteProps extends Omit<CommentsProps, 'activation'> {
  /** Stable identifier unique within this post. */
  noteId: string
  children: ReactNode
  /** Give the passage a stable fragment and show a link next to the discussion button. */
  permalink?: boolean
  permalinkLabel?: ReactNode
  selectionLabel?: ReactNode
  closeLabel?: ReactNode
}
/** Fragment including the leading # for a MarginNote with permalink enabled. */
export declare function noteHash(siteId: string, postId: string, noteId: string): string
export declare function MarginNote(props: MarginNoteProps): ReactNode

export interface CommentCountProps extends Pick<CommentsProps,
  'repository' | 'siteId' | 'postId' | 'disabled' | 'className' | 'style' | 'loadingFallback'> {
  /** Omit for the post discussion. Supply a stable passage ID for a Margin Note. */
  noteId?: string
  /** A server route accepting ?term= and returning { count: number }. */
  endpoint?: string
  format?: (count: number) => ReactNode
  errorFallback?: ReactNode
}
export declare function CommentCount(props: CommentCountProps): ReactNode
