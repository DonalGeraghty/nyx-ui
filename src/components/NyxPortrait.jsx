import { useId } from 'react'

// Keep the app icon unchanged. The expressive layer follows the original
// portrait's 512px coordinate system and scales with every mascot size.
export default function NyxPortrait({ size = 144, expressive = false }) {
  const id = useId()
  const gradient = `${id}-eye-light`
  const glow = `${id}-eye-glow`
  return <span className="nyx-portrait">
    <img src="/icons/nyx-512.png" alt="" width={size} height={size} />
    {expressive && <span className="nyx-face" aria-hidden="true">
      <span className="nyx-eye-cover" />
      <span className="nyx-eye nyx-eye--left" />
      <span className="nyx-eye nyx-eye--right" />
      <svg className="nyx-smile" viewBox="0 0 512 512" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={gradient} x1="0" y1="248" x2="0" y2="294" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fdf2ff" />
            <stop offset=".6" stopColor="#f1d5ff" />
            <stop offset="1" stopColor="#d7a1ff" />
          </linearGradient>
          <filter id={glow} x="250" y="220" width="220" height="100" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="blur" />
            <feFlood floodColor="#a347ff" floodOpacity=".95" />
            <feComposite in2="blur" operator="in" />
            <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <g fill={`url(#${gradient})`} filter={`url(#${glow})`}>
          <path d="M276 279 C283 259 297 250 314 253 C332 255 344 271 350 291 C334 280 320 274 307 274 C295 273 284 275 276 279 Z" />
          <path d="M393 291 C396 270 409 254 423 252 C434 250 442 255 445 264 C434 260 425 263 416 269 C407 276 400 283 393 291 Z" />
        </g>
      </svg>
    </span>}
  </span>
}
