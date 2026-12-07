'use client'

import React from 'react'

const COVER_WIDTHS = [640, 960, 1280, 1920] as const

function coverSrc(width: number, ext: 'avif' | 'webp') {
  return `/assets/branding/cover/welcome-${width}.${ext}`
}

function coverSrcSet(ext: 'avif' | 'webp') {
  return COVER_WIDTHS.map((width) => `${coverSrc(width, ext)} ${width}w`).join(', ')
}

interface CoverArtworkProps {
  /** `stage` dims the painting so menu and account screens stay readable. */
  veil?: 'welcome' | 'stage'
}

/**
 * Full-bleed cover painting. Formats are pre-encoded because
 * `images.unoptimized` skips the Next.js image optimizer.
 * The painting is decorative; wordmarks stay live text.
 */
export const CoverArtwork: React.FC<CoverArtworkProps> = ({
  veil = 'welcome',
}) => (
  <div className="sq-welcome__art" aria-hidden="true">
    <picture>
      <source type="image/avif" sizes="100vw" srcSet={coverSrcSet('avif')} />
      <source type="image/webp" sizes="100vw" srcSet={coverSrcSet('webp')} />
      <img
        alt=""
        width={1920}
        height={988}
        sizes="100vw"
        src={coverSrc(1280, 'webp')}
        srcSet={coverSrcSet('webp')}
        fetchPriority="high"
        decoding="async"
        className="sq-welcome__img"
      />
    </picture>
    <div className={veil === 'stage' ? 'sq-cover-stage__veil' : 'sq-welcome__veil'} />
  </div>
)

interface CoverWordmarkProps {
  size?: 'hero' | 'menu'
}

export const CoverWordmark: React.FC<CoverWordmarkProps> = ({
  size = 'hero',
}) => (
  <div className={size === 'menu' ? 'sq-cover-brand' : undefined}>
    <h1
      className={`sq-welcome__wordmark${size === 'menu' ? ' sq-welcome__wordmark--menu' : ''}`}
    >
      <span className="sq-welcome__socio">Socio</span>
      <span className="sq-welcome__quest">Quest</span>
    </h1>
    <p className="sq-welcome__subtitle">Philippine History Timeline Duel</p>
  </div>
)
