export type IconName =
  | 'sun'
  | 'moon'
  | 'arrow'
  | 'cards'
  | 'translate'
  | 'pencil'
  | 'infinity'
  | 'spark'
  | 'settings'
  | 'refresh'
  | 'layers'
  | 'book'
  | 'chart'
  | 'globe'
  | 'volume'
  | 'flag'
  | 'save'
  | 'goal'
  | 'bulb'
  | 'brain'
  | 'check'
  | 'cross'
  | 'repeat'
  | 'skip'
  | 'grammar'
  | 'logout'
  | 'flame'
  | 'trophy'
  | 'plus'
  | 'trash'
  | 'mic'
  | 'eye'
  | 'eye-off'
  | 'shield'
  | 'message'
  | 'file-text'
  | 'compare'
  | 'compass'
  | 'puzzle';

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {renderPaths(name)}
    </svg>
  );
}

function renderPaths(name: IconName) {
  switch (name) {
    case 'sun':
      return (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
        </>
      );
    case 'moon':
      return <path d="M20.9 13a8.5 8.5 0 0 1-9.9-9.9A8.5 8.5 0 1 0 20.9 13Z" />;
    case 'arrow':
      return <path d="M5 12h14m-5-5 5 5-5 5" />;
    case 'cards':
      return (
        <>
          <rect x="6" y="4" width="14" height="17" rx="2" />
          <path d="M3 7v12a2 2 0 0 0 2 2h11" />
        </>
      );
    case 'translate':
      return <path d="M3 5h12M9 3v2c0 5-2 8-6 10m2-6c1 3 4 5 8 6m2 5 3-8 3 8m-5-2h4" />;
    case 'pencil':
      return <path d="m4 20 4-.8L19 8a2 2 0 0 0-3-3L5 16l-1 4ZM14 7l3 3" />;
    case 'infinity':
      return <path d="M12 12c-2.5-4-4-5-6-5a4 4 0 0 0 0 8c2 0 3.5-1 6-5m0 2c2.5 4 4 5 6 5a4 4 0 0 0 0-8c-2 0-3.5 1-6 5" />;
    case 'spark':
      return <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />;
    case 'settings':
      return (
        <>
          <path d="m10 3-.6 2.1-1.6.9-2.1-.6-2 3.4 1.5 1.6v3.2l-1.5 1.6 2 3.4 2.1-.6 1.6.9.6 2.1h4l.6-2.1 1.6-.9 2.1.6 2-3.4-1.5-1.6v-3.2l1.5-1.6-2-3.4-2.1.6-1.6-.9L14 3Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      );
    case 'refresh':
      return <path d="M20 5v5h-5M4 19v-5h5M4.6 9a8 8 0 0 1 13.2-3L20 10M4 14l2.2 4a8 8 0 0 0 13.2-3" />;
    case 'layers':
      return <path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5" />;
    case 'book':
      return <path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14" />;
    case 'chart':
      return <path d="M4 4v16h17M8 16v-5m5 5V6m5 10v-8" />;
    case 'globe':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <ellipse cx="12" cy="12" rx="4" ry="9" />
          <path d="M3 12h18" />
        </>
      );
    case 'volume':
      return <path d="M4 9h4l5-4v14l-5-4H4zM16 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14" />;
    case 'flag':
      return <path d="M5 21V4m0 1c5-5 9 5 15 0v11c-6 5-10-5-15 0" />;
    case 'save':
      return <path d="M6 4h12v17l-6-4-6 4z" />;
    case 'goal':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1" />
        </>
      );
    case 'bulb':
      return <path d="M9 18h6m-5 3h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 2H9s0-1-1-2z" />;
    case 'brain':
      return (
        <path d="M9.5 4.5a3.5 3.5 0 0 0-3.4 2.7A3.2 3.2 0 0 0 4 10.3c0 1.2.6 2.2 1.6 2.8A3.3 3.3 0 0 0 8.2 19c1.5 0 2.8-.8 3.3-2V6.5A2 2 0 0 0 9.5 4.5Zm5 0a3.5 3.5 0 0 1 3.4 2.7 3.2 3.2 0 0 1 2.1 3.1c0 1.2-.6 2.2-1.6 2.8a3.3 3.3 0 0 1-2.6 5.9c-1.5 0-2.8-.8-3.3-2V6.5a2 2 0 0 1 2-2Z" />
      );
    case 'check':
      return <path d="m4 12 5 5L20 6" />;
    case 'cross':
      return <path d="m6 6 12 12M6 18 18 6" />;
    case 'repeat':
      return <path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" />;
    case 'skip':
      return <path d="m5 5 10 7-10 7zM19 5v14" />;
    case 'grammar':
      return <path d="m3 17 4-10 4 10M4.5 13h5M14 8h7m-7 4h7m-7 4h5" />;
    case 'logout':
      return <path d="M10 17v3H4V4h6v3M14 8l4 4-4 4M8 12h10" />;
    case 'flame':
      return (
        <path d="M12 3c.5 3-1.5 4.8-2.5 6.3C8.3 11 8 12.2 8 13.5A4 4 0 0 0 12 18a4 4 0 0 0 4-4.2c0-2.5-1.4-4.2-2-5.3-.3 1.4-1.2 2-2 2.2.2-1.8 1-3.8 0-7.7Z" />
      );
    case 'trophy':
      return (
        <>
          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
          <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
        </>
      );
    case 'plus':
      return <path d="M12 5v14M5 12h14" />;
    case 'trash':
      return (
        <>
          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
          <path d="M10 11v6M14 11v6" />
        </>
      );
    case 'mic':
      return (
        <>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
        </>
      );
    case 'eye':
      return (
        <>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      );
    case 'eye-off':
      return (
        <>
          <path d="M10.7 5.1A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a18.2 18.2 0 0 1-3.2 4.3M6.6 6.6A17.7 17.7 0 0 0 2 12s3.5 7 10 7a10.4 10.4 0 0 0 5.4-1.6" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
        </>
      );
    case 'shield':
      return <path d="M12 2 4 5v6c0 5.2 3.4 9.7 8 11 4.6-1.3 8-5.8 8-11V5l-8-3Z" />;
    case 'message':
      return <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />;
    case 'file-text':
      return (
        <>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
        </>
      );
    case 'compare':
      return (
        <>
          <rect x="3" y="4" width="7" height="16" rx="1.5" />
          <rect x="14" y="4" width="7" height="16" rx="1.5" />
        </>
      );
    case 'compass':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3 6.3-2.1Z" />
        </>
      );
    case 'puzzle':
      return (
        <path d="M14 4a2 2 0 1 1 0 4h4v4a2 2 0 1 1 0 4v4h-4a2 2 0 1 0-4 0H6v-4a2 2 0 1 0 0-4V8h4a2 2 0 1 1 4-4Z" />
      );
  }
}
