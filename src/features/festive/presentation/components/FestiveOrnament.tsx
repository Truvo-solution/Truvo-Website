import type { FestiveStyle } from '@/features/festive/domain/festiveTheme';
import styles from './Festive.module.css';

/** A small decoration on the corner of the logo. */
export function FestiveOrnament({ style }: { style: Exclude<FestiveStyle, 'greeting'> }) {
  return (
    <svg
      className={`${styles.ornament} ${style === 'snow' ? styles.hat : ''}`}
      viewBox="0 0 40 32"
      aria-hidden="true"
      data-festive-ornament={style}
    >
      {style === 'snow' && (
        <>
          <path d="M6 24C8 12 16 3 25 4c7 1 10 7 11 13-4-4-7-5-9-4 3 3 5 7 6 11z" fill="#e02616" />
          <path d="M24 13c3 3 5 7 6 11h3c-1-4-3-8-6-11-1-.6-2-.6-3 0z" fill="#a81509" />
          <rect x="3" y="22" width="33" height="8" rx="4" fill="#fff" />
          <circle cx="36" cy="18" r="4" fill="#fff" />
        </>
      )}
      {style === 'pongal' && (
        <>
          <defs>
            <linearGradient id="logo-pongal-clay" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e27d3b" />
              <stop offset="52%" stopColor="#bc5427" />
              <stop offset="100%" stopColor="#7a290f" />
            </linearGradient>
            <linearGradient id="logo-pongal-leaf" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#85be3b" />
              <stop offset="100%" stopColor="#46731a" />
            </linearGradient>
          </defs>
          {/* Delicate rising steam wisps */}
          <path
            d="M16 6.2c-.8-1.4.6-2.4 0-3.8M20 5.4c.8-1.5-.6-2.6 0-4M24 6.2c-.7-1.3.5-2.3 0-3.6"
            stroke="#fff6e0"
            strokeWidth="0.9"
            strokeLinecap="round"
            fill="none"
            opacity="0.72"
          />
          {/* Turmeric leaves peeking behind pot shoulders */}
          <path d="M11 16c-5-2-7-6-8-9 4 1 7 4 9 8z" fill="url(#logo-pongal-leaf)" />
          <path d="M29 16c5-2 7-6 8-9-4 1-7 4-9 8z" fill="url(#logo-pongal-leaf)" />
          <path d="M4 8.2q4 3 7.4 7" stroke="#bde36e" strokeWidth="0.55" fill="none" />
          <path d="M36 8.2q-4 3-7.4 7" stroke="#bde36e" strokeWidth="0.55" fill="none" />
          {/* Rounded clay pot body with terracotta gradient */}
          <path
            d="M11 13.5h18c5.2 4.6 5.2 14.5-3.4 16.8H14.4C5.8 28 5.8 18.1 11 13.5z"
            fill="url(#logo-pongal-clay)"
            stroke="#6e230c"
            strokeWidth="0.7"
          />
          {/* Warm terracotta highlight on left belly */}
          <path
            d="M11.6 16.5c-2.2 3.2-2.2 7.6.2 10.2"
            stroke="#f4a261"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.52"
          />
          {/* Traditional golden decorative band & Kolam dots */}
          <path d="M7.6 20.4q12.4 3.2 24.8 0" stroke="#ffd978" strokeWidth="1.6" fill="none" />
          <path
            d="M8.6 23.2q11.4 2.8 22.8 0"
            stroke="#fff5dc"
            strokeWidth="0.9"
            strokeDasharray="2 2.2"
            fill="none"
          />
          <path
            d="M11 26.2q9 2 18 0"
            stroke="#e69a00"
            strokeWidth="0.9"
            fill="none"
            opacity="0.85"
          />
          {/* Turmeric thread & root knot tied around neck */}
          <path d="M10.5 14.4q9.5 2.2 19 0" stroke="#ffb800" strokeWidth="1.3" fill="none" />
          <ellipse
            cx="20"
            cy="15.8"
            rx="2.6"
            ry="1.4"
            fill="#e69a00"
            stroke="#ffe599"
            strokeWidth="0.5"
          />
          {/* Sculpted clay rim */}
          <rect
            x="9.5"
            y="10.4"
            width="21"
            height="3.8"
            rx="1.9"
            fill="#d96c2c"
            stroke="#f8e7ac"
            strokeWidth="0.6"
          />
          {/* Overflowing milk & boiled Pongal rice foam + rim drips */}
          <path
            d="M10.6 11.2c.8-3.6 4.4-4 6.6-2.4 1.6-2.6 4.4-2.6 5.6 0 2.2-1.6 5.8-1.2 6.6 2.4z"
            fill="#fff9ed"
          />
          <path d="M12.4 11.2c-.6 3.2-.1 6.2 1.2 6.2 1.2 0 1-3 1.2-6.2z" fill="#fff5dc" />
          <path d="M24.8 11.2c-.2 3.8.3 7.2 1.5 7.2 1.2 0 1.2-3.4 1.2-7.2z" fill="#fff5dc" />
          {/* Subtle base shadow ring */}
          <ellipse cx="20" cy="30.5" rx="6.8" ry="1.1" fill="#5c1d0a" opacity="0.7" />
        </>
      )}
      {style === 'deepavali' && (
        <>
          <path d="M20 2c5 6 6 9 6 12a6 6 0 0 1-12 0c0-3 1-6 6-12z" fill="#ff9d3c" />
          <path d="M20 8c2 3 3 5 3 6a3 3 0 0 1-6 0c0-1 1-3 3-6z" fill="#fff1c9" />
          <path d="M3 19h34c-1 7-8 11-17 11S4 26 3 19z" fill="#b8521f" />
          <path d="M3 19h34l-.7 3H3.7z" fill="#e07a35" />
        </>
      )}
      {style === 'vesak' && (
        <>
          <line x1="20" y1="0" x2="20" y2="5" stroke="#e6b653" strokeWidth="1.2" />
          <polygon
            points="20,4 27,8 30,14 27,20 20,24 13,20 10,14 13,8"
            fill="#fff3c5"
            stroke="#e6b653"
            strokeWidth="1.2"
          />
          <polygon
            points="20,8 25,14 20,20 15,14"
            fill="#ffd65a"
            stroke="#de8100"
            strokeWidth="0.8"
          />
          <circle cx="20" cy="14" r="2.2" fill="#fffbe8" />
          <path
            d="M17 24l-1.2 7h2.1l.9-7zm3 0l-.6 8h1.2l-.6-8zm3 0l.9 7h2.1l-1.2-7z"
            fill="#ffaa19"
          />
        </>
      )}
    </svg>
  );
}
