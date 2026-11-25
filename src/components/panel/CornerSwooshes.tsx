export function CornerSwooshes() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg className="absolute top-16 -right-8 h-24 w-32" viewBox="0 0 280 190">
        <path fill="#E10613" d="M280 0c-70 8-150 54-168 128 78-62 128-48 168-8Z" />
        <path fill="#fff" d="M280 0c-36 18-78 58-92 112 48-58 78-78 92-88Z" />
      </svg>
    </div>
  )
}
