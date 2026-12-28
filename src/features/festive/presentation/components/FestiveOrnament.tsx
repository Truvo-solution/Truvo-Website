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
          <path d="M9 13h22c4 5 4 17-4 17H13C5 30 5 18 9 13z" fill="#b8521f" />
          <path d="M6 20h28v3H6z" fill="#ffd27a" />
          <rect x="7" y="9" width="26" height="5" rx="2.5" fill="#d96c2c" />
          <path d="M9 10c1-5 5-3 6-6 2-3 7-3 9 0 2 3 6 1 7 6z" fill="#fff8ea" />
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
