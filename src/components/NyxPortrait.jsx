// Keep the app icon unchanged. Eye layers reuse its exact artwork for gaze,
// with a small, feathered expression overlay only while Nyx reacts.
export default function NyxPortrait({ size = 144, expressive = false }) {
  return <span className="nyx-portrait">
    <img src="/icons/nyx-512.png" alt="" width={size} height={size} />
    {expressive && <span className="nyx-face" aria-hidden="true">
      <span className="nyx-eye-cover" />
      <span className="nyx-eye nyx-eye--left" />
      <span className="nyx-eye nyx-eye--right" />
      <span className="nyx-smile nyx-smile--left" />
      <span className="nyx-smile nyx-smile--right" />
    </span>}
  </span>
}
