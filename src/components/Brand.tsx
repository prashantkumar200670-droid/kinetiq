export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <div className={`brand ${inverse ? 'brand-inverse' : ''}`} aria-label="Kinetiq">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none">
          <ellipse cx="20" cy="20" rx="15" ry="6.5" transform="rotate(35 20 20)" stroke="currentColor" strokeWidth="2" />
          <ellipse cx="20" cy="20" rx="15" ry="6.5" transform="rotate(-35 20 20)" stroke="currentColor" strokeWidth="2" />
          <circle cx="20" cy="20" r="3.5" fill="currentColor" />
          <circle cx="31.5" cy="10.5" r="3" fill="#F28B68" stroke="none" />
        </svg>
      </span>
      <span className="brand-word">kinetiq<span>.</span></span>
    </div>
  );
}
