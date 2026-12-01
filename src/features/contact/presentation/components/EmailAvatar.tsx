'use client';

import { useEffect, useState } from 'react';

export interface EmailAvatarProps {
  email: string;
}

function getEmailInitials(email: string): string {
  const local = email.split('@')[0]?.trim() ?? '';
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return (local.slice(0, 2) || 'TR').toUpperCase();
}

async function sha256Hex(value: string): Promise<string | null> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) return null;
  try {
    const encoded = new TextEncoder().encode(value);
    const buffer = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return null;
  }
}

export function EmailAvatar({ email }: EmailAvatarProps) {
  const normalized = email.trim().toLowerCase();
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!normalized) return;

    void sha256Hex(normalized).then((hash) => {
      if (!active || !hash) return;
      setAvatarUrl(`https://gravatar.com/avatar/${hash}?s=96&d=404`);
    });

    return () => {
      active = false;
    };
  }, [normalized]);

  const shouldRenderImg = Boolean(avatarUrl && failedUrl !== avatarUrl);
  const isLoaded = Boolean(avatarUrl && loadedUrl === avatarUrl);
  const initials = getEmailInitials(normalized);

  return (
    <span className="cbf-host-avatar">
      <span aria-hidden={isLoaded}>{initials}</span>
      {shouldRenderImg && avatarUrl && (
        <img
          src={avatarUrl}
          alt={`${email} profile photo`}
          className={
            isLoaded ? 'cbf-host-avatar__img cbf-host-avatar__img--loaded' : 'cbf-host-avatar__img'
          }
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedUrl(avatarUrl)}
          onError={() => setFailedUrl(avatarUrl)}
        />
      )}
    </span>
  );
}
