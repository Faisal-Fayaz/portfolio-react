// The small UI sprites use the same grid as the cat in the favicon.
export function Cat() {
  return (
    <svg className="cat" width="36" height="32" viewBox="0 0 20 18" aria-hidden>
      <path fill="currentColor" d="M1 1h3v1h2v2h8V2h2V1h3v7h1v6h-2v2h-3v1H5v-1H2v-2H0V8h1z" />
      <path fill="#f7bded" d="M2 3h1v1h1v1h1v1H2zm16 0h-1v1h-1v1h-1v1h3z" />
      <path className="eyes" fill="#251b46" d="M4 8h2v4H4zm10 0h2v4h-2z" />
      <path fill="#251b46" d="M8 12h1v1h2v-1h1v2H8z" />
      <path fill="#fb99dd" d="M2 12h2v1H2zm14 0h2v1h-2z" />
    </svg>
  );
}

export function Hand() {
  return (
    <svg className="hand" viewBox="0 0 24 24" width="26" height="26" aria-hidden>
      <path
        fill="#f99939"
        d="M1 9h1V8h2v1h1V8H4V6H3V4h1V3h2v1h1v1h1V2h1V1h2v1h1v2h1V3h2v1h1v2h1v2h1v2h1V8h1V7h2v1h1v3h-1v6h-1v2h-2v2h-3v2h-6v-1H8v-1H7v-2H6v-2H5v-2H4v-2H3v-1H2v-1H1z"
      />
      <path
        fill="#ffce61"
        d="M2 9h2v1h1v1h1v1h2v-2H7V8H6V7H5V5H4V4h2v1h1v2h1v1h1v2h2V8h-1V6H9V2h2v2h1v3h1v2h2V7h-1V4h1v2h1v2h1v2h1v4h2V9h1V8h1v2h-1v6h-1v2h-2v2h-3v2h-4v-1H9v-1H8v-1H7v-2H6v-2H5v-2H4v-1H3v-1H2z"
      />
      <path fill="#ffeb9f" d="M9 2h1v3H9zM4 4h2v1H4zm7 7h5v1h-5zm-1 1h1v2h-1z" />
      <path fill="currentColor" d="M18 1h2v1h-2zm2 1h1v1h-1zm1 1h1v2h-1zM1 16h1v2H1zm1 2h1v1H2zm1 1h2v1H3z" />
    </svg>
  );
}

export function Sparkle() {
  return (
    <svg viewBox="0 0 13 13" fill="currentColor" aria-hidden>
      <path d="M6 0h1v3h1v2h2v1h3v1h-3v1H8v2H7v3H6v-3H5V8H3V7H0V6h3V5h2V3h1z" />
    </svg>
  );
}

export function PixelIcon({ name }: { name: 'folder' | 'branch' | 'heart' }) {
  return (
    <svg className="pixel-icon" width="32" height="32" viewBox="0 0 18 18" fill="currentColor" aria-hidden>
      {name === 'folder' && (
        <>
          <path d="M1 2h6v1h1v1h8v1h1v2H4v1H3v2H2v3H1z" />
          <path d="M5 8h13v2h-1v3h-1v2H2v-2h1v-2h1V9h1z" />
          <path d="M2 3h4v1H2z" fill="white" opacity=".65" />
        </>
      )}
      {name === 'branch' && (
        <path
          fillRule="evenodd"
          d="M2 1h5v1h1v4H7v1H6v3h5V9h2V7h-2V6h-1V2h1V1h5v1h1v4h-1v1h-1v3h-1v1h-2v1H7v1h1v4H7v1H2v-1H1v-4h1v-1h2V7H2V6H1V2h1zm1 2v2h3V3zm9 0v2h3V3zM3 14v2h3v-2z"
        />
      )}
      {name === 'heart' && (
        <>
          <path d="M2 3h5v1h1v1h2V4h1V3h5v1h1v1h1v5h-2v2h-2v2h-2v1h-2v2H8v-2H6v-1H4v-2H2v-2H0V5h1V4h1z" />
          <path d="M3 5h3v1H4v2H2V6h1z" fill="white" opacity=".65" />
        </>
      )}
    </svg>
  );
}
