'use client';

import Script from 'next/script';
import { useCallback, useEffect, useRef } from 'react';
import { env } from '@/shared/config/env';

type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
function api() {
  return (window as Window & { turnstile?: TurnstileApi }).turnstile;
}

export function ContactChallenge({ onToken }: { onToken: (token: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);
  const mount = useCallback(() => {
    const turnstile = api();
    if (
      !container.current ||
      !turnstile ||
      widget.current !== undefined ||
      !env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
    )
      return;
    widget.current = turnstile.render(container.current, {
      sitekey: env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
      action: 'contact',
      callback: onToken,
      'expired-callback': () => onToken(''),
      'error-callback': () => onToken(''),
    });
  }, [onToken]);
  useEffect(() => {
    mount();
    return () => {
      if (widget.current !== undefined) api()?.remove(widget.current);
      widget.current = undefined;
    };
  }, [mount]);
  if (!env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) return null;
  return (
    <div>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={mount}
        onError={() => onToken('')}
      />
      <div ref={container} aria-label="Enquiry security check" />
      <p className="form-privacy">
        Complete the security check before submitting. If it cannot load, please contact us by
        email.
      </p>
    </div>
  );
}
